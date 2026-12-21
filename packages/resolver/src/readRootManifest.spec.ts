// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { recordLog } from '@dotli/shared/testing';
import { describe, expect, it, onTestFinished } from 'vitest';
import type { DotnsContracts } from '@dotli/config';
import type { Api } from './createRawApi.js';
import { readRootManifest } from './readRootManifest.js';
import { addToSlot, computeNamehash, computeNestedStringMappingSlot, decodeBytesSlot } from './storageSlots.js';
import { createStorageApi, toRegistryWords, toVersionWord } from './testing/createStorageApi.js';

// A manifest read takes only the TLD, the two contracts and the slots below, so the cast skips the rest.
const DOTNS = {
  TLD: 'dot',
  DOTNS_REGISTRY: '0x2222222222222222222222222222222222222222',
  DOTNS_CONTENT_RESOLVER: '0x1111111111111111111111111111111111111111',
  STORAGE_SLOTS: { REGISTRY_RECORDS: 0, REGISTRY_VERSIONS: 2, REGISTRY_PARENTS: 3, TEXT_RECORDS: 3, TEXT_VERSIONS: 55 },
} as unknown as DotnsContracts;

const DOTNS_WITHOUT_TEXT_RECORDS: DotnsContracts = {
  ...DOTNS,
  STORAGE_SLOTS: {
    REGISTRY_RECORDS: 0,
    CONTENTHASH: 0,
    REGISTRY_VERSIONS: 2,
    REGISTRY_PARENTS: 3,
    CONTENTHASH_VERSIONS: 54,
    TEXT_VERSIONS: 55,
    REGISTRY_PROTOCOL_REGISTRY: 1,
    PROTOCOL_REGISTRY_ADDRESSES: 0,
    REGISTRAR_OWNERS: `0x${'00'.repeat(32)}`,
    STORE_FACTORY_LABEL_STORES: 5,
    LABEL_STORE_LABELS: 2,
    LABEL_STORE_LABEL_LIST: 3,
    REVERSE_RESOLVER_NAMES: 0,
  },
};

const ROOT = JSON.stringify({ $v: 1, displayName: 'DOOM', description: 'Doom', icon: { cid: 'bafk', format: 'png' } });
const NAME = 'doom.dot';
const node = computeNamehash(NAME);
const textSlot = computeNestedStringMappingSlot({ outerKey: node, innerKey: 'manifest', outerSlot: 3 });
const textVersionSlot = computeNestedStringMappingSlot({ outerKey: node, innerKey: 'manifest', outerSlot: 55 });

/**
 * A registered name whose text record holds `text`, written under `writtenUnder` while the name's records carry
 * `recordsVersion`, or storage whose every read fails with `failure`.
 */
function createRecordApi(
  text: string,
  {
    writtenUnder = 0,
    recordsVersion = 0,
    failure,
  }: { writtenUnder?: number; recordsVersion?: number; failure?: Error } = {},
): Api {
  const bytes = new TextEncoder().encode(text);
  // A Solidity `bytes` value of 32 bytes or more keeps `length * 2 + 1` in its own slot, and its data from the hash of it.
  const header = new Uint8Array(32);
  let word = BigInt(bytes.length) * 2n + 1n;
  for (let index = 31; index >= 0; index--) {
    header[index] = Number(word & 0xffn);
    word >>= 8n;
  }
  const stored = decodeBytesSlot(header, textSlot);
  const dataSlot = stored !== null && !stored.inline ? stored.dataSlot : textSlot;
  const chunks = Object.fromEntries(
    Array.from({ length: Math.ceil(bytes.length / 32) }, (_, chunk) => [
      addToSlot(dataSlot, chunk),
      Uint8Array.from({ length: 32 }, (_, offset) => bytes[chunk * 32 + offset] ?? 0),
    ]),
  );
  return createStorageApi(
    {
      [DOTNS.DOTNS_REGISTRY]: toRegistryWords(DOTNS, NAME, { exists: true, recordsVersion }),
      [DOTNS.DOTNS_CONTENT_RESOLVER]: {
        [textSlot]: header,
        [textVersionSlot]: toVersionWord(writtenUnder),
        ...chunks,
      },
    },
    failure,
  ).api;
}

/** A contract that records the name of every `Api` method a read calls, and holds nothing. */
function createRecordingApi(): { api: Api; calls: string[] } {
  const calls: string[] = [];
  const api: Api = {
    whenReady: () => {
      calls.push('whenReady');
      return Promise.resolve();
    },
    withBestBlock: read => {
      calls.push('withBestBlock');
      return read('0xbest');
    },
    resolveTrieId: () => {
      calls.push('resolveTrieId');
      return Promise.resolve(null);
    },
    readSlot: () => {
      calls.push('readSlot');
      return Promise.resolve(null);
    },
    resolveTrieIds: () => Promise.resolve(new Map()),
    readSlots: (_contract, keys) => Promise.resolve(keys.map(() => null)),
    onStop: () => {
      calls.push('onStop');
      return () => undefined;
    },
    destroy: () => {
      calls.push('destroy');
    },
  };
  return { api, calls };
}

describe('readRootManifest', () => {
  it('As a dotli maintainer, I read a manifest and the log gets a breadcrumb but never the record text', async () => {
    // Given
    const lines = recordLog({ onFinished: onTestFinished });

    // When
    const result = await readRootManifest({ api: createRecordApi(ROOT), dotns: DOTNS, label: 'doom' });

    // Then
    expect(result).toMatchObject({ kind: 'ok', value: { displayName: 'DOOM' } });
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      const logged = JSON.stringify([line.message, line.attrs, line.args]);
      expect(logged).not.toContain('DOOM');
      expect(logged).not.toContain('bafk');
    }
  });

  it('As a visitor of a name whose records were cleared, I read no manifest though its text is still stored', async () => {
    // Given a manifest written before the name's records were cleared
    const api = createRecordApi(ROOT, { writtenUnder: 0, recordsVersion: 1 });

    // When
    const result = await readRootManifest({ api, dotns: DOTNS, label: 'doom' });

    // Then
    expect(result.kind).toBe('empty');
  });

  it('As a dotli maintainer, I read a manifest whose storage fails and the read rejects with the storage error', async () => {
    // Given
    const failure = new Error('storage read failed');

    // When
    const result = readRootManifest({ api: createRecordApi(ROOT, { failure }), dotns: DOTNS, label: 'doom' });

    // Then
    await expect(result).rejects.toBe(failure);
  });

  it('As a dotli user on a network with no text records, I read a manifest and get unsupported without a storage read or a log line', async () => {
    // Given
    const lines = recordLog({ onFinished: onTestFinished });
    const { api, calls } = createRecordingApi();

    // When
    const result = await readRootManifest({ api, dotns: DOTNS_WITHOUT_TEXT_RECORDS, label: 'doom' });

    // Then
    expect(result).toEqual({ kind: 'unsupported', reason: 'TEXT_RECORDS slot not configured' });
    expect(calls).toEqual([]);
    expect(lines).toEqual([]);
  });
});
