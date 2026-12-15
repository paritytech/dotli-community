// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { getActiveServicesConfig } from '@dotli/config';
import { readAppLabels } from './readAppLabels.js';
import { computeMappingSlot, computeNamehash } from './storageSlots.js';
import {
  createStorageApi,
  toInlineBytesWord,
  toRegistryWords,
  toVersionWord,
  type RegistryName,
} from './testing/createStorageApi.js';

/** What one name holds: its Registry record, and a contenthash with the version it was written under. */
type HeldName = { registry: RegistryName; contenthash?: Uint8Array; writtenUnder?: number };

const dotns = getActiveServicesConfig().dotns;
const OWNER = '0xa7a4507c2b40d34303a7b284adcabbe41162b060';
const REGISTERED: RegistryName = { exists: true };
const SUBNAME: RegistryName = { owner: OWNER, hasParent: true };

describe('readAppLabels', () => {
  it('As the name list, I read three labels and see the ones whose app subname or own name has a contenthash', async () => {
    // Given app.alpha with an inline contenthash, beta with one on its own name only, and gamma with none
    const { api } = createFakeApi({
      alpha: { registry: REGISTERED },
      'app.alpha': { registry: SUBNAME, contenthash: toInlineBytesWord(4) },
      beta: { registry: REGISTERED, contenthash: toInlineBytesWord(4) },
      gamma: { registry: REGISTERED },
    });

    // When the labels are read
    const appLabels = await readAppLabels({ api, dotns, labels: ['alpha', 'beta', 'gamma'] });

    // Then alpha and beta have an app
    expect(appLabels).toEqual(new Set(['alpha', 'beta']));
  });

  it('As the name list, I read a label whose contenthash is stored as long bytes and count it as an app without reading its data slots', async () => {
    // Given app.alpha with a contenthash longer than one word
    const { api, reads } = createFakeApi({
      alpha: { registry: REGISTERED },
      'app.alpha': { registry: SUBNAME, contenthash: longBytesWord(40) },
    });

    // When the label is read
    const appLabels = await readAppLabels({ api, dotns, labels: ['alpha'] });

    // Then alpha has an app, and the ContentResolver was asked only for each base slot and its version
    expect(appLabels).toEqual(new Set(['alpha']));
    expect(reads.filter(({ contractAddress }) => contractAddress === dotns.DOTNS_CONTENT_RESOLVER)).toMatchObject([
      { slotKeys: ['app.alpha', 'alpha'].flatMap(name => [contenthashSlot(name), versionSlot(name)]) },
    ]);
  });

  it.each<[string, Record<string, HeldName>]>([
    [
      'whose contenthash was cleared with its records',
      { alpha: { registry: { exists: true, recordsVersion: 1 }, contenthash: toInlineBytesWord(4) } },
    ],
    ['that was revoked', { alpha: { registry: {}, contenthash: toInlineBytesWord(4) } }],
    [
      'whose app subname its parent cleared',
      {
        alpha: { registry: { exists: true, subnamesVersion: 1 } },
        'app.alpha': { registry: SUBNAME, contenthash: toInlineBytesWord(4) },
      },
    ],
  ])('As the name list, I read a label %s and count no app', async (_case, held) => {
    // Given a contenthash still stored for a name that no longer holds it
    const { api } = createFakeApi(held);

    // When the label is read
    const appLabels = await readAppLabels({ api, dotns, labels: ['alpha'] });

    // Then the label has no app
    expect(appLabels).toEqual(new Set());
  });

  it("As the name list, I read three labels and read every label's slots in one batch a contract", async () => {
    // Given three labels with no app
    const { api, reads } = createFakeApi({});

    // When the labels are read
    await readAppLabels({ api, dotns, labels: ['alpha', 'beta', 'gamma'] });

    // Then one batch read the Registry and one the ContentResolver
    expect(reads.map(({ contractAddress }) => contractAddress).sort()).toEqual(
      [dotns.DOTNS_CONTENT_RESOLVER, dotns.DOTNS_REGISTRY].sort(),
    );
  });
});

/** The ContentResolver slot that holds the contenthash of `<name>.<tld>`. */
function contenthashSlot(name: string): `0x${string}` {
  return computeMappingSlot(computeNamehash(`${name}.${dotns.TLD}`), dotns.STORAGE_SLOTS.CONTENTHASH);
}

/** The ContentResolver slot that holds the version the contenthash of `<name>.<tld>` was written under. */
function versionSlot(name: string): `0x${string}` {
  return computeMappingSlot(computeNamehash(`${name}.${dotns.TLD}`), dotns.STORAGE_SLOTS.CONTENTHASH_VERSIONS);
}

/** The base word of a `bytes` value longer than 31 bytes: `length * 2 + 1`. */
function longBytesWord(length: number): Uint8Array {
  const word = new Uint8Array(32);
  word[31] = length * 2 + 1;
  return word;
}

/** An `Api` over a Registry and a ContentResolver that hold `held`, by name without the TLD. */
function createFakeApi(held: Record<string, HeldName>) {
  const registry: Record<string, Uint8Array> = {};
  const contentResolver: Record<string, Uint8Array> = {};
  for (const [name, { registry: registryName, contenthash, writtenUnder }] of Object.entries(held)) {
    Object.assign(registry, toRegistryWords(dotns, `${name}.${dotns.TLD}`, registryName));
    if (contenthash !== undefined) {
      contentResolver[contenthashSlot(name)] = contenthash;
      contentResolver[versionSlot(name)] = toVersionWord(writtenUnder ?? 0);
    }
  }
  return createStorageApi({ [dotns.DOTNS_REGISTRY]: registry, [dotns.DOTNS_CONTENT_RESOLVER]: contentResolver });
}
