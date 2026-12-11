// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineConfig } from '@playwright/test';
import { baseConfig, previewServer } from '../playwright.base.config.js';

const PORT = process.env['PERF_PORT'] ?? '5173';

export default defineConfig({
  ...baseConfig,
  testDir: '.',
  timeout: 900_000,
  retries: 0,
  use: {
    ...baseConfig.use,
    baseURL: `http://browse.localhost:${PORT}`,
  },
  webServer: {
    ...previewServer,
    url: `http://localhost:${PORT}`,
    env: { PORT },
    reuseExistingServer: false,
  },
  reporter: [['list']],
});
