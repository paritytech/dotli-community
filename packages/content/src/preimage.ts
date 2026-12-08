// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Reads a Bulletin CID as a preimage key without accepting archive or foreign multihash codecs.

import { toHex } from '@dotli/shared';
import { CID } from 'multiformats/cid';
import { BLAKE2B_256, RAW } from './codecs.js';

/**
 * The Blake2b-256 preimage key a raw Bulletin CID names.
 */
export function cidToPreimageKey(cid: string): `0x${string}` {
  const parsed = CID.parse(cid);
  if (
    parsed.version !== 1 ||
    parsed.code !== RAW ||
    parsed.multihash.code !== BLAKE2B_256 ||
    parsed.multihash.digest.length !== 32
  ) {
    throw new Error(`${cid} is not a raw Blake2b-256 CIDv1`);
  }
  return toHex(parsed.multihash.digest);
}
