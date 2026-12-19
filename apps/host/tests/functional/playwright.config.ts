// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineConfig } from '@playwright/test';
import { baseConfig, previewServer } from '../playwright.base.config.js';

// One by default: every cold load downloads a ~14 MB CAR from an uncached gateway, so parallel workers only
// contend for it. Raise once paritytech/devops#5734 is fixed.
const WORKERS = Number(process.env['FUNCTIONAL_WORKERS'] ?? '1');

const NETWORK_SPECS = '**/src/**/__tests__/functional/**/resolution.spec.ts';
const QUALIFICATION_SPEC = '**/tests/functional/polkavm-qualification.spec.ts';
const POLKAVM_DEBUG_TAG = /@polkavm-debug\b/u;

export default defineConfig({
  ...baseConfig,
  testDir: '../..',
  testMatch: ['**/src/**/__tests__/functional/**/*.spec.ts', '**/tests/functional/**/*.spec.ts'],
  globalSetup: './globalSetup.ts',
  outputDir: './test-results',
  use: { ...baseConfig.use, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  timeout: 900_000,
  // One preview server per worker: its metrics buffer and mode-sync store are process-wide, and tests must not
  // share them.
  workers: WORKERS,
  fullyParallel: true,
  webServer: Array.from({ length: WORKERS }, (_, i) => {
    const port = String(5173 + i);
    return {
      ...previewServer,
      url: `http://localhost:${port}`,
      env: { PORT: port },
    };
  }),
  projects: [
    {
      name: 'functional',
      testIgnore: [NETWORK_SPECS, QUALIFICATION_SPEC],
      grepInvert: POLKAVM_DEBUG_TAG,
    },
    // Many loads over the real network, whose peers and gateways stall now and then, so a test gets two more tries.
    { name: 'network', testMatch: NETWORK_SPECS, retries: 2 },
    {
      name: 'polkavm-debug',
      testMatch: '**/tests/functional/polkavm.spec.ts',
      grep: POLKAVM_DEBUG_TAG,
    },
    { name: 'polkavm-qualification', testMatch: QUALIFICATION_SPEC },
  ],
  reporter: [['list']],
});
