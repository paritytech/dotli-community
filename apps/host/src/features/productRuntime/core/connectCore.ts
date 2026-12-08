// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { ExecutableKind, TrUApiProductProvider } from '@parity/truapi-host';
import { createReporter } from '@dotli/metrics';
import { log } from '@dotli/shared';
import type { BlockingModalScope } from '../../../kit/createBlockingModalCoordinator.js';
import type { BrowserMediaHost } from '../media/createMediaHost.js';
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
  media?: BrowserMediaHost | undefined;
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
  media,
  createScope,
  onDown,
}: Params): Promise<CoreConnection> {
  const workerMedia = executionKind === 'Worker' ? booted.workerMedia?.() : undefined;
  const activeMedia = media ?? workerMedia;
  let provider: TrUApiProductProvider;
  const scope = booted.connectionCallbacks === undefined ? undefined : createScope();
  let connection: ConnectionCallbacks | undefined;
  let unregister: (() => void) | undefined;
  function disposeCallbacks(): void {
    unregister?.();
    unregister = undefined;
    connection?.dispose();
    connection = undefined;
    frameNotifications?.receiving.close();
    scope?.dispose();
    workerMedia?.dispose();
  }
  try {
    if (scope !== undefined) {
      connection = booted.connectionCallbacks?.(scope, { presentation, frameNotifications, media: activeMedia });
    }
    provider = await openProvider(booted, executionKind, connection?.callbacks);
    unregister = await registerRefresh(booted, provider);
  } catch (error) {
    disposeCallbacks();
    log.warn('[dot.li page-core] wallet core refused a connection:', error);
    onDown('refused');
    throw error;
  }
  return bindConnection({ booted, phoneRequests, onDown, provider, disposeCallbacks, workerMedia });
}

function openProvider(
  booted: BootedCoreRuntime,
  executionKind: ExecutableKind,
  callbacks?: ConnectionCallbacks['callbacks'],
): Promise<TrUApiProductProvider> {
  const execution = { productId: booted.productId, executionKind };
  return callbacks === undefined
    ? booted.runtime.createProvider(execution)
    : booted.runtime.createProvider(execution, callbacks);
}

async function registerRefresh(
  booted: BootedCoreRuntime,
  provider: TrUApiProductProvider,
): Promise<(() => void) | undefined> {
  try {
    return await booted.permissionRefresh?.register(booted.productId, provider);
  } catch (error) {
    provider.dispose();
    throw error;
  }
}

function bindConnection({
  booted,
  phoneRequests,
  onDown,
  provider,
  disposeCallbacks,
  workerMedia,
}: Pick<Params, 'booted' | 'phoneRequests' | 'onDown'> & {
  provider: TrUApiProductProvider;
  disposeCallbacks: () => void;
  workerMedia: ReturnType<NonNullable<BootedCoreRuntime['workerMedia']>> | undefined;
}): CoreConnection {
  const { productId } = booted;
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
  const refresh = booted.permissionRefresh;
  const result: CoreConnection = {
    provider: tapped.provider,
    productId,
    ...(refresh === undefined ? {} : { waitForPermissionRefresh: request => refresh.wait(productId, request) }),
    close() {
      closing = true;
      disposeCallbacks();
      tapped.untap();
      provider.dispose();
    },
  };
  if (workerMedia !== undefined) {
    workerMedia.bindProvider({
      getPermissionAuthorizationStatus: request => provider.getPermissionAuthorizationStatus(request),
      async setPermissionAuthorizationStatus(request, status) {
        await provider.setPermissionAuthorizationStatus(request, status);
        await result.waitForPermissionRefresh?.(request);
      },
    });
  }
  return result;
}
