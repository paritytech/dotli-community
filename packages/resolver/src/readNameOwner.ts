// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// dotNS leaves the zero address as the Registry record's owner of a second-level name and keeps the real owner as the
// holder of the name's token in the Registrar. A subname's record holds its owner itself.

import type { DotnsContracts } from '@dotli/config';
import type { Api } from './createRawApi.js';
import { readLiveRecords } from './readLiveRecords.js';
import { readProtocolAddress } from './readProtocolAddress.js';
import { computeMappingSlot, computeNamehash, decodeAddress } from './storageSlots.js';

type Params = {
  api: Api;
  dotns: DotnsContracts;
  label: string;
};

/**
 * Reads the address that owns a name in dotNS, in lowercase hex: the record's owner for a subname, else the holder of
 * the name's token in the Registrar. Resolves `null` when the name does not resolve, or a contract on the way or the
 * token holder is unset. Rejects with the error of the slot read that failed.
 */
export function readNameOwner({ api, dotns, label }: Params): Promise<string | null> {
  const name = `${label}.${dotns.TLD}`;
  // One block for every slot, so a transfer between two reads cannot mix two states.
  return api.withBestBlock(async atHash => {
    const [record = null] = await readLiveRecords({ api, dotns, names: [name], atHash });
    if (record === null) {
      return null;
    }
    if (record.owner !== null) {
      return record.owner;
    }
    const registrar = await readProtocolAddress({ api, dotns, atHash, contract: 'registrar' });
    if (registrar === null) {
      return null;
    }
    // The token id is the node read as a uint256, which keys the mapping with the same 32 bytes.
    const holderSlot = computeMappingSlot(computeNamehash(name), dotns.STORAGE_SLOTS.REGISTRAR_OWNERS);
    return decodeAddress(await api.readSlot(registrar, holderSlot, { atHash }));
  });
}
