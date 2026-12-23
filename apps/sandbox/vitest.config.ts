// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineConfig } from 'vitest/config';
import solid from '@solidjs/vite-plugin';
import { inlineScript } from '@config/vite/inline-script';
import { TEST_DEFINES } from '@config/vite/test-defines';

export default defineConfig({
  // The checker injector inlines its head script, bundled as the build does.
  plugins: [inlineScript(), solid()],
  test: {
    globals: false,
    name: 'sandbox',
    include: ['src/**/*.spec.{ts,tsx}', 'src/**/*.test.ts', 'tests/**/*.test.ts'],
    environment: 'node',
  },
  define: {
    ...TEST_DEFINES,
    'import.meta.env.DEV': 'false',
    'import.meta.env.VITE_APP_DEBUG': '"true"',
    'import.meta.env.VITE_METRICS': '"true"',
  },
});
