// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { Browser } from '@playwright/test';

/** The ids of the browser's SharedWorkers, which tell a worker the tabs rejoined from a new one. */
export async function sharedWorkerIds(browser: Browser): Promise<string[]> {
  const cdp = await browser.newBrowserCDPSession();
  try {
    const { targetInfos } = await cdp.send('Target.getTargets');
    return targetInfos.filter(target => target.type === 'shared_worker').map(target => target.targetId);
  } finally {
    await cdp.detach();
  }
}

/**
 * Closes the SharedWorkers with `ids` as devtools does, which ends each one with no message to its tabs.
 *
 * Rejects when the browser cannot close one of them.
 */
export async function closeSharedWorkers(browser: Browser, ids: readonly string[]): Promise<void> {
  const cdp = await browser.newBrowserCDPSession();
  try {
    for (const targetId of ids) {
      await cdp.send('Target.closeTarget', { targetId });
    }
  } finally {
    await cdp.detach();
  }
}
