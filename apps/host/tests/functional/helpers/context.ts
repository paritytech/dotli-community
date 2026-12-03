// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { Browser, BrowserContext, ConsoleMessage, Page } from '@playwright/test';
import { IFRAME_FORWARDER, SHARED_WORKER_FORWARDER, WORKER_FORWARDER } from '../../iframeLogsForwarder.js';
import { BROWSER_PERMISSIONS } from '../../browserPermissions.js';
import { seedSettings, type SettingsSeed } from '../fixtures/settings.js';
import { PROTOCOL_SHARED_WORKER, prependToWorker } from './workerPrelude.js';

export type TestSetup = {
  context: BrowserContext;
  page: Page;
};

/**
 * Sets up a new context of `from` when it is a browser, or `from` itself when it is a context, such as the default
 * context of a browser reached over a debugging port. The caller closes the context it gets back, or the browser
 * whose default context it passed.
 */
export async function setupTest(from: Browser | BrowserContext, settings: SettingsSeed): Promise<TestSetup> {
  const context = await setupContext(from);
  await seedSettings(context, settings);
  const page = await newLoggedPage(context);
  return { context, page };
}

async function setupContext(from: Browser | BrowserContext): Promise<BrowserContext> {
  const context = 'newContext' in from ? await from.newContext({ serviceWorkers: 'allow' }) : from;
  await context.grantPermissions([...BROWSER_PERMISSIONS]);

  await context.route('**', async route => {
    const req = route.request();
    if (req.resourceType() !== 'document') {
      await route.continue();
      return;
    }
    process.stdout.write(`[route:doc] ${req.url()}\n`);
    try {
      const response = await route.fetch();
      const ct = (response.headers()['content-type'] ?? '').toLowerCase();
      const body = await response.text();
      const injected = body.replace(/<head(\s[^>]*)?>/i, m => `${m}${IFRAME_FORWARDER}`);
      const finalBody = body.length > 0 && injected !== body ? injected : IFRAME_FORWARDER + body;
      await route.fulfill({
        response,
        body: finalBody,
        headers: { ...response.headers(), 'content-type': 'text/html' },
      });
      process.stdout.write(
        `[route:doc:done] ${req.url()} ct=${ct || '(none)'} injected=${String(finalBody !== body)}\n`,
      );
    } catch (err) {
      process.stdout.write(`[route:doc:err] ${req.url()} ${err instanceof Error ? err.message : String(err)}\n`);
      await route.continue();
    }
  });
  await prependToWorker(context, '**/*smoldot_worker*.js', WORKER_FORWARDER);
  await prependToWorker(context, PROTOCOL_SHARED_WORKER, SHARED_WORKER_FORWARDER);

  await context.addInitScript(() => {
    const OrigSW = window.SharedWorker;
    // @ts-expect-error: replacing global constructor
    window.SharedWorker = function (url: string, opts?: WorkerOptions | string) {
      const sw = new OrigSW(url, opts);
      sw.port.addEventListener('message', (e: MessageEvent<{ __pw_sw_log__?: boolean; text?: string }>) => {
        if (e.data.__pw_sw_log__ === true) {
          console.warn(`[SW] ${e.data.text ?? ''}`);
        }
      });
      return sw;
    };
  });

  return context;
}

/** Echoes the page's frame logs and errors to the runner's output as they arrive. */
async function newLoggedPage(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  page.on('console', (msg: ConsoleMessage) => {
    const text = msg.text();
    if (text.startsWith('[FRAMELOG]')) {
      console.log(text);
    } else if (msg.type() === 'error') {
      console.log(`[raw:error] ${text}`);
    }
  });
  return page;
}
