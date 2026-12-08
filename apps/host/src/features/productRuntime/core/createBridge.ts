// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The page's TrUAPI wiring from its parts: one page core, the product frame piped to it, and a core of its own for a
// session the page ends on the phone. Nested products are not modeled separately, so any nested traffic must share the
// top-level core.

import type { SandboxChannel } from '@dotli/sandbox-wire';
import { createAsyncTaskPool, isRecord } from '@dotli/shared';
import type { createMediaHost } from '../media/createMediaHost.js';
import type { BlockingModalCoordinator, BlockingModalScope } from '../../../kit/createBlockingModalCoordinator.js';
import type { SessionState } from '../../account/index.js';
import type { BootCoreRuntime, BootedCoreRuntime } from './createCoreRuntimeBoot.js';
import {
  createPageCore,
  LANDING_PRODUCT,
  type CoreContext,
  type PageCore,
  type PageProduct,
} from './createPageCore.js';
import { createPhoneRequestTracker } from '../../signing/index.js';
import { createProductFrame, type ProductFrame, type ProductFrameParams } from '../../productLoad/index.js';

export type Bridge = ReturnType<typeof createBridge>;

type Params = {
  /** Boots a core from its context. Rejects when the boot fails. */
  bootRuntime: BootCoreRuntime;
  /** Subscribes to each change of the stored session and returns the unsubscribe. */
  subscribeStoredSession: (listener: () => void) => () => void;
  createIframeHost: ProductFrameParams['createIframeHost'];
  createProfilePresentation?: ProductFrameParams['createProfilePresentation'];
  createMedia?: typeof createMediaHost;
  subscribePermissionChanges: ProductFrameParams['subscribePermissionChanges'];
  /** Where the product frame routes its connections' permissions. */
  permissions: ProductFrameParams['permissions'];
  /** What the page shows around the frame. */
  frameView: ProductFrameParams['view'];
  /** The page's notifications, for a reload the frame could not do itself. */
  notify: ProductFrameParams['notify'];
  /** Starts telling the network panel who holds each host chain and its best blocks, without holding any. */
  watchChains: () => void;
  /** Starts the launch check that shows a product its permissions the browser blocks, queued in the given scope. */
  watchBrowserBlocks: (scope: BlockingModalScope) => void;
  session: Pick<SessionState, 'reportCoresGone'>;
};

/** Builds the page's TrUAPI wiring, with no core until `initBridge`. Building it never throws. */
export function createBridge({
  bootRuntime,
  subscribeStoredSession,
  createIframeHost,
  createProfilePresentation,
  createMedia,
  subscribePermissionChanges,
  permissions,
  frameView,
  notify,
  watchChains,
  watchBrowserBlocks,
  session,
}: Params) {
  let initialised: { core: PageCore; modals: BlockingModalCoordinator } | null = null;
  let productFrame: ProductFrame | null = null;
  // The core tells the phone in a task of its own once its disconnect has answered, which disposing it would cut, so a
  // core that ended a session stays. One that failed goes, and the next end boots another.
  let endingCore: { booted: Promise<BootedCoreRuntime>; dispose(): void } | null = null;
  const endings = createAsyncTaskPool({ poolSize: 1 });

  function requireInitialised(): NonNullable<typeof initialised> {
    if (initialised === null) {
      throw new Error('TrUAPI page core used before initBridge');
    }
    return initialised;
  }

  /**
   * The core that ends a session. Not the page core, which follows the stored session and would read the memory-only
   * slot as no session.
   */
  function bootEndingCore(): NonNullable<typeof endingCore> {
    if (endingCore !== null) {
      return endingCore;
    }
    const blockingModalScope = requireInitialised().modals.createScope();
    const phoneRequests = createPhoneRequestTracker();
    const ended = new AbortController();
    const context: CoreContext = {
      product: LANDING_PRODUCT,
      blockingModalScope,
      phoneRequests,
      ended: ended.signal,
      isInService: () => false,
      sessionInMemory: true,
    };
    const booted = bootRuntime(context);
    const ending = {
      booted,
      dispose() {
        if (endingCore === ending) {
          endingCore = null;
        }
        ended.abort();
        booted.then(
          ({ runtime }) => {
            runtime.dispose();
          },
          () => {
            // A boot that failed holds no runtime, and the caller heard why.
          },
        );
        phoneRequests.dispose();
        blockingModalScope.dispose();
      },
    };
    endingCore = ending;
    return ending;
  }

  function initBridge(coordinator: BlockingModalCoordinator): void {
    if (initialised !== null) {
      return;
    }
    watchChains();
    watchBrowserBlocks(coordinator.createScope());
    initialised = {
      modals: coordinator,
      core: createPageCore({
        bootRuntime,
        subscribeStoredSession,
        coordinator,
        onCoresGone: () => {
          session.reportCoresGone();
        },
      }),
    };
  }

  function createModalScope(): BlockingModalScope {
    return requireInitialised().modals.createScope();
  }

  function setPageProduct(product: PageProduct): void {
    requireInitialised().core.setProduct(product);
  }

  function startProductFrame(channel: SandboxChannel): ProductFrame {
    // The page's one product frame lives as long as the page, so nothing disposes it.
    if (productFrame !== null) {
      return productFrame;
    }
    productFrame = createProductFrame({
      core: requireInitialised().core,
      createIframeHost,
      ...(createMedia === undefined
        ? {}
        : { createMedia: options => createMedia({ ...options, coordinator: requireInitialised().modals }) }),
      createInputScope: createModalScope,
      createProfilePresentation,
      channel,
      subscribePermissionChanges,
      permissions,
      view: frameView,
      notify,
    });
    if (createMedia !== undefined) {
      window.addEventListener('dotli:capture-container-changed', event => {
        if (!(event instanceof CustomEvent) || event.target !== window) {
          return;
        }
        const detail: unknown = event.detail;
        if (isRecord(detail) && typeof detail['label'] === 'string' && typeof detail['legacyCapture'] === 'boolean') {
          productFrame?.switchCapture(detail['label'], detail['legacyCapture']);
        }
      });
    }
    return productFrame;
  }

  function endSession(blob: Uint8Array): Promise<void> {
    return endings.call(async () => {
      const ending = bootEndingCore();
      try {
        const { runtime } = await ending.booted;
        await runtime.activateExternalSession(blob);
        await runtime.disconnectSession();
      } catch (error) {
        ending.dispose();
        throw error;
      }
    });
  }

  const core: Pick<PageCore, 'acquire' | 'cancelPairing' | 'resetSession'> = {
    acquire: () => requireInitialised().core.acquire(),
    cancelPairing: () => {
      initialised?.core.cancelPairing();
    },
    resetSession: () => initialised?.core.resetSession() ?? Promise.resolve(),
  };

  return {
    /**
     * Builds the page core on the page's blocking-modal queue and starts reporting the host chains' activity and the
     * browser block check. A repeated call keeps the first core. Never throws.
     */
    initBridge,
    /**
     * Called as soon as the page knows it, so a core booted by an early login is already the product's. Throws before
     * `initBridge`.
     */
    setPageProduct,
    /**
     * Opens a scope of prompts on the page's blocking-modal queue, to dispose once its asks end. Throws before
     * `initBridge`.
     */
    createModalScope,
    /**
     * Builds the page's product frame, which a reloaded sandbox reaches over `channel`. After `initBridge`, and throws
     * before it. A repeated call keeps the first frame.
     */
    startProductFrame,
    permissionCommitted(scope: string) {
      productFrame?.permissionCommitted(scope);
    },
    /**
     * The page core, to lease, and to cancel a pairing or reset the session of the cores it runs. Before `initBridge` a
     * lease throws a named error, and there is no core to cancel or reset.
     */
    core,
    /**
     * Installs a session the caller read from the store itself on a core of its own and ends it there, which tells the
     * phone. For a sign-out, the page's or the sign-out window's. The core keeps its session in memory and speaks for
     * no page session, so nothing it does reaches the store, the signed-in flag or the auth state. It stays up for the
     * page's life and ends one session at a time. One whose boot or end failed goes, and the next call boots another.
     * After `initBridge`. Rejects when the core's boot, the session's install or its end fails.
     */
    endSession,
  };
}
