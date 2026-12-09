// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Runs smoldot in-thread because SharedWorkerGlobalScope has no `Worker` constructor. Every tab's protocol iframe
// shares this one light client over a MessagePort.

/// <reference lib="webworker" />
declare const self: SharedWorkerGlobalScope;

import { isLocalhost, setActiveNetwork } from '@dotli/config';
import { createReporter, flushTelemetry, initSentry, installGlobalErrorHandlers, m } from '@dotli/metrics';
import { byteMeter, chainSync, createLightClient, createLightClientDeps, createRelayWebRtcDialer } from '@dotli/chains';
import { createDotnsResolver } from '@dotli/resolver';
import { createStackOfferReader } from '@dotli/storage';

import { acceptWebRtcLends } from './acceptWebRtcLends.js';
import { holdLifetimeLock } from './holdLifetimeLock.js';
import { parseWorkerNetwork } from './parseWorkerNetwork.js';
import { SHARED_WORKER_MODE } from '../kit/sharedWorkerMode.js';
import { startProtocolWorker } from './startProtocolWorker.js';
import { createIntervalTicker } from '../telemetry/createIntervalTicker.js';

const report = createReporter({ flow: 'protocol' });

initSentry('worker');
installGlobalErrorHandlers('worker');
// Every later metric carries the mode.
m.setDefaults({ protocol_mode: SHARED_WORKER_MODE });

const network = parseWorkerNetwork(self.name);
if (network.success) {
  // Before the light client starts, since everything in this worker reads the active network.
  setActiveNetwork(network.value);
  m.setDefaults({ network: network.value });
}

// Before the light client starts, or its first sockets go uncounted.
byteMeter.install();

const stackReader = createStackOfferReader();

// A tab waits on this lock to learn that the worker is gone, even when it died without ending the tab's status.
holdLifetimeLock({ scope: self, locks: navigator.locks, createId: () => crypto.randomUUID() });

// A worker has no `RTCPeerConnection`, so its light client dials WebRTC through a tab that lends its own. It hears lends
// as long as the worker's global lives, so the `dispose` it returns goes unused. A tick is long enough for a running
// lender to answer a probe, and two ticks with no lend are long enough for a tab just asked to hand over its lend.
const webRtcRelay = createRelayWebRtcDialer();
const webRtcLends = acceptWebRtcLends({
  scope: self,
  relay: webRtcRelay,
  locks: navigator.locks,
  startTicker: createIntervalTicker(5_000),
});

// The worker lives as long as its global, so the `dispose` it returns goes unused.
startProtocolWorker({
  scope: self,
  network,
  flush: () => flushTelemetry(2_000, report),
  netBytes: { read: byteMeter.readBytesReceived },
  // A worker has no session to tune it from. A worker with no network serves nothing, so its light client never starts.
  lightClient: createLightClient({
    ...createLightClientDeps(null, isLocalhost, async () => {
      if (!network.success) {
        throw new Error(network.value);
      }
      return stackReader.read(network.value);
    }),
    webRtcDialer: webRtcRelay,
  }),
  // The resolver's factory by name, not its namespace, so the worker bundle keeps only what it calls of the resolver.
  resolver: {
    createDotnsResolver,
    enableSyncReporting: chainSync.enableSyncReporting,
    onChainDetail: chainSync.onChainDetail,
    onChainSync: chainSync.onChainSync,
  },
  // A lender the worker stopped hearing no longer dials for it.
  onPortLetGo: webRtcLends.endLendOf,
});
