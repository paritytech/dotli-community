// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The engine under the light client: truapi-provider's embedded smoldot. It runs the chains of the network's signed
// Trinity stack, from the light specs its descriptor names, never from truapi-provider's bundled catalog.

import { getErrorMessage } from '@dotli/shared';
import init, { ChainProviderBuilder, setLogLevel, type Connection, type WebRtcDialer } from '@parity/truapi-provider';
import wasmUrl from '@parity/truapi-provider/truapi_provider_bg.wasm?url';
import type { ChainLifecycleWatch } from './createChainSyncReporter.js';
import { createStackBuilder, type LightClientStackSource } from './createStackBuilder.js';
import type { SmoldotDb } from './createSmoldotDb.js';

/** What the light client uses of a started truapi-provider. */
export type LightClientEngine = {
  /**
   * Hands the chain its stored database before its first add. Resolves whether there was one, and rejects on a failed
   * read.
   */
  loadDatabase(genesisHash: string): Promise<boolean>;
  /**
   * Adds the chain and opens a JSON-RPC connection to it. Rejects when the chain cannot be added, and with a
   * `LightClientCapError` when the engine already holds as many connections as it allows.
   */
  connect(genesisHash: string): Promise<LightClientConnection>;
  /** Watches the chain's lifecycle snapshots. May throw when the engine offers no watch. */
  lifecycle(genesisHash: string): ChainLifecycleWatch;
};

export type LightClientConnection = Pick<Connection, 'send' | 'close' | 'nextResponse'>;

export type StartEngineParams = {
  /** truapi-provider's log level, `off` for none. */
  logLevel: string;
  /** Read for each chain's first add, and written as it finalizes. */
  store: SmoldotDb | null;
  /** Lets the debug console change the log level. */
  debug: boolean;
  /**
   * Reads the network's signed stack, whose chains the engine runs, with its kept light specs. Rejects when it cannot be
   * read.
   */
  readStack: () => Promise<LightClientStackSource>;
  /** Dials WebRTC peers, or `null` to dial none. */
  webRtcDialer: WebRtcDialer | null;
  /** Multiaddrs added to each chain's bootnodes, by genesis hash. */
  bootnodes: Readonly<Record<string, readonly string[]>>;
};

export type StartEngine = (params: StartEngineParams) => Promise<LightClientEngine>;

// truapi-provider rejects a connect past its connection cap with this text.
const CONNECTION_CAP_TEXT = 'the light client already holds';

/** A connect the engine refused because it already holds as many connections as it allows. */
export class LightClientCapError extends Error {
  override readonly name = 'LightClientCapError';

  constructor(genesisHash: string, cause: unknown) {
    super(`Light client refused chain ${genesisHash} at its connection cap`, { cause });
  }
}

/**
 * truapi-provider's wasm, loaded and built once per light client for the stack `readStack` gives, which loads beside the
 * wasm. Rejects when the wasm or the stack fails to load, when the engine refuses a descriptor or a light spec, when a
 * refused spec has no newer copy to start again from, when a light spec still cannot be fetched after its retries, or
 * when a genesis hash of `bootnodes` is invalid.
 */
export async function startTruapiProvider({
  logLevel,
  store,
  debug,
  readStack,
  webRtcDialer,
  bootnodes,
}: StartEngineParams): Promise<LightClientEngine> {
  const [, source] = await Promise.all([init({ module_or_path: wasmUrl }), readStack()]);
  setLogLevel(logLevel);
  if (debug) {
    Reflect.set(globalThis, '__truapiProvider', { setLogLevel });
  }
  const builder = await createStackBuilder({ source, createBuilder: () => new ChainProviderBuilder() });
  // Over https the browser blocks `ws://` to non-localhost peers as mixed content.
  builder.setConnectionTypes({ unsecure: false });
  if (store !== null) {
    builder.setStorage(store);
  }
  builder.setWebRtcDialer(webRtcDialer);
  for (const [genesis, addresses] of Object.entries(bootnodes)) {
    builder.addBootnodes(genesis, [...addresses]);
  }
  return withConnectionCapError(builder.build());
}

/**
 * Wraps `engine` so that a `connect` rejection that states the wasm's connection cap rejects with `LightClientCapError`.
 * Never throws. Any other rejection passes through unchanged. The wasm states its cap only in a rejection's text, so the
 * mapping happens where the failure leaves the wasm.
 */
export function withConnectionCapError(engine: LightClientEngine): LightClientEngine {
  return {
    loadDatabase: genesisHash => engine.loadDatabase(genesisHash),
    lifecycle: genesisHash => engine.lifecycle(genesisHash),
    async connect(genesisHash) {
      try {
        return await engine.connect(genesisHash);
      } catch (error) {
        if (getErrorMessage(error).includes(CONNECTION_CAP_TEXT)) {
          throw new LightClientCapError(genesisHash, error);
        }
        throw error;
      }
    },
  };
}
