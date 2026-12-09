// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

export { createChainConnect } from './callbacks/createChainConnect.js';
export { createContactsPlatform, NativeChatContactsDirectory } from './callbacks/Contacts.js';
export type { ServedReview } from './callbacks/servedRequests.js';
export type { HostBridge } from './core/bridge.js';
export type { CoreConnection, CoreLease, PageCore, PageProduct } from './core/createPageCore.js';
export type { CoreProvider } from './core/ownCoreConnection.js';
export {
  callingPermissionSettings,
  mediaOwnsCapture,
  PROTECTED_MEDIA_ALLOW,
  PROTECTED_MEDIA_SANDBOX,
  type BrowserMediaHost,
  type CallingPermissionSetting,
} from './media/createMediaHost.js';
export { mediaConsentDialog as getMediaConsentView } from './media/mediaConsentDialog.js';
export { startNativeFrameInput } from './pvm/startNativeFrameInput.js';
export type { ContactLabelOverlay } from './contacts/label-overlay.js';
export type { ProfilePresentation } from './profile/createProfilePresentation.js';
