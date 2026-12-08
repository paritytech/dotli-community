// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { PERMISSION_NAMES, type EnforceablePermissionName, type PermissionStatus } from '../policy/permissionPolicy.js';
import { isPresetPermission, PRESETS, presetOf, RESTRICTED, SECURE, type Preset } from './presets.js';

/** A preset's statuses in menu order, with `changes` laid over them. */
function from(
  base: Preset,
  changes: Partial<Record<EnforceablePermissionName, PermissionStatus>> = {},
): PermissionStatus[] {
  return PERMISSION_NAMES.map(name => changes[name] ?? (isPresetPermission(name) ? base.statuses[name] : 'ask'));
}

describe('permission presets', () => {
  it.each(PRESETS)('As the slider, statuses equal to $label read as $label, not modified', preset => {
    // Given
    const statuses = from(preset);

    // When
    const shown = presetOf(statuses);

    // Then
    expect(shown).toEqual({ preset, modified: false });
  });

  it.each(PRESETS)('does not replace explicit Chat access with $label', preset => {
    expect(preset.statuses).not.toHaveProperty('ChatAuthority');
    expect(presetOf(from(preset, { ChatAuthority: 'granted' }))).toEqual({ preset, modified: false });
  });

  it.each<[string, Preset, Partial<Record<EnforceablePermissionName, PermissionStatus>>, Preset]>([
    ['Secure with Location blocked', SECURE, { Location: 'denied' }, SECURE],
    [
      'Secure with six device permissions denied, as far from Restricted as from Secure',
      SECURE,
      {
        Camera: 'denied',
        Microphone: 'denied',
        Location: 'denied',
        Motion: 'denied',
        Bluetooth: 'denied',
        Clipboard: 'denied',
      },
      RESTRICTED,
    ],
    [
      'Secure with seven device permissions denied',
      SECURE,
      {
        Camera: 'denied',
        Microphone: 'denied',
        Location: 'denied',
        Motion: 'denied',
        Bluetooth: 'denied',
        Clipboard: 'denied',
        Biometrics: 'denied',
      },
      RESTRICTED,
    ],
  ])('As the slider, %s reads as the closest preset, modified', (_case, base, changes, closest) => {
    // Given
    const statuses = from(base, changes);

    // When
    const shown = presetOf(statuses);

    // Then
    expect(shown).toEqual({ preset: closest, modified: true });
  });
});
