// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { BundledStack } from '@dotli/config';
import type { WebWorkerHostConfig } from '@parity/truapi-host/web';
import { DOTLI_VERSION } from '../../../kit/getDotliVersion.js';
import { getOperatingSystem } from '../../../kit/getOperatingSystem.js';

/**
 * The host config a product's core boots with, over the network's `stack`. Never throws. It names no product, since
 * the core parses the product id itself once it is up.
 */
export function createTruapiRuntimeConfig({ config, descriptor }: BundledStack): WebWorkerHostConfig {
  return {
    host: {
      name: 'Polkadot Web',
      ...(DOTLI_VERSION === null ? {} : { version: DOTLI_VERSION }),
    },
    platform: {
      type: getOperatingSystem(navigator.userAgent),
    },
    stack: { config, descriptor },
    pairing: {
      deeplinkScheme: 'polkadotapp',
    },
  };
}
