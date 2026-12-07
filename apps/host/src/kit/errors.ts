// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Messages that leave the shell. A product may branch on the text, so rewording one is a breaking change.

export const ERRORS = {
  /** @deprecated Nothing produces this. Kept because a product may still match on the text. */
  ALIAS_PERMISSION_DENIED: 'User denied alias permission',
  /** @deprecated Nothing produces this. Kept because a product may still match on the text. */
  ALIAS_PERMISSION_DISMISSED: 'User dismissed alias permission dialog',
  IDENTITY_DISCLOSURE_DISMISSED: 'User dismissed identity disclosure dialog',
  PERMISSION_DIALOG_DISMISSED: 'User dismissed permission dialog',
  /** @deprecated Nothing produces this. Kept because a product may still match on the text. */
  PREIMAGE_SUBMIT_CANCELLED: 'User cancelled preimage submission',
  UNSERVED_REQUEST: 'This host does not serve the request',
  MEDIA_RAW_CAPTURE_REFUSED: 'Camera and microphone are owned by the host Media service',
  PERMISSION_PROMPT_RATE_LIMITED: 'Permission prompt rate limited',
  BROWSER_BLOCKED_DEVICE: 'The browser blocks this device',
  SCHEDULE_LIMIT_REACHED: 'ScheduleLimitReached',
  PRODUCT_ID_NOT_READY: 'Product identity is not initialized',
  STORAGE_READ_FAILED: 'Failed to read from storage',
  STORAGE_WRITE_FAILED: 'Failed to write to storage',
  STORAGE_CLEAR_FAILED: 'Failed to clear storage',
  CHAIN_PROVIDER_UNAVAILABLE: 'Chain provider unavailable',
  INVALID_JSON_RPC_REQUEST: 'Invalid JSON-RPC request',
  CROSS_ORIGIN_APP_URL: 'Refusing to render an app URL outside its sandbox origin',
} as const;
