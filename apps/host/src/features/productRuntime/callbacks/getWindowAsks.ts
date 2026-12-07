// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { HostAsks } from './createHostCallbacks.js';
import { ERRORS } from '../../../kit/errors.js';

/**
 * Answers the session window core's asks without storing a decision.
 *
 * Opening the window and approving the action in it is the user's permission, so nothing is asked again or stored.
 * Chat access and payment require their own review, which this window does not show.
 */
export function getWindowAsks(): ReturnType<HostAsks> {
  return {
    permissions: {
      remotePermission: () => Promise.resolve('AllowOnce'),
      devicePermission: () => Promise.resolve('AllowOnce'),
    },
    userConfirmation: {
      confirmUserAction: review => Promise.resolve(review.tag !== 'MainPurseChatPayment'),
      confirmPermission: review =>
        review.tag === 'ChatAuthority' || review.tag === 'MainPurseChatPayment'
          ? Promise.reject(new Error(ERRORS.UNSERVED_REQUEST))
          : Promise.resolve('AllowOnce'),
    },
  };
}
