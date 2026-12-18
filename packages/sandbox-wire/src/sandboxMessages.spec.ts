// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';

import {
  parseApiViolationMessage,
  parseHostToSandboxMessage,
  parseSandboxToHostMessage,
  type SandboxToHostMessage,
} from './sandboxMessages.js';

// Literal copies of what a deployed sandbox and host post, so a release that changes the wire fails here.
const SANDBOX_SENDS: [string, SandboxToHostMessage][] = [
  ['progress text', { type: 'dotli:loading-status', message: 'Fetching via bitswap...' }],
  ['a loaded content', { type: 'dotli:loading-status', done: true, outcome: 'loaded' }],
  ['a failed load', { type: 'dotli:loading-status', done: true, outcome: 'failed', failedStep: 'content_fetch' }],
  [
    'a failed load for an unsupported browser',
    { type: 'dotli:loading-status', done: true, outcome: 'failed', failedReason: 'unsupported_browser' },
  ],
  ['an early prompt', { type: 'dotli:loading-status', done: true }],
  [
    'a debug event',
    {
      type: 'dotli:debug-event',
      event: { layer: 'sandbox', event: 'document_written', flowId: 'f-1', timestamp: 1, payload: { cid: 'bafy' } },
    },
  ],
  ['a contract request', { type: 'dotli:sandbox-contract-request' }],
  ['a navigate to the landing', { type: 'dotli:sandbox-navigate', to: 'landing' }],
  ['a navigate to reload', { type: 'dotli:sandbox-navigate', to: 'reload' }],
  ['a block request', { type: 'dotli:bitswap-get', id: 'bitswap-1-1', cid: 'bafyX', frame: 'f-1' }],
  ['a teardown abort', { type: 'dotli:bitswap-abort', ids: ['bitswap-1-1'], frame: 'f-1' }],
  ['an unlock key ask', { type: 'dotli:unlock-key-get', id: 'k-1', cid: 'bafyX' }],
  ['an unlock key to keep', { type: 'dotli:unlock-key-keep', cid: 'bafyX', key: new Uint8Array(32).fill(7) }],
  ['an unlock key to forget', { type: 'dotli:unlock-key-drop', cid: 'bafyX' }],
];

describe('sandbox messages', () => {
  it.each(SANDBOX_SENDS)('As the host, I read %s from the sandbox exactly as it was sent', (_name, sent) => {
    // When
    const received = parseSandboxToHostMessage(structuredClone(sent));

    // Then
    expect(received).toEqual(sent);
  });

  it.each([
    ['a non-object', 'dotli:loading-status'],
    ['an unknown type', { type: 'dotli:unknown' }],
    ['a navigate to an unknown place', { type: 'dotli:sandbox-navigate', to: 'home' }],
    ['a block request without a CID', { type: 'dotli:bitswap-get', id: 'r-1', cid: '', frame: 'f-1' }],
    ['a block request without a frame id', { type: 'dotli:bitswap-get', id: 'r-1', cid: 'bafyX' }],
    ['an abort with a non-string id', { type: 'dotli:bitswap-abort', ids: [1], frame: 'f-1' }],
    ['an abort without a frame id', { type: 'dotli:bitswap-abort', ids: ['r-1'] }],
    ['a debug event from another layer', { type: 'dotli:debug-event', event: { layer: 'main' } }],
    ['an unlock key ask without an id', { type: 'dotli:unlock-key-get', cid: 'bafyX' }],
    ['an unlock key ask without a CID', { type: 'dotli:unlock-key-get', id: 'k-1', cid: '' }],
    ['an unlock key to keep without a CID', { type: 'dotli:unlock-key-keep', key: new Uint8Array(32) }],
    ['an unlock key to keep that is not bytes', { type: 'dotli:unlock-key-keep', cid: 'bafyX', key: 'secret' }],
    ['an unlock key to keep of 31 bytes', { type: 'dotli:unlock-key-keep', cid: 'bafyX', key: new Uint8Array(31) }],
    ['an unlock key to keep of 33 bytes', { type: 'dotli:unlock-key-keep', cid: 'bafyX', key: new Uint8Array(33) }],
    ['an unlock key to forget without a CID', { type: 'dotli:unlock-key-drop' }],
  ])('As the host, I drop %s', (_name, data) => {
    // When
    const received = parseSandboxToHostMessage(data);

    // Then
    expect(received).toBeNull();
  });

  it('As the host, I drop the extra fields of a navigate', () => {
    // When
    const received = parseSandboxToHostMessage({ type: 'dotli:sandbox-navigate', to: 'landing', href: 'https://evil' });

    // Then
    expect(received).toEqual({ type: 'dotli:sandbox-navigate', to: 'landing' });
  });

  it('As the host, I keep only the loading status fields with the types I expect', () => {
    // When
    const received = parseSandboxToHostMessage({
      type: 'dotli:loading-status',
      done: 'yes',
      outcome: 'exploded',
      failedStep: 42,
    });

    // Then
    expect(received).toEqual({ type: 'dotli:loading-status' });
  });

  it.each([
    ['a step that is not a token', { outcome: 'failed', failedStep: 'Failed: <script>' }],
    ['a step beside a loaded outcome', { outcome: 'loaded', failedStep: 'content_fetch' }],
    ['a step without an outcome', { failedStep: 'content_fetch' }],
  ])('As the host, I drop %s from a loading status', (_name, fields) => {
    // When
    const received = parseSandboxToHostMessage({ type: 'dotli:loading-status', done: true, ...fields });

    // Then
    expect(received).not.toHaveProperty('failedStep');
  });

  it.each([
    ['a reason I do not know', { outcome: 'failed', failedReason: 'cosmic_rays' }],
    ['a reason that is not a string', { outcome: 'failed', failedReason: 1 }],
    ['a reason beside a loaded outcome', { outcome: 'loaded', failedReason: 'unsupported_browser' }],
  ])('As the host, I drop %s from a loading status', (_name, fields) => {
    // When
    const received = parseSandboxToHostMessage({ type: 'dotli:loading-status', done: true, ...fields });

    // Then
    expect(received).not.toHaveProperty('failedReason');
  });

  it('As the sandbox, I read a block the host fetched with its bytes', () => {
    // Given
    const bytes = new Uint8Array([1, 2]);

    // When
    const received = parseHostToSandboxMessage({ type: 'dotli:bitswap-result', id: 'r-1', ok: true, bytes });

    // Then
    expect(received).toEqual({ type: 'dotli:bitswap-result', id: 'r-1', ok: true, bytes });
  });

  it('As the sandbox, I read a contract reply with every host-written field', () => {
    // Given what the host posts in reply to a contract request.
    const sent = {
      type: 'dotli:sandbox-contract',
      cid: 'bafyX',
      chainBackend: 'smoldot-direct',
      network: 'paseo-next-v2',
      fullReset: '1',
      resolutionId: 'r-1',
      v: '3',
    };

    // When
    const received = parseHostToSandboxMessage(sent);

    // Then
    expect(received).toEqual(sent);
  });

  it('As the sandbox, I drop a contract field that is not a string and read the rest', () => {
    // When the host posts a contract whose version rode as a number.
    const received = parseHostToSandboxMessage({ type: 'dotli:sandbox-contract', cid: 'bafyX', v: 3 });

    // Then the non-string field is dropped, so a later validation sees it as absent.
    expect(received).toEqual({ type: 'dotli:sandbox-contract', cid: 'bafyX' });
  });

  it('As the sandbox, I drop a host message of an unknown type', () => {
    // When
    const received = parseHostToSandboxMessage({ type: 'dotli:unknown' });

    // Then
    expect(received).toBeNull();
  });

  it('As the sandbox, I read a failed fetch with its error class and code', () => {
    // When
    const received = parseHostToSandboxMessage({
      type: 'dotli:bitswap-result',
      id: 'r-1',
      ok: false,
      error: 'provider discovery exhausted',
      errorName: 'BitswapNotFoundError',
      code: -32810,
    });

    // Then
    expect(received).toEqual({
      type: 'dotli:bitswap-result',
      id: 'r-1',
      ok: false,
      error: 'provider discovery exhausted',
      errorName: 'BitswapNotFoundError',
      code: -32810,
    });
  });

  it('As the sandbox, I read a success without bytes as a failure', () => {
    // When
    const received = parseHostToSandboxMessage({ type: 'dotli:bitswap-result', id: 'r-1', ok: true });

    // Then
    expect(received).toEqual({ type: 'dotli:bitswap-result', id: 'r-1', ok: false });
  });

  it('As the sandbox, I drop a result without an id', () => {
    // When
    const received = parseHostToSandboxMessage({ type: 'dotli:bitswap-result', ok: true });

    // Then
    expect(received).toBeNull();
  });

  it('As the sandbox, I read the key the host kept for my content', () => {
    // Given
    const key = new Uint8Array(32).fill(7);

    // When
    const received = parseHostToSandboxMessage({ type: 'dotli:unlock-key', id: 'k-1', key });

    // Then
    expect(received).toEqual({ type: 'dotli:unlock-key', id: 'k-1', key });
  });

  it.each([
    ['no key', undefined],
    ['a key that is not bytes', 'secret'],
    ['a key of 31 bytes', new Uint8Array(31)],
    ['a key of 33 bytes', new Uint8Array(33)],
  ])('As the sandbox, I read an answer with %s as no key', (_name, key) => {
    // When
    const received = parseHostToSandboxMessage({ type: 'dotli:unlock-key', id: 'k-1', key });

    // Then
    expect(received).toEqual({ type: 'dotli:unlock-key', id: 'k-1' });
  });

  it('As the sandbox, I drop an unlock key answer without an id', () => {
    // When
    const received = parseHostToSandboxMessage({ type: 'dotli:unlock-key', key: new Uint8Array(32) });

    // Then
    expect(received).toBeNull();
  });
});

describe('parseApiViolationMessage', () => {
  it('As the host of a checker build, I read a violation as the product page posts it', () => {
    // Given what a deployed checker posts
    const posted = { type: 'DOTLI_API_VIOLATION', api: 'fetch', details: { url: 'https://x.example' }, timestamp: 7 };

    // When
    const parsed = parseApiViolationMessage(posted);

    // Then
    expect(parsed).toEqual(posted);
  });

  it('As the host of a checker build, I read a violation without details or a time as one without them', () => {
    // When
    const parsed = parseApiViolationMessage({ type: 'DOTLI_API_VIOLATION', api: 'fetch', details: 'odd' });

    // Then
    expect(parsed).toEqual({ type: 'DOTLI_API_VIOLATION', api: 'fetch' });
  });

  it('As the host of a checker build, I drop anything that is not a violation or names no API', () => {
    // When
    const parsed = [
      { type: 'dotli:loading-status' },
      'DOTLI_API_VIOLATION',
      null,
      42,
      { type: 'DOTLI_API_VIOLATION' },
      { type: 'DOTLI_API_VIOLATION', api: '' },
      { type: 'DOTLI_API_VIOLATION', api: { name: 'fetch' } },
    ].map(parseApiViolationMessage);

    // Then
    expect(parsed).toEqual([null, null, null, null, null, null, null]);
  });
});
