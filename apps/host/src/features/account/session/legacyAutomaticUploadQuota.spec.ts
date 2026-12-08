// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createClient, createMessagePortProvider, createTransport, type Bytes32 } from '@parity/truapi';
import { createMockHost, MOCK_GENESIS, mockRuntimeConfig } from '@parity/truapi-host/testing';
import init, { WasmSigningHostRuntime } from '@parity/truapi-host/wasm/testing';
import { createMemoryStorage, must } from '@dotli/shared/testing';
import { expect, it, onTestFinished, vi } from 'vitest';
import { createWasmRawCallbacks } from '../../../../../../vendor/truapi-host/dist/generated/host-callbacks-adapter.js';
import { createLocalCoreSlots } from './createLocalCoreSlots.js';

/** v0.25 consent: version 1, Authorized, revision 42, then four SCALE Option<u64> attempts. */
function deployedConsent(now: bigint): string {
  const bytes = Buffer.from('01022a0000000000000001000000000000000001000000000000000001000000000000000000', 'hex');
  for (let attempt = 0; attempt < 3; attempt += 1) {
    bytes.writeBigUInt64LE(now - BigInt(attempt + 10), 11 + 9 * attempt);
  }
  return `0x${bytes.toString('hex')}`;
}

it('consumes only the remaining automatic upload quota from a pre-0.33 consent record', async () => {
  const module = new URL('./truapi_server_bg.wasm', import.meta.resolve('@parity/truapi-host/wasm/testing'));
  await init({ module_or_path: await readFile(fileURLToPath(module)) });
  const storage = createMemoryStorage();
  vi.stubGlobal('navigator', {
    locks: { request: async <T>(_name: string, operation: () => T | Promise<T>): Promise<T> => operation() },
  });
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  const slots = createLocalCoreSlots({ local: () => storage });
  await slots.preparePermissions();
  const mock = createMockHost();
  let publicKey: Bytes32 | undefined;
  const review = vi.fn(() => Promise.resolve('Deny' as const));
  const { productId, ...config } = mockRuntimeConfig();
  const runtime = await WasmSigningHostRuntime.create(
    {
      ...createWasmRawCallbacks({
        ...mock.callbacks,
        auth: {
          authStateChanged(state) {
            if (state.tag === 'Connected') {
              publicKey = state.value.publicKey;
            }
          },
        },
        coreStorage: {
          ...mock.callbacks.coreStorage,
          readCoreStorage: key =>
            key.tag === 'AutomaticPreimageUploads' ? slots.read(key) : mock.callbacks.coreStorage.readCoreStorage(key),
          compareExchangeCoreStorage: (key, expected, replacement, notifyOnSuccess) =>
            key.tag === 'AutomaticPreimageUploads'
              ? slots.compareExchange(key, expected, replacement)
              : mock.callbacks.coreStorage.compareExchangeCoreStorage(key, expected, replacement, notifyOnSuccess),
        },
        userConfirmation: { ...mock.callbacks.userConfirmation, confirmPermission: review },
      }),
      requestWorkerTransition: () => undefined,
    },
    config,
  );
  onTestFinished(() => runtime.free());
  await runtime.activateLocalSession(new Uint8Array(32).fill(17));
  runtime.setGrantAllowancesUnchecked(true);
  runtime.setSubmitPreimagesLocally(true);
  // The legacy encoded key is [21, Compact(8), "mock.dot", root account, Bulletin genesis].
  const legacyKey = `dotli:core:automatic-preimage-uploads:15206d6f636b2e646f74${must(publicKey, 'active account').slice(2)}${MOCK_GENESIS.bulletin.slice(2)}`;
  storage.setItem(legacyKey, deployedConsent(BigInt(Math.floor(Date.now() / 1000))));

  const channel = new MessageChannel();
  const core = runtime.productRuntime(
    { productId },
    { emitFrame: (frame: Uint8Array) => channel.port1.postMessage(frame) },
  );
  channel.port1.onmessage = (event: MessageEvent<unknown>) => {
    if (event.data instanceof Uint8Array) {
      void core.receiveFrame(event.data);
    }
  };
  const provider = createMessagePortProvider(channel.port2);
  const client = createClient(createTransport(provider));
  try {
    expect((await client.preimage.submit('0x010203')).isOk()).toBe(true);
    expect(review).not.toHaveBeenCalled();
    expect((await client.preimage.submit('0x040506')).isErr()).toBe(true);
    expect(review).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ tag: 'PreimageSubmit' }));
  } finally {
    provider.dispose();
    core.dispose();
    channel.port1.close();
    channel.port2.close();
  }
});
