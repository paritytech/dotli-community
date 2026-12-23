// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Boots the TrUAPI runtime behind one page core: a signing host on the local wallet when the page has one, else the
// pairing host that waits for Polkadot App.

import type { ProductId } from '@parity/truapi';
import type {
  createWebWorkerPairingHostRuntime,
  WebWorkerHostCallbacks,
  WorkerPairingHostRuntime,
} from '@parity/truapi-host/web';
import type { BundledStack } from '@dotli/config';
import { createReporter } from '@dotli/metrics';
import type { CoreCallbacksParams } from '../callbacks/createHostCallbacks.js';
import type * as LocalWalletCoreNamespace from '../../account/session/localWalletCore.js';
import type { CoreContext, PageProduct } from './createPageCore.js';
import { createTruapiRuntimeConfig } from './createTruapiRuntimeConfig.js';
import { getAskedProductId } from '../../../kit/getAskedProductId.js';
import { ERRORS } from '../../../kit/errors.js';
import type { LocalWalletBoot } from '../../account/index.js';

const report = createReporter({ flow: 'wallet' });

export type BootedCoreRuntime = {
  runtime: WorkerPairingHostRuntime;
  /** The product id the core parsed from the one the product asks for, which every connection runs under. */
  productId: ProductId;
  /** A local wallet core holds its session in memory, so it has no pairing and no stored session to follow. */
  local: boolean;
  /**
   * Whether a wallet read now would boot the other kind of core. A pairing core booted on a read the frame could not
   * answer turns stale once a later read finds the local wallet. Never rejects.
   */
  isStale: () => Promise<boolean>;
};

export type CoreRuntimeBootParams = {
  /** The local wallet the page boots on, or null to boot the pairing host. Never rejects. */
  readWallet: () => Promise<LocalWalletBoot | null>;
  /** Loads the published host runtime. Rejects when it fails to load. */
  loadHostRuntime: () => Promise<{
    createWebWorkerPairingHostRuntime: typeof createWebWorkerPairingHostRuntime;
    HostWorker: new () => Worker;
  }>;
  /** Loads the active network's build config and signed descriptor. Rejects when they fail to load. */
  loadStack: () => Promise<BundledStack>;
  /** Builds the callbacks a core asks the page through. */
  createCallbacks: (params: CoreCallbacksParams) => WebWorkerHostCallbacks;
  /** Loads the local wallet core's chunk. Rejects when it fails to load. */
  loadLocalWalletCore: () => Promise<Pick<typeof LocalWalletCoreNamespace, 'bootLocalWalletCore'>>;
};

export type BootCoreRuntime = ReturnType<typeof createCoreRuntimeBoot>;

/** Returns the boot of one core's runtime. Never throws. */
export function createCoreRuntimeBoot({
  readWallet,
  loadHostRuntime,
  loadStack,
  createCallbacks,
  loadLocalWalletCore,
}: CoreRuntimeBootParams) {
  /** Resolves with the booted runtime. Rejects when a step of the boot fails. */
  async function bootCoreRuntime(core: CoreContext): Promise<BootedCoreRuntime> {
    const ready: { productId?: ProductId; runtime?: WorkerPairingHostRuntime } = {};
    function getProductId(): ProductId {
      if (ready.productId === undefined) {
        throw new Error(ERRORS.PRODUCT_ID_NOT_READY);
      }
      return ready.productId;
    }
    const createCoreCallbacks = (local: boolean): WebWorkerHostCallbacks =>
      createCallbacks({ core, getProductId, sessionInMemory: local || core.sessionInMemory });
    // The wallet read, the host chunk and the stack load in parallel, so a Polkadot App boot waits on whichever is
    // slowest. The worker wrapper fetches its worker script only when constructed, so local mode pays nothing for it.
    const [wallet, { createWebWorkerPairingHostRuntime, HostWorker }, stack] = await Promise.all([
      readWallet(),
      loadHostRuntime(),
      loadStack(),
    ]);
    const hostConfig = createTruapiRuntimeConfig(stack);
    const workerEngine = core.product.createWorkerEngine?.(
      core,
      () => {
        if (ready.runtime === undefined) {
          throw new Error('Worker runtime is not initialized');
        }
        return ready.runtime;
      },
      getProductId,
    );
    const workerOptions = workerEngine === undefined ? undefined : { workerEngine };
    let runtime: WorkerPairingHostRuntime;
    if (wallet !== null) {
      const { bootLocalWalletCore } = await loadLocalWalletCore();
      runtime = await bootLocalWalletCore({
        create: createWebWorkerPairingHostRuntime,
        callbacks: createCoreCallbacks(true),
        hostConfig,
        ...workerOptions,
        wallet,
        isLive: () => !core.ended.aborted,
      });
    } else {
      runtime = await createWebWorkerPairingHostRuntime(new HostWorker(), createCoreCallbacks(false), {
        hostConfig,
        ...workerOptions,
      });
    }
    const productId = await parseProductId(runtime, core.product);
    ready.productId = productId;
    ready.runtime = runtime;
    if (wallet !== null) {
      report.log.event('wallet core booted', { local: true });
      // A local wallet is forgotten only by a switch, which reloads the page.
      return { runtime, productId, local: true, isStale: () => Promise.resolve(false) };
    }
    report.log.event('wallet core booted');
    return { runtime, productId, local: false, isStale: async () => (await readWallet()) !== null };
  }

  return bootCoreRuntime;
}

/**
 * Resolves with the id the core parses from the one `product` asks for, so the core alone owns the id's rules. Rejects
 * when the core refuses it, having disposed the runtime, which nobody else holds yet.
 */
async function parseProductId(runtime: WorkerPairingHostRuntime, product: PageProduct): Promise<ProductId> {
  try {
    return await runtime.parseProductId(getAskedProductId(product));
  } catch (error) {
    runtime.dispose();
    throw new Error('The core refused the product id', { cause: error });
  }
}
