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
  return api.withBestBlock(async atHash => {
    const values = await api.readSlots(
      dotns.DOTNS_CONTENT_RESOLVER,
      names.map(({ valueSlotKey }) => valueSlotKey),
      { atHash },
    );
    // Most names hold no contenthash, so only the few that do are checked against the Registry.
    const stored = names.filter(({ valueSlotKey }, index) => {
      const word = values[index] ?? null;
      return word !== null && decodeBytesSlot(word, valueSlotKey) !== null;
    });
    if (stored.length === 0) {
      return new Set<string>();
    }
    // Both reads settle before either result is used, so the pin outlives them.
    const [records, versions] = await Promise.allSettled([
      readLiveRecords({ api, dotns, names: stored.map(({ name }) => name), atHash }),
      api.readSlots(
        dotns.DOTNS_CONTENT_RESOLVER,
        stored.map(({ versionSlotKey }) => versionSlotKey),
        { atHash },
      ),
    ]);
    if (records.status === 'rejected') {
      throw records.reason;
    }
    if (versions.status === 'rejected') {
      throw versions.reason;
    }
    const appLabels = new Set<string>();
    for (const [index, { label }] of stored.entries()) {
      // A name that does not resolve has no version, so nothing matches it.
      if (records.value[index]?.recordsVersion === decodeUint64(versions.value[index] ?? null)) {
        appLabels.add(label);
      }
    }
    return appLabels;
  });
}
