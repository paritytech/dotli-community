// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// `trinity-stack` keeps each network's link and signed descriptor as served. The core reads the link from its build
// config and checks the descriptor against it, so the descriptor is loaded as raw text without reserializing its JSON.

import LINKS from '../.trinity/stacks.json' with { type: 'json' };
import type { Network } from './networkNames.js';

/** A network's signed Trinity stack, which the TrUAPI core takes every chain and the TLD from. */
export type BundledStack = {
  /** The link used by the browser stack reader and light client. */
  pointer: string;
  /** Trinity build config bytes, with the same link and the build's policy on reserved values. */
  config: Uint8Array;
  /** The signed descriptor's bytes as served. */
  descriptor: Uint8Array;
};

// Typed by the network table, so a network without a stack fails the typecheck.
const POINTERS: Record<Network, string> = LINKS;

// One chunk per network, so a page loads only the descriptor it runs.
const LOAD_DESCRIPTORS: Record<Network, () => Promise<{ default: string }>> = {
  'paseo-next-v2': () => import('../.trinity/paseo-next-v2.json?raw'),
  previewnet: () => import('../.trinity/previewnet.json?raw'),
  'pcf-devnet': () => import('../.trinity/pcf-devnet.json?raw'),
};

const UTF8 = new TextEncoder();

/** Resolves with `network`'s bundled stack. Rejects when its chunk fails to load. */
export async function loadStack(network: Network): Promise<BundledStack> {
  const { default: document } = await LOAD_DESCRIPTORS[network]();
  const pointer = POINTERS[network];
  const config = UTF8.encode(
    JSON.stringify({
      $v: 1,
      name: network,
      link: pointer,
      // Only pcf-devnet registers names under the reserved `dot` TLD.
      reservedValues: { allowed: network === 'pcf-devnet' },
    }),
  );
  return { pointer, config, descriptor: UTF8.encode(document) };
}
