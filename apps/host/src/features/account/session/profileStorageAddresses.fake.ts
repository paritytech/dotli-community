// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { asProductId } from '@parity/truapi';
import type { CoreStorageKey } from '@parity/truapi-host';

const scope = {
  rootPublicKey: new Uint8Array(32).fill(7),
  genesisHash: new Uint8Array(32).fill(8),
};
const scopeHex = '07'.repeat(32) + '08'.repeat(32);
const productId = asProductId('echat.paseo');
// SCALE compact length 11, followed by the product id's UTF-8 bytes.
const productIdHex = '2c65636861742e706173656f';

export const profileDisclosureKey = { tag: 'ProfileDisclosure', value: scope } satisfies CoreStorageKey;

export const profileStorageAddresses = [
  {
    key: profileDisclosureKey,
    wireTag: '1a',
    localPrefix: 'dotli:core:profile-disclosure:',
    custodySlot: `11${scopeHex}`,
  },
  {
    key: { tag: 'ProfileReferencesReceived', value: { ...scope, productId } },
    wireTag: '1b',
    localPrefix: 'dotli:core:profile-references-received:',
    custodySlot: `12${scopeHex}${productIdHex}`,
  },
  {
    key: { tag: 'ProfilePersonalReferencesReceived', value: scope },
    wireTag: '1c',
    localPrefix: 'dotli:core:profile-personal-references-received:',
    custodySlot: `13${scopeHex}`,
  },
] satisfies { key: CoreStorageKey; wireTag: string; localPrefix: string; custodySlot: string }[];

// Use the same suffix as ProfileDisclosure to prove their physical namespaces do not overlap.
export const stackRecordKey = { tag: 'StackRecord', value: { stackId: `11${scopeHex}` } } satisfies CoreStorageKey;
