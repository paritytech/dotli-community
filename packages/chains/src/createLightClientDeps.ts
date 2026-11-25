// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { DEBUG } from '@dotli/config/fixed';
import { m } from '@dotli/metrics';
import { isRecord } from '@dotli/shared';
import type { LightClientDeps } from './createLightClient.js';
import { createSmoldotDb } from './createSmoldotDb.js';
import type { StartEngineParams } from './startTruapiProvider.js';

/**
 * Liveness heartbeat, the constant `1` once per 60s per light client.
 * Read it with `count_unique(trace)`. Summing counts heartbeats, which scale with the bucket size.
 * A heartbeat because a client dies with its tab or worker and never reports a destroy.
 */
const SMOLDOT_ACTIVE = 'smoldot.active';

const LOG_LEVEL_KEY = 'dotli:truapi-provider-log';
const HEARTBEAT_KEY = 'dotli:smoldot-heartbeat-ms';

/**
 * The light client a context starts, tuned by its session where it has one (`null` in the SharedWorker). A test raises
 * the log level, or slows the heartbeat so only the startup report lands and the count does not follow wall-clock.
 * `local` on a localhost page, where the light client logs at info. `readStack` reads the active network's stack and its
 * kept light specs, which the entry that knows the network binds. A by-hand test build adds
 * bootnodes, and throws when their value is malformed.
 */
export function createLightClientDeps(
  session: Pick<Storage, 'getItem'> | null,
  local: boolean,
  readStack: LightClientDeps['readStack'],
): LightClientDeps {
  const level = session?.getItem(LOG_LEVEL_KEY) ?? '';
  const heartbeatMs = Number(session?.getItem(HEARTBEAT_KEY) ?? '');
  return {
    db: createSmoldotDb(),
    readStack,
    logLevel: level !== '' ? level : local ? 'info' : 'off',
    gauge: m.enabled
      ? value => {
          m.gauge(SMOLDOT_ACTIVE, value);
        }
      : null,
    ...(Number.isFinite(heartbeatMs) && heartbeatMs > 0 ? { heartbeatMs } : {}),
    debug: DEBUG,
    // Unset outside a by-hand test build, so the bundler drops the parse.
    ...(import.meta.env.VITE_LIGHT_CLIENT_BOOTNODES === undefined
      ? {}
      : { bootnodes: parseBootnodes(import.meta.env.VITE_LIGHT_CLIENT_BOOTNODES) }),
  };
}

/**
 * The bootnodes of a JSON object of genesis hash to multiaddrs. Throws when `raw` is not JSON, not an object, or lists a
 * chain with anything but an array of strings.
 */
export function parseBootnodes(raw: string): StartEngineParams['bootnodes'] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Light client bootnodes are not JSON: ${raw}`, { cause: error });
  }
  if (!isRecord(parsed)) {
    throw new Error(`Light client bootnodes must be an object of genesis hash to multiaddrs, got ${raw}`);
  }
  const bootnodes: Record<string, readonly string[]> = {};
  for (const [genesis, addresses] of Object.entries(parsed)) {
    if (!Array.isArray(addresses) || !addresses.every(address => typeof address === 'string')) {
      throw new Error(
        `Light client bootnodes of ${genesis} must be an array of multiaddrs, got ${JSON.stringify(addresses)}`,
      );
    }
    bootnodes[genesis] = addresses;
  }
  return bootnodes;
}
