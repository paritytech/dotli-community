// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Boots a page core as a signing host on the shared local wallet. The core keeps the session in memory only, so
// every core activates on every boot.

import type {
  createWebWorkerPairingHostRuntime,
  WebWorkerHostCallbacks,
  WebWorkerHostConfig,
  WorkerPairingHostRuntime,
} from '@parity/truapi-host/web';
import { createReporter } from '@dotli/metrics';
import { getActiveServicesConfig } from '@dotli/config';
import { areBytesEqual } from '@dotli/shared';
import { liteUsernameRefresh } from './createLiteUsernameRefresh.js';
import { reportLocalWalletFailure, walletLocalActivateMetric, type LocalWalletFailureReason } from './walletFailure.js';
import type { LocalWalletBoot } from './createWalletBoot.js';
import { watchIdentityAccount } from './watchIdentityAccount.js';
import { acquireLocalSignerOwnership } from './localSignerOwnership.js';

const report = createReporter({ flow: 'wallet' });
const refreshers = new Set<(walletVersion: Uint8Array, name: string) => Promise<void>>();

/** Updates the cached and running identity when a claim has been confirmed on People. */
export async function adoptLocalUsername(
  wallet: LocalWalletBoot,
  identity: { identityAccountId: string; liteUsername: string },
  signal: AbortSignal,
): Promise<void> {
  const saved = await liteUsernameRefresh.adopt(identity, wallet.version, signal);
  if (!saved) {
    throw new Error('This account has changed. Reload to see the updated account.');
  }
  await Promise.all([...refreshers].map(refresh => refresh(wallet.version, identity.liteUsername)));
}

type CreateRuntime = typeof createWebWorkerPairingHostRuntime;

export type LocalWalletCoreBootParams = {
  /** Loads the signing host's worker. Rejects when it fails to load. */
  loadSigningWorker: () => Promise<{ default: new () => Worker }>;
  /** Settles with the name the network holds when it differs from the cached one, else with `undefined`. */
  refreshLiteUsername: (
    wallet: LocalWalletBoot,
    identityAccountId: Promise<string>,
  ) => Promise<string | null | undefined>;
  /** Reports the one failure nobody awaits, the re-activation after a name change. */
  reportFailure: (error: unknown, reason: LocalWalletFailureReason) => void;
  acquireOwnership?: () => Promise<AbortSignal>;
};

/** One local wallet core to boot. */
type BootParams = {
  /** Builds the runtime over the signing worker. */
  create: CreateRuntime;
  /** What the core asks the page, passed on with the identity account caught from its auth states. */
  callbacks: (lifetime: AbortSignal) => WebWorkerHostCallbacks;
  /** The product's host config, which boots with the active TLD as its network suffix. */
  hostConfig: WebWorkerHostConfig;
  /** The stored wallet the core signs with. */
  wallet: LocalWalletBoot;
  /** Ends this core's observation even when the page still owns the wallet. */
  ended: AbortSignal;
};

export type BootLocalWalletCore = ReturnType<typeof createLocalWalletCoreBoot>;

/** Returns the boot of a local wallet core. Never throws. */
export function createLocalWalletCoreBoot({
  loadSigningWorker,
  refreshLiteUsername,
  reportFailure,
  acquireOwnership = acquireLocalSignerOwnership,
}: LocalWalletCoreBootParams) {
  /** Resolves with the activated signing host. Rejects when it fails to boot or to activate. */
  async function boot({ create, callbacks, hostConfig, wallet, ended }: BootParams): Promise<WorkerPairingHostRuntime> {
    const owner = await acquireOwnership();
    const lifetime = AbortSignal.any([ended, owner]);
    lifetime.throwIfAborted();
    const watched = watchIdentityAccount(callbacks(lifetime));
    let worker: Worker | undefined;
    let runtime: WorkerPairingHostRuntime;
    try {
      const { default: SigningWorker } = await loadSigningWorker();
      lifetime.throwIfAborted();
      const instance = new SigningWorker();
      worker = instance;
      // The SDK can defer disposal during a background operation. Losing the lease ends signing immediately.
      const terminate = instance.terminate.bind(instance);
      const revoke = (): void => instance.terminate();
      instance.terminate = () => {
        owner.removeEventListener('abort', revoke);
        terminate();
      };
      owner.addEventListener('abort', revoke, { once: true });
      const { coinage } = getActiveServicesConfig();
      // Keep the established instance for descriptors that predate its signed metadata.
      const signingConfig =
        coinage === undefined ? hostConfig : { ...hostConfig, coinageInstanceId: coinage.instanceId };
      runtime = await create(worker, watched.callbacks, {
        hostConfig: signingConfig,
        role: 'signing',
      });
    } catch (error) {
      worker?.terminate();
      // The caller that asked for the core hears this and reports it, so only the count is kept here.
      walletLocalActivateMetric.count({ outcome: 'error', reason: 'boot' });
      throw new Error('Local wallet core failed to boot', { cause: error });
    }
    let stopped = false;
    const stopSigning = (): void => {
      if (!stopped) {
        stopped = true;
        runtime.dispose();
      }
    };
    owner.addEventListener('abort', stopSigning, { once: true, signal: ended });
    try {
      lifetime.throwIfAborted();
      await runtime.activateLocalSession(wallet.entropy, wallet.identity?.liteUsername ?? undefined);
      lifetime.throwIfAborted();
    } catch (error) {
      owner.removeEventListener('abort', stopSigning);
      stopSigning();
      walletLocalActivateMetric.count({ outcome: 'error', reason: 'activate' });
      throw new Error('Local wallet activation failed', { cause: error });
    }
    walletLocalActivateMetric.count({ outcome: 'ok' });
    report.log.event('local wallet activated');
    let claimed = false;
    async function adopt(version: Uint8Array, name: string): Promise<void> {
      if (!lifetime.aborted && areBytesEqual(version, wallet.version)) {
        claimed = true;
        await runtime.activateLocalSession(wallet.entropy, name);
      }
    }
    refreshers.add(adopt);
    lifetime.addEventListener(
      'abort',
      () => {
        refreshers.delete(adopt);
      },
      { once: true },
    );

    // A repeated activation drops grants held only in memory, so it happens only when the name changed.
    void refreshLiteUsername(wallet, watched.identityAccountId)
      .then(async name => {
        if (name === undefined || lifetime.aborted || claimed) {
          return;
        }
        await runtime.activateLocalSession(wallet.entropy, name ?? undefined);
        report.log.event('local wallet re-activated with a new username');
      })
      .catch((error: unknown) => {
        if (!lifetime.aborted) {
          reportFailure(error, 'reactivate');
        }
      });

    return runtime;
  }

  return boot;
}

/** The page's local wallet core boot. */
export const bootLocalWalletCore: BootLocalWalletCore = createLocalWalletCoreBoot({
  loadSigningWorker: () => import('./signingWorker.js?worker'),
  refreshLiteUsername: liteUsernameRefresh.refresh,
  reportFailure: reportLocalWalletFailure,
});

export { createLocalWalletChat } from './createLocalWalletChat.js';
