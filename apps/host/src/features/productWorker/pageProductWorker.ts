// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { ProductId } from '@parity/truapi';
import type { WorkerClaim, WorkerLaunch } from '@parity/truapi-host';
import { createReporter } from '@dotli/metrics';
import { createLazyLoad } from '@dotli/shared';
import { readWorkerExecutable, type NameSource } from '../productLoad/index.js';
import type { CoreLease, HostBridge, PageProduct } from '../productRuntime/index.js';

const report = createReporter({ flow: 'product_worker' });
// Static loading would pull the browser-only QuickJS worker into every product's initial load.
const loadLaunch = createLazyLoad({ load: () => import('./launchPageProductWorker.js') });

type WorkerLease = Pick<CoreLease, 'productId' | 'subscribeDown' | 'release'> & {
  runtime: Pick<CoreLease['runtime'], 'claimWorker'>;
};

type Params = {
  label: string;
  names: Pick<NameSource, 'readWorkerExecutable'>;
  bridge: Pick<HostBridge, 'createModalScope'> & { acquirePageCore: () => Promise<WorkerLease> };
};

export function createPageProductWorker({ label, names, bridge }: Params) {
  const executable = readWorkerExecutable(label, names);
  let claimed = false;

  const createWorkerEngine: NonNullable<PageProduct['createWorkerEngine']> = (core, getRuntime, getProductId) => ({
    start(attempt) {
      let stopped = false;
      const isStopped = () => stopped;
      let launch: WorkerLaunch | undefined;

      void executable
        .then(async entry => {
          if (isStopped()) {
            return;
          }
          if (entry === null || attempt.productId !== getProductId()) {
            throw new Error('This page has no worker executable for the requested product');
          }
          const { launchPageProductWorker } = await loadLaunch();
          if (!isStopped()) {
            launch = launchPageProductWorker({
              label,
              executable: entry,
              attempt,
              getRuntime,
              phoneRequests: core.phoneRequests,
              createModalScope: () => bridge.createModalScope(),
            });
          }
        })
        .catch((error: unknown) => {
          if (!isStopped()) {
            attempt.failed(error instanceof Error ? error.message : String(error));
            report.log.warn('[dot.li worker] Could not load the worker engine:', error);
          }
        });

      return {
        stop() {
          stopped = true;
          launch?.stop();
        },
      };
    },
  });

  function claimAfterRender(): void {
    if (claimed) {
      return;
    }
    claimed = true;
    void executable.then(entry => {
      if (entry !== null) {
        claim();
      }
    });
  }

  function claim(expectedProduct?: ProductId): void {
    void hold(expectedProduct).catch((error: unknown) => {
      report.log.warn('[dot.li worker] Could not hold the page worker:', error);
    });
  }

  async function hold(expectedProduct?: ProductId): Promise<void> {
    const lease = await bridge.acquirePageCore();
    if (expectedProduct !== undefined && expectedProduct !== lease.productId) {
      lease.release();
      return;
    }

    let workerClaim: WorkerClaim | undefined;
    let down = false;
    const isDown = () => down;
    lease.subscribeDown(() => {
      down = true;
      workerClaim?.release();
      lease.release();
      claim(lease.productId);
    });
    if (isDown()) {
      return;
    }

    try {
      workerClaim = await lease.runtime.claimWorker(lease.productId);
      if (isDown()) {
        workerClaim?.release();
      } else if (workerClaim === undefined) {
        lease.release();
      }
    } catch (error) {
      if (!isDown()) {
        lease.release();
        throw error;
      }
    }
  }

  return { createWorkerEngine, claimAfterRender };
}
