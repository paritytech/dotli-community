// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { packArchive, type ArchiveFiles } from '@dotli/content';

import { handOverArchive, type ArchiveWorker } from './handOverArchive.js';
import { NoServiceWorkerError, SANDBOX_ERRORS } from '../kit/errors.js';

type Params = {
  /**
   * The page's service worker container, `null` in a browser without service workers. Its controller takes the
   * handoff.
   */
  container: { controller: ArchiveWorker | null } | null;
  /** The archive's files, by path. */
  files: ArchiveFiles;
  /** The path the page is written at. */
  pagePath: string;
};

/**
 * Hands `files` to the worker that controls the page. Before document.write(), or sub-resource requests fall through
 * to nginx's HTML fallback. The page written without a worker cannot load its files, so it rejects with a
 * `NoServiceWorkerError` when the browser has no service workers, and with `SW_NOT_CONTROLLING` when no worker controls
 * the page. It rejects with the handoff's own error when the worker refuses or never acknowledges the archive.
 */
export async function storeArchiveInServiceWorker({ container, files, pagePath }: Params): Promise<void> {
  if (container === null) {
    throw new NoServiceWorkerError();
  }
  const worker = container.controller;
  if (worker === null) {
    throw new Error(SANDBOX_ERRORS.SW_NOT_CONTROLLING);
  }

  await handOverArchive({ worker, archive: packArchive(files), pagePath });
}
