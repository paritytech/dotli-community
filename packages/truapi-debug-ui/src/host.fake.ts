// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// A host for the debug panel with no page behind it. Its stores start as a fresh page's, and a test sets them.

import { atom, type ReadableAtom, type WritableAtom } from 'nanostores';
import type { DebugPanelHost, DiagnosticsRow, DockInset, HostAuth, HostProduct, HostWalletMode } from './host.js';

export type FakeDebugPanelHost = {
  host: DebugPanelHost;
  product: WritableAtom<HostProduct>;
  auth: WritableAtom<HostAuth>;
  walletMode: WritableAtom<HostWalletMode>;
  topbarPresent: WritableAtom<boolean>;
  /** The last room the panel took from the product frame. */
  dockInset: ReadableAtom<DockInset>;
  /** Every room the panel reported, oldest first. */
  dockReports: readonly DockInset[];
  /** How often the panel asked to leave debug mode. */
  leaveRequests: () => number;
};

const ROWS: DiagnosticsRow[] = [
  ['Site', 'app.dot.li', true],
  ['Build', '1.4.0 (abc1234)'],
];

/** `parts` replace the host's own, such as a recording wallet switch. */
export function fakeDebugPanelHost(parts: Partial<DebugPanelHost> = {}): FakeDebugPanelHost {
  const product = atom<HostProduct>({ status: 'none' });
  const auth = atom<HostAuth>({ tag: 'Restoring' });
  const walletMode = atom<HostWalletMode>({ mode: 'app', failure: null });
  const topbarPresent = atom(false);
  const dockInset = atom<DockInset>({ right: 0, bottom: 0 });
  const dockReports: DockInset[] = [];
  let leaves = 0;
  const host: DebugPanelHost = {
    product,
    auth,
    walletMode,
    walletSwitch: { importPhrase: () => undefined, usePolkadotApp: () => undefined },
    testAccountEnabled: atom(false),
    localAccount: {
      createPhrase: () => '',
      saveNew: () => Promise.resolve('reloading'),
      identityAvailable: () => false,
      readUsername: () => Promise.resolve(null),
      checkUsername: () => Promise.resolve({ status: 'unavailable', reason: 'Not available' }),
      claimUsername: () => Promise.reject(new Error('Username registration is not available')),
      readAllowances: () => Promise.reject(new Error('Allowances are not available')),
    },
    diagnostics: {
      snapshot: () => ({
        rows: ROWS.map((row): DiagnosticsRow => [...row]),
        productLabel: null,
        lightClientVersion: '0.3.1',
        polkadotApi: [],
        parityTruapi: [],
      }),
      report: ({ rows }) => Promise.resolve(rows.map(([label, value]) => `${label}: ${value}`).join('\n')),
      openIssue: () => undefined,
    },
    archive: () => Promise.resolve({}),
    contentInsets: { top: '0px', bottom: '0px' },
    topbarPresent: () => topbarPresent.get(),
    reportDockInset,
    leaveDebugMode,
    ...parts,
  };
  return { host, product, auth, walletMode, topbarPresent, dockInset, dockReports, leaveRequests: () => leaves };

  function reportDockInset(inset: DockInset): void {
    dockReports.push(inset);
    dockInset.set(inset);
  }

  function leaveDebugMode(): void {
    leaves += 1;
  }
}
