// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, onTestFinished } from 'vitest';
import { bindRecordingSentry } from '@dotli/metrics/testing';
import type { LightClientDeps } from './createLightClient.js';
import { createLightClientDeps, parseBootnodes } from './createLightClientDeps.js';

describe('createLightClientDeps', () => {
  // No case starts the light client, so none loads the stack.
  function readStack(): Promise<never> {
    return Promise.reject(new Error('no stack in this test'));
  }

  function createSession(entries: Record<string, string>): Pick<Storage, 'getItem'> {
    return { getItem: key => entries[key] ?? null };
  }

  it.each<{
    role: string;
    session: Parameters<typeof createLightClientDeps>[0];
    local: boolean;
    level: LightClientDeps['logLevel'];
  }>([
    { role: 'a developer on localhost', session: null, local: true, level: 'info' },
    { role: 'a visitor in production', session: null, local: false, level: 'off' },
    {
      role: 'a tester who sets debug in my session',
      session: createSession({ 'dotli:truapi-provider-log': 'debug' }),
      local: false,
      level: 'debug',
    },
  ])('As $role, I see the light client log at level $level', ({ session, local, level }) => {
    // When
    const { logLevel } = createLightClientDeps(session, local, readStack);

    // Then
    expect(logLevel).toBe(level);
  });

  it('As a tester, I set a heartbeat interval in my session and it slows the heartbeat, and a bad one is ignored', () => {
    // When
    const slowed = createLightClientDeps(createSession({ 'dotli:smoldot-heartbeat-ms': '3600000' }), false, readStack);
    const bad = createLightClientDeps(createSession({ 'dotli:smoldot-heartbeat-ms': 'soon' }), false, readStack);

    // Then
    expect(slowed.heartbeatMs).toBe(3_600_000);
    expect(bad.heartbeatMs).toBeUndefined();
  });

  it('As a dotli operator on a build with metrics, I see my gauge report the running light client', () => {
    // Given
    const metrics = bindRecordingSentry({ onFinished: onTestFinished });
    const { gauge } = createLightClientDeps(null, false, readStack);

    // When
    gauge?.(1);

    // Then
    expect(metrics.gauges).toEqual([{ name: 'dotli.smoldot.active', value: 1, unit: 'none', attributes: undefined }]);
  });

  it('As a tester, I build with bootnodes as a JSON object of genesis hash to multiaddrs and read them back', () => {
    // When
    const bootnodes = parseBootnodes('{"0xab":["/ip4/1.2.3.4/udp/30333/webrtc-direct"]}');

    // Then
    expect(bootnodes).toEqual({ '0xab': ['/ip4/1.2.3.4/udp/30333/webrtc-direct'] });
  });

  it.each([
    { shape: 'text that is not JSON', raw: 'relay', message: /not JSON: relay/ },
    { shape: 'an array', raw: '["/ip4/1.2.3.4"]', message: /must be an object/ },
    { shape: 'a chain with no address list', raw: '{"0xab":"/ip4/1.2.3.4"}', message: /0xab must be an array/ },
    { shape: 'a chain with a non-string address', raw: '{"0xab":[1]}', message: /0xab must be an array/ },
  ])('As a tester, I build with bootnodes given as $shape and the parse throws naming it', ({ raw, message }) => {
    // When
    const parse = () => parseBootnodes(raw);

    // Then
    expect(parse).toThrow(message);
  });
});
