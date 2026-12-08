// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { getActiveServicesConfig, getBackend } from '@dotli/config';
import { getProtocolClient } from '@dotli/protocol';
import { loadResolve } from '@dotli/resolver';
import { createNameSource, type NameSource, type RpcResolver } from './createNameSource.js';

let pageNameSource: NameSource | undefined;

/** The page shares one resolver for products and profile slots. */
export function getPageNameSource(): NameSource {
  return (pageNameSource ??= createNameSource({
    backend: getBackend(),
    remote: getProtocolClient().resolve,
    loadRpc: loadRpcResolver,
  }));
}

async function loadRpcResolver(): Promise<RpcResolver> {
  const [resolveModule, { getHostAssetHubProvider }] = await Promise.all([
    loadResolve(),
    import('../../chains/index.js'),
  ]);
  const { dotns, seity } = getActiveServicesConfig();
  return resolveModule.createDotnsResolver({
    assetHub: getHostAssetHubProvider,
    dotns,
    ...(seity === undefined ? {} : { seity }),
    source: 'rpc-gateway',
  });
}
