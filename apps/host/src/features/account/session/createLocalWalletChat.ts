// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Native Chat beside a local wallet core: its private records under the host frame's custody lease, its attachment
// sources, and the contacts the picker reads. A Polkadot App session has none of these; the phone holds its Chat.

import { getActiveServicesConfig } from '@dotli/config';
import {
  CORE_CUSTODY_BUSY_ERROR,
  localWalletCustodyId,
  getProtocolClient,
  type CoreCustodyOperation,
} from '@dotli/protocol';
import { log } from '@dotli/shared';
import { encodeCoreStorageKey } from '@parity/truapi-host';
import type { AuthState, ContactsPlatform, CoreStorage, CoreStorageKey } from '@parity/truapi-host';
import {
  createBrowserNativeChatFilesHost,
  type BrowserNativeChatFilesHost,
  type WorkerPairingHostRuntime,
} from '@parity/truapi-host/web';
import { bytesToHex } from '@parity/truapi/scale';
import type { BlockingModalScope } from '../../../kit/createBlockingModalCoordinator.js';
import { createContactsPlatform, NativeChatContactsDirectory } from '../../productRuntime/index.js';
import type { LocalWalletBoot } from './createWalletBoot.js';

export type LocalWalletChat = {
  /** The core's storage with native Chat's private slots held in custody. */
  coreStorage(storage: CoreStorage): CoreStorage;
  readonly nativeChatFiles: BrowserNativeChatFilesHost;
  /** Contacts callbacks whose picker belongs to one modal scope. */
  openContacts(scope: BlockingModalScope): { callbacks: Required<ContactsPlatform>; dispose: () => void };
  authStateChanged(state: AuthState): void;
  /** Binds the contacts directory to the activated core. */
  activated(runtime: WorkerPairingHostRuntime): void;
};

const DEPLOYED_CUSTODY_TAG = {
  MainPurseCoinage: 13,
  NativeChatDevice: 14,
  NativeChatFileChunk: 15,
  NativeChatProducts: 16,
} as const;
type CustodyKey = Extract<CoreStorageKey, { tag: keyof typeof DEPLOYED_CUSTODY_TAG }>;

/** Wallet-scoped by their own keys, unlike the core's other slots. */
function isCustodySlot(key: CoreStorageKey): key is CustodyKey {
  return Object.hasOwn(DEPLOYED_CUSTODY_TAG, key.tag);
}

function custodyKey(key: CustodyKey): string {
  const encoded = encodeCoreStorageKey(key);
  // The address is also the ciphertext's associated data. Keep it stable across upgrades.
  encoded[0] = DEPLOYED_CUSTODY_TAG[key.tag];
  return bytesToHex(encoded).slice(2);
}

/** Acquisition starts now, so booting never waits on it; only native Chat's own operations do. */
export function createLocalWalletChat(
  wallet: LocalWalletBoot,
  lifetime: AbortSignal,
  isInService: () => boolean,
): LocalWalletChat {
  const requestCoreCustody = getProtocolClient().sharedWallet.custody;
  const lease = localWalletCustodyId(wallet.entropy).then(async id => {
    lifetime.throwIfAborted();
    const acquired = await requestCoreCustody({ action: 'acquire', wallet: id });
    if (typeof acquired !== 'string') {
      throw new Error('Native Chat custody was not acquired');
    }
    return acquired;
  });
  lease.catch((error: unknown) => {
    if (error instanceof Error && error.name === CORE_CUSTODY_BUSY_ERROR) {
      log.warn('[dot.li] native Chat stays in the tab that already holds it:', error.message);
    } else {
      log.warn('[dot.li] native Chat custody is unavailable:', error);
    }
  });
  const custody = async (
    operation: (lease: string) => CoreCustodyOperation,
  ): Promise<string | Uint8Array | Blob | boolean | undefined> => {
    const token = await lease;
    if (lifetime.aborted || genesis !== getActiveServicesConfig().people.genesis) {
      throw new Error('Native Chat custody was released');
    }
    return requestCoreCustody(operation(token));
  };

  const genesis = getActiveServicesConfig().people.genesis;
  const directory = new NativeChatContactsDirectory(
    () =>
      !lifetime.aborted &&
      isInService() &&
      walletPublicKey !== undefined &&
      genesis === getActiveServicesConfig().people.genesis,
  );
  let walletPublicKey: string | undefined;
  let pendingRuntime: WorkerPairingHostRuntime | undefined;

  function bindContacts(): void {
    if (pendingRuntime !== undefined && walletPublicKey !== undefined && !lifetime.aborted) {
      directory.bind(pendingRuntime, walletPublicKey, genesis);
      pendingRuntime = undefined;
    }
  }

  const nativeChatFiles = createBrowserNativeChatFilesHost({
    async putSources(sources) {
      await custody(token => ({ action: 'putSources', lease: token, sources: [...sources] }));
    },
    async readSource(sourceId) {
      const blob = await custody(token => ({ action: 'readSource', lease: token, sourceId }));
      if (blob !== undefined && !(blob instanceof Blob)) {
        throw new Error('Invalid private Chat source');
      }
      return blob;
    },
    async releaseSource(sourceId) {
      await custody(token => ({ action: 'releaseSource', lease: token, sourceId }));
    },
  });

  lifetime.addEventListener(
    'abort',
    () => {
      directory.dispose();
      nativeChatFiles.dispose();
      void lease
        .then(token => requestCoreCustody({ action: 'release', lease: token }))
        .catch(() => {
          // Already reported during acquisition, or the host frame already ended the lease.
        });
    },
    { once: true },
  );

  return {
    coreStorage(storage) {
      return directory.observeStorage({
        ...storage,
        async readCoreStorage(key) {
          if (!isCustodySlot(key)) {
            return storage.readCoreStorage(key);
          }
          const result = await custody(token => ({ action: 'read', lease: token, key: custodyKey(key) }));
          if (result !== undefined && !(result instanceof Uint8Array)) {
            throw new Error('Invalid private custody record');
          }
          return result;
        },
        async writeCoreStorage(key, value) {
          if (!isCustodySlot(key)) {
            await storage.writeCoreStorage(key, value);
            return;
          }
          await custody(token => ({ action: 'write', lease: token, key: custodyKey(key), value }));
        },
        async clearCoreStorage(key) {
          if (!isCustodySlot(key)) {
            await storage.clearCoreStorage(key);
            return;
          }
          await custody(token => ({ action: 'clear', lease: token, key: custodyKey(key) }));
        },
        async compareExchangeCoreStorage(
          ...[key, expected, replacement, notifyOnSuccess]: Parameters<CoreStorage['compareExchangeCoreStorage']>
        ) {
          if (!isCustodySlot(key)) {
            return storage.compareExchangeCoreStorage(key, expected, replacement, notifyOnSuccess);
          }
          const changed = await custody(token => ({
            action: 'compareExchange',
            lease: token,
            key: custodyKey(key),
            expected: expected ?? null,
            replacement,
          }));
          if (typeof changed !== 'boolean') {
            throw new Error('Invalid private custody compare-exchange response');
          }
          if (changed && notifyOnSuccess) {
            storage.coreStorageChanged(key);
          }
          return changed;
        },
      });
    },
    nativeChatFiles,
    openContacts(scope) {
      return createContactsPlatform(directory, scope);
    },
    authStateChanged(state) {
      walletPublicKey = state.tag === 'Connected' ? state.value.publicKey : undefined;
      bindContacts();
      directory.invalidate();
    },
    activated(runtime) {
      pendingRuntime = runtime;
      bindContacts();
    },
  };
}
