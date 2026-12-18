// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// How each way the sandbox run can fail is named and worded for the host and the visitor.

import { CONTENT_ERRORS } from '@dotli/content';
import type { SandboxLoadFailureReason } from '@dotli/sandbox-wire';
import { describeGatewayUnreachable, getErrorMessage, getErrorName } from '@dotli/shared';
import { NativeRuntimeDisabledError, type NoServiceWorkerError } from '../kit/errors.js';
import type { LoadStep } from './loadProduct.js';

/** Each step names the failure wherever it is reported. */
export type SandboxStep =
  LoadStep | 'contract_top_level' | 'contract_origin' | 'contract_params' | 'contract_handshake' | 'retry_limit';

/** The backend a load read its content through, named in its failure. */
export type LoadDependency = 'smoldot-bitswap' | 'ipfs-gateway';

/** What the visitor can do next after a failure. */
export type SandboxRecovery = 'retry' | 'landing' | 'reload' | 'open-app' | 'open-landing';

/** The label of the action each recovery offers. */
export const RECOVERY_LABELS = {
  retry: 'Retry',
  landing: 'Go to dot.li',
  reload: 'Reload',
  'open-app': 'Open in dot.li',
  'open-landing': 'Go to dot.li',
} satisfies Record<SandboxRecovery, string>;

/** A way the run failed, with the facts its wording needs. */
export type SandboxFailure =
  /** The sandbox URL was opened as the page itself, at `host`. */
  | { kind: 'topLevel'; host: string }
  /** The page is not on an app subdomain. */
  | { kind: 'offOrigin' }
  /** The contract could not be obtained at `step`, for `reason`. */
  | { kind: 'unreadable'; step: 'contract_params' | 'contract_handshake'; reason: string }
  /** The visitor asked for more than `attempts` loads. */
  | { kind: 'retryLimit'; attempts: number }
  /** A load failed at `step`. */
  | { kind: 'load'; step: LoadStep; error: unknown; dependency: LoadDependency }
  /** The browser has no service workers to serve the archive, which no retry changes. */
  | { kind: 'noServiceWorker'; error: NoServiceWorkerError };

type DescribeParams = {
  /** The host's root domain, named where the visitor should open the product. */
  baseDomain: string;
  /** The IPFS gateway's host, named when it cannot be reached. */
  getGatewayHost: () => string | undefined;
};

/** The step a failure is reported at. */
export function getFailureStep(failure: SandboxFailure): SandboxStep {
  switch (failure.kind) {
    case 'topLevel':
      return 'contract_top_level';
    case 'offOrigin':
      return 'contract_origin';
    case 'unreadable':
    case 'load':
      return failure.step;
    case 'retryLimit':
      return 'retry_limit';
    case 'noServiceWorker':
      return 'sw_store';
  }
}

/** What the visitor can do next after `failure`, or `null` when nothing on this page can help. */
export function getFailureRecovery(failure: SandboxFailure): SandboxRecovery | null {
  switch (failure.kind) {
    case 'topLevel':
      return 'open-app';
    case 'offOrigin':
      return 'open-landing';
    case 'unreadable':
    case 'retryLimit':
      return 'reload';
    case 'load':
      if (failure.error instanceof NativeRuntimeDisabledError) {
        return 'reload';
      }
      // A retry reads the same archive, so a missing start page sends the visitor on.
      return failure.step === 'archive_index' ? 'landing' : 'retry';
    case 'noServiceWorker':
      // Only another browser helps, and the page cannot open one.
      return null;
  }
}

/** Why `failure` happened, for the host, or `null` for a failure the host reads by its step alone. */
export function getFailureReason(failure: SandboxFailure): SandboxLoadFailureReason | null {
  switch (failure.kind) {
    case 'topLevel':
    case 'offOrigin':
    case 'unreadable':
    case 'retryLimit':
    case 'load':
      return null;
    case 'noServiceWorker':
      return 'unsupported_browser';
  }
}

/** Returns whether a retry can fix `failure`, so the run keeps it open for one. */
export function canRetry(failure: SandboxFailure): boolean {
  return getFailureRecovery(failure) === 'retry';
}

/** The title and message a failure is shown with. Throws what `getGatewayHost` throws. */
export function describeSandboxFailure(
  failure: SandboxFailure,
  { baseDomain, getGatewayHost }: DescribeParams,
): { title: string; message: string } {
  switch (failure.kind) {
    case 'topLevel':
      return {
        title: 'Sandbox URL not supported',
        message: `Open this dApp through https://${baseDomain}. The sandbox origin (${failure.host}) is not a standalone entry point.`,
      };
    case 'offOrigin':
      return {
        title: 'Sandbox URL not supported',
        message: `This page must load as a dotns app subdomain (e.g. myapp.app.${baseDomain}) through dot.li.`,
      };
    case 'unreadable':
      return { title: "Couldn't start the app", message: failure.reason };
    case 'retryLimit':
      return {
        title: 'Too many retry attempts',
        message: `Reached ${String(failure.attempts)} failed attempts. Reload the page to start over.`,
      };
    case 'load': {
      const { error, dependency, step } = failure;
      if (step === 'polkavm') {
        return describeNativeFailure(error);
      }
      // An unreachable gateway names a host the visitor can check, so it gets visitor copy.
      const message =
        dependency === 'ipfs-gateway' && getErrorName(error) === CONTENT_ERRORS.GATEWAY_UNREACHABLE
          ? describeGatewayUnreachable(getGatewayHost())
          : `${getErrorMessage(error)} (via ${dependency})`;
      return { title: 'Failed to load content', message };
    }
    case 'noServiceWorker':
      return {
        title: "This browser can't open this app",
        message:
          "This browser can't run the service workers that serve the app's files. Open this page in Safari, Chrome or another full browser.",
      };
  }
}

function describeNativeFailure(error: unknown): { title: string; message: string } {
  if (error instanceof NativeRuntimeDisabledError) {
    return { title: "Couldn't open the app", message: 'Allow native apps in Settings, then reload.' };
  }
  const unsupportedImport = /translated (?:PolkaVM|CoreVM) guest uses unsupported import ([A-Za-z][A-Za-z0-9_]*)/.exec(
    getErrorMessage(error),
  )?.[1];
  if (unsupportedImport !== undefined) {
    return {
      title: "App version isn't supported",
      message:
        unsupportedImport === 'host_motion_read'
          ? 'This app needs motion input. Update dot.li or open the app in a browser that supports it.'
          : 'Update the app or ask its publisher for a newer version.',
    };
  }
  return { title: "Couldn't open the app", message: 'Try opening the app again.' };
}
