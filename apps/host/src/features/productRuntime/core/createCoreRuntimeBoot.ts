// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Boots the TrUAPI runtime behind one page core: a signing host on the local wallet when the page has one, else the
// pairing host that waits for Polkadot App.

import type { ProductId } from '@parity/truapi';
import type { AuthState, CoreStorage, CoreStorageKey } from '@parity/truapi-host';
import type {
  createWebWorkerPairingHostRuntime,
  WebWorkerHostCallbacks,
  WorkerPairingHostRuntime,
} from '@parity/truapi-host/web';
import type { BundledStack } from '@dotli/config';
import { createReporter } from '@dotli/metrics';
import { createDeferred } from '@dotli/shared';
import type { CoreCallbacksParams } from '../callbacks/createHostCallbacks.js';
import type * as LocalWalletCoreNamespace from '../../account/session/localWalletCore.js';
import type { BlockingModalScope } from '../../../kit/createBlockingModalCoordinator.js';
import type { CoreContext, PageProduct } from './createPageCore.js';
import { createTruapiRuntimeConfig } from './createTruapiRuntimeConfig.js';
import { getAskedProductId } from '../../../kit/getAskedProductId.js';
import { ERRORS } from '../../../kit/errors.js';
import type { LocalWalletBoot, LocalWalletChat } from '../../account/index.js';
import {
  createNotificationExecution,
  setPageNotificationAccount,
  type NotificationExecution,
} from '../../notifications/index.js';
import { setReceivingAccount } from '../../receiving/index.js';
import type { ReceivingExecution } from '../../receiving/createReceivingExecution.js';
import { createProfilePlatform } from '../callbacks/Profile.js';
import type { ProfilePresentation } from '../profile/createProfilePresentation.js';
import { createProfileSession } from '../profile/createProfileSession.js';
import { getLocalCoreSlotName } from '../../account/index.js';
import { createCorePermissionRefreshGroup } from '../callbacks/core-permission-refresh.js';
import { createWorkerMediaConnection, type MediaConnection } from '../media/createMediaHost.js';

const report = createReporter({ flow: 'wallet' });

export type FrameNotificationConnection = {
  archiveCid: string | undefined;
  receiving: ReceivingExecution;
};

export type ConnectionCallbacks = {
  callbacks: WebWorkerHostCallbacks;
  dispose: () => void;
};

type ConnectionOverrides = {
  presentation?: ProfilePresentation | undefined;
  frameNotifications?: FrameNotificationConnection | undefined;
  media?: MediaConnection | undefined;
};

export type BootedCoreRuntime = {
  runtime: WorkerPairingHostRuntime;
  /** The product id the core parsed from the one the product asks for, which every connection runs under. */
  productId: ProductId;
  /** A local wallet core holds its session in memory, so it has no pairing and no stored session to follow. */
  local: boolean;
  /** A provider owns its interactive scope; custody and the signer stay on the core. */
  connectionCallbacks?: (scope: BlockingModalScope, overrides?: ConnectionOverrides) => ConnectionCallbacks;
  /** Retires profile presentations when the paired session store changes. */
  resetProfiles?: () => void;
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
    function observePermission(key: CoreStorageKey): void {
      if (key.tag === 'PermissionAuthorization') {
        for (const media of mediaHosts) {
          media.observeStorage(key);
        }
      }
    }
    const profiles = createProfileSession(core.ended);
    let lastAuth: AuthState | undefined;
    const notifications = new Set<NotificationExecution>();
    const makeCallbacks = (scope: BlockingModalScope, local: boolean, ended = core.ended): WebWorkerHostCallbacks =>
      createCallbacks({
        core:
          scope === core.blockingModalScope && ended === core.ended
            ? core
            : { ...core, blockingModalScope: scope, ended },
        getProductId,
        sessionInMemory: local || core.sessionInMemory,
        localSigner: local,
        onStorageChanged: key => permissionRefresh.notify(key),
      });
    function makeCoreCallbacks(local: boolean, chat?: LocalWalletChat, ended = core.ended): WebWorkerHostCallbacks {
      const callbacks = makeCallbacks(core.blockingModalScope, local, ended);
      const storage = callbacks.coreStorage;
      return {
        ...callbacks,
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
        profile: createProfilePlatform({ signal: profiles.signal, contactsDirectory: chat?.contactsDirectory }),
        auth: {
          authStateChanged(state) {
            lastAuth = state;
            if (core.isInService()) {
              const account = state.tag === 'Connected' ? state.value.identityAccountId : undefined;
              setReceivingAccount(account);
              setPageNotificationAccount(state.tag === 'Connected' ? (account ?? state.value.publicKey) : undefined);
            }
            for (const execution of notifications) {
              execution.observeAuth(state);
            }
            for (const media of mediaHosts) {
              media.authChanged(state);
            }
            profiles.authChanged(state);
            chat?.authStateChanged(state);
            callbacks.auth.authStateChanged(state);
          },
        },
      };
    }
    function openNotifications(
      { archiveCid, receiving }: FrameNotificationConnection,
      lifetime: AbortSignal,
      base: WebWorkerHostCallbacks['notifications'],
    ): WebWorkerHostCallbacks['notifications'] {
      const notification = createNotificationExecution({
        productId: getProductId(),
        label: core.product.label,
        archiveCid: archiveCid ?? crypto.randomUUID(),
        lifetime,
      });
      notifications.add(notification);
      lifetime.addEventListener(
        'abort',
        () => {
          notifications.delete(notification);
        },
        { once: true },
      );
      if (lastAuth !== undefined) {
        notification.observeAuth(lastAuth);
      }
      return { ...base, ...notification.callbacks, receiverCommand: receiving.command };
    }
    function connectThrough(callbacks: WebWorkerHostCallbacks, chat?: LocalWalletChat) {
      return (
        scope: BlockingModalScope,
        { presentation, frameNotifications, media }: ConnectionOverrides = {},
      ): ConnectionCallbacks => {
        const { permissions, userConfirmation } = makeCallbacks(scope, chat !== undefined);
        if (media !== undefined) {
          mediaHosts.add(media);
          if (lastAuth !== undefined) {
            media.authChanged(lastAuth);
          }
        }
        const contacts = chat?.openContacts(scope, presentation?.labels);
        const lifetime = new AbortController();
        const untrack = presentation === undefined ? undefined : profiles.track(() => presentation.clear());
        const notificationsForProvider =
          frameNotifications === undefined
            ? callbacks.notifications
            : openNotifications(frameNotifications, lifetime.signal, callbacks.notifications);
        return {
          callbacks: {
            ...callbacks,
            permissions,
            userConfirmation,
            notifications: notificationsForProvider,
            ...(media === undefined ? {} : { media: media.platform }),
            ...(contacts === undefined ? {} : { contacts: contacts.callbacks }),
            profile: createProfilePlatform({
              avatars: presentation?.avatars,
              signal: () => AbortSignal.any([lifetime.signal, profiles.signal()]),
              contactsDirectory: chat?.contactsDirectory,
            }),
          },
          dispose() {
            lifetime.abort();
            if (media !== undefined) {
              mediaHosts.delete(media);
            }
            untrack?.();
            contacts?.dispose();
            presentation?.clear();
          },
        };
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
      const prepared = createDeferred<{ chat: LocalWalletChat; callbacks: WebWorkerHostCallbacks }>();
      const runtime = await bootLocalWalletCore({
        create: createWebWorkerPairingHostRuntime,
        callbacks(lifetime) {
          const chat = createLocalWalletChat(wallet, lifetime, core.isInService);
          const shared = makeCoreCallbacks(true, chat, lifetime);
          const coreContacts = chat.openContacts(core.blockingModalScope);
          lifetime.addEventListener('abort', coreContacts.dispose, { once: true });
          const callbacks: WebWorkerHostCallbacks = {
            ...shared,
            coreStorage: chat.coreStorage(shared.coreStorage),
            nativeChatFiles: chat.nativeChatFiles,
            contacts: coreContacts.callbacks,
          };
          prepared.resolve({ chat, callbacks });
          return callbacks;
        },
        hostConfig,
        wallet,
        ended: core.ended,
      });
      const { chat, callbacks } = await prepared.promise;
      chat.activated(runtime);
      productId = await parseProductId(runtime, core.product);
      report.log.event('wallet core booted', { local: true });
      // A local wallet is forgotten only by a switch, which reloads the page.
      return {
        runtime,
        productId,
        local: true,
        isStale: () => Promise.resolve(false),
        connectionCallbacks: connectThrough(callbacks, chat),
        permissionRefresh,
        workerMedia: () => createWorkerMediaConnection(core.product.label, getProductId()),
      };
    }
    const callbacks = makeCoreCallbacks(false);
    const runtime = await createWebWorkerPairingHostRuntime(new HostWorker(), callbacks, {
      hostConfig,
    });
    productId = await parseProductId(runtime, core.product);
    report.log.event('wallet core booted');
    return {
      runtime,
      productId,
      local: false,
      connectionCallbacks: connectThrough(callbacks),
      resetProfiles: profiles.reset,
      isStale: async () => (await readWallet()) !== null,
      permissionRefresh,
      workerMedia: () => createWorkerMediaConnection(core.product.label, getProductId()),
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
