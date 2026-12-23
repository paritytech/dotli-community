// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import { seedBackend, type Backend } from '../functional/fixtures/settings.js';
import { assertPolkaVmContract, observeSandboxContract } from '../functional/helpers/polkavm-contract.js';

const PORT = process.env['PERF_PORT'] ?? '5173';
const DOOM_URL = `http://doom.localhost:${PORT}/`;
const QUAKE_URL = `http://quake.localhost:${PORT}/`;
const DUKE_URL = `http://duke.localhost:${PORT}/`;

type DoomMetrics = {
  backend: string | null;
  cacheHit: boolean;
  translationMs: number;
  compilationMs: number;
  startupMs: number;
  firstFrameMs: number;
  frames: number;
  fps: number;
  updates: number;
  updateP50Ms: number;
  updateP95Ms: number;
  updateMaxMs: number;
  audioChunks: number;
  audioSamples: number;
};

async function readMetrics(canvas: Locator): Promise<DoomMetrics> {
  const number = async (name: string): Promise<number> => Number((await canvas.getAttribute(name)) ?? 0);
  return {
    backend: await canvas.getAttribute('data-polkavm-backend'),
    cacheHit: (await canvas.getAttribute('data-polkavm-cache-hit')) === 'true',
    translationMs: await number('data-polkavm-translation-ms'),
    compilationMs: await number('data-polkavm-compilation-ms'),
    startupMs: await number('data-polkavm-startup-ms'),
    firstFrameMs: await number('data-polkavm-first-frame-ms'),
    frames: await number('data-polkavm-frames'),
    fps: await number('data-polkavm-fps'),
    updates: await number('data-polkavm-updates'),
    updateP50Ms: await number('data-polkavm-update-p50-ms'),
    updateP95Ms: await number('data-polkavm-update-p95-ms'),
    updateMaxMs: await number('data-polkavm-update-max-ms'),
    audioChunks: await number('data-polkavm-audio-chunks'),
    audioSamples: await number('data-polkavm-audio-samples'),
  };
}

async function launchDoom(page: Page, backend: Backend = 'rpc-gateway'): Promise<void> {
  await seedBackend(page, backend);
  await page.goto(DOOM_URL, { waitUntil: 'domcontentloaded' });
}

test('doom.paseo receives its required App v2 manifest over smoldot', async ({ page }) => {
  test.setTimeout(180_000);
  await observeSandboxContract(page, DOOM_URL);
  await launchDoom(page, 'smoldot-direct');

  const productFrame = page.locator('iframe[src*="doom.app.localhost"]');
  await assertPolkaVmContract(productFrame, {
    label: 'doom.paseo',
    timeout: 120_000,
    chainBackend: 'smoldot-direct',
  });

  const canvas = productFrame.contentFrame().locator('#dotli-polkavm-canvas');
  await expect(canvas).toHaveAttribute('data-polkavm-ready', 'true', {
    timeout: 60_000,
  });
});

test('quake.paseo advances frames through the translated runtime', async ({ page }) => {
  test.setTimeout(180_000);
  await seedBackend(page, 'smoldot-direct');
  await page.goto(QUAKE_URL, { waitUntil: 'domcontentloaded' });

  const canvas = page.frameLocator('iframe[src*="quake.app.localhost"]').locator('#dotli-polkavm-canvas');
  await expect(canvas).toHaveAttribute('data-polkavm-ready', 'true', {
    timeout: 120_000,
  });
  await expect
    .poll(async () => Number(await canvas.getAttribute('data-polkavm-frames')), {
      timeout: 30_000,
    })
    .toBeGreaterThan(120);
  expect(await canvas.getAttribute('data-polkavm-backend')).toBe('compiler');
});

test('duke.paseo continues across bounded translated hostcall slices', async ({ page }) => {
  test.setTimeout(180_000);
  await seedBackend(page, 'smoldot-direct');
  await page.goto(DUKE_URL, { waitUntil: 'domcontentloaded' });

  const product = page.frameLocator('iframe[src*="duke.app.localhost"]');
  const canvas = product.locator('#dotli-polkavm-canvas');
  await expect(canvas).toHaveAttribute('data-polkavm-ready', 'true', {
    timeout: 120_000,
  });
  await expect
    .poll(async () => Number(await canvas.getAttribute('data-polkavm-updates')), {
      timeout: 30_000,
    })
    .toBeGreaterThan(120);
  await expect
    .poll(async () => Number(await canvas.getAttribute('data-polkavm-frames')), {
      timeout: 30_000,
    })
    .toBeGreaterThan(120);
  await expect(product.locator('body')).not.toContainText('exceeded hostcall budget');
  expect(await canvas.getAttribute('data-polkavm-backend')).toBe('compiler');
  await canvas.click();
  await page.waitForTimeout(8_000);
  const audioBefore = Number(await canvas.getAttribute('data-polkavm-audio-samples'));
  await page.waitForTimeout(8_000);
  const audioAfter = Number(await canvas.getAttribute('data-polkavm-audio-samples'));
  expect(audioAfter - audioBefore).toBeGreaterThan(300_000);
  await expect(canvas).toHaveAttribute('data-polkavm-audio-nonzero', 'true');
});

test('doom.paseo is playable through the real-time PolkaVM to Wasm translator', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await launchDoom(page);
  const productFrame = page.locator('iframe[src*="doom.app.localhost"]');
  await expect(productFrame).toBeAttached({ timeout: 60_000 });
  const product = page.frameLocator('iframe[src*="doom.app.localhost"]');
  const canvas = product.locator('#dotli-polkavm-canvas');
  await expect(canvas).toHaveAttribute('data-polkavm-ready', 'true', {
    timeout: 60_000,
  });
  await canvas.click();
  await page.keyboard.down('w');
  await page.waitForTimeout(750);
  await page.keyboard.up('w');
  await page.keyboard.press('Space');
  await expect
    .poll(async () => Number(await canvas.getAttribute('data-polkavm-updates')), {
      timeout: 20_000,
    })
    .toBeGreaterThanOrEqual(300);

  const cold = await readMetrics(canvas);
  expect(cold.backend).toBe('compiler');
  // The guest targets 35 tics/sec. A >=500ms FPS display sample fluctuates
  // around that cap; qualify sustained presentation, not a favorable sample.
  const cadence = await canvas.evaluate(async element => {
    const framesBefore = Number(element.getAttribute('data-polkavm-frames'));
    const startedAt = performance.now();
    await new Promise<void>(resolve => setTimeout(resolve, 30_000));
    return {
      frames: Number(element.getAttribute('data-polkavm-frames')) - framesBefore,
      elapsedMs: performance.now() - startedAt,
    };
  });
  await testInfo.attach('doom-polkavm-cadence.json', {
    body: Buffer.from(JSON.stringify(cadence, null, 2)),
    contentType: 'application/json',
  });
  // One frame of sampling-boundary tolerance; do not round the FPS metric.
  expect(cadence.frames + 1).toBeGreaterThanOrEqual((cadence.elapsedMs * 35) / 1000);
  expect(cold.updateP95Ms).toBeLessThan(28.6);
  expect(cold.firstFrameMs).toBeLessThan(3_000);
  expect(cold.audioChunks).toBeGreaterThan(0);
  expect(cold.audioSamples).toBeGreaterThan(0);
  await testInfo.attach('doom-polkavm-cold-metrics.json', {
    body: Buffer.from(JSON.stringify(cold, null, 2)),
    contentType: 'application/json',
  });
  await testInfo.attach('doom-polkavm.png', {
    body: await productFrame.screenshot(),
    contentType: 'image/png',
  });

  const sandboxUrl = await productFrame.getAttribute('src');
  expect(sandboxUrl).not.toBeNull();
  await productFrame.evaluate((iframe, url) => {
    if (iframe instanceof HTMLIFrameElement && url !== null) {
      iframe.src = url;
    }
  }, sandboxUrl);
  await expect(canvas).toHaveAttribute('data-polkavm-ready', 'true', {
    timeout: 60_000,
  });
  await expect(canvas).toHaveAttribute('data-polkavm-cache-hit', 'true', {
    timeout: 60_000,
  });
  const warm = await readMetrics(canvas);
  expect(warm.backend).toBe('compiler');
  expect(warm.translationMs).toBe(0);
  expect(warm.firstFrameMs).toBeLessThan(1_000);
  await testInfo.attach('doom-polkavm-warm-metrics.json', {
    body: Buffer.from(JSON.stringify(warm, null, 2)),
    contentType: 'application/json',
  });
});
