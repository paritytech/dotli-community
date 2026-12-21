// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// dotNS clears a name without visiting what it holds. The Registry keeps a version for a name's records and raises it
// on a clear, so a record written under an older version stays in storage and reads as unset. It ends a subname the
// same way: a subname is created under a version its parent keeps for its subnames, and it resolves only while every
// level up to its second-level name still matches.

import type { DotnsContracts } from '@dotli/config';
import type { Api } from './createRawApi.js';
import { addToSlot, computeMappingSlot, computeNamehash, decodeAddress, decodeUint64 } from './storageSlots.js';

/** What the Registry holds of a name that resolves. */
export type LiveRecord = {
  /** The owner the record holds, in lowercase hex. `null` for a second-level name, whose owner holds its token. */
  owner: string | null;
  /** The version a record of the name carries while it is set. */
  recordsVersion: bigint;
};

type Params = {
  api: Api;
  dotns: DotnsContracts;
  /** Full names, each ending in the network's TLD. */
  names: readonly string[];
  /** A block a `withBestBlock` read holds. */
  atHash: string;
};

/** One name on the way from a name up to its second-level name. */
type Level = {
  owner: string | null;
  exists: boolean;
  hasParent: boolean;
  recordsVersion: bigint;
  subnamesVersion: bigint;
  /** The parent's subnames version when this level was created. */
  createdUnder: bigint;
};

/** The record's `exists` flag sits in the byte just above the resolver address of its second word. */
const EXISTS_FLAG_BYTE = 11;

/** Byte offsets of the subnames version and of the version a subname was created under, in a node's versions word. */
const SUBNAMES_VERSION_OFFSET = 8;
const CREATED_UNDER_OFFSET = 16;

/**
 * Reads the Registry record of each name at `atHash`, in the order of `names`, in one storage read. `null` for a name
 * that does not resolve: one with no record, or a subname that was deleted or that a clear above it ended. Rejects
 * with the error of the slot read.
 */
export async function readLiveRecords({ api, dotns, names, atHash }: Params): Promise<(LiveRecord | null)[]> {
  const nodesByName = names.map(toLevelNodes);
  // A name and its subname share a level, so each slot is asked for once.
  const slotKeys = [...new Set(nodesByName.flat().flatMap(node => toLevelSlots(dotns, node)))];
  const words = await api.readSlots(dotns.DOTNS_REGISTRY, slotKeys, { atHash });
  const wordBySlot = new Map(slotKeys.map((slotKey, index) => [slotKey, words[index] ?? null]));
  return nodesByName.map(nodes =>
    toLiveRecord(nodes.map(node => decodeLevel(toLevelSlots(dotns, node).map(slot => wordBySlot.get(slot) ?? null)))),
  );
}

/** The nodes of a name and of every name above it, down to its second-level name. */
function toLevelNodes(name: string): `0x${string}`[] {
  const labels = name.split('.');
  return labels.slice(0, -1).map((_, index) => computeNamehash(labels.slice(index).join('.')));
}

/** The slots that say whether a level resolves: its record's two words, its versions and its parent. */
function toLevelSlots(dotns: DotnsContracts, node: `0x${string}`): `0x${string}`[] {
  const ownerSlot = computeMappingSlot(node, dotns.STORAGE_SLOTS.REGISTRY_RECORDS);
  return [
    ownerSlot,
    addToSlot(ownerSlot, 1),
    computeMappingSlot(node, dotns.STORAGE_SLOTS.REGISTRY_VERSIONS),
    computeMappingSlot(node, dotns.STORAGE_SLOTS.REGISTRY_PARENTS),
  ];
}

function decodeLevel(words: readonly (Uint8Array | null)[]): Level {
  const [ownerWord = null, flagsWord = null, versionsWord = null, parentWord = null] = words;
  return {
    owner: decodeAddress(ownerWord),
    exists: flagsWord?.[EXISTS_FLAG_BYTE] === 1,
    hasParent: parentWord?.some(byte => byte !== 0) === true,
    recordsVersion: decodeUint64(versionsWord),
    subnamesVersion: decodeUint64(versionsWord, SUBNAMES_VERSION_OFFSET),
    createdUnder: decodeUint64(versionsWord, CREATED_UNDER_OFFSET),
  };
}

/** Walks from the name up, as the Registry does before it answers for a name. */
function toLiveRecord(levels: readonly Level[]): LiveRecord | null {
  const [name] = levels;
  if (name === undefined) {
    return null;
  }
  const record = { owner: name.owner, recordsVersion: name.recordsVersion };
  for (const [index, level] of levels.entries()) {
    // A record with no owner of its own is a second-level name, which resolves while its record exists.
    if (level.owner === null) {
      return level.exists ? record : null;
    }
    // A subname from before the Registry kept parents has none, and no clear above reaches it.
    if (!level.hasParent) {
      return record;
    }
    if (levels[index + 1]?.subnamesVersion !== level.createdUnder) {
      return null;
    }
  }
  return null;
}
