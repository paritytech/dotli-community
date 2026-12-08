// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { createReceivingActivation, type ProductOpener } from './createReceivingActivation.js';
import {
  onReceivingScopeChanged,
  receivingScope,
  reportReceivingFailure,
  setReceivingActivation,
} from './receiving.js';
import { onReceivingTargetReady, readReceivingTarget } from './receivingTarget.js';

export function startReceivingActivation(opener: ProductOpener): void {
  setReceivingActivation(
    createReceivingActivation({
      ...opener,
      currentScope: receivingScope,
      watchScope: onReceivingScopeChanged,
      readTarget: authority => readReceivingTarget(localStorage, authority),
      watchReady: onReceivingTargetReady,
      onFailure: error => reportReceivingFailure(error, 'receiving_activation'),
    }),
  );
}
