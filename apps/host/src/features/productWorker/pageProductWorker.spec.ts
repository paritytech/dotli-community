// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { createDeferred, noop } from '@dotli/shared';
import { asProductId } from '@parity/truapi';
import type { WorkerClaim } from '@parity/truapi-host';
import { expect, it, vi } from 'vitest';
import { createPageProductWorker } from './pageProductWorker.js';

vi.mock('../productLoad/index.js', () => ({
  readWorkerExecutable: () => Promise.resolve({ cid: 'worker-cid', entrypoint: 'index.js', includes: {} }),
}));

const productId = asProductId('worker.dot');

it('releases a claim that arrives from a retired core without disturbing the replacement', async () => {
  const late = createDeferred<WorkerClaim>();
  const first = lease(() => late.promise);
  const replacementClaim = { release: vi.fn(), waitForExecution: vi.fn(() => Promise.resolve(undefined)) };
  const replacement = lease(() => Promise.resolve(replacementClaim));
  const acquirePageCore = vi.fn().mockResolvedValueOnce(first).mockResolvedValueOnce(replacement);
  const { claimAfterRender } = createPageProductWorker({
    label: 'worker',
    names: { readWorkerExecutable: vi.fn() },
    bridge: {
      acquirePageCore,
      createModalScope: () => {
        throw new Error('no worker VM ran');
      },
    },
  });

  claimAfterRender();
  await vi.waitFor(() => expect(first.runtime.claimWorker).toHaveBeenCalledWith(productId));
  first.goDown();
  await vi.waitFor(() => expect(replacement.runtime.claimWorker).toHaveBeenCalledWith(productId));
  const retiredClaim = { release: vi.fn(), waitForExecution: vi.fn(() => Promise.resolve(undefined)) };
  late.resolve(retiredClaim);

  await vi.waitFor(() => expect(retiredClaim.release).toHaveBeenCalledTimes(1));
  expect(replacementClaim.release).not.toHaveBeenCalled();
  expect(replacement.release).not.toHaveBeenCalled();
});

function lease(claimWorker: () => Promise<WorkerClaim>) {
  let wentDown = noop;
  return {
    productId,
    runtime: { claimWorker: vi.fn(claimWorker) },
    subscribeDown(listener: () => void) {
      wentDown = listener;
      return noop;
    },
    release: vi.fn(),
    goDown: () => wentDown(),
  };
}
