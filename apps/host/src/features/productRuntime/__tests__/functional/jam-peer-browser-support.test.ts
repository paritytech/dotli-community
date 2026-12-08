// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, expect, it, onTestFinished, vi } from 'vitest';
import { toasts } from '@dotli/ui';
import { resetAllStoresForTests } from '@dotli/shared/testing';
import { createBlockingModalCoordinator } from '../../../../kit/createBlockingModalCoordinator.js';
import { startNativeFrameInput } from '../../pvm/startNativeFrameInput.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  resetAllStoresForTests();
});

it('shows browser requirements only for an authenticated unsupported JAM transport signal', () => {
  const iframe = document.createElement('iframe');
  const controller = new AbortController();
  // The test DOM does not load iframe pages. Give the relay the window of an attached frame.
  const source = Object.assign(new EventTarget(), { postMessage: vi.fn() }) as unknown as Window;
  vi.spyOn(iframe, 'isConnected', 'get').mockReturnValue(true);
  vi.spyOn(iframe, 'contentWindow', 'get').mockReturnValue(source);
  onTestFinished(() => controller.abort());
  const origin = 'https://sandbox.example';
  startNativeFrameInput({
    iframe,
    origin,
    label: 'jam',
    scope: createBlockingModalCoordinator().createScope(),
    signal: controller.signal,
    recover: vi.fn(),
    native: true,
  });
  const send = (senderOrigin: string, sender: Window | null) => {
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { type: 'dotli:jam-peer-transport-unavailable' },
        origin: senderOrigin,
        source: sender,
      }),
    );
  };

  vi.stubGlobal('WebTransport', undefined);
  send('https://unrelated.example', source);
  send(origin, window);
  expect(toasts.store.get().items).toEqual([]);

  vi.stubGlobal('WebTransport', vi.fn());
  send(origin, source);
  expect(toasts.store.get().items).toEqual([]);

  vi.stubGlobal('WebTransport', undefined);
  send(origin, source);
  expect(toasts.store.get().items).toMatchObject([{ label: 'Live JAM unavailable' }]);

  controller.abort();
  send(origin, source);
  expect(toasts.store.get().items).toHaveLength(1);
});
