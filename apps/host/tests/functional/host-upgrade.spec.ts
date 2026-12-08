// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { test, expect, type Page } from '@playwright/test';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDeferred } from '@dotli/shared';

const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));
const LEGACY_HTML = `<!doctype html>
<html><body><h1 id="legacy-host">Cached contract-v4 host</h1>
<script>
  navigator.serviceWorker.register('/host-sw.js');
</script></body></html>`;

// An old cache-first shell cannot fetch the HTML that would remove its worker.
const LEGACY_WORKER = `
self.addEventListener('install', event => {
  event.waitUntil(caches.open('workbox-precache-legacy-host').then(cache => cache.add('/')));
});
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});
self.addEventListener('fetch', event => {
  if (event.request.mode === 'navigate') {
    event.respondWith(caches.open('workbox-precache-legacy-host').then(cache => cache.match('/')));
  }
});
`;

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

type UpgradeFixture = {
  origin: string;
  publishHtml(): void;
  publishWorker(): void;
  close(): Promise<void>;
};

async function serveUpgrade(): Promise<UpgradeFixture> {
  // Fail before launching the fixture if the production build is missing.
  const [html, worker] = await Promise.all([
    readFile(resolve(DIST, 'landing.html')),
    readFile(resolve(DIST, 'host-sw.js'), 'utf8'),
  ]);
  let currentHtml = false;
  let currentWorker = false;
  const server = createServer((request, response) => {
    void (async () => {
      const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;
      response.setHeader('Cache-Control', 'no-store');
      response.setHeader('Service-Worker-Allowed', '/');
      if (pathname === '/host-sw.js') {
        response.setHeader('Content-Type', 'text/javascript');
        response.end(currentWorker ? worker : LEGACY_WORKER);
        return;
      }
      if (pathname === '/' || pathname === '/index.html') {
        response.setHeader('Content-Type', 'text/html; charset=utf-8');
        response.end(currentHtml ? html : LEGACY_HTML);
        return;
      }
      if (pathname === '/dotli-network.js') {
        response.setHeader('Content-Type', 'text/javascript');
        response.end('window.__DOTLI_NETWORK__ = {};\n');
        return;
      }
      const path = resolve(DIST, `.${decodeURIComponent(pathname)}`);
      if (!path.startsWith(`${resolve(DIST)}${sep}`)) {
        response.writeHead(403).end();
        return;
      }
      const bytes = await readFile(path);
      response.setHeader('Content-Type', MIME[extname(path)] ?? 'application/octet-stream');
      response.end(bytes);
    })().catch((error: unknown) => {
      response.writeHead(404).end(String(error));
    });
  });
  const listening = createDeferred<undefined>();
  server.once('error', (error: Error) => {
    listening.reject(error);
  });
  server.listen(0, '127.0.0.1', () => {
    listening.resolve(undefined);
  });
  await listening.promise;
  const address = server.address();
  if (address === null || typeof address === 'string') {
    throw new Error('Expected an ephemeral TCP listener');
  }
  return {
    origin: `http://localhost:${String(address.port)}`,
    publishHtml(): void {
      currentHtml = true;
    },
    publishWorker(): void {
      currentWorker = true;
    },
    async close(): Promise<void> {
      const closed = createDeferred<undefined>();
      server.close(error => {
        if (error !== undefined) {
          closed.reject(error);
        } else {
          closed.resolve(undefined);
        }
      });
      server.closeAllConnections();
      await closed.promise;
    },
  };
}

async function seedUserData(page: Page): Promise<void> {
  await page.evaluate(async () => {
    localStorage.setItem('dotli-theme', 'dark');
    localStorage.setItem('upgrade-user-setting', 'keep my settings');
    const opened = Promise.withResolvers<IDBDatabase>();
    const request = indexedDB.open('upgrade-user-data', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('records');
    request.onsuccess = () => {
      opened.resolve(request.result);
    };
    request.onerror = () => {
      opened.reject(new Error('Could not open upgrade user data', { cause: request.error }));
    };
    const db = await opened.promise;
    const written = Promise.withResolvers<undefined>();
    const transaction = db.transaction('records', 'readwrite');
    transaction.objectStore('records').put({ message: 'keep my saved record' }, 'saved');
    transaction.oncomplete = () => {
      written.resolve(undefined);
    };
    transaction.onerror = () => {
      written.reject(new Error('Could not save upgrade user data', { cause: transaction.error }));
    };
    transaction.onabort = () => {
      written.reject(new Error('Saving upgrade user data was aborted', { cause: transaction.error }));
    };
    await written.promise;
    db.close();
    const cache = await caches.open('upgrade-product-data');
    await cache.put('/saved-product', new Response('keep my product cache'));
  });
}

async function expectUserData(page: Page): Promise<void> {
  const saved = await page.evaluate(async () => {
    const opened = Promise.withResolvers<IDBDatabase>();
    const openRequest = indexedDB.open('upgrade-user-data', 1);
    openRequest.onsuccess = () => {
      opened.resolve(openRequest.result);
    };
    openRequest.onerror = () => {
      opened.reject(new Error('Could not open saved upgrade data', { cause: openRequest.error }));
    };
    const db = await opened.promise;
    try {
      const savedRecord = Promise.withResolvers<unknown>();
      const request = db.transaction('records').objectStore('records').get('saved');
      request.onsuccess = () => {
        savedRecord.resolve(request.result);
      };
      request.onerror = () => {
        savedRecord.reject(new Error('Could not read saved upgrade data', { cause: request.error }));
      };
      const record = await savedRecord.promise;
      return {
        theme: localStorage.getItem('dotli-theme'),
        setting: localStorage.getItem('upgrade-user-setting'),
        record,
        product: await (await caches.match('/saved-product'))?.text(),
      };
    } finally {
      db.close();
    }
  });
  expect(saved).toEqual({
    theme: 'dark',
    setting: 'keep my settings',
    record: { message: 'keep my saved record' },
    product: 'keep my product cache',
  });
}

async function updateWorker(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    // Return before activation can replace this execution context.
    void registration.update();
  });
}

test.describe('host service worker retirement', () => {
  test.setTimeout(60_000);

  test('replaces a cache-first legacy host automatically without erasing user data', async ({ browser }) => {
    const fixture = await serveUpgrade();
    const context = await browser.newContext({ serviceWorkers: 'allow' });
    try {
      // Real product shell code, but no external chain, protocol host, or analytics
      // dependency. SW precache requests are served by the isolated HTTP server.
      await context.route('**/*', route => {
        return new URL(route.request().url()).origin === fixture.origin ? route.continue() : route.abort();
      });
      const page = await context.newPage();
      const url = `${fixture.origin}/?upgrade=legacy#saved-location`;
      await page.goto(url);
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
      await expect(page.locator('#legacy-host')).toBeVisible();
      await seedUserData(page);

      // New HTML on the network alone cannot repair a cache-first old host.
      // Keep the old worker endpoint until this ordinary reload proves it.
      fixture.publishHtml();
      const oldReload = await page.reload();
      expect(oldReload?.fromServiceWorker()).toBe(true);
      await expect(page.locator('#legacy-host')).toBeVisible();
      await expectUserData(page);
      let navigations = 0;
      page.on('framenavigated', frame => {
        if (frame === page.mainFrame()) {
          navigations += 1;
        }
      });

      fixture.publishWorker();
      await updateWorker(page);
      await expect(page.getByTestId('landing')).toBeVisible({ timeout: 20_000 });
      await expect(page.locator('#legacy-host')).toHaveCount(0);
      expect(page.url()).toBe(url);
      expect(navigations).toBe(1);
      expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration('/')) !== undefined)).toBe(
        false,
      );
      expect(await page.evaluate(() => caches.has('workbox-precache-legacy-host'))).toBe(false);
      await expectUserData(page);
    } finally {
      await context.close();
      await fixture.close();
    }
  });
});
