// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// What the debug panel reads of the host page and asks of it, so the panel imports none of the page's stores or
// layers.

import type { ReadableAtom } from 'nanostores';
import type { ArchiveFiles } from '@dotli/content';
import type { WalletAllowanceSnapshot } from '@dotli/truapi-debug';

/** The product on show. Only a dotNS product has a CID. */
export type HostProduct =
  { status: 'loaded'; cid?: string | undefined; productId?: string } | { status: 'none' | 'error' };

/** The login state. Its session is read only while `tag` is `Connected`. */
export type HostAuth = {
  tag: string;
  session?: { identityAccountId?: string | undefined; liteUsername?: string | undefined };
};

export type HostWalletMode = {
  mode: 'app' | 'local';
  /** Why local mode could not start on this boot. */
  failure: string | null;
};

/**
 * The page's sign-in, where the page takes it: its sign-in window, or its own modal on a page that pairs in place. Each
 * call opens it before it returns, so a click handler calls it with no wait.
 */
export type WalletSwitch = {
  /** Opens the page's recovery phrase view, where the phrase is typed. */
  importPhrase(): void;
  /** Signs out, so every app on the domain signs with Polkadot App again. */
  usePolkadotApp(): void;
};

export type UsernameClaimStage = 'authenticating' | 'submitting' | 'confirming';
export type UsernameAvailability =
  { status: 'available'; digits: readonly number[] } | { status: 'unavailable'; reason: string };

/** Local account operations live in the host; the only phrase displayed is one generated for backup. */
export type DebugLocalAccount = {
  createPhrase(): string;
  saveNew(phrase: string): Promise<'reloading' | 'already-exists'>;
  identityAvailable(): boolean;
  readUsername(identityAccountId: string): Promise<string | null>;
  checkUsername(identityAccountId: string, base: string): Promise<UsernameAvailability>;
  claimUsername(identityAccountId: string, base: string, onStage: (stage: UsernameClaimStage) => void): Promise<string>;
  readAllowances(identityAccountId: string, productId: string): Promise<WalletAllowanceSnapshot>;
};

/** A row the host marks `copyable` gets a copy button. */
export type DiagnosticsRow = [label: string, value: string, copyable?: boolean];

export type PackageVersion = {
  name: string;
  version: string;
};

/** The page as the tab read it. The product travels with the rows, so a report never pairs two products. */
export type DiagnosticsSnapshot = {
  rows: readonly DiagnosticsRow[];
  /** The label of the product the rows describe, or null with none loaded. */
  productLabel: string | null;
  lightClientVersion: string;
  /** The `polkadot-api` packages, the unscoped one among them. */
  polkadotApi: readonly PackageVersion[];
  parityTruapi: readonly PackageVersion[];
};

/** What the Diagnostics tab shows and shares. */
export type DiagnosticsSource = {
  /** The page now, read each time the tab opens. */
  snapshot: () => DiagnosticsSnapshot;
  /** The shared report of `snapshot`. */
  report: (snapshot: DiagnosticsSnapshot) => Promise<string>;
  /** Opens the pre-filled issue in a new tab. */
  openIssue: (url: string) => void;
};

/** CSS lengths, such as `var(--content-top)`, which the page resolves for its own layout. */
export type ContentInsets = {
  top: string;
  bottom: string;
};

/** In px. */
export type DockInset = {
  right: number;
  bottom: number;
};

/** Reads the files of a product archive by its root CID, the way the product was served. */
export type ArchiveLoader = (cid: string) => Promise<ArchiveFiles>;

export type DebugPanelHost = {
  /** The Archive tab reads the files of the product on show. */
  product: ReadableAtom<HostProduct>;
  /** The Wallet tab shows the local wallet's account from it. */
  auth: ReadableAtom<HostAuth>;
  walletMode: ReadableAtom<HostWalletMode>;
  walletSwitch: WalletSwitch;
  testAccountEnabled: ReadableAtom<boolean>;
  localAccount: DebugLocalAccount;
  diagnostics: DiagnosticsSource;
  archive: ArchiveLoader;
  /** Where the page's content starts and ends, which the panel docks against. */
  contentInsets: ContentInsets;
  /** Read as the panel docks right, so it sits below the bar. */
  topbarPresent: () => boolean;
  /** Hears the room the panel takes from the product frame, each time it changes. */
  reportDockInset: (inset: DockInset) => void;
  /** Turns debug mode off for this tab and reloads it without the panel. */
  leaveDebugMode: () => void;
};
