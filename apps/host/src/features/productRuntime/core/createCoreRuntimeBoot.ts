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
import type { BlockingModalScope } from '../../../kit/createBlockingModalCoordinator.js';
import type { CoreContext, PageProduct } from './createPageCore.js';
import { createTruapiRuntimeConfig } from './createTruapiRuntimeConfig.js';
import { getAskedProductId } from '../../../kit/getAskedProductId.js';
import { ERRORS } from '../../../kit/errors.js';
import type { LocalWalletBoot } from '../../account/index.js';
import type { AuthState, CoreStorage, CoreStorageKey } from '@parity/truapi-host';
import { createCorePermissionRefreshGroup } from '../callbacks/core-permission-refresh.js';
import { getLocalCoreSlotName } from '../../account/index.js';
import { createWorkerMediaConnection, type MediaConnection } from '../media/createMediaHost.js';

const report = createReporter({ flow: 'wallet' });

export type ConnectionCallbacks = {
  callbacks: WebWorkerHostCallbacks;
  dispose: () => void;
};

export type BootedCoreRuntime = {
  runtime: WorkerPairingHostRuntime;
  /** The product id the core parsed from the one the product asks for, which every connection runs under. */
  productId: ProductId;
  /** A local wallet core holds its session in memory, so it has no pairing and no stored session to follow. */
  local: boolean;
  /** A local provider owns its interactive scope; custody and the signer stay on the core. */
  connectionCallbacks?: (scope: BlockingModalScope, media?: MediaConnection) => ConnectionCallbacks;
  workerMedia?: () => MediaConnection;
  permissionRefresh?: ReturnType<typeof createCorePermissionRefreshGroup>;
  /**
   * Whether a wallet read now would boot the other kind of core. A pairing core booted on a read the frame could not
   * answer turns stale once a later read finds the local wallet. Never rejects.
   */
  isStale: () => Promise<boolean>;
};

export type CoreRuntimeBootParams = {
  /** The local wallet the page boots on, or null to boot the pairing host. Never rejects. */
  readWallet: () => Promise<LocalWalletBoot | null>;
  /** Migrates deployed permissions before either runtime starts. Rejects when permission storage fails. */
  preparePermissions: () => Promise<void>;
  /** Loads the published host runtime. Rejects when it fails to load. */
  loadHostRuntime: () => Promise<{
    createWebWorkerPairingHostRuntime: typeof createWebWorkerPairingHostRuntime;
    HostWorker: new () => Worker;
  }>;
  /** Loads the active network's signed stack. Rejects when it fails to load. */
  loadStack: () => Promise<BundledStack>;
  /** Builds the callbacks a core asks the page through. */
  createCallbacks: (params: CoreCallbacksParams) => WebWorkerHostCallbacks;
  /** Loads the local wallet core's chunk. Rejects when it fails to load. */
  loadLocalWalletCore: () => Promise<
    Pick<typeof LocalWalletCoreNamespace, 'bootLocalWalletCore' | 'createLocalWalletChat'>
  >;
};

export type BootCoreRuntime = ReturnType<typeof createCoreRuntimeBoot>;

/** Returns the boot of one core's runtime. Never throws. */
export function createCoreRuntimeBoot({
  readWallet,
  preparePermissions,
  loadHostRuntime,
  loadStack,
  createCallbacks,
  loadLocalWalletCore,
}: CoreRuntimeBootParams) {
  /** Resolves with the booted runtime. Rejects when a step of the boot fails. */
  async function bootCoreRuntime(core: CoreContext): Promise<BootedCoreRuntime> {
    // Set once the core parsed it, which needs the booted core, while the callbacks are built before the boot.
    let productId: ProductId | undefined;
    function getProductId(): ProductId {
      if (productId === undefined) {
        throw new Error(ERRORS.PRODUCT_ID_NOT_READY);
      }
      return productId;
    }
    const permissionRefresh = createCorePermissionRefreshGroup(key => {
      if (key.tag !== 'PermissionAuthorization') {
        throw new Error('Not a permission storage key');
      }
      return getLocalCoreSlotName(key);
    });
    const mediaHosts = new Set<MediaConnection>();
    let auth: AuthState | undefined;
    function observePermission(key: CoreStorageKey): void {
      if (key.tag === 'PermissionAuthorization') {
        for (const media of mediaHosts) {
          media.observeStorage(key);
        }
      }
    }
    function createCoreCallbacks(local: boolean): WebWorkerHostCallbacks {
      const shared = createCallbacks({
        core,
        getProductId,
        sessionInMemory: local || core.sessionInMemory,
        onStorageChanged: key => {
          permissionRefresh.notify(key);
        },
      });
      const storage = shared.coreStorage;
      return {
        ...shared,
        auth: {
          authStateChanged(state) {
            auth = state;
            for (const media of mediaHosts) {
              media.authChanged(state);
            }
            shared.auth.authStateChanged(state);
          },
        },
        coreStorage: {
          ...storage,
          async readCoreStorage(key) {
            const value = await storage.readCoreStorage(key);
            observePermission(key);
            return value;
          },
          async writeCoreStorage(key, value) {
            await storage.writeCoreStorage(key, value);
            observePermission(key);
          },
          async compareExchangeCoreStorage(...args: Parameters<CoreStorage['compareExchangeCoreStorage']>) {
            const changed = await storage.compareExchangeCoreStorage(...args);
            if (changed) {
              observePermission(args[0]);
            }
            return changed;
          },
        },
      };
    }
    function observeMedia(media: MediaConnection | undefined): () => void {
      if (media !== undefined) {
        mediaHosts.add(media);
        if (auth !== undefined) {
          media.authChanged(auth);
        }
      }
      return () => {
        if (media !== undefined) {
          mediaHosts.delete(media);
        }
      };
    }
    // Boot waits for the slowest prerequisite. The worker script is fetched only when its wrapper is constructed,
    // so local mode does not download it.
    const [wallet, { createWebWorkerPairingHostRuntime, HostWorker }, stack] = await Promise.all([
      readWallet(),
      loadHostRuntime(),
      loadStack(),
      preparePermissions(),
    ]);
    const hostConfig = createTruapiRuntimeConfig(stack);
    if (wallet !== null) {
      const { bootLocalWalletCore, createLocalWalletChat } = await loadLocalWalletCore();
      core.ended.throwIfAborted();
      const chat = createLocalWalletChat(wallet, core.ended, core.isInService);
      const shared = createCoreCallbacks(true);
      const coreContacts = chat.openContacts(core.blockingModalScope);
      core.ended.addEventListener('abort', coreContacts.dispose, { once: true });
      const callbacks: WebWorkerHostCallbacks = {
        ...shared,
        auth: {
          authStateChanged(state) {
            chat.authStateChanged(state);
            shared.auth.authStateChanged(state);
          },
        },
        coreStorage: chat.coreStorage(shared.coreStorage),
        nativeChatFiles: chat.nativeChatFiles,
        contacts: coreContacts.callbacks,
      };
      const runtime = await bootLocalWalletCore({
        create: createWebWorkerPairingHostRuntime,
        callbacks,
        hostConfig,
        wallet,
        isLive: () => !core.ended.aborted,
      });
      chat.activated(runtime);
      productId = await parseProductId(runtime, core.product);
      report.log.event('wallet core booted', { local: true });
      // A local wallet is forgotten only by a switch, which reloads the page.
      return {
        runtime,
        productId,
        local: true,
        isStale: () => Promise.resolve(false),
        permissionRefresh,
        workerMedia: () => createWorkerMediaConnection(core.product.label, getProductId()),
        connectionCallbacks(scope, media) {
          const { permissions, userConfirmation } = createCallbacks({
            core: { ...core, blockingModalScope: scope },
            getProductId,
            sessionInMemory: true,
          });
          const contacts = chat.openContacts(scope);
          const stopMedia = observeMedia(media);
          return {
            callbacks: {
              ...callbacks,
              permissions,
              userConfirmation,
              contacts: contacts.callbacks,
              ...(media === undefined ? {} : { media: media.platform }),
            },
            dispose: () => {
              stopMedia();
              contacts.dispose();
            },
          };
        },
      };
    }
    const callbacks = createCoreCallbacks(false);
    const runtime = await createWebWorkerPairingHostRuntime(new HostWorker(), callbacks, {
      hostConfig,
    });
    productId = await parseProductId(runtime, core.product);
    report.log.event('wallet core booted');
    return {
      runtime,
      productId,
      local: false,
      isStale: async () => (await readWallet()) !== null,
      permissionRefresh,
      workerMedia: () => createWorkerMediaConnection(core.product.label, getProductId()),
      connectionCallbacks(scope, media) {
        const { permissions, userConfirmation } = createCallbacks({
          core: { ...core, blockingModalScope: scope },
          getProductId,
          sessionInMemory: core.sessionInMemory,
        });
        return {
          callbacks: {
            ...callbacks,
            permissions,
            userConfirmation,
            ...(media === undefined ? {} : { media: media.platform }),
          },
          dispose: observeMedia(media),
        };
      },
    };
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
