// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { asProductId, type WireProvider } from '@parity/truapi';
import type { TrUApiProductProvider, WorkerAttempt } from '@parity/truapi-host';
import { recordReports } from '@dotli/metrics/testing';
import { createDeferred, noop } from '@dotli/shared';
import type { ModuleFiles } from '@dotli/quickjs-runtime';
import type { WorkerExecutable } from '../productLoad/index.js';
import { startProductWorker, type ProductWorkerParams, type WorkerFetchGate } from './startProductWorker.js';

const PRODUCT_ID = asProductId('shop');

const EXECUTABLE: WorkerExecutable = { entrypoint: 'index.js', includes: { chat: false }, cid: 'bafy-worker' };

const CHAT_EXECUTABLE: WorkerExecutable = { ...EXECUTABLE, includes: { chat: true } };

const FILES: ModuleFiles = new Map([['index.js', new TextEncoder().encode('export {};')]]);

/** Gives the test control over the asynchronous worker startup and both ends of its wire. */
function createHarness(executable = EXECUTABLE) {
  const reports = recordReports({ onFinished: onTestFinished });
  const files = createDeferred<ModuleFiles>();
  const opened = createDeferred<TrUApiProductProvider>();
  const run = createDeferred<undefined>();
  const approval = createDeferred<boolean>();
  const toCore = createDeferred<Uint8Array>();
  const listeners = new Set<(frame: Uint8Array) => void>();
  const disposeProvider = vi.fn(noop);
  const providerWire: WireProvider = {
    postMessage: vi.fn((frame: Uint8Array) => toCore.resolve(frame)),
    subscribe: listener => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dispose: disposeProvider,
  };
  const provider = providerWire as TrUApiProductProvider;
  const attempt = {
    productId: PRODUCT_ID,
    openExecution: vi.fn(() => opened.promise),
    moduleStarted: vi.fn(),
    failed: vi.fn(),
  } satisfies WorkerAttempt;

  const channel = new MessageChannel();
  onTestFinished(() => {
    channel.port1.close();
    channel.port2.close();
  });
  const disposeVm = vi.fn(() => channel.port1.close());
  const stopChat = vi.fn();
  const serveChat = vi.fn<NonNullable<ProductWorkerParams['serveChat']>>(() => stopChat);
  const disposeTap = vi.fn();
  const forwardToCore = vi.fn((frame: Uint8Array) => provider.postMessage(frame));
  const gate = {
    isHostAllowed: vi.fn<WorkerFetchGate['isHostAllowed']>(() => approval.promise),
    dispose: vi.fn(() => approval.resolve(false)),
  };
  const params = {
    label: 'shop',
    executable,
    readFiles: vi.fn<ProductWorkerParams['readFiles']>(() => files.promise),
    connectProvider: vi.fn<ProductWorkerParams['connectProvider']>(core => ({
      ...core,
      postMessage: forwardToCore,
      dispose: () => {
        disposeTap();
        core.dispose();
      },
    })),
    openGate: vi.fn(() => gate),
    startVm: vi.fn<ProductWorkerParams['startVm']>(() => ({
      wire: channel.port1,
      run: run.promise,
      dispose: disposeVm,
    })),
  } satisfies ProductWorkerParams;

  function start(withChat = true) {
    const launch = startProductWorker(withChat ? { ...params, serveChat } : params, attempt);
    onTestFinished(() => launch.stop());
    return launch;
  }

  return {
    attempt,
    params,
    reports,
    files,
    opened,
    provider,
    disposeProvider,
    run,
    gate,
    disposeTap,
    disposeVm,
    serveChat,
    stopChat,
    forwardToCore,
    fromVm: toCore.promise,
    vmPort: channel.port2,
    emitFromCore(frame: Uint8Array) {
      for (const listener of listeners) {
        listener(frame);
      }
    },
    start,
    async startRunning(withChat = true) {
      const launch = start(withChat);
      files.resolve(FILES);
      opened.resolve(provider);
      await files.promise;
      await opened.promise;
      return launch;
    },
  };
}

describe('startProductWorker', () => {
  it('opens the attempt once and exchanges frames between the worker VM and its provider', async () => {
    const worker = createHarness();
    await worker.startRunning();
    const request = Uint8Array.of(1, 2);
    const response = Uint8Array.of(3, 4);
    const toVm = createDeferred<Uint8Array>();
    worker.vmPort.onmessage = ({ data }: MessageEvent<Uint8Array>) => toVm.resolve(data);

    worker.vmPort.postMessage(request);
    expect(await worker.fromVm).toEqual(request);
    expect(worker.forwardToCore).toHaveBeenCalledExactlyOnceWith(request);
    worker.emitFromCore(response);
    expect(await toVm.promise).toEqual(response);

    expect(worker.attempt.openExecution).toHaveBeenCalledTimes(1);
    expect(worker.params.connectProvider).toHaveBeenCalledExactlyOnceWith(worker.provider, PRODUCT_ID);
    expect(worker.params.readFiles).toHaveBeenCalledWith(EXECUTABLE.cid);
    expect(worker.params.startVm).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ files: FILES, entrypoint: EXECUTABLE.entrypoint }),
    );
  });

  it('does not open the execution if stopped while reading the files', async () => {
    const worker = createHarness();
    const launch = worker.start();

    launch.stop();
    worker.files.resolve(FILES);
    await worker.files.promise;

    expect(worker.attempt.openExecution).not.toHaveBeenCalled();
    expect(worker.params.startVm).not.toHaveBeenCalled();
    expect(worker.attempt.failed).not.toHaveBeenCalled();
  });

  it('disposes a late execution without attaching taps or starting a VM', async () => {
    const worker = createHarness();
    const launch = worker.start();
    worker.files.resolve(FILES);
    await worker.files.promise;
    expect(worker.attempt.openExecution).toHaveBeenCalledTimes(1);

    launch.stop();
    worker.opened.resolve(worker.provider);
    await worker.opened.promise;

    expect(worker.disposeProvider).toHaveBeenCalledTimes(1);
    expect(worker.params.connectProvider).not.toHaveBeenCalled();
    expect(worker.params.openGate).not.toHaveBeenCalled();
    expect(worker.params.startVm).not.toHaveBeenCalled();
    expect(worker.attempt.failed).not.toHaveBeenCalled();
  });

  it('ignores an open failure after stop', async () => {
    const worker = createHarness();
    const launch = worker.start();
    worker.files.resolve(FILES);
    await worker.files.promise;

    launch.stop();
    worker.opened.reject(new Error('execution closed'));
    await worker.opened.promise.catch(noop);

    expect(worker.attempt.failed).not.toHaveBeenCalled();
    expect(worker.reports.expected).toEqual([]);
  });

  it('unpipes and disposes the running VM, gate and provider adapter only once', async () => {
    const worker = createHarness();
    const launch = await worker.startRunning();
    const approval = worker.params.startVm.mock.lastCall?.[0].isHostAllowed('media.example:443');

    launch.stop();
    launch.stop();
    worker.emitFromCore(Uint8Array.of(1));
    worker.run.resolve(undefined);
    await worker.run.promise;

    expect(worker.gate.isHostAllowed).toHaveBeenCalledWith('media.example:443');
    expect(await approval).toBe(false);
    expect(worker.disposeVm).toHaveBeenCalledTimes(1);
    expect(worker.disposeTap).toHaveBeenCalledTimes(1);
    expect(worker.disposeProvider).toHaveBeenCalledTimes(1);
    expect(worker.gate.dispose).toHaveBeenCalledTimes(1);
    expect(worker.attempt.moduleStarted).not.toHaveBeenCalled();
  });

  it('signals readiness when the entrypoint completes, not when the VM opens', async () => {
    const worker = createHarness();
    await worker.startRunning();

    expect(worker.attempt.moduleStarted).not.toHaveBeenCalled();
    worker.run.resolve(undefined);
    await worker.run.promise;

    expect(worker.attempt.moduleStarted).toHaveBeenCalledTimes(1);
    expect(worker.disposeVm).not.toHaveBeenCalled();
    expect(worker.attempt.failed).not.toHaveBeenCalled();
  });

  it('reports a live file read failure without opening the execution', async () => {
    const worker = createHarness();
    worker.start();
    const error = new Error('worker files unavailable');
    worker.files.reject(error);
    await worker.files.promise.catch(noop);

    expect(worker.reports.expected).toMatchObject([{ step: 'worker_files', error }]);
    expect(worker.attempt.failed).toHaveBeenCalledExactlyOnceWith(error.message);
    expect(worker.attempt.openExecution).not.toHaveBeenCalled();
  });

  it('reports a live open failure without opening the gate or starting the VM', async () => {
    const worker = createHarness();
    worker.start();
    worker.files.resolve(FILES);
    await worker.files.promise;
    const error = new Error('execution unavailable');
    worker.opened.reject(error);
    await worker.opened.promise.catch(noop);

    expect(worker.reports.expected).toMatchObject([{ step: 'worker_connect', error }]);
    expect(worker.attempt.failed).toHaveBeenCalledExactlyOnceWith(error.message);
    expect(worker.params.openGate).not.toHaveBeenCalled();
    expect(worker.params.startVm).not.toHaveBeenCalled();
  });

  it('closes the raw execution if its provider adapter cannot be created', async () => {
    const worker = createHarness();
    const error = new Error('provider instrumentation failed');
    worker.params.connectProvider.mockImplementation(() => {
      throw error;
    });
    await worker.startRunning();

    expect(worker.attempt.failed).toHaveBeenCalledExactlyOnceWith(error.message);
    expect(worker.disposeProvider).toHaveBeenCalledTimes(1);
    expect(worker.params.startVm).not.toHaveBeenCalled();
  });

  it('closes the gate and provider adapter if the VM cannot start', async () => {
    const worker = createHarness();
    const error = new Error('VM unavailable');
    worker.params.startVm.mockImplementation(() => {
      throw error;
    });
    await worker.startRunning();

    expect(worker.reports.expected).toMatchObject([{ step: 'worker_start', error }]);
    expect(worker.attempt.failed).toHaveBeenCalledExactlyOnceWith(error.message);
    expect(worker.gate.dispose).toHaveBeenCalledTimes(1);
    expect(worker.disposeTap).toHaveBeenCalledTimes(1);
    expect(worker.disposeProvider).toHaveBeenCalledTimes(1);
    expect(worker.attempt.moduleStarted).not.toHaveBeenCalled();
  });

  it('reports a live entrypoint failure and stops serving Chat and the VM', async () => {
    const worker = createHarness(CHAT_EXECUTABLE);
    await worker.startRunning();
    const error = new Error('entrypoint threw');
    worker.run.reject(error);
    await worker.run.promise.catch(noop);

    expect(worker.reports.expected).toMatchObject([{ step: 'worker_run', error }]);
    expect(worker.attempt.failed).toHaveBeenCalledExactlyOnceWith(error.message);
    expect(worker.attempt.moduleStarted).not.toHaveBeenCalled();
    expect(worker.stopChat).toHaveBeenCalledTimes(1);
    expect(worker.disposeVm).toHaveBeenCalledTimes(1);
    expect(worker.gate.dispose).toHaveBeenCalledTimes(1);
    expect(worker.disposeTap).toHaveBeenCalledTimes(1);
  });

  it('reports nonfatal VM faults only while live and ignores a late entrypoint rejection', async () => {
    const worker = createHarness();
    const launch = await worker.startRunning();
    const handlers = worker.params.startVm.mock.lastCall?.[0];
    const error = new Error('product timer threw');
    handlers?.onError(error);

    launch.stop();
    handlers?.onError(new Error('late fault'));
    worker.run.reject(new Error('late rejection'));
    await worker.run.promise.catch(noop);

    expect(worker.reports.expected).toMatchObject([{ step: 'worker_fault', error }]);
    expect(worker.attempt.failed).not.toHaveBeenCalled();
    expect(worker.attempt.moduleStarted).not.toHaveBeenCalled();
  });

  it('serves Chat with the worker files until stop when the executable declares it', async () => {
    const worker = createHarness(CHAT_EXECUTABLE);
    const launch = await worker.startRunning();

    expect(worker.serveChat).toHaveBeenCalledExactlyOnceWith(FILES);
    launch.stop();
    launch.stop();
    expect(worker.stopChat).toHaveBeenCalledTimes(1);
  });

  it('does not serve Chat when the executable does not declare it', async () => {
    const worker = createHarness();
    await worker.startRunning();

    expect(worker.serveChat).not.toHaveBeenCalled();
  });

  it('starts a Chat-enabled worker without a launch-local Chat hook', async () => {
    const worker = createHarness(CHAT_EXECUTABLE);
    await worker.startRunning(false);
    worker.run.resolve(undefined);
    await worker.run.promise;

    expect(worker.attempt.moduleStarted).toHaveBeenCalledTimes(1);
    expect(worker.attempt.failed).not.toHaveBeenCalled();
  });
});
