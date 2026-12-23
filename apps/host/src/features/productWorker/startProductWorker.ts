// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { createMessagePortProvider, type ProductId, type WireProvider } from '@parity/truapi';
import type { TrUApiProductProvider, WorkerAttempt, WorkerLaunch } from '@parity/truapi-host';
import { createReporter, defineCount } from '@dotli/metrics';
import type { ModuleFiles, QuickJsWorker, QuickJsWorkerParams } from '@dotli/quickjs-runtime';
import { createRandomId, realTimers, type Timers } from '@dotli/shared';
import { pipeProviders, type WorkerExecutable } from '../productLoad/index.js';

const report = createReporter({ flow: 'product_worker' });

/**
 * Count. One run of the page product's worker. Tagged `outcome` (ok once its entrypoint finished, error when a step of
 * the run failed) and `reason` (the error's name).
 */
const productWorkerRunMetric = defineCount<'error' | 'ok'>('product_worker.run');

/**
 * Count. The worker's VM, or its Web Worker, failed outside the run, such as a timer callback that threw, and the VM
 * serves on. Tagged `outcome` (error) and `reason` (the error's name).
 */
const productWorkerFaultMetric = defineCount<'error'>('product_worker.fault');

/** The fetch gate of one run. Disposing it denies the asks still open. */
export type WorkerFetchGate = {
  isHostAllowed: QuickJsWorkerParams['isHostAllowed'];
  dispose(): void;
};

export type ProductWorkerParams = {
  /** The page's product, whose worker runs. */
  label: string;
  /** The worker executable already resolved for this product. */
  executable: WorkerExecutable;
  /** Resolves the files `cid` names, each checked against its hash. Rejects when they cannot be read. */
  readFiles: (cid: string) => Promise<ModuleFiles>;
  /** Instruments the attempt's provider. The returned adapter disposes of its taps and the provider. */
  connectProvider: (provider: TrUApiProductProvider, productId: ProductId) => WireProvider;
  /** Opens the fetch gate of one run. */
  openGate: () => WorkerFetchGate;
  /** Starts one VM in a Web Worker. Throws when the worker cannot be started. */
  startVm: (params: Omit<QuickJsWorkerParams, 'createWorker'>) => QuickJsWorker;
  /** Optionally serves Chat with this run's files until the returned stop. */
  serveChat?: (files: ModuleFiles) => () => void;
  /** The clock the wire's debug events are stamped with. The page's own by default. */
  timers?: Pick<Timers, 'now'>;
};

type FailureStep = 'worker_files' | 'worker_connect' | 'worker_start' | 'worker_run';

/** Starts the platform side of one Rust-owned attempt and returns its stop before startup completes. */
export function startProductWorker(params: ProductWorkerParams, attempt: WorkerAttempt): WorkerLaunch {
  const { label, executable, readFiles, connectProvider, openGate, startVm, serveChat, timers = realTimers } = params;
  let stopped = false;
  const isStopped = () => stopped;
  let core: WireProvider | undefined;
  let gate: WorkerFetchGate | undefined;
  let vm: QuickJsWorker | undefined;
  let product: WireProvider | undefined;
  let unpipe: (() => void) | undefined;
  let stopChat: (() => void) | undefined;

  void start();
  return { stop };

  async function start(): Promise<void> {
    let step: FailureStep = 'worker_files';
    try {
      const files = await readFiles(executable.cid);
      if (isStopped()) {
        return;
      }

      step = 'worker_connect';
      const provider = await attempt.openExecution();
      if (isStopped()) {
        provider.dispose();
        return;
      }
      // Retain the raw provider until its adapter takes over disposal.
      core = provider;
      core = connectProvider(provider, attempt.productId);

      step = 'worker_start';
      gate = openGate();
      vm = startVm({
        files,
        entrypoint: executable.entrypoint,
        isHostAllowed: gate.isHostAllowed,
        onConsole: (level, message) => {
          if (!isStopped()) {
            // The product's own output stays off the always-on channels.
            report.log.debug(`[dot.li worker ${label}] ${level}:`, message);
          }
        },
        onError: error => {
          if (!isStopped()) {
            report.expected(error, {
              step: 'worker_fault',
              metric: productWorkerFaultMetric,
              message: `[dot.li worker] The worker of ${label} failed outside its run:`,
            });
          }
        },
      });
      // Observe the run even if wiring the VM fails. Only the live attempt can become ready or fail.
      void vm.run.then(
        () => {
          if (!isStopped()) {
            attempt.moduleStarted();
            productWorkerRunMetric.count({ outcome: 'ok' });
          }
        },
        (error: unknown) => fail(error, 'worker_run'),
      );

      product = createMessagePortProvider(vm.wire);
      unpipe = pipeProviders({
        product,
        core,
        flowId: createRandomId(),
        label,
        productId: attempt.productId,
        timers,
      });
      if (executable.includes.chat === true) {
        stopChat = serveChat?.(files);
      }
      report.log.event('Worker started', { label, entrypoint: executable.entrypoint });
    } catch (error) {
      fail(error, step);
    }
  }

  function fail(error: unknown, step: FailureStep): void {
    if (stopped) {
      return;
    }
    stop();
    report.expected(error, {
      step,
      metric: productWorkerRunMetric,
      message: '[dot.li worker] The product worker did not run:',
    });
    attempt.failed(error instanceof Error ? error.message : String(error));
  }

  function stop(): void {
    if (stopped) {
      return;
    }
    stopped = true;
    stopChat?.();
    // Unpipe before either side closes, since the pipe disposes one side as the other closes.
    unpipe?.();
    product?.dispose();
    vm?.dispose();
    gate?.dispose();
    core?.dispose();
    if (vm !== undefined) {
      report.log.event('Worker ended', { label });
    }
  }
}
