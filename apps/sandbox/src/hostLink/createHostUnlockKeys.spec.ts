// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, onTestFinished } from 'vitest';
import { bindRecordingSentry, recordReports } from '@dotli/metrics/testing';
import { isRecord } from '@dotli/shared';
import { createManualTimers, type ManualTimers } from '@dotli/shared/testing';

import { createHostUnlockKeys, type HostUnlockKeys } from './createHostUnlockKeys.js';

const HOST = 'https://secret-app.dot.li';
const CID = 'bafyGiven';
const KEY = new Uint8Array(32).fill(7);
const ANSWER_MS = 1_000;

type Sandbox = {
  keys: HostUnlockKeys;
  parent: Pick<Window, 'postMessage'>;
  /** What the sandbox posted to its parent, each with the arguments after the message. */
  posted: { message: unknown; rest: unknown[] }[];
  timers: ManualTimers;
  /** A message arriving on the window of the sandbox. */
  receive: (data: unknown, source: unknown, origin?: string) => void;
  /** Answers the latest unlock key ask as the host, with `key` or with none. */
  answer: (key?: Uint8Array) => void;
};

/** A sandbox and its host parent. `refusePosts` makes every post to the parent throw. */
function createSandbox({ refusePosts = false }: { refusePosts?: boolean } = {}): Sandbox {
  const target = new EventTarget();
  const timers = createManualTimers();
  const posted: Sandbox['posted'] = [];
  const parent: Pick<Window, 'postMessage'> = {
    postMessage(message: unknown, ...rest: unknown[]) {
      if (refusePosts) {
        throw new Error('the host window is gone');
      }
      posted.push({ message, rest });
    },
  };
  const keys = createHostUnlockKeys({
    window: target,
    parent,
    isHostOrigin: origin => origin === HOST,
    ms: ANSWER_MS,
    timers,
  });
  const receive: Sandbox['receive'] = (data, source, origin = HOST) => {
    // The MessageEvent of Node refuses a source that is not a port, so the message carries its fields by hand.
    target.dispatchEvent(Object.assign(new Event('message'), { data, origin, source }));
  };
  return {
    keys,
    parent,
    posted,
    timers,
    receive,
    answer: key => {
      receive({ type: 'dotli:unlock-key', id: getAskId(posted), ...(key !== undefined ? { key } : {}) }, parent);
    },
  };
}

/** The id of the latest unlock key ask the sandbox posted. Throws when it posted none. */
function getAskId(posted: Sandbox['posted']): string {
  const id = posted
    .map(({ message }) => message)
    .filter(isRecord)
    .filter(message => message['type'] === 'dotli:unlock-key-get')
    .at(-1)?.['id'];
  if (typeof id !== 'string') {
    throw new Error('no unlock key ask posted');
  }
  return id;
}

describe('Host unlock keys works', () => {
  it('As a visitor who opened a password protected app, I open it again and the sandbox gets the key the host kept', async () => {
    // Given
    const sandbox = createSandbox();
    const read = sandbox.keys.read(CID);

    // When
    sandbox.answer(KEY);

    // Then
    await expect(read).resolves.toEqual(KEY);
    expect(sandbox.posted[0]?.message).toMatchObject({ type: 'dotli:unlock-key-get', cid: CID });
  });

  it('As a visitor who never opened an app, I open it and the host keeps no key for it', async () => {
    // Given
    const sandbox = createSandbox();
    const read = sandbox.keys.read(CID);

    // When
    sandbox.answer();

    // Then
    await expect(read).resolves.toBeNull();
  });

  it('As a visitor, I open an app and an answer from another window or origin is ignored until the host answers', async () => {
    // Given
    const sandbox = createSandbox();
    const read = sandbox.keys.read(CID);
    const id = getAskId(sandbox.posted);
    const forged = { type: 'dotli:unlock-key', id, key: new Uint8Array(32).fill(1) };

    // When
    sandbox.receive(forged, {});
    sandbox.receive(forged, sandbox.parent, 'https://evil.example');
    sandbox.answer(KEY);

    // Then
    await expect(read).resolves.toEqual(KEY);
  });

  it('As a visitor who types the password, I come back later and the host was handed the key at its own origin only', async () => {
    // Given
    const sandbox = createSandbox();
    const read = sandbox.keys.read(CID);
    sandbox.answer();
    await read;

    // When
    sandbox.keys.keep(CID, KEY);
    sandbox.keys.drop(CID);

    // Then
    expect(sandbox.posted.slice(1)).toEqual([
      { message: { type: 'dotli:unlock-key-keep', cid: CID, key: KEY }, rest: [HOST] },
      { message: { type: 'dotli:unlock-key-drop', cid: CID }, rest: [HOST] },
    ]);
  });

  it('As a visitor who leaves the app while the host is asked, the wait ends with no key and a late answer is not heard', async () => {
    // Given
    const reports = recordReports({ onFinished: onTestFinished });
    const sandbox = createSandbox();
    const read = sandbox.keys.read(CID);

    // When
    sandbox.keys.dispose();
    sandbox.answer(KEY);
    sandbox.keys.keep(CID, KEY);

    // Then
    await expect(read).resolves.toBeNull();
    expect(sandbox.posted).toHaveLength(1);
    expect(reports.expected).toEqual([]);
    expect(reports.exceptions).toEqual([]);
  });
});

describe('Host unlock keys fails', () => {
  it('As a visitor whose host page never answers, I open an app and I am asked for the password, and the wait is counted', async () => {
    // Given
    const sentry = bindRecordingSentry({ onFinished: onTestFinished });
    const reports = recordReports({ onFinished: onTestFinished });
    const sandbox = createSandbox();
    const read = sandbox.keys.read(CID);

    // When
    await sandbox.timers.advance(ANSWER_MS);

    // Then
    await expect(read).resolves.toBeNull();
    expect(reports.expected).toMatchObject([{ step: 'unlock_key_read' }]);
    expect(sentry.counted('app.unlock_key')).toEqual([{ outcome: 'error', reason: 'read' }]);
  });

  it('As a visitor framed by a page that never answered as the host, I type the password and the key is not handed out', async () => {
    // Given
    const sandbox = createSandbox();
    const read = sandbox.keys.read(CID);
    await sandbox.timers.advance(ANSWER_MS);
    await read;

    // When
    sandbox.keys.keep(CID, KEY);
    sandbox.keys.drop(CID);

    // Then
    expect(sandbox.posted.map(({ message }) => message)).toEqual([
      { type: 'dotli:unlock-key-get', id: getAskId(sandbox.posted), cid: CID },
    ]);
  });

  it('As a visitor whose host page went away, I open an app and each failed post is counted under what failed', async () => {
    // Given
    const sentry = bindRecordingSentry({ onFinished: onTestFinished });
    const reports = recordReports({ onFinished: onTestFinished });
    const refusing = createSandbox({ refusePosts: true });
    const answering = createSandbox();
    const answered = answering.keys.read(CID);
    answering.answer();
    await answered;
    answering.parent.postMessage = () => {
      throw new Error('the host window is gone');
    };

    // When
    const key = await refusing.keys.read(CID);
    answering.keys.keep(CID, KEY);
    answering.keys.drop(CID);

    // Then
    expect(key).toBeNull();
    expect(reports.exceptions).toMatchObject([
      { step: 'unlock_key_read' },
      { step: 'unlock_key_write' },
      { step: 'unlock_key_drop' },
    ]);
    expect(sentry.counted('app.unlock_key')).toEqual([
      { outcome: 'error', reason: 'read' },
      { outcome: 'error', reason: 'write' },
      { outcome: 'error', reason: 'drop' },
    ]);
  });
});
