// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { DotnsContracts } from '@dotli/config';
import { fromHex } from '@dotli/shared';
import type { Api } from '../createRawApi.js';
import { addToSlot, computeMappingSlot, computeNamehash } from '../storageSlots.js';
import { BLOCK_HASH } from './constants.js';

/** The words each contract holds, by slot key. */
export type Storage = Record<string, Record<string, Uint8Array>>;

/** One storage read a test saw: the contract, the slots asked for and the block. */
export type StorageRead = { contractAddress: string; slotKeys: readonly `0x${string}`[]; atHash: string };

/** What the Registry holds of one name. Every field left out reads as unset. */
export type RegistryName = {
  /** The owner a subname's record holds. A second-level name holds none. */
  owner?: string;
  /** Whether the record exists, as a registered second-level name's does. */
  exists?: boolean;
  /** Whether the Registry kept the name's parent. */
  hasParent?: boolean;
  recordsVersion?: number;
  subnamesVersion?: number;
  /** The parent's subnames version when the name was created. */
  createdUnder?: number;
};

/**
 * An `Api` that answers every read from `storage`, or rejects every slot read with `failure`. Its first pin holds
 * `BLOCK_HASH` and each later pin a newer head, so a read that pins twice shows as a read at another block. `reads`
 * collects each storage read in the order it was made.
 */
export function createStorageApi(storage: Storage, failure?: Error): { api: Api; reads: StorageRead[] } {
  const reads: StorageRead[] = [];
  let pins = 0;
  function answer(contractAddress: string, slotKeys: readonly `0x${string}`[], atHash: string) {
    reads.push({ contractAddress, slotKeys, atHash });
    if (failure !== undefined) {
      return Promise.reject(failure);
    }
    return Promise.resolve(slotKeys.map(slotKey => storage[contractAddress]?.[slotKey] ?? null));
  }
  const api: Api = {
    whenReady: () => Promise.resolve(),
    withBestBlock: read => {
      const head = pins === 0 ? BLOCK_HASH : `${BLOCK_HASH}${'0b'.repeat(pins)}`;
      pins += 1;
      return read(head);
    },
    resolveTrieId: contractAddress => Promise.resolve(contractAddress in storage ? new Uint8Array([1]) : null),
    readSlot: async (contractAddress, slotKey, { atHash }) => {
      const [word = null] = await answer(contractAddress, [slotKey], atHash);
      return word;
    },
    resolveTrieIds: () => Promise.resolve(new Map()),
    readSlots: (contractAddress, slotKeys, { atHash }) => answer(contractAddress, slotKeys, atHash),
    onStop: () => () => undefined,
    destroy: () => undefined,
  };
  return { api, reads };
}

/** The Registry words of `name`, a full name ending in the network's TLD. */
export function toRegistryWords(dotns: DotnsContracts, name: string, held: RegistryName): Record<string, Uint8Array> {
  const node = computeNamehash(name);
  const ownerSlot = computeMappingSlot(node, dotns.STORAGE_SLOTS.REGISTRY_RECORDS);
  const flags = new Uint8Array(32);
  flags[11] = held.exists === true ? 1 : 0;
  const versions = new Uint8Array(32);
  setUint64(versions, 0, held.recordsVersion ?? 0);
  setUint64(versions, 8, held.subnamesVersion ?? 0);
  setUint64(versions, 16, held.createdUnder ?? 0);
  const parent = new Uint8Array(32).fill(held.hasParent === true ? 1 : 0);
  return {
    [ownerSlot]: toAddressWord(held.owner),
    [addToSlot(ownerSlot, 1)]: flags,
    [computeMappingSlot(node, dotns.STORAGE_SLOTS.REGISTRY_VERSIONS)]: versions,
    [computeMappingSlot(node, dotns.STORAGE_SLOTS.REGISTRY_PARENTS)]: parent,
  };
}

/** The word of a version a record was written under. */
export function toVersionWord(version: number): Uint8Array {
  const word = new Uint8Array(32);
  setUint64(word, 0, version);
  return word;
}

/** A `bytes` value of `length` bytes stored inline: its data, then `length * 2` in the lowest byte. */
export function toInlineBytesWord(length: number): Uint8Array {
  const word = new Uint8Array(32).fill(0xe3, 0, length);
  word[31] = length * 2;
  return word;
}

/** An address right-aligned in a storage word, and an empty word for none. */
function toAddressWord(address: string | undefined): Uint8Array {
  const word = new Uint8Array(32);
  if (address !== undefined) {
    word.set(fromHex(address), 12);
  }
  return word;
}

/** Writes `value` as a `uint64` that ends `offset` bytes above the word's low end, where Solidity packs a field. */
function setUint64(word: Uint8Array, offset: number, value: number): void {
  new DataView(word.buffer).setBigUint64(word.length - offset - 8, BigInt(value));
}
