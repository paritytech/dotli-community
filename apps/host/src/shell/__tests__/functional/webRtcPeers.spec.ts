// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The tab that lends the SharedWorker its WebRTC dialer connects live WebRTC peers, and the next tab of the same app
// does once it closes. Run by hand with `npm run test:webrtc`, which builds with the bootnodes of the file at
// WEBRTC_BOOTNODES. Two tabs of one URL share one SharedWorker, where two app subdomains would get one each.

import { expect, type Frame, type Page } from '@playwright/test';
import { DOMAIN, PORT, TIMEOUT_MS } from '../../../../tests/env.js';
import { setupTest } from '../../../../tests/functional/helpers/context.js';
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
import { test } from '../../../../tests/functional/helpers/sharedModeReset.js';

const APP_URL = `http://${DOMAIN}.localhost:${PORT}/`;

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

/** The newest block of each chain the open network panel shows a bar for, by chain name. */
async function readChainTips(page: Page): Promise<Record<string, number>> {
  return page.getByTestId('chains-group').evaluateAll(groups =>
    Object.fromEntries(
      groups.flatMap(group => {
        const name = group.querySelector('[data-testid="chains-group-name"]')?.textContent ?? '';
        const blocks = [...group.querySelectorAll<HTMLElement>('[data-testid="chains-bar"]')].map(bar =>
          Number(bar.dataset['block']),
        );
        return blocks.length === 0 ? [] : [[name, Math.max(...blocks)]];
      }),
    ),
  );
}

/** Whether a chain in `tips` has a newer block than it had in `before`. */
function hasAdvanced(before: Record<string, number>, tips: Record<string, number>): boolean {
  return Object.entries(tips).some(([name, tip]) => tip > (before[name] ?? Infinity));
}

test('As a user who closes the tab whose WebRTC peers my light client syncs through, my other tab connects peers in its place and my chains keep advancing', async ({
  browser,
}) => {
  // Given: the first tab lends its dialer and its peers send data, and a second tab of the same app shows its chains
  const { context, page: first } = await setupTest(browser, { backend: 'smoldot-shared-worker' });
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
    await second.getByRole('button', { name: 'Network' }).click();
    await expect
      .poll(async () => Object.keys(await readChainTips(second)).length, { timeout: TIMEOUT_MS })
      .toBeGreaterThan(0);

    // When: the first tab leaves through `pagehide`, as a closed tab does
    const closed = first.waitForEvent('close');
    await first.close({ runBeforeUnload: true });
    await closed;

    // Then
    await waitForPeerData(secondProtocol, 'the tab that took the lend');
    const tipsAtHandover = await readChainTips(second);
    await expect
      .poll(async () => hasAdvanced(tipsAtHandover, await readChainTips(second)), {
        message: `no chain advanced past ${JSON.stringify(tipsAtHandover)} after the second tab took the lend`,
        timeout: TIMEOUT_MS,
      })
      .toBe(true);
  } finally {
    await context.close();
  }
});
