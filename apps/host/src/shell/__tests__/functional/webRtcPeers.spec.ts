// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The tab that lends the SharedWorker its WebRTC dialer connects live WebRTC peers, and the next tab of the same app
// does once it closes. Run by hand with `npm run test:webrtc`, which builds with the bootnodes of the file at
// WEBRTC_BOOTNODES, a JSON object of genesis hash to multiaddrs. Tabs of every name share one SharedWorker, so a name no
// tab opened before loads through the light client the remaining tab lends to.

import { expect, type Frame } from '@playwright/test';
import { DOMAIN, PORT, TIMEOUT_MS } from '../../../../tests/env.js';
import { setupTest } from '../../../../tests/functional/helpers/context.js';
import type { CacheSeed } from '../../../../tests/functional/fixtures/settings.js';
import {
  isProtocolFrameUrl,
  waitForFrame,
  waitForRenderedSandbox,
} from '../../../../tests/functional/helpers/frames.js';
import {
  readPeerConnections,
  recordPeerConnections,
  type PeerConnectionView,
} from '../../../../tests/functional/helpers/peerConnections.js';
import { sharedWorkerIds } from '../../../../tests/functional/helpers/sharedWorkers.js';
import { test } from '../../../../tests/functional/helpers/sharedModeReset.js';

const APP_URL = `http://${DOMAIN}.localhost:${PORT}/`;

/** A name the suite loads over the real network, which neither tab has opened. */
const FRESH_URL = `http://browse.localhost:${PORT}/`;

/** No cache answers the fresh name, so its load needs the chains. */
const CACHES_OFF: CacheSeed = { skipCidCache: true, skipArchiveCache: true, skipWorkerCache: true };

const BOOTNODES_FILE = process.env['WEBRTC_BOOTNODES'];

test.skip(BOOTNODES_FILE === undefined, 'by hand only: needs live WebRTC bootnodes, run it with npm run test:webrtc');
// Live nodes come and go, and a cold sync stalls now and then.
test.describe.configure({ retries: 2 });
test.setTimeout(TIMEOUT_MS * 8);

/** Whether a connection is up and has carried data. */
function isCarryingData(connection: PeerConnectionView): boolean {
  return connection.state === 'connected' && (connection.bytesReceived ?? 0) > 0;
}

/** Waits until one of the connections `frame` made is up and has received bytes. */
async function waitForPeerData(frame: Frame, tab: string): Promise<void> {
  await expect(async () => {
    const seen = await readPeerConnections(frame);
    expect(
      seen.some(isCarryingData),
      `no WebRTC peer of ${String(BOOTNODES_FILE)} connected and sent bytes to ${tab}, which saw ${JSON.stringify(seen)}`,
    ).toBe(true);
  }).toPass({ timeout: TIMEOUT_MS * 2 });
}

/** What the connected peers of `frame` have sent it so far. */
async function readConnectedBytes(frame: Frame): Promise<number> {
  const seen = await readPeerConnections(frame);
  return seen.reduce((sum, c) => sum + (c.state === 'connected' ? (c.bytesReceived ?? 0) : 0), 0);
}

/** Waits until the connected peers of `frame` have sent it more bytes than when the wait began. */
async function waitForBytesToGrow(frame: Frame, tab: string): Promise<void> {
  const start = await readConnectedBytes(frame);
  await expect
    .poll(() => readConnectedBytes(frame), {
      message: `the connected peers of ${tab} stopped at ${String(start)} bytes`,
      timeout: TIMEOUT_MS,
    })
    .toBeGreaterThan(start);
}

// The app holds no chain, so the network panel draws no blocks for it. A connected peer keeps sending block
// announcements and the light client's requests' answers, so bytes that go on arriving show the sync goes on.
test('As a user who closes the tab whose WebRTC peers my light client syncs through, my other tab connects peers in its place that keep sending data and the light client still opens a new app', async ({
  browser,
}) => {
  // Given: the first tab lends its dialer and its peers send data, and a second tab of the same app has no peer yet
  const { context, page: first } = await setupTest(browser, {
    backend: 'smoldot-shared-worker',
    cacheSeed: CACHES_OFF,
  });
  try {
    await recordPeerConnections(context);
    await first.goto(APP_URL);
    await waitForRenderedSandbox(first, TIMEOUT_MS * 3);
    const firstProtocol = await waitForFrame(first, isProtocolFrameUrl, TIMEOUT_MS);
    await waitForPeerData(firstProtocol, 'the lending tab');
    const second = await context.newPage();
    await second.goto(APP_URL);
    await waitForRenderedSandbox(second, TIMEOUT_MS);
    const secondProtocol = await waitForFrame(second, isProtocolFrameUrl, TIMEOUT_MS);
    expect(await readPeerConnections(secondProtocol)).toEqual([]);
    const workers = await sharedWorkerIds(browser);

    // When: the first tab leaves through `pagehide`, as a closed tab does, and a new tab opens another name
    const closed = first.waitForEvent('close');
    await first.close({ runBeforeUnload: true });
    await closed;
    const fresh = await context.newPage();
    await fresh.goto(FRESH_URL);

    // Then
    await waitForPeerData(secondProtocol, 'the tab that took the lend');
    await waitForBytesToGrow(secondProtocol, 'the tab that took the lend');
    await waitForRenderedSandbox(fresh, TIMEOUT_MS * 3);
    await expect(fresh.getByTestId('error-page-title')).toHaveCount(0);
    expect(await sharedWorkerIds(browser)).toEqual(workers);
  } finally {
    await context.close();
  }
});
