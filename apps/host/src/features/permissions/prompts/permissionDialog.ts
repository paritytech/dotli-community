// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { ModalButton, ModalView } from '@dotli/ui';
import { GlobeIcon } from '@dotli/ui/icons';
import { permissionIcon } from '../panel/permissionIcons.js';
import { PERMISSION_CATALOG, type EnforceablePermissionName } from '../policy/permissionPolicy.js';
import type { GrantAnswer } from './hostPrompts.js';

type PermissionRequest = {
  /** The app's name as the user reads it. */
  app: string;
  permission: EnforceablePermissionName;
};

type HostAccessRequest = {
  /** The app's name as the user reads it. */
  app: string;
  /** The host the app would fetch from. */
  host: string;
};

type GetGrantButtonsParams = {
  /** Offers a one-time grant beside the lasting one. */
  allowOnce: boolean;
  /** The allow button's label when no one-time grant is offered. */
  allowLabel?: string;
  /** The lasting grant's label when there is also a one-use grant. */
  alwaysLabel?: string;
  /** The deny button's label. */
  denyLabel?: string;
};

/** The dialog an app's request for a permission asks the user with. */
export function permissionRequestDialog(request: PermissionRequest): ModalView<GrantAnswer> {
  return {
    icon: permissionIcon(request.permission),
    title: 'Permission request',
    fields: [
      { label: 'App', value: request.app },
      { label: 'Permission', value: PERMISSION_CATALOG[request.permission].description },
    ],
    buttons: getGrantButtons({ allowOnce: true }),
    dismissOnBackdrop: true,
    dismissResult: 'dismissed',
  };
}

/** The dialog an app's fetch from a host it has no grant for asks the user with. */
export function hostAccessDialog(request: HostAccessRequest): ModalView<GrantAnswer> {
  return {
    icon: GlobeIcon,
    title: 'Permission request',
    fields: [
      { label: 'App', value: request.app },
      { label: 'Permission', value: 'Make web requests to this domain' },
      { label: 'Domain', value: request.host, mono: true },
    ],
    buttons: getGrantButtons({ allowOnce: true }),
    dismissOnBackdrop: true,
    dismissResult: 'dismissed',
  };
}

/**
 * The answer buttons of a grant dialog: Deny, then Allow, or Always allow and Allow once when a one-time grant is
 * offered.
 */
export function getGrantButtons({
  allowOnce,
  allowLabel = 'Allow',
  alwaysLabel = 'Always allow',
  denyLabel = 'Deny',
}: GetGrantButtonsParams): ModalButton<GrantAnswer>[] {
  // Every deny refuses the request, so it is drawn destructive.
  const deny: ModalButton<GrantAnswer> = { label: denyLabel, variant: 'danger', result: 'denied' };
  if (!allowOnce) {
    return [deny, { label: allowLabel, variant: 'primary', result: 'granted' }];
  }
  return [
    deny,
    { label: alwaysLabel, variant: 'secondary', result: 'granted' },
    { label: 'Allow once', variant: 'primary', result: 'granted-once' },
  ];
}
