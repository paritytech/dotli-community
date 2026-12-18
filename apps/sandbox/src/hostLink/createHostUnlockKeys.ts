// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The key of opened encrypted content, kept by the host page, since the sandbox origin does not keep storage in every
// browser. The key, never the password.

import { parseHostToSandboxMessage, postToHost, type SandboxToHostMessage } from '@dotli/sandbox-wire';
import { createReporter, defineCount } from '@dotli/metrics';
import { createPendingReplies, createRandomId, realTimers, toError, withTimeout, type Timers } from '@dotli/shared';

const report = createReporter({ flow: 'content' });

/**
 * Count. A failure to read, keep or drop the remembered key of encrypted content: one `error` each, with which of the
 * three as the `reason`.
 */
const unlockKeyMetric = defineCount<'error'>('app.unlock_key');

type Params = {
  /** The own window of the sandbox, where the answers of the host arrive. */
  window: Pick<Window, 'addEventListener' | 'removeEventListener'>;
  /** The host page that framed this sandbox. */
  parent: Pick<Window, 'postMessage'>;
  /** Whether a message from `origin` may come from the host. */
  isHostOrigin: (origin: string) => boolean;
  /** How long the host has to answer a read. */
  ms: number;
  /** The timers the wait for an answer runs on. */
  timers?: Timers;
};

export type HostUnlockKeys = ReturnType<typeof createHostUnlockKeys>;

/** The store on the host page of the key that opened the encrypted content of this sandbox. */
export function createHostUnlockKeys({ window: sandboxWindow, parent, isHostOrigin, ms, timers = realTimers }: Params) {
  const replies = createPendingReplies<string, Uint8Array | null>();
  // The origin that answered as the host, the only one a key is posted to, since any page can frame the sandbox.
  let hostOrigin: string | null = null;

  sandboxWindow.addEventListener('message', onMessage);

  return {
    /** The key the host keeps for `cid`, or `null` when it keeps none, does not answer in time, or cannot be asked. */
    read,
    /** Hands the host `key` as the one that opens `cid`. Nothing is sent before the host answered a read. */
    keep,
    /** Asks the host to forget the key it keeps for `cid`. Nothing is sent before the host answered a read. */
    drop,
    /**
     * Stops listening on the window of the sandbox and settles every open read with `null`, safe to call more than once.
     */
    dispose,
  };

  function dispose(): void {
    sandboxWindow.removeEventListener('message', onMessage);
    for (const id of replies.listIds()) {
      replies.resolve(id, null);
    }
  }

  function onMessage(event: MessageEvent<unknown>): void {
    if (event.source !== parent || !isHostOrigin(event.origin)) {
      return;
    }
    const reply = parseHostToSandboxMessage(event.data);
    if (reply?.type !== 'dotli:unlock-key') {
      return;
    }
    hostOrigin = event.origin;
    replies.resolve(reply.id, reply.key ?? null);
  }

  async function read(cid: string): Promise<Uint8Array | null> {
    const id = createRandomId();
    try {
      postToHost(parent, { type: 'dotli:unlock-key-get', id, cid });
    } catch (error) {
      report.defect(error, {
        step: 'unlock_key_read',
        metric: unlockKeyMetric,
        reason: 'read',
        message: '[dot.li sandbox] The sandbox could not ask the host for the unlock key',
      });
      return null;
    }
    try {
      return await withTimeout({
        work: replies.wait(id),
        ms,
        timers,
        timeoutError: () =>
          new UnlockKeyTimeoutError(`The host did not answer the unlock key ask within ${String(ms)}ms`),
      });
    } catch (error) {
      replies.reject(id, toError(error));
      report.expected(error, { step: 'unlock_key_read', metric: unlockKeyMetric, reason: 'read' });
      return null;
    }
  }

  function keep(cid: string, key: Uint8Array): void {
    postToKnownHost('write', { type: 'dotli:unlock-key-keep', cid, key });
  }

  function drop(cid: string): void {
    postToKnownHost('drop', { type: 'dotli:unlock-key-drop', cid });
  }

  function postToKnownHost(operation: 'write' | 'drop', message: SandboxToHostMessage): void {
    if (hostOrigin === null) {
      return;
    }
    try {
      parent.postMessage(message, hostOrigin);
    } catch (error) {
      report.defect(error, {
        step: `unlock_key_${operation}`,
        metric: unlockKeyMetric,
        reason: operation,
        message: `[dot.li sandbox] The sandbox could not post the unlock key ${operation} to the host`,
      });
    }
  }
}

/** Names a read the host never answered, so Sentry groups it apart from a post that failed. */
class UnlockKeyTimeoutError extends Error {
  override name = 'UnlockKeyTimeoutError';
}
