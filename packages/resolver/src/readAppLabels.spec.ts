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

    // Then alpha has an app, and the ContentResolver was asked only for the base slots and the stored value's version
    expect(appLabels).toEqual(new Set(['alpha']));
    expect(reads.filter(({ contractAddress }) => contractAddress === dotns.DOTNS_CONTENT_RESOLVER)).toMatchObject([
      { slotKeys: [contenthashSlot('app.alpha'), contenthashSlot('alpha')] },
      { slotKeys: [versionSlot('app.alpha')] },
    ]);
  });

  it('As the name list, I read a label whose contenthash was cleared with its records and count no app', async () => {
    // Given a contenthash written under a version its name has since raised
    const { api } = createFakeApi({
      alpha: { registry: { exists: true, recordsVersion: 1 }, contenthash: toInlineBytesWord(4) },
    });

    // When the label is read
    const appLabels = await readAppLabels({ api, dotns, labels: ['alpha'] });

    // Then the label has no app
    expect(appLabels).toEqual(new Set());
  });

  it('As the name list, I read a label whose name no longer resolves and count no app', async () => {
    // Given a contenthash still stored for a name with no Registry record
    const { api } = createFakeApi({ alpha: { registry: {}, contenthash: toInlineBytesWord(4) } });

    // When the label is read
    const appLabels = await readAppLabels({ api, dotns, labels: ['alpha'] });

    // Then the label has no app
    expect(appLabels).toEqual(new Set());
  });

  it('As the name list, I read three labels with no contenthash in one batch and ask the Registry nothing', async () => {
    // Given three registered labels with no app
    const { api, reads } = createFakeApi({
      alpha: { registry: REGISTERED },
      beta: { registry: REGISTERED },
      gamma: { registry: REGISTERED },
    });

    // When the labels are read
    await readAppLabels({ api, dotns, labels: ['alpha', 'beta', 'gamma'] });

    // Then one batch read the six contenthash slots of the ContentResolver, and nothing else was read
    expect(reads).toMatchObject([
      {
        contractAddress: dotns.DOTNS_CONTENT_RESOLVER,
        slotKeys: ['alpha', 'beta', 'gamma'].flatMap(label => [
          contenthashSlot(`app.${label}`),
          contenthashSlot(label),
        ]),
      },
    ]);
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
