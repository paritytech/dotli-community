// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { SITE_ID } from '@dotli/config';
import { atom, onMount } from 'nanostores';

const KEY = 'dotli:experimental-local-wallet';
const defaultEnabled = SITE_ID !== 'dot.li';
export const testAccountEnabled = atom(defaultEnabled);

onMount(testAccountEnabled, () => {
  try {
    const saved = localStorage.getItem(KEY);
    testAccountEnabled.set(saved === null ? defaultEnabled : saved === '1');
  } catch {
    // A browser that blocks storage keeps the site's default.
    testAccountEnabled.set(defaultEnabled);
  }
});

export function setTestAccountEnabled(enabled: boolean): void {
  localStorage.setItem(KEY, enabled ? '1' : '0');
  testAccountEnabled.set(enabled);
}
