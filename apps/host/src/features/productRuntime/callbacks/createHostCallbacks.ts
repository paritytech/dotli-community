// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Each callback lives in its own file so dotli's UI and storage behaviour stays outside the Rust core.
// Product storage keys are opaque because the core owns product namespacing.

import type { ProductId } from '@parity/truapi';
import {
  localizeTimestamps,
  type CoreStorageKey,
  type Permissions,
  type RequiredHostCallbacks,
  type UserConfirmation,
} from '@parity/truapi-host';
import { createNavigateTo } from './createNavigateTo.js';
import { createNotificationAdapters, type NotificationScheduler } from './createNotificationAdapters.js';
import { createGameAdapters, type GameReminderScheduler } from './createGameAdapters.js';
import { localStorageCallbacks } from './createLocalStorageCallbacks.js';
import { createProductOperations } from './createProductOperations.js';
import { createPreimageAdapters } from './createPreimageAdapters.js';
import { createChainConnect } from './createChainConnect.js';
import { createHopProvider } from './createHopProvider.js';
import { getFeatureSupport } from './getFeatureSupport.js';
import { createThemeSubscribe } from './createThemeSubscribe.js';
import { createLocaleSubscribe } from './createLocaleSubscribe.js';
import { createAuthStateChanged } from '../../account/index.js';
import { createChatPlatform } from './createChatPlatform.js';
import { coreStorage } from '../../account/index.js';
import type { CoreContext } from '../core/createPageCore.js';

/** What one core's callbacks are built for. */
export type CoreCallbacksParams = {
  /** The core the callbacks serve. */
  core: CoreContext;
  /** The id the core parsed for the product. Throws until the core has parsed it. */
  getProductId: () => ProductId;
  /**
   * Keeps the core's session away from the stored session and the signed-in flag. The boot's answer, which also holds
   * the session in memory for a core on the local wallet, so it wins over `core.sessionInMemory`.
   */
  sessionInMemory: boolean;
  onStorageChanged?: ((key: CoreStorageKey) => void) | undefined;
  localSigner?: boolean;
};

/**
 * How a core's permission and confirmation asks are answered, given the core's own context. Never throws. The adapters
 * it returns reject as their types state.
 */
export type HostAsks = (core: CoreContext) => {
  permissions: Permissions;
  userConfirmation: Required<UserConfirmation>;
};

/** One core's params, plus what the callbacks ask the page for. */
type Params = CoreCallbacksParams & {
  onPermissionCommitted?: (scope: string) => void;
  /** Where push notifications and game reminders wait until due. */
  notifications: NotificationScheduler & GameReminderScheduler;
  /** Builds the callbacks that answer the core's permission and confirmation asks. */
  createAsks: HostAsks;
};

/** Builds every callback one core requires, with the permission and confirmation callbacks taken from `createAsks`. */
export function createHostCallbacks({
  core,
  getProductId,
  sessionInMemory,
  onPermissionCommitted,
  onStorageChanged,
  localSigner = false,
  notifications,
  createAsks,
}: Params): RequiredHostCallbacks {
  const { label, pairing } = core.product;
  const { permissions, userConfirmation } = createAsks(core);
  return {
    navigation: { navigateTo: createNavigateTo() },
    notifications: createNotificationAdapters({
      label,
      getProductId,
      scheduler: notifications,
    }),
    permissions,
    features: { featureSupported: getFeatureSupport },
    // Every chain builds as V4. The V5-only extrinsics (allowances, PGAS claims, dotNS registrations) are built by
    // native cores alone, and Bulletin preimages, the browser core's own, are V4 on every host.
    extrinsicVersion: { transactionExtensionVersions: () => Promise.resolve({ chains: [] }) },
    productStorage: localStorageCallbacks,
    productOperations: createProductOperations({ core }),
    coreStorage: coreStorage.createAdapters({ sessionInMemory, onPermissionCommitted, onStorageChanged }),
    auth: {
      authStateChanged: createAuthStateChanged(pairing?.label ?? label, {
        dotSuffix: pairing?.dotSuffix,
        hostGlobal: pairing?.hostGlobal,
        isInService: core.isInService,
      }),
    },
    userConfirmation,
    theme: { subscribeTheme: createThemeSubscribe() },
    locale: { subscribeLocale: createLocaleSubscribe(), localizeTimestamps },
    preimage: createPreimageAdapters(label),
    chain: { connect: createChainConnect({ localSigner, lifetime: core.ended }) },
    hop: createHopProvider(),
    // Always served, since the core serves game calls to the game product alone.
    game: createGameAdapters({ label, scheduler: notifications }),
    // Always served, since the core denies chat calls on non-Chat executions and without a session.
    chat: createChatPlatform(),
  };
}
