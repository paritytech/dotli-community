// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// One tab lends the SharedWorker its WebRTC dialer, and the next tab takes over when it closes. Web Locks are per
// origin, so a query from any protocol frame sees every tab's election and the worker's watch of its lender. No peer
// of the chain specs accepts WebRTC, so a lend only needs the browser to make a certificate. Real network: the first
// tab syncs Asset Hub from cold.

import { expect, type Frame } from '@playwright/test';
import { DOMAIN, PORT, TIMEOUT_MS } from '../../../../tests/env.js';
import { setupTest } from '../../../../tests/functional/helpers/context.js';
import {
  isProtocolFrameUrl,
  waitForAppEnd,
  waitForFrame,
  waitForRenderedSandbox,
} from '../../../../tests/functional/helpers/frames.js';
import { sharedWorkerIds } from '../../../../tests/functional/helpers/sharedWorkers.js';
import { test } from '../../../../tests/functional/helpers/sharedModeReset.js';

const APP_URL = `http://${DOMAIN}.localhost:${PORT}/`;

const ELECTION_LOCK_PREFIX = 'dotli-webrtc-election:';
const LENDER_LOCK_PREFIX = 'dotli-webrtc-lender:';

/** The lend as the origin's Web Locks show it. */
type WebRtcLend = {
  /** Whether a tab holds the election lock. */
  elected: boolean;
  /** The lender lock the worker waits on, or `null` while it watches no lender. */
  watchedLender: string | null;
};

/** Reads the lend from the origin's Web Locks, through `frame`, a protocol frame. */
async function readWebRtcLend(frame: Frame): Promise<WebRtcLend> {
  const { held = [], pending = [] } = await frame.evaluate(() => navigator.locks.query());
  return {
    elected: held.some(lock => lock.name?.startsWith(ELECTION_LOCK_PREFIX) === true),
    watchedLender: pending.find(lock => lock.name?.startsWith(LENDER_LOCK_PREFIX) === true)?.name ?? null,
  };
}

test.setTimeout(TIMEOUT_MS * 6);

test('As a user who closes the tab that lends the light client its WebRTC dialer, my other tab lends it instead and the light client keeps serving it', async ({
  browser,
}) => {
  // Given: the first tab lends its dialer to the worker, then a second tab joins the worker
  const { context, page: first } = await setupTest(browser, { backend: 'smoldot-shared-worker' });
  try {
    await first.goto(APP_URL);
    await waitForRenderedSandbox(first, TIMEOUT_MS * 3);
    const firstProtocol = await waitForFrame(first, isProtocolFrameUrl, TIMEOUT_MS);
    await expect
      .poll(() => readWebRtcLend(firstProtocol), { timeout: TIMEOUT_MS })
      .toMatchObject({
        elected: true,
        watchedLender: expect.any(String),
      });
    const { watchedLender: firstLender } = await readWebRtcLend(firstProtocol);
    const second = await context.newPage();
    await second.goto(APP_URL);
    const secondProduct = await waitForRenderedSandbox(second, TIMEOUT_MS);
    const secondProtocol = await waitForFrame(second, isProtocolFrameUrl, TIMEOUT_MS);
    const workers = await sharedWorkerIds(browser);
    expect(workers).toHaveLength(1);

    // When: the first tab leaves through `pagehide`, as a closed tab does
    const closed = first.waitForEvent('close');
    await first.close({ runBeforeUnload: true });
    await closed;

    // Then
    await expect
      .poll(
        async () => {
          const { elected, watchedLender } = await readWebRtcLend(secondProtocol);
          return { elected, newLender: watchedLender !== null && watchedLender !== firstLender };
        },
        { timeout: TIMEOUT_MS },
      )
      .toEqual({ elected: true, newLender: true });
    expect(await sharedWorkerIds(browser)).toEqual(workers);
    expect(secondProduct.isDetached()).toBe(false);
    await waitForAppEnd(secondProduct, TIMEOUT_MS);
    await expect(second.getByTestId('error-page-title')).toHaveCount(0);
  } finally {
    await context.close();
  }
});
