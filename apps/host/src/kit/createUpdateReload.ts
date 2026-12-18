// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The tab's one reload per build for a newer release, and the screen that says so.

import { pageSessionStorage } from '@dotli/shared';
import { showError } from '@dotli/ui';
import { createClaimedReload, type ClaimedReloadParams } from './createClaimedReload.js';

type Params = Pick<ClaimedReloadParams, 'store' | 'timers' | 'reload'> & {
  /** The build that claims the reload. This page's build by default, one fixed id without a commit. */
  build?: string;
  /** Shows the screen that says the page reloads for an update. The page's error screen by default. */
  show?: () => void;
};

/** Builds the update reload over `store`. */
export function createUpdateReload({
  store,
  build = import.meta.env.VITE_COMMIT_SHA ?? 'dev',
  timers,
  show = showUpdateLoading,
  reload,
}: Params) {
  const claimedReload = createClaimedReload({
    key: 'dotli:update-reload',
    store,
    reason: 'app_update',
    show,
    timers,
    reload,
  });

  function start(): boolean {
    return claimedReload.start(build);
  }

  return {
    /**
     * Claims this build's one reload of the tab and, when the claim holds, shows the screen that says so and reloads
     * the page about a second later. True when the claim holds. A build that already claimed it, or a tab that cannot
     * store the claim, gets false and nothing shown. Throws what showing the screen throws, before the reload is set.
     */
    start,
  };
}

export type UpdateReload = ReturnType<typeof createUpdateReload>;

/** The page's update reload, claimed in the tab's session storage. */
export const updateReload = createUpdateReload({ store: pageSessionStorage });

function showUpdateLoading(): void {
  // No buttons, since the page is already doing what a Reload button would.
  showError('Loading the new version of dot.li', { detail: 'dot.li was updated since this page loaded.' });
}
