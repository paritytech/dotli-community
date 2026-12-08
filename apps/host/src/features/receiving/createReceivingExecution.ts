// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { createDeferred, withTimeout } from '@dotli/shared';
import type { BrowserReceivingExecution, ReceivingAuthority } from '@parity/truapi-host/browser-receiving';
import { hostArchiveReader } from '../chains/index.js';
import {
  isReceivingOrigin,
  matchesReceivingScope,
  onReceivingScopeChanged,
  receivingClient,
  receivingScope,
  reportReceivingFailure,
  type ReceivingScope,
} from './receiving.js';
import { receivingArchiveArtifact, retainReceivingTarget, signalReceivingTargetReady } from './receivingTarget.js';

export type ReceivingExecution = {
  command: (productId: string, action: number, payload: Uint8Array) => Promise<Uint8Array | undefined>;
  ready: () => void;
  close: () => void;
  matches(authority: ReceivingAuthority): boolean;
};

/** Host verification, never a product frame's claimed CID, account or digest. */
export function createReceivingExecution(
  productId: string,
  archiveCid?: string,
  isCurrentExecution?: () => boolean,
): ReceivingExecution {
  const lifetime = new AbortController();
  const loaded = createDeferred<undefined>();
  const externalOwner = isReceivingOrigin();
  const supported = externalOwner && archiveCid !== undefined && 'locks' in navigator && 'Notification' in window;
  let selected: ReceivingScope | undefined;
  let binding: Promise<BrowserReceivingExecution | undefined> | undefined;
  let execution: BrowserReceivingExecution | undefined;
  let readyAuthority: ReceivingAuthority | undefined;
  const live = (scope: ReceivingScope): boolean =>
    !lifetime.signal.aborted && isCurrentExecution?.() !== false && receivingScope() === scope;

  function assertLive(scope: ReceivingScope): void {
    if (!live(scope)) {
      throw new Error('Background updates are no longer available in this app. Reopen it to try again.');
    }
  }

  async function bind(scope: ReceivingScope, cid: string): Promise<BrowserReceivingExecution | undefined> {
    const artifact = receivingArchiveArtifact(cid);
    if (artifact === undefined) {
      return undefined;
    }
    // The shell's reader verifies the archive. Frame messages can only report readiness.
    await withTimeout({
      work: hostArchiveReader.read(cid),
      ms: 25_000,
      signal: lifetime.signal,
      timeoutError: () => new Error('The app took too long to verify background updates'),
    });
    await scope.synchronized;
    assertLive(scope);
    const client = await receivingClient();
    const authority = await navigator.locks.request(
      'dotli:receiving-authority',
      { signal: lifetime.signal },
      async () => {
        assertLive(scope);
        const previous = await client.getAuthority(productId);
        assertLive(scope);
        const same =
          previous !== undefined &&
          !previous.revoked &&
          matchesReceivingScope(scope, previous) &&
          previous.artifact === artifact;
        const authority: ReceivingAuthority = {
          productId,
          account: scope.account,
          environment: scope.environment,
          genesis: scope.genesis,
          artifact,
          generation: same ? previous.generation : (previous?.generation ?? 0n) + 1n,
          osPermission: Notification.permission === 'granted',
          transportReady: false,
        };
        await client.updateAuthority(authority);
        assertLive(scope);
        const bound = await client.bindExecution(authority);
        if (!live(scope)) {
          bound.close();
          assertLive(scope);
        }
        execution = bound;
        return authority;
      },
    );
    void markReady(scope, authority, cid).catch(reportFailure);
    return execution;
  }

  async function markReady(scope: ReceivingScope, authority: ReceivingAuthority, cid: string): Promise<void> {
    await loaded.promise;
    if (!live(scope) || execution === undefined) {
      return;
    }
    await execution.ready();
    if (!live(scope)) {
      return;
    }
    readyAuthority = authority;
    try {
      retainReceivingTarget(localStorage, authority, cid);
    } catch (error) {
      reportReceivingFailure(error, 'receiving_target');
    }
    signalReceivingTargetReady();
  }

  function reportFailure(error: unknown): void {
    if (!lifetime.signal.aborted) {
      reportReceivingFailure(error, 'receiving_execution');
    }
  }

  function close(): void {
    lifetime.abort();
    loaded.resolve(undefined);
    execution?.close();
    execution = undefined;
  }

  if (supported) {
    const update = (): void => {
      const next = receivingScope();
      if (next === selected || lifetime.signal.aborted) {
        return;
      }
      execution?.close();
      execution = undefined;
      readyAuthority = undefined;
      selected = next;
      binding = next === undefined ? undefined : bind(next, archiveCid);
      if (binding !== undefined) {
        void binding.catch((error: unknown) => {
          if (receivingScope() === next) {
            reportFailure(error);
          }
        });
      }
    };
    const stopWatching = onReceivingScopeChanged(update);
    lifetime.signal.addEventListener('abort', stopWatching, { once: true });
    update();
  }

  return {
    async command(requestProductId, action, payload) {
      if (requestProductId !== productId || lifetime.signal.aborted || isCurrentExecution?.() === false) {
        throw new Error('Background updates are no longer available in this app. Reopen it to try again.');
      }
      if (!externalOwner) {
        return undefined;
      }
      const scope = selected;
      if (scope === undefined) {
        throw new Error('Background updates are not available in this app right now.');
      }
      const bound = await binding;
      assertLive(scope);
      if (bound === undefined) {
        throw new Error('Background updates are not available in this app right now.');
      }
      const result = await bound.command(action, payload);
      assertLive(scope);
      return result;
    },
    ready() {
      loaded.resolve(undefined);
    },
    close,
    matches(expected) {
      const authority = readyAuthority;
      return (
        selected !== undefined &&
        live(selected) &&
        matchesReceivingScope(selected, expected) &&
        authority?.productId === expected.productId &&
        authority.artifact === expected.artifact &&
        authority.generation === expected.generation
      );
    },
  };
}
