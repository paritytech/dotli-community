// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, describe, expect, it, onTestFinished } from 'vitest';
import { BASE_DOMAIN, isSandboxOrigin } from '@dotli/config';
import { bindRecordingSentry, recordReports } from '@dotli/metrics/testing';
import { startSandboxChannel, type SandboxSender, type StartedSandboxChannel } from '@dotli/sandbox-wire';
import { createUnlockKeyStore, type UnlockKeyStore } from '@dotli/storage';
import { createMemoryIdb } from '@dotli/storage/testing';

import { answerUnlockKeyAsks, type UnlockKeyProduct } from './answerUnlockKeyAsks.js';

const LABEL = 'secret-app';
const CID = 'bafyGiven';
const KEY = new Uint8Array(32).fill(7);
const FRAME_ORIGIN = `https://${LABEL}.app.${BASE_DOMAIN}`;

/** A frame that posts to the page and hears its answers. */
type Frame = {
  source: MessageEventSource;
  /** What the page posted to this frame, with the origin it posted to. */
  heard: { message: unknown; targetOrigin: unknown }[];
  /** Resolves with the next answer the page posts to this frame. */
  nextAnswer: () => Promise<unknown>;
};

const hostWindow = new EventTarget();
let channel: StartedSandboxChannel | null = null;
let stop: (() => void) | null = null;

afterEach(() => {
  stop?.();
  channel?.stop();
  stop = null;
  channel = null;
});

/** A frame, whose window throws at each post after it is heard when `refusePosts` is set. */
function createFrame({ refusePosts = false }: { refusePosts?: boolean } = {}): Frame {
  const heard: Frame['heard'] = [];
  let onAnswer: ((message: unknown) => void) | null = null;
  const source = {
    postMessage(message: unknown, options: { targetOrigin?: string }) {
      heard.push({ message, targetOrigin: options.targetOrigin });
      onAnswer?.(message);
      if (refusePosts) {
        throw new Error('the frame window is gone');
      }
    },
  } as unknown as MessageEventSource;
  return {
    source,
    heard,
    nextAnswer: () =>
      new Promise(resolve => {
        onAnswer = resolve;
      }),
  };
}

/**
 * The page answering over `keys` for the frame on screen, `shown`, which shows the product `LABEL` with `CID`. With
 * `anySender`, every sender passes as that frame.
 */
function startPage(keys: UnlockKeyStore, shown: Frame, { anySender = false }: { anySender?: boolean } = {}): void {
  channel = startSandboxChannel({
    target: hostWindow,
    isTrustedOrigin: isSandboxOrigin,
    report: error => {
      throw error;
    },
  });
  const findProduct = (sender: SandboxSender): UnlockKeyProduct | null =>
    anySender || sender.source === shown.source ? { label: LABEL, cid: CID } : null;
  stop = answerUnlockKeyAsks({ channel, keys, findProduct });
}

/** Posts `data` to the page from the window of `from`, or from no window for `null`. */
function post(data: unknown, from: Frame | null): void {
  // The MessageEvent of Node refuses a source that is not a port, so the message carries its fields by hand.
  hostWindow.dispatchEvent(
    Object.assign(new Event('message'), { data, origin: FRAME_ORIGIN, source: from?.source ?? null }),
  );
}

describe('Unlock key answers works', () => {
  it('As a visitor who opened a password protected app, I come back to it and the page hands the app its key', async () => {
    // Given
    const keys = createUnlockKeyStore({ idb: createMemoryIdb() });
    await keys.set({ label: LABEL, cid: CID, key: KEY });
    const frame = createFrame();
    startPage(keys, frame);
    const answered = frame.nextAnswer();

    // When
    post({ type: 'dotli:unlock-key-get', id: 'a', cid: CID }, frame);

    // Then
    await answered;
    expect(frame.heard).toEqual([
      { message: { type: 'dotli:unlock-key', id: 'a', key: KEY }, targetOrigin: FRAME_ORIGIN },
    ]);
  });

  it('As a visitor who types the password of an app, I come back and the page hands the app the key it kept', async () => {
    // Given
    const keys = createUnlockKeyStore({ idb: createMemoryIdb() });
    const frame = createFrame();
    startPage(keys, frame);
    post({ type: 'dotli:unlock-key-keep', cid: CID, key: KEY }, frame);
    const answered = frame.nextAnswer();

    // When
    post({ type: 'dotli:unlock-key-get', id: 'a', cid: CID }, frame);

    // Then
    expect(await answered).toEqual({ type: 'dotli:unlock-key', id: 'a', key: KEY });
  });

  it('As a visitor whose kept key stopped opening an app, I come back and the page hands it no key', async () => {
    // Given
    const keys = createUnlockKeyStore({ idb: createMemoryIdb() });
    await keys.set({ label: LABEL, cid: CID, key: KEY });
    const frame = createFrame();
    startPage(keys, frame);
    post({ type: 'dotli:unlock-key-drop', cid: CID }, frame);
    const answered = frame.nextAnswer();

    // When
    post({ type: 'dotli:unlock-key-get', id: 'a', cid: CID }, frame);

    // Then
    expect(await answered).toEqual({ type: 'dotli:unlock-key', id: 'a' });
  });
});

describe('Unlock key answers fails', () => {
  it('As a visitor, I open an app that asks for the key of other content and the page answers it with no key', async () => {
    // Given
    const keys = createUnlockKeyStore({ idb: createMemoryIdb() });
    await keys.set({ label: LABEL, cid: 'bafyOther', key: KEY });
    const frame = createFrame();
    startPage(keys, frame);
    const answered = frame.nextAnswer();

    // When
    post({ type: 'dotli:unlock-key-get', id: 'a', cid: 'bafyOther' }, frame);

    // Then
    expect(await answered).toEqual({ type: 'dotli:unlock-key', id: 'a' });
  });

  it('As a visitor, I open an app and a frame that is not on screen gets no key and keeps or forgets none', async () => {
    // Given
    const keys = createUnlockKeyStore({ idb: createMemoryIdb() });
    await keys.set({ label: LABEL, cid: CID, key: KEY });
    const shown = createFrame();
    const stranger = createFrame();
    startPage(keys, shown);

    // When
    const answered = shown.nextAnswer();
    post({ type: 'dotli:unlock-key-get', id: 'b', cid: CID }, stranger);
    post({ type: 'dotli:unlock-key-keep', cid: CID, key: new Uint8Array(32).fill(1) }, stranger);
    post({ type: 'dotli:unlock-key-drop', cid: CID }, stranger);
    post({ type: 'dotli:unlock-key-get', id: 'a', cid: CID }, shown);
    await answered;

    // Then
    expect(stranger.heard).toEqual([]);
    expect(await keys.get(LABEL, CID)).toEqual(KEY);
  });

  it('As a visitor, I open an app that keeps a key for other content and the page keeps none', async () => {
    // Given
    const keys = createUnlockKeyStore({ idb: createMemoryIdb() });
    await keys.set({ label: LABEL, cid: CID, key: KEY });
    const frame = createFrame();
    startPage(keys, frame);

    // When
    post({ type: 'dotli:unlock-key-keep', cid: 'bafyOther', key: new Uint8Array(32).fill(1) }, frame);
    post({ type: 'dotli:unlock-key-drop', cid: 'bafyOther' }, frame);

    // Then
    expect(await keys.get(LABEL, CID)).toEqual(KEY);
    expect(await keys.get(LABEL, 'bafyOther')).toBeNull();
  });

  it('As a visitor whose app frame went away, I come back and the page that cannot answer it reports the failed post', async () => {
    // Given
    const sentry = bindRecordingSentry({ onFinished: onTestFinished });
    const reports = recordReports({ onFinished: onTestFinished });
    const keys = createUnlockKeyStore({ idb: createMemoryIdb() });
    const frame = createFrame({ refusePosts: true });
    startPage(keys, frame);
    const answered = frame.nextAnswer();

    // When
    post({ type: 'dotli:unlock-key-get', id: 'a', cid: CID }, frame);
    await answered;

    // Then
    expect(reports.exceptions).toMatchObject([{ step: 'unlock_key_answer' }]);
    expect(sentry.counted('product.unlock_key_answer')).toHaveLength(1);
  });

  it('As a visitor, I open an app and an ask from no window gets no answer and reports nothing', async () => {
    // Given
    const reports = recordReports({ onFinished: onTestFinished });
    const keys = createUnlockKeyStore({ idb: createMemoryIdb() });
    await keys.set({ label: LABEL, cid: CID, key: KEY });
    const frame = createFrame();
    startPage(keys, frame, { anySender: true });
    const answered = frame.nextAnswer();

    // When
    post({ type: 'dotli:unlock-key-get', id: 'gone', cid: CID }, null);
    post({ type: 'dotli:unlock-key-get', id: 'a', cid: CID }, frame);
    await answered;

    // Then
    expect(frame.heard).toEqual([
      { message: { type: 'dotli:unlock-key', id: 'a', key: KEY }, targetOrigin: FRAME_ORIGIN },
    ]);
    expect(reports.exceptions).toEqual([]);
  });
});
