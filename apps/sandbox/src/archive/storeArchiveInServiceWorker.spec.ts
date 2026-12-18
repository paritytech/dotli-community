// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';

import { NoServiceWorkerError, SANDBOX_ERRORS } from '../kit/errors.js';
import { storeArchiveInServiceWorker } from './storeArchiveInServiceWorker.js';

const FILES = { 'index.html': new Uint8Array([60]), 'app.js': new Uint8Array([59]) };

describe('storeArchiveInServiceWorker', () => {
  it('As a visitor in a browser with no service workers, I open the product and the load fails as an unsupported browser', async () => {
    // Given a page with no service worker container
    const container = null;

    // When
    const stored = storeArchiveInServiceWorker({ container, files: FILES, pagePath: '/' });

    // Then
    await expect(stored).rejects.toBeInstanceOf(NoServiceWorkerError);
  });

  it('As a visitor whose service worker could not start, I open the product and the load fails instead of writing a page with no files', async () => {
    // Given a page no service worker controls
    const container = { controller: null };

    // When
    const stored = storeArchiveInServiceWorker({ container, files: FILES, pagePath: '/' });

    // Then
    await expect(stored).rejects.toThrow(SANDBOX_ERRORS.SW_NOT_CONTROLLING);
  });
});
