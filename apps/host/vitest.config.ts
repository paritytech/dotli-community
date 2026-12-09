// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineConfig } from 'vitest/config';
import solid from '@solidjs/vite-plugin';
import { TEST_DEFINES } from '@config/vite/test-defines';
import { truapiSigningWorker } from '@config/vite/truapi-signing-worker';

// Unit specs sit beside their module and run under Node. The functional tests of the host's views, the islands and the
// shell's DOM bindings run under happy-dom. The Playwright suites have their own configs.
export default defineConfig({
  plugins: [solid(), truapiSigningWorker()],
  // `npm run link:truapi` points @parity/truapi-provider outside the workspace, and Vite's strict file serving would
  // refuse its `?url` wasm import.
  server: { fs: { strict: false } },
  test: {
    globals: false,
    projects: [
      {
        extends: true,
        test: {
          name: 'host:unit',
          include: ['src/**/*.spec.{ts,tsx}', 'tests/e2e/helpers/*.spec.ts'],
          // The Playwright suites in __tests__ also end in .spec.ts.
          exclude: ['src/**/__tests__/**'],
          environment: 'node',
          // Specs read metrics through a recorder nobody else binds.
          setupFiles: ['@dotli/metrics/testing/setup'],
        },
        // Island bindings run Solid, and Node's own conditions pick its server build, whose effects never re-run.
        ssr: { resolve: { conditions: ['browser', 'development'] } },
      },
      {
        extends: true,
        test: {
          name: 'host:functional',
          include: ['src/**/__tests__/functional/**/*.test.{ts,tsx}'],
          environment: 'happy-dom',
          setupFiles: ['tests/setup.ts'],
        },
      },
    ],
  },
  define: {
    ...TEST_DEFINES,
    // On, so tests assert the span tree against a fake Sentry, not the inert handles of a build without metrics.
    'import.meta.env.VITE_METRICS': '"true"',
    'import.meta.env.VITE_RESOLUTION_SAMPLE_RATE': '"1"',
  },
});
