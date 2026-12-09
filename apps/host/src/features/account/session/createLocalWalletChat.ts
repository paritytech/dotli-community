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
import { createAsyncTaskPool, log, type AsyncTaskPool } from '@dotli/shared';
import type { AuthState, ContactsPlatform, CoreStorage } from '@parity/truapi-host';
import {
  createBrowserNativeChatFilesHost,
  type BrowserNativeChatFilesHost,
  type WorkerPairingHostRuntime,
} from '@parity/truapi-host/web';
import type { BlockingModalScope } from '../../../kit/createBlockingModalCoordinator.js';
import {
  createContactsPlatform,
  NativeChatContactsDirectory,
  type ContactLabelOverlay,
} from '../../productRuntime/index.js';
import {
  custodyStorageKey,
  isCustodyStorageKey,
  isLegacyProfileKey,
  type LegacyProfileKey,
} from './custodyStorageKey.js';
import type { LocalWalletBoot } from './createWalletBoot.js';

export type LocalWalletChat = {
  /** The core's storage with native Chat's private slots held in custody. */
  coreStorage(storage: CoreStorage): CoreStorage;
  readonly nativeChatFiles: BrowserNativeChatFilesHost;
  readonly contactsDirectory: NativeChatContactsDirectory;
  /** Contacts callbacks whose picker belongs to one modal scope. */
  openContacts(
    scope: BlockingModalScope,
    labels?: ContactLabelOverlay,
  ): { callbacks: Required<ContactsPlatform>; dispose: () => void };
  authStateChanged(state: AuthState): void;
  /** Binds the contacts directory to the activated core. */
  activated(runtime: WorkerPairingHostRuntime): void;
};

type UseCustody = (
  operation: (lease: string) => CoreCustodyOperation,
) => Promise<string | Uint8Array | Blob | boolean | undefined>;

/** Acquisition starts now, so booting never waits on it; only native Chat's own operations do. */
export function createLocalWalletChat(
  wallet: LocalWalletBoot,
  lifetime: AbortSignal,
  isInService: () => boolean,
): LocalWalletChat {
  const requestCoreCustody = getProtocolClient().sharedWallet.custody;
  const walletId = localWalletCustodyId(wallet.entropy);
  const lease = walletId.then(async id => {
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
  const custody: UseCustody = async operation => {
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

  const slots = createAsyncTaskPool({ poolSize: 1 });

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
      return directory.observeStorage(createCustodyStorage({ storage, custody, walletId, genesis, slots }));
    },
    nativeChatFiles,
    contactsDirectory: directory,
    openContacts(scope, labels) {
      return createContactsPlatform(directory, scope, labels);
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

type CustodyStorageParams = {
  storage: CoreStorage;
  custody: UseCustody;
  walletId: Promise<string>;
  genesis: string;
  slots: AsyncTaskPool;
};

function createCustodyStorage({ storage, custody, walletId, genesis, slots }: CustodyStorageParams): CoreStorage {
  async function readRecord(slot: string): Promise<Uint8Array | undefined> {
    const result = await custody(token => ({ action: 'read', lease: token, key: slot }));
    if (result !== undefined && !(result instanceof Uint8Array)) {
      throw new Error('Invalid private custody record');
    }
    return result;
  }

  async function writeRecord(slot: string, value: Uint8Array): Promise<void> {
    await custody(token => ({ action: 'write', lease: token, key: slot, value }));
  }

  async function retireLegacy(key: LegacyProfileKey, slot: string): Promise<void> {
    const marker = `ff${slot}`;
    if ((await readRecord(marker)) === undefined) {
      await writeRecord(marker, Uint8Array.of(1));
    }
    await storage.clearCoreStorage(key);
  }

  return {
    ...storage,
    async readCoreStorage(key) {
      if (!isCustodyStorageKey(key)) {
        return storage.readCoreStorage(key);
      }
      const slot = custodyStorageKey(key, await walletId, genesis);
      return slots.call(
        async () => {
          let value = await readRecord(slot);
          if (isLegacyProfileKey(key)) {
            if (value === undefined && (await readRecord(`ff${slot}`)) === undefined) {
              value = await storage.readCoreStorage(key);
              // A different product origin may hold the legacy copy. Leave migration open.
              if (value === undefined) {
                return undefined;
              }
              await writeRecord(slot, value);
            }
            await retireLegacy(key, slot);
          }
          return value;
        },
        { pool: slot },
      );
    },
    async writeCoreStorage(key, value) {
      if (!isCustodyStorageKey(key)) {
        return storage.writeCoreStorage(key, value);
      }
      const slot = custodyStorageKey(key, await walletId, genesis);
      return slots.call(
        async () => {
          await writeRecord(slot, value);
          if (isLegacyProfileKey(key)) {
            await retireLegacy(key, slot);
          }
        },
        { pool: slot },
      );
    },
    async clearCoreStorage(key) {
      if (!isCustodyStorageKey(key)) {
        return storage.clearCoreStorage(key);
      }
      const slot = custodyStorageKey(key, await walletId, genesis);
      return slots.call(
        async () => {
          if (isLegacyProfileKey(key)) {
            await retireLegacy(key, slot);
          }
          await custody(token => ({ action: 'clear', lease: token, key: slot }));
        },
        { pool: slot },
      );
    },
    async compareExchangeCoreStorage(
      ...[key, expected, replacement, notifyOnSuccess]: Parameters<CoreStorage['compareExchangeCoreStorage']>
    ) {
      if (!isCustodyStorageKey(key)) {
        return storage.compareExchangeCoreStorage(key, expected, replacement, notifyOnSuccess);
      }
      const slot = custodyStorageKey(key, await walletId, genesis);
      const changed = await slots.call(
        async () => {
          const result = await custody(token => ({
            action: 'compareExchange',
            lease: token,
            key: slot,
            expected: expected ?? null,
            replacement,
          }));
          if (typeof result !== 'boolean') {
            throw new Error('Invalid private custody compare-exchange response');
          }
          if (result && isLegacyProfileKey(key)) {
            await retireLegacy(key, slot);
          }
          return result;
        },
        { pool: slot },
      );
      if (changed && notifyOnSuccess) {
        storage.coreStorageChanged(key);
      }
      return changed;
    },
  };
}
