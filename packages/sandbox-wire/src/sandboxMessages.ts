// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Every postMessage between the host and the sandbox. The two are separate origins that can run different releases
// for a while after a deploy, so these shapes are the wire format: a change may add an optional field or a new type,
// never rename or retype one. Any frame or extension can post to a window, so each side parses what it receives.

/** How the sandbox's load of the product's content ended. */
export type SandboxLoadOutcome = 'loaded' | 'failed';

/** Why a failed load could not run: the browser lacks something the load needs, which is no defect. */
export type SandboxLoadFailureReason = 'unsupported_browser';

// Keyed by the union, so a new reason fails the type check until it is listed.
const LOAD_FAILURE_REASONS: Record<SandboxLoadFailureReason, true> = {
  unsupported_browser: true,
};

function isLoadFailureReason(value: unknown): value is SandboxLoadFailureReason {
  return typeof value === 'string' && Object.hasOwn(LOAD_FAILURE_REASONS, value);
}

/** Whether the sandbox loaded the product's content. Never throws. */
export function isLoadedOutcome(outcome: SandboxLoadOutcome): boolean {
  switch (outcome) {
    case 'loaded':
      return true;
    case 'failed':
      return false;
  }
}

/** Progress text for the host's loading screen, or the end of the sandbox's use of it. */
export type LoadingStatusMessage = {
  type: 'dotli:loading-status';
  message?: string;
  /** Without an `outcome` it only clears the screen for a prompt the sandbox shows before its content loads. */
  done?: true;
  outcome?: SandboxLoadOutcome;
  /** The step a failed load stopped at, as a short snake_case token. Read only beside a `failed` outcome. */
  failedStep?: string;
  /** Why the load failed, when the cause is the browser. Read only beside a `failed` outcome. */
  failedReason?: SandboxLoadFailureReason;
};

/** The debug panel's own event union lives in `@dotli/truapi-debug`, which this package does not import. */
export type SandboxDebugEvent = {
  layer: 'sandbox';
  event: string;
  flowId: string;
  timestamp: number;
  payload: Record<string, unknown>;
};

export type SandboxDebugEventMessage = {
  type: 'dotli:debug-event';
  event: SandboxDebugEvent;
};

/**
 * The sandbox asks its direct parent for its whole contract, at boot and again on reload. It carries no payload: the
 * host authenticates the asking frame and replies with a `SandboxContractMessage` to that frame alone.
 */
export type SandboxContractRequestMessage = {
  type: 'dotli:sandbox-contract-request';
};

/**
 * The host's reply to a contract request, posted only to the authenticated sandbox frame. Each field is the host-written
 * contract value as a string, exactly as the URL once carried it; `validateSandboxContract` turns the set into a
 * `SandboxParams`. A field of the wrong type reads as absent, except an invalid executable record rejects the reply
 * so it cannot fall back to an undeclared runtime.
 */
export type SandboxContractMessage = {
  type: 'dotli:sandbox-contract';
  cid?: string;
  chainBackend?: string;
  network?: string;
  polkaVmEnabled?: string;
  executableManifest?: string;
  fullReset?: string;
  resolutionId?: string;
  v?: string;
};

/** The sandbox asks the host to move its page: to the landing, or reload it. */
export type SandboxNavigateMessage = {
  type: 'dotli:sandbox-navigate';
  to: 'landing' | 'reload';
};

export type BitswapGetMessage = {
  type: 'dotli:bitswap-get';
  id: string;
  cid: string;
  /** The sandbox document's own id, which its abort repeats. */
  frame: string;
};

/** The sandbox frame is going away, so the host stops these fetches. */
export type BitswapAbortMessage = {
  type: 'dotli:bitswap-abort';
  ids: string[];
  /** As on the gets. The host reads an abort sent on `pagehide` once its frame is gone, so it has no source. */
  frame: string;
};

export type BitswapResultMessage =
  | {
      type: 'dotli:bitswap-result';
      id: string;
      ok: true;
      bytes: Uint8Array;
    }
  | {
      type: 'dotli:bitswap-result';
      id: string;
      ok: false;
      /** Missing only from a malformed reply. */
      error?: string;
      /** So the sandbox rebuilds the same exception type. */
      errorName?: string;
      code?: number;
    };

export type SandboxToHostMessage =
  | LoadingStatusMessage
  | SandboxDebugEventMessage
  | SandboxContractRequestMessage
  | SandboxNavigateMessage
  | BitswapGetMessage
  | BitswapAbortMessage;

export type HostToSandboxMessage = BitswapResultMessage | SandboxContractMessage;

/**
 * A checker build's report that the product reached a browser API it should reach through the host. The product's page
 * posts it from the sandbox origin, never through `postToHost`, so the host reads it with its own parser.
 */
export type ApiViolationMessage = {
  type: 'DOTLI_API_VIOLATION';
  api: string;
  details?: Record<string, unknown>;
  timestamp?: number;
};

function asRecord(data: unknown): Record<string, unknown> | null {
  return typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

// The host tags its Sentry reports with a failed step from another origin, so anything but a short snake_case token is
// dropped.
const FAILED_STEP_RE = /^[a-z][a-z0-9_]{0,39}$/;

function parseLoadingStatus(data: Record<string, unknown>): LoadingStatusMessage {
  const { message, done, outcome, failedStep, failedReason } = data;
  return {
    type: 'dotli:loading-status',
    ...(typeof message === 'string' ? { message } : {}),
    ...(done === true ? { done } : {}),
    ...(outcome === 'loaded' || outcome === 'failed' ? { outcome } : {}),
    ...(outcome === 'failed' && typeof failedStep === 'string' && FAILED_STEP_RE.test(failedStep)
      ? { failedStep }
      : {}),
    ...(outcome === 'failed' && isLoadFailureReason(failedReason) ? { failedReason } : {}),
  };
}

function parseDebugEvent(data: Record<string, unknown>): SandboxDebugEventMessage | null {
  const event = asRecord(data['event']);
  if (
    event?.['layer'] !== 'sandbox' ||
    typeof event['event'] !== 'string' ||
    typeof event['flowId'] !== 'string' ||
    typeof event['timestamp'] !== 'number' ||
    asRecord(event['payload']) === null
  ) {
    return null;
  }
  return { type: 'dotli:debug-event', event: event as unknown as SandboxDebugEvent };
}

/** What the host accepts from a sandbox frame, or null for anything else. The origin check is the caller's. */
export function parseSandboxToHostMessage(data: unknown): SandboxToHostMessage | null {
  const record = asRecord(data);
  switch (record?.['type']) {
    case 'dotli:loading-status':
      return parseLoadingStatus(record);
    case 'dotli:debug-event':
      return parseDebugEvent(record);
    case 'dotli:sandbox-contract-request':
      return { type: 'dotli:sandbox-contract-request' };
    case 'dotli:sandbox-navigate': {
      const { to } = record;
      return to === 'landing' || to === 'reload' ? { type: 'dotli:sandbox-navigate', to } : null;
    }
    case 'dotli:bitswap-get': {
      const { id, cid, frame } = record;
      return isNonEmptyString(id) && isNonEmptyString(cid) && isNonEmptyString(frame)
        ? { type: 'dotli:bitswap-get', id, cid, frame }
        : null;
    }
    case 'dotli:bitswap-abort': {
      const { ids, frame } = record;
      return Array.isArray(ids) && ids.every(id => typeof id === 'string') && isNonEmptyString(frame)
        ? { type: 'dotli:bitswap-abort', ids, frame }
        : null;
    }
    default:
      return null;
  }
}

/** A checker build's violation report, or null for anything else. The source check is the caller's. */
export function parseApiViolationMessage(data: unknown): ApiViolationMessage | null {
  const record = asRecord(data);
  if (record?.['type'] !== 'DOTLI_API_VIOLATION') {
    return null;
  }
  const api = record['api'];
  if (!isNonEmptyString(api)) {
    return null;
  }
  const details = asRecord(record['details']);
  const timestamp = record['timestamp'];
  return {
    type: 'DOTLI_API_VIOLATION',
    api,
    ...(details !== null ? { details } : {}),
    ...(typeof timestamp === 'number' ? { timestamp } : {}),
  };
}

/** What the sandbox accepts from its host, or null for anything else. The source and origin checks are the caller's. */
export function parseHostToSandboxMessage(data: unknown): HostToSandboxMessage | null {
  const record = asRecord(data);
  switch (record?.['type']) {
    case 'dotli:bitswap-result':
      return parseBitswapResult(record);
    case 'dotli:sandbox-contract':
      return parseContract(record);
    default:
      return null;
  }
}

/** A success without bytes is malformed, so it reads as a failure. */
function parseBitswapResult(data: Record<string, unknown>): BitswapResultMessage | null {
  const { id, ok, bytes, error, errorName, code } = data;
  if (typeof id !== 'string' || typeof ok !== 'boolean') {
    return null;
  }
  if (ok && bytes instanceof Uint8Array) {
    return { type: 'dotli:bitswap-result', id, ok, bytes };
  }
  return {
    type: 'dotli:bitswap-result',
    id,
    ok: false,
    ...(typeof error === 'string' ? { error } : {}),
    ...(typeof errorName === 'string' ? { errorName } : {}),
    ...(typeof code === 'number' ? { code } : {}),
  };
}

function parseContract(data: Record<string, unknown>): SandboxContractMessage | null {
  const { cid, chainBackend, network, polkaVmEnabled, executableManifest, fullReset, resolutionId, v } = data;
  if (executableManifest !== undefined && typeof executableManifest !== 'string') {
    return null;
  }
  return {
    type: 'dotli:sandbox-contract',
    ...(typeof cid === 'string' ? { cid } : {}),
    ...(typeof chainBackend === 'string' ? { chainBackend } : {}),
    ...(typeof network === 'string' ? { network } : {}),
    ...(typeof polkaVmEnabled === 'string' ? { polkaVmEnabled } : {}),
    ...(typeof fullReset === 'string' ? { fullReset } : {}),
    ...(executableManifest === undefined ? {} : { executableManifest }),
    ...(typeof resolutionId === 'string' ? { resolutionId } : {}),
    ...(typeof v === 'string' ? { v } : {}),
  };
}

/** To any origin, since the sandbox cannot tell which host origin framed it and nothing it sends is secret. */
export function postToHost(host: Pick<Window, 'postMessage'>, message: SandboxToHostMessage): void {
  host.postMessage(message, '*');
}
