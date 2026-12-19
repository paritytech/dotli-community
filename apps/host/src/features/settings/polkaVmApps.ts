// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { SITE_ID } from '@dotli/config';
import { pageLocalStorage } from '@dotli/shared';

const KEY = 'dotli:experimental-polkavm-apps';

/** Production is opt-in. Test sites default to enabled. */
export function readPolkaVmAppsEnabled(): boolean {
  const preference = pageLocalStorage.getItem(KEY);
  return preference === '1' || (preference !== '0' && SITE_ID !== 'dot.li');
}

export function writePolkaVmAppsEnabled(enabled: boolean): void {
  pageLocalStorage.setItem(KEY, enabled ? '1' : '0');
}
