// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The failure screen on this page: what its buttons do here.

import { getActiveServicesConfig } from '@dotli/config';
import { getEndpointHost } from '@dotli/shared';
import { debugBus } from '@dotli/truapi-debug';
import { showErrorPage } from '@dotli/ui';
import { openLanding } from '../../../kit/getLandingUrl.js';
import { markAndReload } from '../../../kit/createContinuation.js';
import { pageSettingsActions } from '../../settings/index.js';
import { settingsIntent } from '../../settings/index.js';
import { sessionErrorSightings } from './createSessionErrorSightings.js';
import { presentLoadFailure, type LoadFailure } from './presentLoadFailure.js';
import { resetProtocolOnReload } from '../../../kit/createPendingResets.js';

/** This page's failure screen. */
export const loadFailureScreen = {
  /** Shows the screen for `failure`. Throws when the screen cannot be shown. */
  show(failure: LoadFailure): void {
    presentLoadFailure(failure, {
      showErrorPage,
      openSettings: settingsIntent.open,
      goHome: openLanding,
      reload: reloadAfterFailure,
      switchBackend: next => void pageSettingsActions.switchBackend(next),
      resetProtocolOnReload: () => {
        resetProtocolOnReload('failure_screen');
      },
      sightings: sessionErrorSightings,
      trustedProviderHosts: getTrustedProviderHosts,
      emit: debugBus.emit,
    });
  },
  /** Records that the previous attempt's failure is behind the visitor. */
  forget: sessionErrorSightings.forget,
};

function reloadAfterFailure(): void {
  markAndReload('reload_button');
}

/** The name resolves over the Asset Hub RPC and the bytes come from the IPFS gateway. Some networks host both. */
function getTrustedProviderHosts(): string[] {
  const { assethub, bulletin } = getActiveServicesConfig();
  // The first entries, since the gateway backend dials each list in order.
  const hosts = [getEndpointHost(assethub.rpcs.at(0)), getEndpointHost(bulletin.ipfsGateways.at(0))];
  return [...new Set(hosts.filter((host): host is string => host !== undefined))];
}
