// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { ModalView } from '@dotli/ui';
import { GlobeIcon } from '@dotli/ui/icons';
import type { GrantAnswer } from './hostPrompts.js';
import { getGrantButtons } from './permissionDialog.js';

/** The grant applies to the full network identity, which people can inspect before deciding. */
export function jamPeersDialog({ app, genesis }: { app: string; genesis: string }): ModalView<GrantAnswer> {
  return {
    icon: GlobeIcon,
    title: 'Allow this app to exchange messages?',
    fields: [{ label: 'App', value: app }],
    notice: 'The app can send and receive messages with peers it selects on one JAM network.',
    body: () => (
      <details>
        <summary data-testid="jam-peers-network-details">Network details</summary>
        <code data-testid="jam-peers-network-identity" style={{ 'overflow-wrap': 'anywhere' }}>
          {genesis}
        </code>
      </details>
    ),
    buttons: getGrantButtons({ allowOnce: true }),
    dismissOnBackdrop: true,
    dismissResult: 'dismissed',
  };
}
