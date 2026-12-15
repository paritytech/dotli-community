// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { DotnsContracts } from '@dotli/config';
import type { Api } from './createRawApi.js';
import type { PartialStorageReadError } from './partialStorageReadError.js';
import { readLiveRecords } from './readLiveRecords.js';
import { readBytesData } from './readPinnedBytes.js';
import { decodeUint64 } from './storageSlots.js';

type Params = {
  api: Api;
  dotns: DotnsContracts;
  /** The full name the record is of, ending in the network's TLD. */
  name: string;
  /** ContentResolver slot of the record's value. */
  valueSlotKey: `0x${string}`;
  /** ContentResolver slot of the version the value was written under. */
  versionSlotKey: `0x${string}`;
  /** What the error names when a data slot is missing or the stored length is corrupt. */
  context: PartialStorageReadError['context'];
};

/**
 * Reads a `bytes` record a name holds in the ContentResolver. Resolves `null` when the record is unset, the name does
 * not resolve, or the record was written before the name's records were last cleared, and then reads none of the
 * record's data slots. Rejects with `CorruptBytesSlotError` when the stored length needs more data slots than an array
 * can hold, with `PartialStorageReadError` when a data slot is missing, and otherwise with the error of the slot read
 * that failed.
 */
export function readCurrentBytes({
  api,
  dotns,
  name,
  valueSlotKey,
  versionSlotKey,
  context,
}: Params): Promise<Uint8Array | null> {
  const contractAddress = dotns.DOTNS_CONTENT_RESOLVER;
  // One block for the value, its version and the name's record, so a clear between two reads cannot pass a stale value.
  return api.withBestBlock(async atHash => {
    // Both reads settle before either result is used, so the pin outlives them.
    const [records, stored] = await Promise.allSettled([
      readLiveRecords({ api, dotns, names: [name], atHash }),
      readBaseWords(atHash),
    ]);
    if (records.status === 'rejected') {
      throw records.reason;
    }
    if (stored.status === 'rejected') {
      throw stored.reason;
    }
    // A name that does not resolve has no version, so nothing matches it.
    if (stored.value === null || records.value[0]?.recordsVersion !== decodeUint64(stored.value.versionWord)) {
      return null;
    }
    const { baseData, trieId } = stored.value;
    return readBytesData({ api, contractAddress, baseSlotKey: valueSlotKey, context, baseData, atHash, trieId });
  });

  /** The record's version and base word at `atHash`, with the contract's `trie_id`. `null` when no contract exists. */
  async function readBaseWords(atHash: string) {
    const trieId = await api.resolveTrieId(contractAddress, atHash);
    if (trieId === null) {
      return null;
    }
    const slotKeys = [versionSlotKey, valueSlotKey];
    const [versionWord = null, baseData = null] = await api.readSlots(contractAddress, slotKeys, { atHash, trieId });
    return { versionWord, baseData, trieId };
  }
}
