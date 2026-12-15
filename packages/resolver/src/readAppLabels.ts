// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// A label has an app when a product opens under it: its `app.<label>.<tld>` subname or its `<label>.<tld>` name has a
// contenthash. Only each contenthash's base slot is read: a non-empty one is enough, so the data slots of a long value
// are never read. A contenthash cleared with its name counts as none.

import type { DotnsContracts } from '@dotli/config';
import type { Api } from './createRawApi.js';
import { readLiveRecords } from './readLiveRecords.js';
import { computeMappingSlot, computeNamehash, decodeBytesSlot, decodeUint64 } from './storageSlots.js';

type Params = {
  api: Api;
  dotns: DotnsContracts;
  labels: readonly string[];
};

/**
 * The labels whose `app.<label>.<tld>` or `<label>.<tld>` has a contenthash, read in one block. Rejects with a slot
 * read's error.
 */
export async function readAppLabels({ api, dotns, labels }: Params): Promise<Set<string>> {
  const names = labels.flatMap(label =>
    [`app.${label}.${dotns.TLD}`, `${label}.${dotns.TLD}`].map(name => {
      const node = computeNamehash(name);
      return {
        label,
        name,
        valueSlotKey: computeMappingSlot(node, dotns.STORAGE_SLOTS.CONTENTHASH),
        versionSlotKey: computeMappingSlot(node, dotns.STORAGE_SLOTS.CONTENTHASH_VERSIONS),
      };
    }),
  );
  const [records, words] = await api.withBestBlock(async atHash => {
    // Both reads settle before either result is used, so the pin outlives them.
    const [recordsRead, wordsRead] = await Promise.allSettled([
      readLiveRecords({ api, dotns, names: names.map(({ name }) => name), atHash }),
      api.readSlots(
        dotns.DOTNS_CONTENT_RESOLVER,
        names.flatMap(({ valueSlotKey, versionSlotKey }) => [valueSlotKey, versionSlotKey]),
        { atHash },
      ),
    ]);
    if (recordsRead.status === 'rejected') {
      throw recordsRead.reason;
    }
    if (wordsRead.status === 'rejected') {
      throw wordsRead.reason;
    }
    return [recordsRead.value, wordsRead.value] as const;
  });
  const appLabels = new Set<string>();
  for (const [index, { label, valueSlotKey }] of names.entries()) {
    const record = records[index] ?? null;
    const valueWord = words[index * 2] ?? null;
    const versionWord = words[index * 2 + 1] ?? null;
    if (
      record !== null &&
      valueWord !== null &&
      decodeBytesSlot(valueWord, valueSlotKey) !== null &&
      decodeUint64(versionWord) === record.recordsVersion
    ) {
      appLabels.add(label);
    }
  }
  return appLabels;
}
