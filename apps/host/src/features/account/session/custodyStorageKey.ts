// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { encodeCoreStorageKey, type CoreStorageKey } from '@parity/truapi-host';
import { bytesToHex } from '@parity/truapi/scale';

const DEPLOYED_TAGS = {
  MainPurseCoinage: 13,
  NativeChatDevice: 14,
  NativeChatFileChunk: 15,
  NativeChatProducts: 16,
  ProfileDisclosure: 17,
  ProfileReferencesReceived: 18,
  ProfilePersonalReferencesReceived: 19,
  HostChannelPeers: 22,
} as const;

type DirectCustodyKey = Extract<CoreStorageKey, { tag: keyof typeof DEPLOYED_TAGS }>;
type ChatGrantKey = Extract<CoreStorageKey, { tag: 'PermissionAuthorization' }> & {
  value: { request: { tag: 'ChatAuthority' } };
};

export type CustodyStorageKey = DirectCustodyKey | ChatGrantKey;
export type LegacyProfileKey = Extract<
  CoreStorageKey,
  { tag: 'ProfileDisclosure' | 'ProfileReferencesReceived' | 'ProfilePersonalReferencesReceived' }
>;

export function isLegacyProfileKey(key: CoreStorageKey): key is LegacyProfileKey {
  return (
    key.tag === 'ProfileDisclosure' ||
    key.tag === 'ProfileReferencesReceived' ||
    key.tag === 'ProfilePersonalReferencesReceived'
  );
}

export function isCustodyStorageKey(key: CoreStorageKey): key is CustodyStorageKey {
  return key.tag === 'PermissionAuthorization'
    ? key.value.request.tag === 'ChatAuthority'
    : Object.hasOwn(DEPLOYED_TAGS, key.tag);
}

/** Keeps the deployed address, which is also the ciphertext's associated data. */
export function deployedCustodyKey(key: DirectCustodyKey): string {
  const encoded = encodeCoreStorageKey(key);
  encoded[0] = DEPLOYED_TAGS[key.tag];
  return bytesToHex(encoded).slice(2);
}

/** The Chat permission selector itself contains no wallet or network binding. */
export function custodyStorageKey(key: CustodyStorageKey, walletId: string, peopleGenesis: string): string {
  if (key.tag !== 'PermissionAuthorization') {
    return deployedCustodyKey(key);
  }
  const encoded = encodeCoreStorageKey(key);
  // The deployed ChatAuthority selector is a single discriminant after the product id.
  encoded[encoded.length - 1] = 4;
  return walletId + peopleGenesis.slice(2) + bytesToHex(encoded).slice(2);
}
