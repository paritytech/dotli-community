// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { loadVerify } from '@dotli/content';
import { createReporter } from '@dotli/metrics';
import { createQuickJsWorker, type ModuleFiles } from '@dotli/quickjs-runtime';
import QuickJsWorker from '@dotli/quickjs-runtime/worker?worker';
import type { WorkerAttempt } from '@parity/truapi-host';
import type { WorkerPairingHostRuntime } from '@parity/truapi-host/web';
import { fetchContentBlock, hostArchiveReader } from '../chains/index.js';
import { registerProductChat } from '../chat/index.js';
import { createHostFetchGate } from '../permissions/index.js';
import type { WorkerExecutable } from '../productLoad/index.js';
import { ownCoreConnection, type HostBridge } from '../productRuntime/index.js';
import { tapPhoneRequests, type PhoneRequestTracker } from '../signing/index.js';
import { createChatImageRead } from './createChatImageRead.js';
import { startProductWorker } from './startProductWorker.js';

const report = createReporter({ flow: 'product_worker' });

type Params = {
  label: string;
  executable: WorkerExecutable;
  attempt: WorkerAttempt;
  getRuntime: () => WorkerPairingHostRuntime;
  phoneRequests: PhoneRequestTracker;
  createModalScope: HostBridge['createModalScope'];
};

export function launchPageProductWorker({
  label,
  executable,
  attempt,
  getRuntime,
  phoneRequests,
  createModalScope,
}: Params) {
  return startProductWorker(
    {
      label,
      executable,
      readFiles: async cid => {
        const files = await hostArchiveReader.read(cid);
        return new Map(Object.entries(files)) satisfies ModuleFiles;
      },
      connectProvider: (provider, productId) => {
        const tapped = tapPhoneRequests(provider, phoneRequests);
        return ownCoreConnection({
          provider: tapped.provider,
          productId,
          close() {
            tapped.untap();
            provider.dispose();
          },
        });
      },
      openGate: () => {
        const scope = createModalScope();
        const gate = createHostFetchGate({ label, scope });
        return { isHostAllowed: host => gate.isHostAllowed(host), dispose: () => scope.dispose() };
      },
      startVm: params => createQuickJsWorker({ ...params, createWorker: () => new QuickJsWorker() }),
      serveChat: files => serveReadyChat(getRuntime(), attempt.productId, files),
    },
    attempt,
  );
}

function serveReadyChat(
  runtime: WorkerPairingHostRuntime,
  productId: WorkerAttempt['productId'],
  files: ModuleFiles,
): () => void {
  const states = runtime.workerExecutionState(productId)[Symbol.asyncIterator]();
  let stopped = false;
  const isStopped = () => stopped;
  let stopChat: (() => void) | undefined;

  void (async () => {
    try {
      for await (const state of { [Symbol.asyncIterator]: () => states }) {
        if (isStopped()) {
          break;
        }
        if (state.state === 'running') {
          stopChat = registerProductChat(
            productId,
            state.execution,
            createChatImageRead(files, {
              fetchBlock: fetchContentBlock,
              loadVerify,
            }),
          );
          break;
        }
      }
    } catch (error) {
      if (!isStopped()) {
        report.log.warn('[dot.li worker] Could not register worker chat:', error);
      }
    }
  })();

  return () => {
    stopped = true;
    stopChat?.();
    void states.return?.().catch(report.listener('worker_chat_close'));
  };
}
