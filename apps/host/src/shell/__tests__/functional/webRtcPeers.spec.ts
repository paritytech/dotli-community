// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The tab that lends the SharedWorker its WebRTC dialer connects live WebRTC peers, and the next tab of the same app
// does once it closes, freezes or stops running with no `freeze` event. Tabs whose SharedWorker dies rebuild their
// protocol frames on a new worker, and one of them lends again. Run by hand with `npm run test:webrtc`, since
// the peers the light client discovers come and go.
// Tabs of every name share one SharedWorker, so a name no tab opened before loads through the light client the
// remaining tab lends to.

import { createServer } from 'node:net';
import { expect, type Browser, type BrowserType, type Frame, type LaunchOptions, type Page } from '@playwright/test';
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
import { closeSharedWorkers, sharedWorkerIds } from '../../../../tests/functional/helpers/sharedWorkers.js';
import { test } from '../../../../tests/functional/helpers/sharedModeReset.js';

declare global {
  /** How many `freeze` events the frame's document heard since it loaded. */
  var __dotliFreezes: number | undefined;
}

const APP_URL = `http://${DOMAIN}.localhost:${PORT}/`;

/** A name the suite loads over the real network, which neither tab has opened. */
const FRESH_URL = `http://browse.localhost:${PORT}/`;

/** No cache answers the fresh name, so its load needs the chains. */
const CACHES_OFF: CacheSeed = { skipCidCache: true, skipArchiveCache: true, skipWorkerCache: true };

test.skip(
  process.env['WEBRTC_PEERS'] === undefined,
  'by hand only: needs live WebRTC peers, run it with npm run test:webrtc',
);
// Live nodes come and go, and a cold sync stalls now and then.
test.describe.configure({ retries: 2 });
test.setTimeout(TIMEOUT_MS * 8);

/** A port no process listens on now, for the debugging port of a browser the spec launches. */
async function findFreePort(): Promise<number> {
  const server = createServer();
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  await new Promise<void>(resolve => server.close(() => resolve()));
  if (address === null || typeof address === 'string') {
    throw new Error(`no TCP port to debug the browser on, the server listened on ${String(address)}`);
  }
  return address.port;
}

/**
 * Launches a browser the spec closes, and connects to it over its debugging port with no defaults, so its default
 * context skips the focus emulation that keeps every page of the runner's contexts visible and never frozen.
 */
async function launchFreezableBrowser(
  browserType: BrowserType,
  launchOptions: LaunchOptions,
): Promise<{ browser: Browser; close: () => Promise<void> }> {
  const port = await findFreePort();
  const launched = await browserType.launch({
    ...launchOptions,
    args: [...(launchOptions.args ?? []), `--remote-debugging-port=${String(port)}`],
  });
  try {
    const browser = await browserType.connectOverCDP(`http://127.0.0.1:${String(port)}`, { noDefaults: true });
    return {
      browser,
      close: async () => {
        try {
          await browser.close();
        } finally {
          await launched.close();
        }
      },
    };
  } catch (error: unknown) {
    await launched.close();
    throw new Error('could not connect to the launched browser over its debugging port', { cause: error });
  }
}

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
      `no WebRTC peer connected and sent bytes to ${tab}, which saw ${JSON.stringify(seen)}`,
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

/** The protocol frame `page` builds in place of `old`, which the host builds anew once `old` fails. */
function waitForRebuiltProtocolFrame(page: Page, old: Frame): Promise<Frame> {
  return page.waitForEvent('framenavigated', {
    predicate: frame => frame !== old && isProtocolFrameUrl(frame.url()),
    timeout: TIMEOUT_MS,
  });
}

/** Waits until one of `frames` has a connection that is up and has received bytes, and returns that frame. */
async function waitForLender(frames: readonly Frame[]): Promise<Frame> {
  let lender: Frame | undefined;
  await expect(async () => {
    for (const frame of frames) {
      if ((await readPeerConnections(frame)).some(isCarryingData)) {
        lender = frame;
      }
    }
    expect(lender, 'no tab connected a WebRTC peer that sent it bytes').toBeDefined();
  }).toPass({ timeout: TIMEOUT_MS * 2 });
  if (lender === undefined) {
    throw new Error('the wait for a lending tab passed with no lending tab');
  }
  return lender;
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

test('As a user whose tab that lends my light client its WebRTC dialer freezes, my other tab connects peers in its place that keep sending data and I open a new app while it is frozen, which still shows no error once the tab wakes', async ({
  playwright,
  launchOptions,
}) => {
  const freezable = await launchFreezableBrowser(playwright.chromium, launchOptions);
  try {
    // Given: the first tab lends its dialer and its peers send data, and a second tab of the same app has no peer yet
    const [context] = freezable.browser.contexts();
    if (context === undefined) {
      throw new Error('the browser reached over its debugging port has no default context');
    }
    const { page: first } = await setupTest(context, { backend: 'smoldot-shared-worker', cacheSeed: CACHES_OFF });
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
    const workers = await sharedWorkerIds(freezable.browser);
    const lifecycle = await context.newCDPSession(first);

    // When: the first tab freezes and a new tab opens another name
    await lifecycle.send('Page.setWebLifecycleState', { state: 'frozen' });
    const fresh = await context.newPage();
    await fresh.goto(FRESH_URL);

    // Then: while the first tab is frozen
    await waitForPeerData(secondProtocol, 'the tab that took the lend');
    await waitForBytesToGrow(secondProtocol, 'the tab that took the lend');
    await waitForRenderedSandbox(fresh, TIMEOUT_MS * 3);
    await expect(fresh.getByTestId('error-page-title')).toHaveCount(0);

    // When: the first tab wakes
    await lifecycle.send('Page.setWebLifecycleState', { state: 'active' });

    // Then
    await expect(fresh.getByTestId('error-page-title')).toHaveCount(0);
    expect(await sharedWorkerIds(freezable.browser)).toEqual(workers);
  } finally {
    await freezable.close();
  }
});

test('As a user whose tab that lends my light client its WebRTC dialer stops running with no freeze event, as Safari and Firefox suspend a tab, my other tab takes the lend and connects peers in its place that keep sending data', async ({
  playwright,
  launchOptions,
}) => {
  const suspendable = await launchFreezableBrowser(playwright.chromium, launchOptions);
  try {
    // Given: the first tab lends its dialer and its peers send data, and a second tab of the same app has no peer yet
    const [context] = suspendable.browser.contexts();
    if (context === undefined) {
      throw new Error('the browser reached over its debugging port has no default context');
    }
    const { page: first } = await setupTest(context, { backend: 'smoldot-shared-worker', cacheSeed: CACHES_OFF });
    await recordPeerConnections(context);
    await context.addInitScript(() => {
      globalThis.__dotliFreezes = 0;
      document.addEventListener('freeze', () => {
        globalThis.__dotliFreezes = (globalThis.__dotliFreezes ?? 0) + 1;
      });
    });
    await first.goto(APP_URL);
    await waitForRenderedSandbox(first, TIMEOUT_MS * 3);
    const firstProtocol = await waitForFrame(first, isProtocolFrameUrl, TIMEOUT_MS);
    await waitForPeerData(firstProtocol, 'the lending tab');
    const second = await context.newPage();
    await second.goto(APP_URL);
    await waitForRenderedSandbox(second, TIMEOUT_MS);
    const secondProtocol = await waitForFrame(second, isProtocolFrameUrl, TIMEOUT_MS);
    expect(await readPeerConnections(secondProtocol)).toEqual([]);
    const workers = await sharedWorkerIds(suspendable.browser);
    // The protocol frame shares its page's process, so the debugger stops the whole tab, as a suspended tab stops.
    const lender = await context.newCDPSession(first);
    await lender.send('Debugger.enable');
    const paused = new Promise<void>(resolve => lender.once('Debugger.paused', () => resolve()));

    // When: the first tab stops running its script in the debugger, which fires no `freeze`
    await lender.send('Debugger.pause');
    await paused;

    // Then: the worker ends the lend of the tab that leaves its probe unanswered, and asks the second tab to steal it
    await expect
      .poll(async () => (await readPeerConnections(secondProtocol)).length, {
        message: 'the second tab never dialed a WebRTC peer while the lending tab stood still',
        timeout: TIMEOUT_MS,
      })
      .toBeGreaterThan(0);
    await waitForPeerData(secondProtocol, 'the tab that took the lend');
    await waitForBytesToGrow(secondProtocol, 'the tab that took the lend');
    expect(await sharedWorkerIds(suspendable.browser)).toEqual(workers);

    // When: the first tab runs again
    await lender.send('Debugger.resume');

    // Then: it never heard a `freeze`, so only the steal ended its lend
    expect(await firstProtocol.evaluate(() => globalThis.__dotliFreezes)).toBe(0);
  } finally {
    await suspendable.close();
  }
});

test('As a user whose SharedWorker dies with no word to my tabs, as devtools ends it, my tabs start a new one with no new tab, one of them connects peers that keep sending data and the light client still opens a new app', async ({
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
    expect(workers).toHaveLength(1);
    const firstRebuilt = waitForRebuiltProtocolFrame(first, firstProtocol);
    const secondRebuilt = waitForRebuiltProtocolFrame(second, secondProtocol);

    // When: devtools closes the SharedWorker
    await closeSharedWorkers(browser, workers);

    // Then: both tabs rebuild their protocol frames on a new worker, and one of them lends again
    const rebuilt = await Promise.all([firstRebuilt, secondRebuilt]);
    const lender = await waitForLender(rebuilt);
    await waitForBytesToGrow(lender, 'the tab that lends again');
    const now = await sharedWorkerIds(browser);
    expect(now).toHaveLength(1);
    expect(now).not.toEqual(workers);

    // When: the tab that does not lend opens another name
    const other = lender === rebuilt[0] ? second : first;
    await other.goto(FRESH_URL);

    // Then
    await waitForRenderedSandbox(other, TIMEOUT_MS * 3);
    await expect(other.getByTestId('error-page-title')).toHaveCount(0);
    expect(await sharedWorkerIds(browser)).toEqual(now);
  } finally {
    await context.close();
  }
});
