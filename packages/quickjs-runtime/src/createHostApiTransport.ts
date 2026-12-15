// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The VM's `__HOST_API_TRANSPORT__`, the frame channel a product SDK built on `@parity/truapi` 0.32 or later reads, and
// the host's end of it, the wire. The VM starts once its connection to the core is live and ends with it, so the
// transport reports `connected` from the start and never resets.

import { createListenerSet } from '@dotli/shared';
import type { QuickJSContext, QuickJSHandle } from 'quickjs-emscripten-core';

import type { VmBytes } from './createVmBytes.js';
import { defineVmFunctions } from './defineVmFunctions.js';
import { getVmErrorMessage } from './getVmErrorMessage.js';
import { runVmJobs } from './runVmJobs.js';

type Params = {
  vm: QuickJSContext;
  bytes: VmBytes;
  /** Hears what went wrong on the transport: a subscriber in either side that threw, or a frame that is not bytes. */
  onError: (error: Error) => void;
};

/** The host's end of the transport, which carries one `Uint8Array` per frame. */
export type ByteWire = ReturnType<typeof createHostApiTransport>['wire'];

/**
 * Sets `__HOST_API_TRANSPORT__` on the VM's global object and returns the wire to it.
 *
 * Throws when the VM cannot build the transport.
 */
export function createHostApiTransport({ vm, bytes, onError }: Params) {
  const frames = createListenerSet<Uint8Array>({
    onListenerError: error => onError(new Error('A wire listener threw on a frame from the VM', { cause: error })),
  });
  let subscriber: QuickJSHandle | null = null;
  let closed = false;

  installTransport();

  return {
    wire: {
      /** Delivers `bytes` to the transport's subscriber, then runs the jobs it queued. Ignored once it closes. */
      postMessage: deliver,
      /** Hears each frame the VM posts. */
      subscribe: frames.subscribe,
    },
    /** Closes the transport and frees what it holds in the VM. Safe to call again. */
    dispose() {
      closed = true;
      subscriber?.dispose();
      subscriber = null;
    },
  };

  function installTransport(): void {
    const transport = vm.newObject();
    defineVmFunctions(vm, transport, {
      postMessage(data) {
        if (closed) {
          return;
        }
        try {
          frames.emit(bytes.fromVm(data));
        } catch (error) {
          onError(new Error('The VM posted a frame that is not bytes', { cause: error }));
        }
      },
      // The channel serves one client, so a later subscriber replaces the earlier one, as the SDK's interface says.
      subscribe(callback) {
        subscriber?.dispose();
        subscriber = null;
        if (closed || vm.typeof(callback) !== 'function') {
          return vm.newFunction('unsubscribe', () => undefined);
        }
        const added = callback.dup();
        subscriber = added;
        return vm.newFunction('unsubscribe', () => {
          if (subscriber === added) {
            subscriber = null;
            added.dispose();
          }
        });
      },
      // The VM starts once its connection is live and ends with it, so it never resets and every method is ready.
      subscribeReset: () => vm.newFunction('unsubscribe', () => undefined),
      prepare(ids) {
        ids.dispose();
        const deferred = vm.newPromise();
        deferred.resolve(undefined);
        runVmJobs(vm, onError, 'a host transport prepare');
        return deferred.handle;
      },
      // The status never changes, so each caller hears `connected` at once and has nothing to unsubscribe from.
      subscribeConnectionStatus(callback) {
        if (vm.typeof(callback) === 'function') {
          const result = vm.callFunction(callback, vm.undefined, vm.newString('connected'));
          disposeResult(result, 'A host transport status subscriber threw');
          runVmJobs(vm, onError, 'a host transport status subscription');
        }
        return vm.newFunction('unsubscribe', () => undefined);
      },
    });
    vm.setProp(vm.global, '__HOST_API_TRANSPORT__', transport);
    transport.dispose();
  }

  function disposeResult(result: ReturnType<QuickJSContext['callFunction']>, failure: string): void {
    if (result.error) {
      const message = getVmErrorMessage(vm.dump(result.error));
      result.error.dispose();
      onError(new Error(`${failure}: ${message}`));
    } else {
      result.value.dispose();
    }
  }

  function deliver(frame: Uint8Array): void {
    if (closed || subscriber?.alive !== true) {
      return;
    }
    const data = bytes.toVm(frame);
    const result = vm.callFunction(subscriber, vm.undefined, data);
    data.dispose();
    disposeResult(result, 'A host transport subscriber in the VM threw');
    runVmJobs(vm, onError, 'a message');
  }
}