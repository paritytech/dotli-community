// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { ExecutableKind, TrUApiProductProvider } from '@parity/truapi-host';
import { createReporter } from '@dotli/metrics';
import { log } from '@dotli/shared';
import type { BlockingModalScope } from '../../../kit/createBlockingModalCoordinator.js';
import type { BootedCoreRuntime, ConnectionCallbacks, FrameNotificationConnection } from './createCoreRuntimeBoot.js';
import type { CoreConnection, CoreDownReason } from './createPageCore.js';
import type { PhoneRequestTracker } from '../../signing/index.js';
import { tapPhoneRequests } from '../../signing/index.js';
import type { ProfilePresentation } from '../profile/createProfilePresentation.js';

const report = createReporter({ flow: 'wallet' });

type Params = {
  booted: BootedCoreRuntime;
  /** What the connection's frames report phone requests to. */
  phoneRequests: PhoneRequestTracker;
  /** What the product runs as. */
  executionKind: ExecutableKind;
  presentation?: ProfilePresentation | undefined;
  frameNotifications?: FrameNotificationConnection | undefined;
  createScope: () => BlockingModalScope;
  /** Told when the core refuses the connection, or closes it without being asked. */
  onDown: (reason: Extract<CoreDownReason, 'refused' | 'closed'>) => void;
};

/** Resolves with a connection to a booted core. Rejects when the core refuses it, after telling `onDown`. */
export async function connectCore({
  booted,
  phoneRequests,
  executionKind,
  presentation,
  frameNotifications,
  createScope,
  onDown,
}: Params): Promise<CoreConnection> {
  const { runtime, productId } = booted;
  let provider: TrUApiProductProvider;
  const scope = booted.connectionCallbacks === undefined ? undefined : createScope();
  let connection: ConnectionCallbacks | undefined;
  function disposeCallbacks(): void {
    connection?.dispose();
    connection = undefined;
    frameNotifications?.receiving.close();
    scope?.dispose();
  }
  try {
    if (scope !== undefined) {
      connection = booted.connectionCallbacks?.(scope, presentation, frameNotifications);
    }
    const execution = { productId, executionKind };
    provider = await (connection === undefined
      ? runtime.createProvider(execution)
      : runtime.createProvider(execution, connection.callbacks));
  } catch (error) {
    disposeCallbacks();
    log.warn('[dot.li page-core] wallet core refused a connection:', error);
    onDown('refused');
    throw error;
  }
  const tapped = tapPhoneRequests(provider, phoneRequests);
  let closing = false;
  // A deliberate close also fires close listeners. Any other close is the core going down.
  provider.subscribeClose?.(() => {
    disposeCallbacks();
    tapped.untap();
    if (!closing) {
      report.log.event('wallet core went down under a connection');
      onDown('closed');
    }
  });
  return {
    provider: tapped.provider,
    productId,
    close() {
      closing = true;
      disposeCallbacks();
      tapped.untap();
      provider.dispose();
    },
  };
}
