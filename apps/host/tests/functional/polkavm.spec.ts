// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { expect, test, type Frame, type Locator, type Page } from '@playwright/test';
import { CarReader } from '@ipld/car';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { join } from 'node:path';
import type { ExecutableManifest, RootManifest } from '@dotli/resolver';
import { PORT } from '../env.js';
import { seedBackend } from './fixtures/settings.js';
import { fakeProtocol } from './helpers/fakeProtocol.js';
import { isSandboxUrl, waitForFrame } from './helpers/frames.js';
import { observeSandboxContract } from './helpers/polkavm-contract.js';
import { archiveCar, mountPolkaVmFixture, type TestCar } from './helpers/polkavm.js';

async function polkavmCar(): Promise<TestCar & { manifest: string }> {
  const fixture = join(import.meta.dirname, 'fixtures/polkavm');
  const manifest = new Uint8Array(await readFile(join(fixture, 'manifest.json')));
  const program = new Uint8Array(await readFile(join(fixture, 'framebuffer-test.polkavm')));
  const car = await archiveCar([
    ['manifest.json', manifest],
    ['app.polkavm', program],
  ]);
  return { ...car, manifest: new TextDecoder().decode(manifest) };
}

test('a published App v2 reaches the sandbox with its exact external manifest and starts', async ({ page }) => {
  const hostUrl = `http://host-playground.localhost:${PORT}/`;
  const app: ExecutableManifest = {
    $v: 2,
    kind: 'app',
    appVersion: [1, 0, 0],
    runtime: { kind: 'polkavm', abiVersion: 1, entrypoint: 'app.polkavm' },
    capabilities: { graphics: { abiVersion: 1, profile: 'framebuffer', requiredFeatures: [] } },
  };
  const manifest = `${JSON.stringify(app)}\n`;
  const fixture = join(import.meta.dirname, 'fixtures/polkavm');
  const car = await archiveCar([
    ['manifest.json', new TextEncoder().encode(manifest)],
    ['app.polkavm', new Uint8Array(await readFile(join(fixture, 'framebuffer-test.polkavm')))],
  ]);
  const reader = await CarReader.fromBytes(car.bytes);
  const blocks: Record<string, string> = {};
  for await (const { cid, bytes } of reader.blocks()) {
    blocks[cid.toString()] = Buffer.from(bytes).toString('hex');
  }
  const root: RootManifest = {
    $v: 1,
    displayName: 'Framebuffer test',
    description: 'A native app',
    icon: { cid: car.cid, format: '' },
  };
  await seedBackend(page, 'smoldot-direct');
  await fakeProtocol(page, {
    resolve: { kind: 'cid', cid: car.cid },
    rootManifest: { kind: 'ok', value: root, raw: JSON.stringify(root) },
    appManifest: { kind: 'ok', value: app, raw: manifest },
    blocks,
  });
  await observeSandboxContract(page, hostUrl);

  await page.goto(hostUrl);

  const sandbox = await waitForFrame(page, isSandboxUrl, 15_000);
  await expect
    .poll(() => sandbox.evaluate(() => window.__polkavmSandboxContract))
    .toEqual({ chainBackend: 'smoldot-direct', executableManifest: manifest });
  await expect(sandbox.locator('#dotli-polkavm-canvas')).toHaveAttribute('data-polkavm-ready', 'true', {
    timeout: 15_000,
  });
});

// The runtime's file-input conformance guest: during `init` it walks the
// `descriptors` asset (`[tag u32][length u32][payload]` records, tag 1 =
// `host_file_register`, tag 0 = end) instead of declaring handlers in the manifest.
function fileDescriptorsAsset(descriptors: readonly string[]): Uint8Array {
  const encoder = new TextEncoder();
  const payloads = descriptors.map(descriptor => encoder.encode(descriptor));
  const bytes = new Uint8Array(payloads.reduce((length, payload) => length + 8 + payload.byteLength, 8));
  const view = new DataView(bytes.buffer);
  let offset = 0;
  for (const payload of payloads) {
    view.setUint32(offset, 1, true);
    view.setUint32(offset + 4, payload.byteLength, true);
    bytes.set(payload, offset + 8);
    offset += 8 + payload.byteLength;
  }
  return bytes;
}

async function fileInputCar(): Promise<TestCar & { manifest: string }> {
  const fixture = join(import.meta.dirname, 'fixtures/polkavm');
  const manifest = JSON.stringify({
    $v: 2,
    kind: 'app',
    appVersion: [1, 0, 0],
    runtime: {
      kind: 'polkavm',
      abiVersion: 1,
      entrypoint: 'app.polkavm',
    },
    capabilities: {
      graphics: {
        abiVersion: 1,
        profile: 'framebuffer',
        requiredFeatures: [],
      },
    },
  });
  const car = await archiveCar([
    ['manifest.json', new TextEncoder().encode(manifest)],
    ['app.polkavm', new Uint8Array(await readFile(join(fixture, 'file-input.polkavm')))],
    [
      'descriptors',
      fileDescriptorsAsset([
        '{"id":"rom","label":"Cartridge","extensions":[".bin"],"delivery":"relaunch","maxBytes":1024,"mountPath":"game/cartridge.bin"}',
      ]),
    ],
  ]);
  return { ...car, manifest };
}

async function webGpuFallbackCar(): Promise<TestCar & { manifest: string }> {
  const fixture = join(import.meta.dirname, 'fixtures/polkavm');
  const manifest = JSON.stringify({
    $v: 2,
    kind: 'app',
    appVersion: [1, 0, 0],
    runtime: {
      kind: 'polkavm',
      abiVersion: 1,
      entrypoint: 'app.polkavm',
      fallback: { kind: 'web', entrypoint: 'fallback/index.html' },
    },
    capabilities: {
      graphics: {
        abiVersion: 1,
        profile: 'webgpu-raster',
        requiredFeatures: [],
        requiredLimits: {
          maxTextureDimension2D: 4096,
          maxBufferSize: 1024,
          maxBindingsPerBindGroup: 3,
        },
      },
    },
  });
  const car = await archiveCar([
    ['manifest.json', new TextEncoder().encode(manifest)],
    ['app.polkavm', new Uint8Array(await readFile(join(fixture, 'framebuffer-test.polkavm')))],
    ['fallback/index.html', new TextEncoder().encode('<main id="webgl-fallback">WebGL fallback selected</main>')],
  ]);
  return { ...car, manifest };
}

async function waitForHostInitialization(page: Page): Promise<void> {
  await page.waitForFunction(() => performance.getEntriesByName('dotli:main:end').length > 0);
}

type CapturedSentryEvent = {
  exception?: {
    values?: { value?: string }[];
  };
  tags?: Record<string, string>;
};

function sentryEventsFromEnvelope(body: string): CapturedSentryEvent[] {
  const events: CapturedSentryEvent[] = [];
  for (const line of body.split('\n')) {
    if (line === '') {
      continue;
    }
    const value = JSON.parse(line) as CapturedSentryEvent;
    if (Array.isArray(value.exception?.values)) {
      events.push(value);
    }
  }
  return events;
}

test('a verified PolkaVM package translates and renders in the sandbox', async ({ page }) => {
  const fixture = await polkavmCar();
  await page.route(`**/ipfs/${fixture.cid}?format=car`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/vnd.ipld.car',
      body: Buffer.from(fixture.bytes),
    });
  });
  await page.goto('http://polkavm-fixture.localhost:5173/dotli-network.js', {
    waitUntil: 'domcontentloaded',
  });
  await mountPolkaVmFixture(page, {
    id: 'polkavm-product',
    url: 'http://polkavm-fixture.app.localhost:5173/',
    artifact: fixture,
    style: 'width:400px;height:400px;border:0',
  });

  const product = page.frameLocator('#polkavm-product');
  const canvas = product.locator('#dotli-polkavm-canvas');
  await expect(canvas).toHaveAttribute('data-polkavm-ready', 'true', {
    timeout: 30_000,
  });
  await expect(canvas).toHaveAttribute('data-polkavm-backend', 'compiler');
  await expect(canvas).toHaveAttribute('data-polkavm-safe-area-insets', '0,0,0,0');
  await page.locator('#polkavm-product').evaluate(element => {
    if (!(element instanceof HTMLIFrameElement) || element.contentWindow === null) {
      throw new Error('PolkaVM product frame is unavailable');
    }
    element.contentWindow.postMessage(
      {
        type: 'dotli:polkavm-view-insets',
        safeArea: { left: 0, top: 0, right: 0, bottom: 0 },
        keyboard: { left: 0, top: 0, right: 0, bottom: 180 },
      },
      'http://polkavm-fixture.app.localhost:5173',
    );
  });
  await expect(canvas).toHaveAttribute('data-polkavm-keyboard-insets', '0,0,0,180');
  await expect.poll(async () => Number(await canvas.getAttribute('data-polkavm-frames'))).toBeGreaterThan(2);
  await expect(canvas).toHaveAttribute('width', '320');
  await expect(canvas).toHaveAttribute('height', '200');
  const expectCanvasFits = async (viewportWidth: number, viewportHeight: number): Promise<void> => {
    await expect(async () => {
      const geometry = await canvas.evaluate(element => {
        const bounds = element.getBoundingClientRect();
        const parent = element.parentElement;
        if (parent === null) {
          throw new Error('PolkaVM canvas has no containing surface');
        }
        const surface = parent.getBoundingClientRect();
        return {
          viewportWidth: innerWidth,
          viewportHeight: innerHeight,
          width: bounds.width,
          height: bounds.height,
          centerX: bounds.left + bounds.width / 2,
          centerY: bounds.top + bounds.height / 2,
          surfaceWidth: surface.width,
          surfaceHeight: surface.height,
          surfaceCenterX: surface.left + surface.width / 2,
          surfaceCenterY: surface.top + surface.height / 2,
        };
      });
      expect(geometry.viewportWidth).toBe(viewportWidth);
      expect(geometry.viewportHeight).toBe(viewportHeight);
      // Fit and center in the drawable surface, independent of host chrome.
      const width = Math.min(geometry.surfaceWidth, geometry.surfaceHeight * 1.6);
      expect(geometry.width).toBeCloseTo(width, 1);
      expect(geometry.height).toBeCloseTo(width / 1.6, 1);
      expect(geometry.centerX).toBeCloseTo(geometry.surfaceCenterX, 1);
      expect(geometry.centerY).toBeCloseTo(geometry.surfaceCenterY, 1);
    }).toPass();
  };
  await expectCanvasFits(400, 400);
  const productElement = page.locator('#polkavm-product');
  await productElement.evaluate(element => {
    element.style.width = '640px';
    element.style.height = '300px';
  });
  await expectCanvasFits(640, 300);
  await productElement.evaluate(element => {
    element.style.width = '200px';
    element.style.height = '400px';
  });
  await expectCanvasFits(200, 400);

  // Reloading the same sandbox asks for its contract again and reuses the translated program.
  const productFrame = page.frames().find(frame => frame.url().includes('polkavm-fixture.app.localhost'));
  if (productFrame === undefined) {
    throw new Error('PolkaVM product frame did not mount');
  }
  await Promise.all([
    page.waitForEvent('framenavigated', frame => frame === productFrame),
    productFrame.evaluate(() => {
      window.location.reload();
    }),
  ]);
  await productFrame.waitForLoadState('domcontentloaded');
  await expect(canvas).toHaveAttribute('data-polkavm-cache-hit', 'true', {
    timeout: 30_000,
  });
  await expect(canvas).toHaveAttribute('data-polkavm-translation-ms', '0');
  const teardown = await productFrame.evaluate(() => {
    const target = document.querySelector('#dotli-polkavm-canvas');
    if (!(target instanceof HTMLCanvasElement)) {
      throw new Error('PolkaVM canvas is unavailable');
    }
    let locked = true;
    let releases = 0;
    Object.defineProperty(document, 'pointerLockElement', {
      configurable: true,
      get: () => (locked ? target : null),
    });
    Object.defineProperty(document, 'exitPointerLock', {
      configurable: true,
      value: () => {
        releases++;
        locked = false;
        document.dispatchEvent(new Event('pointerlockchange'));
      },
    });
    document.dispatchEvent(new Event('pointerlockchange'));
    window.dispatchEvent(new PageTransitionEvent('pagehide'));
    return {
      captured: target.dataset['polkavmPointerCaptured'],
      releases,
    };
  });
  expect(teardown).toEqual({ captured: 'false', releases: 1 });
});

test('a running PolkaVM worker failure reaches Sentry with runtime identity', async ({ page }) => {
  test.skip(process.env['VITE_METRICS'] !== 'true', 'needs a VITE_METRICS=true build');
  const fixture = await polkavmCar();
  const program = await readFile(join(import.meta.dirname, 'fixtures/polkavm/framebuffer-test.polkavm'));
  const programSha256 = createHash('sha256').update(program).digest('hex');
  const trapMessage = 'translated PolkaVM execution trapped at 279599';
  const sentryEvents: CapturedSentryEvent[] = [];
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('Network.enable');
  devtools.on('Network.requestWillBeSent', event => {
    if (new URL(event.request.url).pathname !== '/t' || event.request.postData === undefined) {
      return;
    }
    sentryEvents.push(...sentryEventsFromEnvelope(event.request.postData));
  });
  await page.route('**/polkavm-runtime/polkavm-worker.js?*', async route => {
    const response = await route.fetch();
    const worker = await response.text();
    await route.fulfill({
      response,
      body: `
const __dotliPostMessage = self.postMessage.bind(self);
let __dotliInjectedTrap = false;
self.postMessage = function (message) {
  __dotliPostMessage.apply(self, arguments);
  if (!__dotliInjectedTrap && message?.type === "frame") {
    __dotliInjectedTrap = true;
    setTimeout(() => {
      __dotliPostMessage({
        type: "error",
        message: ${JSON.stringify(trapMessage)}
      });
    }, 0);
  }
};
${worker}`,
    });
  });
  await page.route(`**/ipfs/${fixture.cid}?format=car`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/vnd.ipld.car',
      body: Buffer.from(fixture.bytes),
    });
  });

  await page.goto('http://polkavm-sentry.localhost:5173/', {
    waitUntil: 'domcontentloaded',
  });
  await waitForHostInitialization(page);
  await mountPolkaVmFixture(page, {
    id: 'polkavm-sentry-product',
    url: 'http://polkavm-sentry.app.localhost:5173/',
    artifact: fixture,
    fullReset: true,
  });

  const product = page.frameLocator('#polkavm-sentry-product');
  await expect(product.locator('.dotli-polkavm-menu')).toContainText(trapMessage);
  await expect
    .poll(
      () =>
        sentryEvents.find(event => event.exception?.values?.some(exception => exception.value === trapMessage) === true)
          ?.tags,
      { timeout: 10_000 },
    )
    .toMatchObject({
      surface: 'sandbox_polkavm_runtime',
      cid: fixture.cid,
      polkavm_backend: 'compiler',
      polkavm_failure_source: 'worker-message',
      polkavm_graphics_profile: 'framebuffer',
      polkavm_phase: 'running',
      polkavm_program_sha256: programSha256,
      polkavm_startup_stage: 'first-frame',
      polkavm_trap_pc: '279599',
    });
  await devtools.detach();
});

test('a PolkaVM package starts only after the user enables the experimental runtime', async ({ page }) => {
  const fixture = await polkavmCar();
  await page.route(`**/ipfs/${fixture.cid}?format=car`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/vnd.ipld.car',
      body: Buffer.from(fixture.bytes),
    });
  });
  await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
  await waitForHostInitialization(page);
  const frame = {
    id: 'polkavm-disabled-product',
    url: 'http://polkavm-disabled.app.localhost:5173/',
    artifact: fixture,
  };
  await mountPolkaVmFixture(page, { ...frame, polkaVmEnabled: false });

  const product = page.frameLocator('#polkavm-disabled-product');
  await expect(product.getByTestId('error-page-title')).toHaveText("Couldn't open the app");
  await expect(product.getByTestId('error-page-detail')).toHaveText('Allow native apps in Settings, then reload.');
  await expect(product.locator('#dotli-polkavm-canvas')).toHaveCount(0);

  await mountPolkaVmFixture(page, { ...frame, polkaVmEnabled: true });
  await expect(product.locator('#dotli-polkavm-canvas')).toHaveAttribute('data-polkavm-ready', 'true', {
    timeout: 30_000,
  });
});

test('a WebGPU PolkaVM package selects its web fallback without an adapter', async ({ page }) => {
  const fixture = await webGpuFallbackCar();
  await page.addInitScript(() => {
    if (window.location.hostname === 'polkavm-fallback.app.localhost') {
      Object.defineProperty(navigator, 'gpu', {
        configurable: true,
        value: { requestAdapter: () => Promise.resolve(null) },
      });
    }
  });
  await page.route(`**/ipfs/${fixture.cid}?format=car`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/vnd.ipld.car',
      body: Buffer.from(fixture.bytes),
    });
  });
  await page.goto('http://localhost:5173/', {
    waitUntil: 'domcontentloaded',
  });
  await waitForHostInitialization(page);
  await mountPolkaVmFixture(page, {
    id: 'polkavm-fallback-product',
    url: 'http://polkavm-fallback.app.localhost:5173/',
    artifact: fixture,
  });

  const product = page.frameLocator('#polkavm-fallback-product');
  await expect(product.locator('#webgl-fallback')).toHaveText('WebGL fallback selected');
  await expect(product.locator('#dotli-polkavm-canvas')).toHaveCount(0);
});

test('a PolkaVM package can bypass translation and use the interpreter', async ({ page }) => {
  const fixture = await polkavmCar();
  await page.route(`**/ipfs/${fixture.cid}?format=car`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/vnd.ipld.car',
      body: Buffer.from(fixture.bytes),
    });
  });
  await page.goto('http://localhost:5173/', { waitUntil: 'domcontentloaded' });
  await waitForHostInitialization(page);
  await mountPolkaVmFixture(page, {
    id: 'polkavm-interpreter-product',
    url: 'http://polkavm-fixture.app.localhost:5173/?polkavmMode=interpreter',
    artifact: fixture,
  });

  const canvas = page.frameLocator('#polkavm-interpreter-product').locator('#dotli-polkavm-canvas');
  await expect(canvas).toHaveAttribute('data-polkavm-ready', 'true', {
    timeout: 30_000,
  });
  await expect(canvas).toHaveAttribute('data-polkavm-backend', 'interpreter');
  await expect(canvas).toHaveAttribute('data-polkavm-translation-ms', '0');
  await expect.poll(async () => Number(await canvas.getAttribute('data-polkavm-frames'))).toBeGreaterThan(2);
  await expect(canvas).toHaveAttribute('data-polkavm-startup-stage', 'first-frame');
  await expect.poll(async () => Number(await canvas.getAttribute('data-polkavm-updates'))).toBeGreaterThan(0);
});

test('shows PolkaVM diagnostics inside the docked debug panel', async ({ page }) => {
  const fixture = await polkavmCar();
  await page.route(`**/ipfs/${fixture.cid}?format=car`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/vnd.ipld.car',
      body: Buffer.from(fixture.bytes),
    });
  });
  await page.goto('http://polkavm-fixture.localhost:5173/?debug=true', {
    waitUntil: 'domcontentloaded',
  });

  const panel = page.locator('#truapi-debug-panel');
  await expect(panel).toBeVisible();
  await mountPolkaVmFixture(page, {
    id: 'polkavm-debug-product',
    url: 'http://polkavm-fixture.app.localhost:5173/',
    artifact: fixture,
    style: 'width:100%;height:100%;border:0',
    container: '#app',
    fullReset: true,
  });
  await page.evaluate(() => {
    window.dispatchEvent(
      new CustomEvent('dotli:product-loaded', {
        detail: { label: 'polkavm-fixture', productId: 'polkavm-fixture' },
      }),
    );
  });

  const product = page.frameLocator('#polkavm-debug-product');
  const canvas = product.locator('#dotli-polkavm-canvas');
  await expect(canvas).toHaveAttribute('data-polkavm-ready', 'true', {
    timeout: 30_000,
  });
  await expect(product.locator('#dotli-polkavm-metrics')).toHaveCount(0);

  const runtimeBadge = panel.getByTestId('td-runtime-badge');
  await expect(runtimeBadge).toHaveAttribute('title', /PolkaVM \/ JIT · first frame/);
  await runtimeBadge.click();

  const runtime = panel.getByTestId('td-runtime');
  await expect(runtime).toBeVisible();
  await expect(runtime.locator('[data-runtime-metric="backend"]')).toHaveText('JIT');
  await expect(runtime.locator('[data-runtime-metric="first-frame"]')).not.toHaveText('pending');

  await panel.getByTestId('td-dock').click();
  await expect(panel).toHaveAttribute('data-dock', 'right');
  await expect(runtime).toBeVisible();
});

const doomV2CarPath = process.env['DOTLI_DOOM_V2_CAR'];
const doomV2ManifestPath = process.env['DOTLI_DOOM_V2_MANIFEST'];
const expectedV2Backend = process.env['DOTLI_POLKAVM_EXPECTED_BACKEND'] ?? 'compiler';
const expectedV2Profile = process.env['DOTLI_POLKAVM_EXPECTED_PROFILE'];
const expectedTruapi = process.env['DOTLI_POLKAVM_EXPECTED_TRUAPI'] === '1';
const expectedResize = process.env['DOTLI_POLKAVM_EXPECTED_RESIZE'] === '1';
const expectedMotion = process.env['DOTLI_POLKAVM_EXPECTED_MOTION'] === '1';
const expectedMotionSource = process.env['DOTLI_POLKAVM_EXPECTED_MOTION_SOURCE'] ?? 'pointer';
const pointerLockUnavailable = process.env['DOTLI_POLKAVM_POINTER_LOCK_UNAVAILABLE'] === '1';
const expectedPointerCapture = process.env['DOTLI_POLKAVM_EXPECTED_POINTER_CAPTURE'] === '1';
const expectedInputKeys = (process.env['DOTLI_POLKAVM_INPUT_KEYS'] ?? 'ArrowUp,Space').split(',').filter(Boolean);

test('the canonical Doom App v2 artifact renders with exact manifest bytes', async ({ page }) => {
  test.skip(
    doomV2CarPath === undefined || doomV2ManifestPath === undefined,
    'DOTLI_DOOM_V2_CAR and DOTLI_DOOM_V2_MANIFEST are required',
  );
  await page.addInitScript(
    ({ disablePointerLock, physicalMotion }) => {
      if (disablePointerLock) {
        Object.defineProperty(HTMLCanvasElement.prototype, 'requestPointerLock', {
          configurable: true,
          value: undefined,
        });
      }
      if (physicalMotion) {
        Reflect.set(window, '__dotliMotionPermissionRequests', 0);
        class TestDeviceMotionEvent extends Event {
          static requestPermission(): Promise<'granted'> {
            Reflect.set(
              window,
              '__dotliMotionPermissionRequests',
              Number(Reflect.get(window, '__dotliMotionPermissionRequests') ?? 0) + 1,
            );
            return Promise.resolve('granted');
          }

          readonly accelerationIncludingGravity;
          readonly rotationRate;

          constructor(type: string, init: DeviceMotionEventInit = {}) {
            super(type);
            this.accelerationIncludingGravity = init.accelerationIncludingGravity ?? null;
            this.rotationRate = init.rotationRate ?? null;
          }
        }
        Object.defineProperty(window, 'DeviceMotionEvent', {
          configurable: true,
          value: TestDeviceMotionEvent,
        });
      }
    },
    {
      disablePointerLock: pointerLockUnavailable,
      physicalMotion: expectedMotionSource === 'device',
    },
  );
  if (doomV2CarPath === undefined || doomV2ManifestPath === undefined) {
    throw new Error('Doom v2 qualification requires its CAR and manifest paths');
  }
  const carBytes = await readFile(doomV2CarPath);
  const manifest = await readFile(doomV2ManifestPath, 'utf8');
  const expectedPointerLock = expectedPointerCapture && !pointerLockUnavailable;
  const reader = await CarReader.fromBytes(carBytes);
  const [root] = await reader.getRoots();
  if (root === undefined) {
    throw new Error('Doom v2 CAR has no root');
  }
  const cid = root.toString();
  // Large CARs exceed Chromium's DevTools pipe buffer when fulfilled inline.
  // Redirect only the fixture request; deliver its unchanged bytes over HTTP.
  const server = createServer((_request, response) => {
    response.writeHead(200, {
      'Content-Type': 'application/vnd.ipld.car',
      'Content-Length': String(carBytes.length),
      'Access-Control-Allow-Origin': '*',
    });
    response.end(carBytes);
  });
  try {
    const listening = Promise.withResolvers<undefined>();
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
    await page.route(`**/ipfs/${cid}?format=car`, async route => {
      await route.fulfill({
        status: 302,
        headers: {
          Location: `http://127.0.0.1:${String(address.port)}/`,
          'Access-Control-Allow-Origin': '*',
        },
        body: '',
      });
    });
    await page.goto('http://localhost:5173/', {
      waitUntil: 'domcontentloaded',
    });
    await waitForHostInitialization(page);
    // Complete the host's first-install compatibility probe before loading the CAR.
    await expect
      .poll(async () => page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state), {
        timeout: 60_000,
      })
      .toBe('activated');
    await mountPolkaVmFixture(page, {
      id: 'doom-v2-product',
      url: 'http://doom-v2.app.localhost:5173/',
      artifact: { cid, manifest },
    });

    const canvas = page.frameLocator('#doom-v2-product').locator('#dotli-polkavm-canvas');
    await assertDoomRendering(page, canvas);
    const framesBeforeInput = Number(await canvas.getAttribute('data-polkavm-frames'));
    await canvas.click({ position: { x: 160, y: 100 } });
    const productFrame = page.frames().find(frame => frame.url().includes('doom-v2.app.localhost'));
    if (productFrame === undefined) {
      throw new Error('PolkaVM product frame did not mount');
    }
    if (expectedPointerLock) {
      await assertDoomPointerCapture(page, canvas, productFrame);
    }
    if (expectedMotion) {
      await assertDoomMotion(page, canvas, { productFrame, expectedPointerLock });
    }
    for (const key of expectedInputKeys) {
      await page.keyboard.press(key);
    }
    await expect
      .poll(async () => Number(await canvas.getAttribute('data-polkavm-frames')))
      .toBeGreaterThan(framesBeforeInput);
  } finally {
    await closeDoomFixtureServer(server);
  }
});

async function closeDoomFixtureServer(server: Server): Promise<void> {
  if (!server.listening) {
    return;
  }
  const closed = Promise.withResolvers<undefined>();
  server.close(error => {
    if (error !== undefined) {
      closed.reject(error);
    } else {
      closed.resolve(undefined);
    }
  });
  server.closeAllConnections();
  await closed.promise;
}

async function assertDoomRendering(page: Page, canvas: Locator): Promise<void> {
  await expect(canvas).toHaveAttribute('data-polkavm-ready', 'true', {
    timeout: 60_000,
  });
  await expect
    .poll(async () => Number(await canvas.getAttribute('data-polkavm-frames')), {
      timeout: 60_000,
    })
    .toBeGreaterThan(2);
  await expect(canvas).toHaveAttribute('data-polkavm-backend', expectedV2Backend);
  if (expectedV2Profile !== undefined) {
    await expect(canvas).toHaveAttribute('data-polkavm-profile', expectedV2Profile);
  }
  const usesWebGpu = expectedV2Profile === 'webgpu-raster' || expectedV2Profile === 'webgpu';
  if (expectedV2Profile === 'tri2d') {
    await expect.poll(async () => Number(await canvas.getAttribute('data-polkavm-tri2d-draws'))).toBeGreaterThan(0);
  } else if (usesWebGpu) {
    await expect(canvas).toHaveAttribute('data-polkavm-gpu', 'ready');
  }
  if (expectedTruapi) {
    await expect
      .poll(async () => Number(await canvas.getAttribute('data-polkavm-host-frame-requests')))
      .toBeGreaterThan(0);
    await expect
      .poll(async () => Number(await canvas.getAttribute('data-polkavm-host-frame-responses')))
      .toBeGreaterThan(0);
  }
  if (expectedResize) {
    const framesBeforeResize = Number(await canvas.getAttribute('data-polkavm-frames'));
    await page.locator('#doom-v2-product').evaluate(iframe => {
      iframe.style.width = '100vw';
      iframe.style.height = '100vh';
    });
    await page.setViewportSize({ width: 960, height: 640 });
    await expect
      .poll(async () => Number(await canvas.getAttribute('data-polkavm-frames')))
      .toBeGreaterThan(framesBeforeResize);
    await expect(canvas).toHaveAttribute('data-polkavm-ready', 'true');
    if (usesWebGpu) {
      await expect(canvas).toHaveAttribute('data-polkavm-gpu', 'ready');
    }
  }
}

async function assertDoomPointerCapture(page: Page, canvas: Locator, productFrame: Frame): Promise<void> {
  // Doom owns capture. Enter a level before expecting the guest to arm it.
  for (const key of ['Escape', 'Enter', 'Enter', 'Enter']) {
    await page.keyboard.press(key);
  }
  const pointerOwner = () => productFrame.evaluate(() => document.pointerLockElement?.id ?? null);
  await expect(canvas).toHaveAttribute('data-polkavm-pointer-capture-armed', 'true', { timeout: 60_000 });
  await canvas.click({ position: { x: 160, y: 100 } });
  await expect.poll(pointerOwner).toBe('dotli-polkavm-canvas');
  await page.keyboard.press('Escape');
  await expect.poll(pointerOwner).toBeNull();
  await canvas.click({ position: { x: 160, y: 100 } });
  await expect.poll(pointerOwner).toBeNull();
  await page.keyboard.press('Escape');
  await expect(canvas).toHaveAttribute('data-polkavm-pointer-capture-armed', 'true', { timeout: 60_000 });
  await canvas.click({ position: { x: 160, y: 100 } });
  await expect.poll(pointerOwner).toBe('dotli-polkavm-canvas');
}

async function assertDoomMotion(
  page: Page,
  canvas: Locator,
  { productFrame, expectedPointerLock }: { productFrame: Frame; expectedPointerLock: boolean },
): Promise<void> {
  if (expectedMotionSource === 'device') {
    await productFrame.evaluate(() => {
      window.dispatchEvent(
        new DeviceMotionEvent('devicemotion', {
          accelerationIncludingGravity: { x: 0, y: 0, z: 9.80665 },
          rotationRate: { alpha: 0, beta: 0, gamma: 0 },
        }),
      );
      window.dispatchEvent(
        new DeviceMotionEvent('devicemotion', {
          accelerationIncludingGravity: { x: -9.80665 * 0.4, y: 0, z: 9 },
          rotationRate: { alpha: 0, beta: 0, gamma: 0 },
        }),
      );
    });
    await expect
      .poll(async () =>
        productFrame.evaluate(() => Number(Reflect.get(window, '__dotliMotionPermissionRequests') ?? 0)),
      )
      .toBeGreaterThan(0);
  } else if (expectedPointerLock) {
    await productFrame.evaluate(() => {
      const target = document.querySelector('#dotli-polkavm-canvas');
      if (!(target instanceof HTMLCanvasElement)) {
        throw new Error('PolkaVM canvas is unavailable');
      }
      target.dispatchEvent(new PointerEvent('pointermove', { movementX: 1, movementY: 1 }));
      target.dispatchEvent(new PointerEvent('pointermove', { movementX: 24, movementY: -12 }));
    });
  } else {
    const bounds = await canvas.boundingBox();
    if (bounds === null) {
      throw new Error('PolkaVM canvas has no browser bounds');
    }
    await page.mouse.move(bounds.x + bounds.width / 3, bounds.y + bounds.height / 2);
    await page.mouse.move(bounds.x + (bounds.width * 2) / 3, bounds.y + bounds.height / 2);
  }
  await expect.poll(async () => Number(await canvas.getAttribute('data-polkavm-motion-samples'))).toBeGreaterThan(0);
  await expect(canvas).toHaveAttribute('data-polkavm-motion-source', expectedMotionSource);
}

test('touch and wheel gestures reach the guest without scrolling the host page', async ({ page }) => {
  const fixture = await polkavmCar();
  await page.route(`**/ipfs/${fixture.cid}?format=car`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/vnd.ipld.car',
      body: Buffer.from(fixture.bytes),
    });
  });
  await page.goto('http://polkavm-fixture.localhost:5173/', { waitUntil: 'domcontentloaded' });
  await waitForHostInitialization(page);
  // Input records reach the guest through the runtime worker, so recording the
  // worker traffic is the only way to observe what the guest actually received.
  await page.addInitScript(() => {
    const scope = window as typeof window & {
      __polkavmInput?: number[][];
    };
    scope.__polkavmInput = [];
    // eslint-disable-next-line @typescript-eslint/unbound-method -- The wrapper calls the saved native method with its original Worker receiver.
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker, message: unknown, transfer?: unknown): void {
      const record = message as { type?: unknown; bytes?: unknown };
      if (record.type === 'input' && ArrayBuffer.isView(record.bytes)) {
        scope.__polkavmInput?.push(Array.from(new Uint8Array(record.bytes.buffer.slice(0))));
      }
      (post as (message: unknown, transfer?: unknown) => void).call(this, message, transfer);
    } as typeof Worker.prototype.postMessage;
  });
  await mountPolkaVmFixture(page, {
    id: 'polkavm-product',
    url: 'http://polkavm-fixture.app.localhost:5173/?polkavmMode=interpreter',
    artifact: fixture,
    style: 'width:100%;height:100%;border:0',
    container: '#app',
    fullReset: true,
  });

  const product = page.frameLocator('#polkavm-product');
  const canvas = product.locator('#dotli-polkavm-canvas');
  await expect(canvas).toHaveAttribute('data-polkavm-ready', 'true', {
    timeout: 30_000,
  });

  const productFrame = page.frames().find(frame => frame.url().includes('polkavm-fixture.app.localhost'));
  if (productFrame === undefined) {
    throw new Error('PolkaVM product frame did not mount');
  }
  const gesture = await productFrame.evaluate(() => {
    const scope = window as typeof window & { __polkavmInput?: number[][] };
    const target = document.querySelector('#dotli-polkavm-canvas');
    if (!(target instanceof HTMLCanvasElement)) {
      throw new Error('PolkaVM canvas is unavailable');
    }
    const bounds = target.getBoundingClientRect();
    const touch = (type: string, pointerId: number, isPrimary: boolean, offsetY: number): void => {
      target.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId,
          pointerType: 'touch',
          isPrimary,
          button: 0,
          buttons: type === 'pointerup' || type === 'pointercancel' ? 0 : 1,
          clientX: bounds.left + bounds.width / 2,
          clientY: bounds.top + bounds.height / 2 + offsetY,
        }),
      );
    };
    const before = scope.__polkavmInput?.length ?? 0;
    touch('pointerdown', 1, true, 0);
    touch('pointermove', 1, true, -40);
    // A second finger keeps an independent stable contact identity.
    touch('pointerdown', 2, false, 120);
    touch('pointermove', 2, false, 120);
    // The browser claims the gesture and never sends `pointerup`.
    touch('pointercancel', 1, true, -40);
    touch('pointerup', 2, false, 120);
    const wheelDefaultPrevented = !target.dispatchEvent(
      new WheelEvent('wheel', {
        bubbles: true,
        cancelable: true,
        deltaMode: WheelEvent.DOM_DELTA_PIXEL,
        deltaX: 7,
        deltaY: 23,
      }),
    );
    const records = (scope.__polkavmInput ?? []).slice(before);
    return {
      touches: records
        .filter(record => (record[0] ?? 0) >= 18 && (record[0] ?? 0) <= 21)
        .map(record => record.slice(0, 2)),
      wheels: records
        .filter(record => record[0] === 14)
        .map(record => {
          const bytes = Uint8Array.from(record);
          const view = new DataView(bytes.buffer);
          return [view.getInt16(2, true), view.getInt16(4, true)];
        }),
      wheelDefaultPrevented,
      captured: target.hasPointerCapture(1) || target.hasPointerCapture(2),
      scrollTop: document.scrollingElement?.scrollTop ?? 0,
    };
  });

  expect(gesture.touches).toEqual([
    [18, 0],
    [19, 0],
    [18, 1],
    [19, 1],
    [21, 0],
    [20, 1],
  ]);
  expect(gesture.wheels).toEqual([[-7, -23]]);
  expect(gesture.wheelDefaultPrevented).toBe(true);
  expect(gesture.captured).toBe(false);
  expect(gesture.scrollTop).toBe(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  // The browser only routes a touch drag to the guest when the canvas claims
  // every gesture; otherwise it pans and cancels the pointer stream instead.
  expect(await canvas.evaluate(element => getComputedStyle(element).touchAction)).toBe('none');
  expect(
    await page.evaluate(() => {
      const body = getComputedStyle(document.body);
      return { overflow: body.overflow, overscroll: body.overscrollBehaviorY };
    }),
  ).toEqual({ overflow: 'hidden', overscroll: 'none' });
});

test('a consented runtime-registered file restarts the same PolkaVM iframe', async ({ page }) => {
  test.setTimeout(120_000);
  const fixture = await fileInputCar();
  const port = process.env['DOTLI_TEST_PORT'] ?? '5173';
  await page.route(`**/ipfs/${fixture.cid}?format=car`, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/vnd.ipld.car',
      body: Buffer.from(fixture.bytes),
    });
  });
  await page.goto(`http://polkavm-file.localhost:${port}/dotli-network.js`, {
    waitUntil: 'domcontentloaded',
  });
  await mountPolkaVmFixture(page, {
    id: 'polkavm-file-product',
    url: `http://polkavm-file.app.localhost:${port}/`,
    artifact: fixture,
    style: 'width:100vw;height:100vh;border:0',
  });

  const product = page.frameLocator('#polkavm-file-product');
  const canvas = product.locator('#dotli-polkavm-canvas');
  await expect(canvas).toHaveAttribute('data-polkavm-ready', 'true', {
    timeout: 30_000,
  });
  // The manifest declares no handlers: Open file appears only once the guest's
  // `host_file_register` registration reaches the host.
  const openFile = product.locator('#dotli-polkavm-file-open');
  await product.locator('#dotli-polkavm-menu-open').click();
  await expect(openFile).toBeVisible();
  const picker = product.locator('input[type="file"]');
  await expect(picker).toHaveAttribute('accept', '.bin');

  const originalCanvas = await canvas.elementHandle();
  const originalIframe = await page.locator('#polkavm-file-product').elementHandle();
  await picker.setInputFiles({
    name: 'game.bin',
    mimeType: 'application/octet-stream',
    buffer: Buffer.alloc(64, 0xa5),
  });
  const consent = product.locator('.dotli-file-consent-backdrop .dotli-file-consent');
  await expect(consent).toContainText('game.bin · 0.1 KiB');
  await expect(consent).toContainText('Cartridge');
  await consent.locator('.dotli-file-consent-approve').click();

  // Only the runtime's `file-input-delivery` relaunch outcome restarts the execution.
  await expect.poll(() => originalCanvas.evaluate(element => element.isConnected)).toBe(false);
  expect(await originalIframe.evaluate(element => element.isConnected)).toBe(true);
  await expect(canvas).toHaveAttribute('data-polkavm-ready', 'true', {
    timeout: 30_000,
  });
  await product.locator('#dotli-polkavm-menu-open').click();
  await expect(openFile).toBeEnabled();
});
