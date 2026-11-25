// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { CHAIN_ROLES, type ChainRole } from '@dotli/config';
import { NETWORK_NAME_TO_SERVICES_CONFIG, type Network } from '@dotli/config/networks';

/**
 * Parses an address file, `# <role>` headings each over its multiaddrs, into the light client's bootnodes, genesis hash
 * to multiaddrs, on the given network.
 *
 * Throws an `Error` naming the line on an unknown heading or an address before any heading, and naming the role on a
 * heading with no addresses, and when the text holds no heading at all.
 */
export function parseBootnodeFile(text: string, network: Network): Record<string, string[]> {
  const addressesByRole = new Map<ChainRole, Set<string>>();
  let current: Set<string> | null = null;
  for (const [index, raw] of text.split('\n').entries()) {
    const line = raw.trim();
    const lineNumber = String(index + 1);
    if (line === '') {
      continue;
    }
    if (line.startsWith('#')) {
      const heading = line.slice(1).trim();
      const role = CHAIN_ROLES.find(r => r === heading);
      if (!role) {
        throw new Error(`Unknown heading '${line}' on line ${lineNumber}, expected one of ${CHAIN_ROLES.join(', ')}`);
      }
      // A role headed twice gathers the addresses of both.
      current = addressesByRole.get(role) ?? new Set();
      addressesByRole.set(role, current);
      continue;
    }
    if (!current) {
      throw new Error(`Address '${line}' on line ${lineNumber} comes before any heading`);
    }
    current.add(line);
  }

  if (addressesByRole.size === 0) {
    throw new Error(`No '# <role>' heading, expected one of ${CHAIN_ROLES.join(', ')}`);
  }
  const services = NETWORK_NAME_TO_SERVICES_CONFIG[network];
  const bootnodes: Record<string, string[]> = {};
  for (const [role, addresses] of addressesByRole) {
    if (addresses.size === 0) {
      throw new Error(`Heading '# ${role}' has no addresses`);
    }
    bootnodes[services[role].genesis] = [...addresses];
  }
  return bootnodes;
}
