// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The sandbox's run: ask the host for the contract over the authenticated handshake, then load the product, and again
// on each retry the visitor asks for, up to a limit. Every failure is reported and shown.

import { hasLightClient } from '@dotli/config';
import { SandboxContractError, validateSandboxContract } from '@dotli/sandbox-wire';
import { createReporter, defineCount } from '@dotli/metrics';
import { createStateMachine, setErrorName, type MachineTypes, type Transition } from '@dotli/shared';

import { APP_LOG_TAG } from '../kit/appLogTag.js';
import type { HostMessages } from '../hostLink/createHostMessages.js';
import type { AuthenticatedContract } from '../hostLink/waitForContract.js';
import type { SandboxAction, SandboxUi } from '../screens/createSandboxUi.js';
import {
  canRetry,
  describeSandboxFailure,
  getFailureReason,
  getFailureRecovery,
  getFailureStep,
  RECOVERY_LABELS,
  type SandboxFailure,
  type SandboxStep,
  type SandboxRecovery,
} from './describeSandboxFailure.js';
import type { LoadInput, LoadOutcome, LoadStep, SandboxParams } from './loadProduct.js';
import { readSandboxFraming, type SandboxFraming, type SandboxPage } from './readSandboxFraming.js';
import { appRunMetric } from '../kit/appRunMetric.js';
import { DecryptionCancelledError, NoServiceWorkerError } from '../kit/errors.js';

const report = createReporter({ flow: 'content' });

/** Count. A transition of the sandbox run threw, a bug. Tagged `outcome` (error) and `reason` (the error's name). */
const runTransitionMetric = defineCount<'error'>('sandbox.run_transition');

/** The most loads in all, the first one and each retry. */
const MAX_ATTEMPTS = 5;

/**
 * What the run needs from the page. A throw from `configure`, from the host messages or the UI while a failure is
 * shown, from a failure's action, and a throw or rejection from `load`, is reported and the run goes on.
 */
export type RunSandboxDeps = {
  /** Applies the contract's settings to the page, once, before the first load. */
  configure: (params: SandboxParams) => void;
  /** One load of the product. A rejection is reported and shown as a failed `init`. */
  load: (input: LoadInput) => Promise<LoadOutcome>;
  /** Ends the host's loading screen with the failed step, and asks the host to move its page. */
  hostMessages: Pick<HostMessages, 'notifyLoadingDone' | 'askNavigate'>;
  /** Takes the visitor to dot.li from a sandbox no dot.li host frames: the app in this tab, or the landing in a new one. */
  tab: { openApp: () => void; openLanding: () => void };
  /** Shows a failure, with the action that recovers from it, and that a retry started. */
  ui: Pick<SandboxUi, 'showError' | 'showRetryScreen'>;
  /** Asks the host for the contract and resolves with its reply, or rejects once the handshake deadline passed. */
  requestContract: () => Promise<AuthenticatedContract>;
  /** The IPFS gateway's host, named when it cannot be reached. */
  getGatewayHost: () => string | undefined;
  /** The host's root domain, whose `app.` subdomains serve products. */
  baseDomain: string;
};

/** A contract this sandbox cannot use, reported as the host's fault. */
type ContractFailure = Extract<SandboxFailure, { kind: 'offOrigin' | 'unreadable' }>;

/** A failed load attempt, sorted by its cause. */
type AttemptFailure = Extract<SandboxFailure, { kind: 'load' | 'noServiceWorker' }>;

/**
 * Where the run is. It starts with the framing self-check, asks the host for the contract, then loads, and waits for a
 * retry after each failed attempt. It ends once a load ends or nothing more can run.
 */
type RunState =
  | { kind: 'starting' }
  | { kind: 'awaitingContract' }
  | { kind: 'loading'; params: SandboxParams; attempt: number }
  | FailedRun
  | { kind: 'ended' };

type FailedRun = { kind: 'failed'; params: SandboxParams; attempt: number };

type RunEvent =
  | { kind: 'started'; framing: SandboxFraming }
  | ({ kind: 'contractReceived' } & AuthenticatedContract)
  /** `cause` is what ended the wait: its deadline, or what the ask threw. */
  | { kind: 'contractTimedOut'; cause: unknown }
  | { kind: 'loadSettled'; outcome: LoadOutcome }
  | { kind: 'loadRejected'; error: unknown }
  /** A press of the retry that the failure `from` offered. */
  | { kind: 'retried'; from: FailedRun };

/** What happened to the run, for its reports, and what it shows. */
type RunEffect =
  | { kind: 'configure'; params: SandboxParams }
  | { kind: 'topLevel' }
  /** `cause` is what the check or the ask threw, kept on the captured error. */
  | { kind: 'contractFailed'; failure: ContractFailure; cause: unknown }
  | { kind: 'contractRequested' }
  | { kind: 'loadRejected'; error: unknown }
  | { kind: 'loadFailed'; failure: AttemptFailure; attempt: number }
  | { kind: 'retryRefused' }
  /** Offers `retry` with the failure when given. */
  | { kind: 'showFailure'; failure: SandboxFailure; retry?: (() => void) | undefined }
  | { kind: 'showRetry' };

type RunMachine = MachineTypes<RunState, RunEvent, RunEffect>;

/**
 * Runs the sandbox: asks the host for the contract over the handshake, then loads the product, and again on each retry
 * the visitor asks for, up to a limit. A failure is shown, never thrown. Throws when `href` is no URL.
 */
export function runSandbox(page: SandboxPage, deps: RunSandboxDeps) {
  const machine = createStateMachine<RunMachine>({
    initial: { kind: 'starting' },
    handlers: {
      starting: {
        started(_state, { framing }, transition) {
          switch (framing.kind) {
            case 'topLevel':
              transition.emitState({ kind: 'ended' });
              transition.emitSideEffect({ kind: 'topLevel' });
              // A top-level load has no bridge for account, signing or storage calls, so it fails rather than half-works.
              transition.emitSideEffect({ kind: 'showFailure', failure: { kind: 'topLevel', host: framing.host } });
              return;
            case 'offOrigin':
              failContract({ kind: 'offOrigin' }, undefined, transition);
              return;
            case 'onOrigin':
              requestContract(transition);
              return;
          }
        },
      },
      awaitingContract: {
        contractReceived(_state, { reply, parentOrigin }, transition) {
          let params: SandboxParams;
          try {
            params = { ...validateSandboxContract(reply), parentOrigin };
          } catch (error) {
            if (!(error instanceof SandboxContractError)) {
              throw error;
            }
            // Authenticated but unusable: with no recover path, a reload would re-ask and get the same reply, so it ends.
            failContract({ kind: 'unreadable', step: 'contract_params', reason: error.message }, error, transition);
            return;
          }
          // Before the first load, which reads the settings it applies.
          transition.emitSideEffect({ kind: 'configure', params });
          startAttempt(params, 1, transition);
        },
        contractTimedOut(_state, { cause }, transition) {
          failContract(
            {
              kind: 'unreadable',
              step: 'contract_handshake',
              reason: 'The host did not deliver the sandbox contract.',
            },
            cause,
            transition,
          );
        },
      },
      loading: {
        loadSettled(state, { outcome }, transition) {
          switch (outcome.outcome) {
            case 'failed':
              failAttempt(state, outcome, transition);
              return;
            case 'loaded':
            case 'torn_down':
              transition.emitState({ kind: 'ended' });
              return;
          }
        },
        loadRejected(state, { error }, transition) {
          transition.emitSideEffect({ kind: 'loadRejected', error });
          failAttempt(state, { step: 'init', error }, transition);
        },
      },
      failed: {
        retried(state, { from }, transition) {
          // A second press of a retry that already ran, or a retry from an older failure, asks for a load that already
          // ran.
          if (from !== state) {
            return;
          }
          if (state.attempt >= MAX_ATTEMPTS) {
            transition.emitState({ kind: 'ended' });
            transition.emitSideEffect({ kind: 'retryRefused' });
            transition.emitSideEffect({ kind: 'showFailure', failure: { kind: 'retryLimit', attempts: MAX_ATTEMPTS } });
            return;
          }
          startAttempt(state.params, state.attempt + 1, transition);
        },
      },
      ended: null,
    },
    onEffect: runEffect,
    onError: error => {
      report.defect(error, {
        step: 'run_transition',
        metric: runTransitionMetric,
        message: `${APP_LOG_TAG} A transition of the sandbox run threw`,
      });
    },
  });
  machine.update({ kind: 'started', framing: readSandboxFraming(page, deps.baseDomain) });

  return {
    /** Resolves once no load and no wait for the host is in flight. */
    await: () => machine.await(),
  };

  /** Asks the host for the contract and waits a bounded time for its reply. */
  function requestContract({ emitState, emitSideEffect, update }: Transition<RunMachine>): void {
    emitState({ kind: 'awaitingContract' });
    emitSideEffect({ kind: 'contractRequested' });
    // The host drops a request that arrives before its frame is on screen, so the ask re-posts on an interval until a
    // reply arrives or the deadline passes. On a reload the host's rebuild can take long, so only a deadline it never
    // answers in time fails the load.
    update(
      Promise.resolve()
        .then(() => deps.requestContract())
        .then(
          authenticated => ({ kind: 'contractReceived', ...authenticated }),
          (cause: unknown) => ({ kind: 'contractTimedOut', cause }),
        ),
    );
  }

  function startAttempt(
    params: SandboxParams,
    attempt: number,
    { emitState, emitSideEffect, update }: Transition<RunMachine>,
  ): void {
    emitState({ kind: 'loading', params, attempt });
    if (attempt > 1) {
      emitSideEffect({ kind: 'showRetry' });
    }
    // Started after the effects, so a retry shows that it started before its load runs. A `load` that throws before
    // it returns a promise rejects this one.
    update(
      Promise.resolve()
        .then(() => deps.load({ params, attempt }))
        .then(
          outcome => ({ kind: 'loadSettled', outcome }),
          (error: unknown) => ({ kind: 'loadRejected', error }),
        ),
    );
  }

  function failAttempt(
    { params, attempt }: Extract<RunState, { kind: 'loading' }>,
    { step, error }: { step: LoadStep; error: unknown },
    { emitState, emitSideEffect, update }: Transition<RunMachine>,
  ): void {
    const failure: AttemptFailure =
      error instanceof NoServiceWorkerError
        ? { kind: 'noServiceWorker', error }
        : {
            kind: 'load',
            step,
            error,
            dependency: hasLightClient(params.backend) ? 'smoldot-bitswap' : 'ipfs-gateway',
          };
    const retryable = canRetry(failure);
    const failedState: FailedRun = { kind: 'failed', params, attempt };
    // A failure no retry fixes ends the run.
    emitState(retryable ? failedState : { kind: 'ended' });
    emitSideEffect({ kind: 'loadFailed', failure, attempt });
    emitSideEffect({
      kind: 'showFailure',
      failure,
      retry: retryable
        ? () => {
            update({ kind: 'retried', from: failedState });
          }
        : undefined,
    });
  }

  /** Ends the run on a contract it cannot use. Reported, since that is the host's fault, never the visitor's. */
  function failContract(
    failure: ContractFailure,
    cause: unknown,
    { emitState, emitSideEffect }: Transition<RunMachine>,
  ): void {
    emitState({ kind: 'ended' });
    emitSideEffect({ kind: 'contractFailed', failure, cause });
    emitSideEffect({ kind: 'showFailure', failure });
  }

  /** Each effect becomes what the visitor sees, or the log line, count or capture it stands for. */
  function runEffect(effect: RunEffect): void {
    switch (effect.kind) {
      case 'configure':
        deps.configure(effect.params);
        return;
      case 'showFailure':
        showFailure(effect.failure, effect.retry);
        return;
      case 'showRetry':
        deps.ui.showRetryScreen();
        return;
      case 'topLevel':
        // A bookmark or a pasted link: the visitor's doing, not a defect.
        report.expected(new Error('Sandbox loaded as a top-level page'), {
          step: 'contract_top_level',
          metric: appRunMetric,
          reason: 'top_level',
        });
        return;
      case 'contractFailed': {
        const { title, message } = describeSandboxFailure(effect.failure, deps);
        const error = setErrorName(new Error(`${title}: ${message}`, { cause: effect.cause }), 'SandboxContractError');
        report.capture(error, { step: getFailureStep(effect.failure), tags: { surface: 'sandbox_main' } });
        return;
      }
      case 'contractRequested':
        report.log.event('Asking the host for the sandbox contract');
        return;
      case 'loadRejected':
        report.log.error(`${APP_LOG_TAG} The load rejected instead of returning its outcome`, effect.error);
        appRunMetric.count({ outcome: 'error', reason: 'load_rejected' });
        return;
      case 'loadFailed':
        reportAttemptFailure(effect.failure, effect.attempt);
        return;
      case 'retryRefused':
        report.log.warn(`${APP_LOG_TAG} Retry refused after ${String(MAX_ATTEMPTS)} failed attempts`);
        return;
    }
  }

  function reportAttemptFailure(failure: AttemptFailure, attempt: number): void {
    switch (failure.kind) {
      case 'noServiceWorker':
        // The visitor's browser cannot serve the app, which no fix in the app changes, so it is no defect.
        report.expected(failure.error, {
          step: getFailureStep(failure),
          metric: appRunMetric,
          reason: 'no_service_worker',
        });
        return;
      case 'load':
        if (failure.error instanceof DecryptionCancelledError) {
          report.expected(failure.error, { step: failure.step, metric: appRunMetric, reason: 'decrypt_cancelled' });
          return;
        }
        report.capture(failure.error, {
          step: failure.step,
          tags: { surface: 'sandbox_main', dependency: failure.dependency, attempt: String(attempt) },
        });
        return;
    }
  }

  /** The host is told first, so a failure that cannot be worded or shown still ends its loading screen. */
  function showFailure(failure: SandboxFailure, retry: (() => void) | undefined): void {
    const step = getFailureStep(failure);
    const reason = getFailureReason(failure);
    try {
      deps.hostMessages.notifyLoadingDone({
        outcome: 'failed',
        failedStep: step,
        ...(reason === null ? {} : { failedReason: reason }),
      });
      const { title, message } = describeSandboxFailure(failure, deps);
      deps.ui.showError(title, message, { action: buildAction(getFailureRecovery(failure), retry, step) });
    } catch (error) {
      report.defect(error, {
        step: 'failure_show',
        metric: appRunMetric,
        reason: 'show_threw',
        message: `${APP_LOG_TAG} Could not show the ${step} failure`,
        tags: { surface: 'sandbox_main', failed_step: step },
      });
    }
  }

  /**
   * The failure's action with its defect wrapper, or none for a failure with no recovery or a retry recovery that came
   * without its retry.
   */
  function buildAction(
    recovery: SandboxRecovery | null,
    retry: (() => void) | undefined,
    step: SandboxStep,
  ): SandboxAction | undefined {
    if (recovery === null) {
      return undefined;
    }
    const recover = getRecover(recovery, retry);
    if (recover === undefined) {
      return undefined;
    }
    return {
      label: RECOVERY_LABELS[recovery],
      onClick: () => {
        try {
          recover();
        } catch (error) {
          // The failure stays on screen, so the visitor can press again.
          report.defect(error, {
            step: 'failure_action',
            metric: appRunMetric,
            reason: 'action_threw',
            message: `${APP_LOG_TAG} The ${step} failure's action threw`,
            tags: { surface: 'sandbox_main', failed_step: step },
          });
        }
      },
    };
  }

  /**
   * What pressing the failure's action does, or nothing for a retry recovery without its retry. Only a failed attempt
   * that the run keeps open hands a retry over, so the guard holds that pairing across the two modules.
   */
  function getRecover(recovery: SandboxRecovery, retry: (() => void) | undefined): (() => void) | undefined {
    switch (recovery) {
      case 'retry':
        return retry;
      case 'landing':
      case 'reload':
        return () => {
          deps.hostMessages.askNavigate(recovery);
        };
      case 'open-app':
        return () => {
          deps.tab.openApp();
        };
      case 'open-landing':
        return () => {
          deps.tab.openLanding();
        };
    }
  }
}
