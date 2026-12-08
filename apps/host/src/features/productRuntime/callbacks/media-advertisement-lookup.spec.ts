// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { expect, it, vi } from 'vitest';
import {
  createMediaAdvertisementLookupRoute,
  MEDIA_ADVERTISEMENT_LOOKUP_REQUEST_ID_PREFIX,
} from './media-advertisement-lookup.js';

const genesis = `0x${'12'.repeat(32)}`;

function rpc(method: string, id: string | number, params: unknown[] = []) {
  return { jsonrpc: '2.0' as const, id, method, params };
}

it('As a caller, only a marked lookup reaches the trusted node and the connection closes with my app', () => {
  // Given
  const send = vi.fn();
  const disconnect = vi.fn();
  const getLocalProvider = vi.fn(() => () => ({ send, disconnect }));
  const route = createMediaAdvertisementLookupRoute(genesis, vi.fn(), { getLocalProvider });
  const id = `${MEDIA_ADVERTISEMENT_LOOKUP_REQUEST_ID_PREFIX}1`;

  // When
  expect(route.send(rpc('chainSpec_v1_genesisHash', id))).toBe(false);
  expect(route.send(rpc('statement_subscribeStatement', 'app-request'))).toBe(false);
  expect(getLocalProvider).not.toHaveBeenCalled();
  const subscribe = rpc('statement_subscribeStatement', id);
  expect(route.send(subscribe)).toBe(true);
  route.close();

  // Then
  expect(getLocalProvider).toHaveBeenCalledWith(genesis);
  expect(send).toHaveBeenCalledExactlyOnceWith(subscribe);
  expect(disconnect).toHaveBeenCalledOnce();
  expect(route.send(subscribe)).toBe(false);
});
