// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { loadStack } from './loadStack.js';
import { NETWORK_NAMES } from './networkNames.js';

describe('loadStack', () => {
  it.each(NETWORK_NAMES)('provides the signed stack and build config for %s', async network => {
    const { pointer, config, descriptor } = await loadStack(network);

    expect(pointer).toMatch(/^polkadotapp:\/\/stack\?key=0x[0-9a-f]{64}&url=/);
    expect(descriptor.byteLength).toBeGreaterThan(0);
    expect(JSON.parse(new TextDecoder().decode(config))).toEqual({
      $v: 1,
      name: network,
      link: pointer,
      reservedValues: { allowed: network === 'pcf-devnet' },
    });
  });
});
