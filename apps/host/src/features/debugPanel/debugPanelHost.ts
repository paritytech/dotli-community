// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The page as the debug panel reads it. Loaded only with the panel, so the diagnostics and the archive reader stay out
// of the boot chunk.

import type { DebugPanelHost } from '@dotli/truapi-debug-ui';
import { hostArchiveReader } from '../chains/index.js';
import { productFrameLayout, type ProductFrameLayout } from '../page/index.js';
import { topbarState } from '../page/index.js';
import { closeDebugMode } from '../debug/index.js';
import { authControl } from '../account/index.js';
import { authState } from '../account/index.js';
import { pageDiagnostics } from './createPageDiagnostics.js';
import { productState } from '../page/index.js';
import { walletModeState } from '../account/index.js';
import { loadDebugLocalAccount, testAccountEnabled } from '../account/index.js';

type Params = {
  /** The frame layout the panel's dock takes its room from. */
  layout: Pick<ProductFrameLayout, 'setDockInset'>;
  localAccount: DebugPanelHost['localAccount'];
};

/** Builds the page as the debug panel reads it, with the panel's dock reserved on `layout`. */
export function createDebugPanelHost({ layout, localAccount }: Params): DebugPanelHost {
  return {
    product: productState.store,
    auth: authState.store,
    walletMode: walletModeState.store,
    walletSwitch: { importPhrase: authControl.importPhrase, usePolkadotApp: authControl.logout },
    testAccountEnabled,
    localAccount,
    diagnostics: pageDiagnostics,
    archive: cid => hostArchiveReader.read(cid),
    contentInsets: { top: 'var(--content-top)', bottom: 'var(--content-bottom)' },
    topbarPresent: () => topbarState.get().present,
    reportDockInset(inset) {
      layout.setDockInset(inset, 'debug');
    },
    leaveDebugMode: closeDebugMode,
  };
}

/** The page's, docked on the page's product frame layout. */
export async function loadDebugPanelHost(): Promise<DebugPanelHost> {
  return createDebugPanelHost({ layout: productFrameLayout, localAccount: await loadDebugLocalAccount() });
}
