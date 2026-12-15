// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { DotnsContracts } from '@dotli/config';
import { fromHex } from '@dotli/shared';
import type { Api } from '../createRawApi.js';
import { addToSlot, computeMappingSlot, computeNamehash } from '../storageSlots.js';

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

export const BLOCK_HASH = '0x0b';

/**
 * An `Api` that answers every read from `storage` at `BLOCK_HASH`, or rejects every slot read with `failure`. `reads`
 * collects each storage read in the order it was made.
 */
export function createStorageApi(storage: Storage, failure?: Error): { api: Api; reads: StorageRead[] } {
  const reads: StorageRead[] = [];
  function answer(contractAddress: string, slotKeys: readonly `0x${string}`[], atHash: string) {
    reads.push({ contractAddress, slotKeys, atHash });
    if (failure !== undefined) {
      return Promise.reject(failure);
    }
    return Promise.resolve(slotKeys.map(slotKey => storage[contractAddress]?.[slotKey] ?? null));
  }
  const api: Api = {
    whenReady: () => Promise.resolve(),
    withBestBlock: read => read(BLOCK_HASH),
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
  versions[31] = held.recordsVersion ?? 0;
  versions[23] = held.subnamesVersion ?? 0;
  versions[15] = held.createdUnder ?? 0;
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
  word[31] = version;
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
