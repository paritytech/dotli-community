// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { createDeferred, withTimeout } from '@dotli/shared';
import type { ReceivingAuthority } from '@parity/truapi-host/browser-receiving';
import type { ReceivingScope } from './receiving.js';
import type { VerifiedReceivingTarget } from './receivingTarget.js';

export type ProductOpener = {
  focusCurrent: (authority: ReceivingAuthority) => boolean;
  openVerified: (target: VerifiedReceivingTarget, signal: AbortSignal) => Promise<void>;
};
type Observe = (listener: () => void) => () => void;
type Activation = ProductOpener & {
  currentScope: () => ReceivingScope | undefined;
  watchScope: Observe;
  readTarget: (authority: ReceivingAuthority) => VerifiedReceivingTarget | undefined;
  watchReady: Observe;
  onFailure: (error: unknown) => void;
};

export function createReceivingActivation({
  currentScope,
  watchScope,
  readTarget,
  watchReady,
  focusCurrent,
  openVerified,
  onFailure,
}: Activation): (authority: ReceivingAuthority) => Promise<boolean> {
  return async authority => {
    const attempt = new AbortController();
    const { signal } = attempt;
    let stopWatchingScope: (() => void) | undefined;
    try {
      return await withTimeout({
        work: activate(),
        ms: 20_000,
        signal,
        timeoutError: () => new Error('The app did not become ready for background updates'),
      });
    } catch (error) {
      if (!signal.aborted) {
        onFailure(error);
      }
      return false;
    } finally {
      stopWatchingScope?.();
      attempt.abort();
    }

    async function activate(): Promise<boolean> {
      const scope = currentScope() ?? (await waitForValue(currentScope, watchScope, signal));
      if (
        scope === undefined ||
        currentScope() !== scope ||
        scope.account !== authority.account ||
        scope.environment !== authority.environment ||
        scope.genesis !== authority.genesis
      ) {
        return false;
      }
      stopWatchingScope = watchScope(() => {
        if (currentScope() !== scope) {
          attempt.abort();
        }
      });
      if (focusCurrent(authority)) {
        return true;
      }
      const target = readTarget(authority);
      if (target !== undefined) {
        // Only the stored verified archive can be reopened. The worker's event is not a navigation target.
        await openVerified(target, signal);
      }
      // Even without a stored target, an already-loading copy may still finish.
      return (await waitForValue(() => (focusCurrent(authority) ? true : undefined), watchReady, signal)) === true;
    }
  };
}

function waitForValue<T>(read: () => T | undefined, watch: Observe, signal: AbortSignal): Promise<T | undefined> {
  const value = signal.aborted ? undefined : read();
  if (signal.aborted || value !== undefined) {
    return Promise.resolve(value);
  }
  const { promise, resolve } = createDeferred<T | undefined>();
  const stop = watch(() => {
    const value = read();
    if (value !== undefined) {
      finish(value);
    }
  });
  signal.addEventListener('abort', cancel, { once: true });
  return promise;

  function cancel(): void {
    finish(undefined);
  }
  function finish(value: T | undefined): void {
    stop();
    signal.removeEventListener('abort', cancel);
    resolve(value);
  }
}
