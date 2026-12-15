// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { DotnsContracts } from '@dotli/config';
import type { Api } from './createRawApi.js';
import type { PartialStorageReadError } from './partialStorageReadError.js';
import { readLiveRecords } from './readLiveRecords.js';
import { readPinnedBytes } from './readPinnedBytes.js';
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
 * not resolve, or the record was written before the name's records were last cleared. Rejects with
 * `CorruptBytesSlotError` or `PartialStorageReadError` as `readPinnedBytes` does, and otherwise with the error of the
 * slot read that failed.
 */
export function readCurrentBytes({
  api,
  dotns,
  name,
  valueSlotKey,
  versionSlotKey,
  context,
}: Params): Promise<Uint8Array | null> {
  // One block for the value, its version and the name's record, so a clear between two reads cannot pass a stale value.
  return api.withBestBlock(async atHash => {
    const pinned: Api = { ...api, withBestBlock: read => read(atHash) };
    // Every read settles before any result is used, so the pin outlives every read.
    const [records, versionWord, bytes] = await Promise.allSettled([
      readLiveRecords({ api, dotns, names: [name], atHash }),
      api.readSlot(dotns.DOTNS_CONTENT_RESOLVER, versionSlotKey, { atHash }),
      readPinnedBytes({
        api: pinned,
        contractAddress: dotns.DOTNS_CONTENT_RESOLVER,
        baseSlotKey: valueSlotKey,
        context,
      }),
    ]);
    if (records.status === 'rejected') {
      throw records.reason;
    }
    if (versionWord.status === 'rejected') {
      throw versionWord.reason;
    }
    if (bytes.status === 'rejected') {
      throw bytes.reason;
    }
    // A name that does not resolve has no version, so nothing matches it.
    if (records.value[0]?.recordsVersion !== decodeUint64(versionWord.value)) {
      return null;
    }
    return bytes.value;
  });
}
