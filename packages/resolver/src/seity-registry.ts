// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Seity's slot registry, read from raw contract storage.
//
// The registry (paritytech/seity `registry/lib.rs`) keeps three
// `Mapping<(domain, lookupKey), _>` fields: owners (slot 0, right-aligned
// 20 bytes), digests (slot 1, bytes32) and versions (slot 2, uint64). The
// layout is pinned on both sides by the same storage keys (seity's
// `storage_layout_is_what_raw_readers_compute`, and this package's test). pvm-storage lays
// them out as Solidity nested mappings, so the resolver's slot maths applies
// and no runtime call is needed. Version 0 means never anchored; a zero
// digest means revoked.

import { toHex } from '@dotli/shared';
import type { Api } from './createRawApi.js';
import { computeMappingSlot, readWordAsBigInt } from './storageSlots.js';

/** blake2b-256("seity:domain:v1"): the registry domain every seity slot uses. */
const SEITY_REGISTRY_DOMAIN = '0x5c9584ba6e565351723d57394780b31b4c2156123e1269c4724ae5f01258bb53' as const;

const ZERO_OWNER = `0x${'00'.repeat(20)}` as const;
const ZERO_DIGEST = `0x${'00'.repeat(32)}` as const;

export type SeitySlot = {
  /** Right-aligned in its word, like an `address` (pinned by seity's registry layout test). */
  readonly owner: `0x${string}`;
  readonly cidDigest: `0x${string}`;
  readonly version: bigint;
};

type Params = {
  api: Pick<Api, 'withBestBlock' | 'resolveTrieId' | 'readSlots'>;
  registry: `0x${string}`;
  lookupKey: `0x${string}`;
  domain?: `0x${string}`;
};

export function readSeitySlot({
  api,
  registry,
  lookupKey,
  domain = SEITY_REGISTRY_DOMAIN,
}: Params): Promise<SeitySlot | null> {
  return api.withBestBlock(async atHash => {
    const trieId = await api.resolveTrieId(registry, atHash);
    if (trieId === null) {
      return null;
    }
    const slot = (index: number) => computeMappingSlot(lookupKey, computeMappingSlot(domain, index));
    const [owner, digest, version] = await api.readSlots(registry, [slot(0), slot(1), slot(2)], { atHash, trieId });
    return {
      owner: owner === null || owner === undefined ? ZERO_OWNER : toHex(owner.subarray(12)),
      cidDigest: digest === null || digest === undefined ? ZERO_DIGEST : toHex(digest),
      version: version === null || version === undefined ? 0n : readWordAsBigInt(version),
    };
  });
}
