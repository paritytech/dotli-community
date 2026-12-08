// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { createDeferred } from '@dotli/shared';
import type { ReceivingAuthority } from '@parity/truapi-host/browser-receiving';
import { CID } from 'multiformats/cid';
import { create } from 'multiformats/hashes/digest';
import { describe, expect, it, vi } from 'vitest';
import type { ReceivingScope } from './receiving.js';
import { readReceivingTarget, type VerifiedReceivingTarget } from './receivingTarget.js';
import { createReceivingActivation } from './createReceivingActivation.js';

const account = '01'.repeat(32);
const genesis = '02'.repeat(32);
const artifact = '03'.repeat(32);
const archiveCid = CID.createV1(0x55, create(0x12, new Uint8Array(32).fill(3))).toString();
const address = 'inbox.paseo';
const authority: ReceivingAuthority = {
  account,
  environment: 'paseo-next-v2',
  genesis,
  artifact,
  productId: address,
  generation: 1n,
  osPermission: true,
  transportReady: true,
};

function setupActivation() {
  const scopeA: ReceivingScope = {
    account,
    environment: authority.environment,
    genesis,
    synchronized: Promise.resolve(),
  };
  const scopeB: ReceivingScope = { ...scopeA, account: '04'.repeat(32) };
  let scope: ReceivingScope | undefined;
  let readyAuthority: ReceivingAuthority | undefined;
  const authListeners = new Set<() => void>();
  const readyListeners = new Set<() => void>();
  const opened = createDeferred<AbortSignal>();
  const openVerified = vi.fn((_target: VerifiedReceivingTarget, signal: AbortSignal) => {
    opened.resolve(signal);
    return Promise.resolve();
  });
  const activate = createReceivingActivation({
    currentScope: () => scope,
    watchScope(listener) {
      authListeners.add(listener);
      return () => authListeners.delete(listener);
    },
    readTarget: () => ({ productId: address, archiveCid }),
    watchReady(listener) {
      readyListeners.add(listener);
      return () => readyListeners.delete(listener);
    },
    focusCurrent: expected => readyAuthority === expected,
    openVerified,
    onFailure: vi.fn(),
  });
  return {
    activate,
    openVerified,
    opened: opened.promise,
    setScope(next: ReceivingScope) {
      scope = next;
      for (const listener of authListeners) {
        listener();
      }
    },
    setReady(next: ReceivingAuthority) {
      readyAuthority = next;
      for (const listener of readyListeners) {
        listener();
      }
    },
    scopeA,
    scopeB,
  };
}

describe('receiving activation', () => {
  it('As an app user, I open an alert in a new tab and it waits for my verified app', async () => {
    // Given
    const host = setupActivation();
    const finished = vi.fn();

    // When
    const activation = host.activate(authority).then(finished);
    expect(host.openVerified).not.toHaveBeenCalled();
    host.setScope(host.scopeA);
    await host.opened;
    host.setReady({ ...authority, generation: 2n });

    // Then
    expect(finished).not.toHaveBeenCalled();
    expect(host.openVerified).toHaveBeenCalledWith({ productId: address, archiveCid }, expect.any(AbortSignal));
    host.setReady(authority);
    await activation;
    expect(finished).toHaveBeenCalledWith(true);
  });

  it('As an app user, I switch accounts while an alert opens and the old app activation stops', async () => {
    // Given
    const host = setupActivation();
    host.setScope(host.scopeA);
    const activation = host.activate(authority);
    const signal = await host.opened;

    // When
    host.setScope(host.scopeB);
    host.setReady(authority);

    // Then
    expect(signal.aborted).toBe(true);
    await expect(activation).resolves.toBe(false);
    await expect(host.activate(authority)).resolves.toBe(false);
    expect(host.openVerified).toHaveBeenCalledTimes(1);
  });

  it('As an app user, I open an alert and the retained archive is used instead of its URL fields', () => {
    // Given
    const stored = { mode: 'subdomain', label: 'other', url: 'https://example.net/fake', cid: archiveCid };

    // When
    const target = readReceivingTarget({ getItem: () => JSON.stringify(stored) }, authority);

    // Then
    expect(target).toEqual({ productId: address, archiveCid });
  });

  it('As an app user, I open an alert and a different stored archive cannot replace its app', () => {
    // Given
    const otherCid = CID.createV1(0x55, create(0x12, new Uint8Array(32).fill(4))).toString();

    // When
    const result = readReceivingTarget({ getItem: () => JSON.stringify(otherCid) }, authority);

    // Then
    expect(result).toBeUndefined();
  });
});
