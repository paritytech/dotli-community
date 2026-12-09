// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { createDeferred, isRecord } from '@dotli/shared';
import { polkaVmRuntimeAssetUrl } from './polkavm-runtime-assets.js';

const GPU_READY_TIMEOUT_MS = 30_000;

export type WebGpuRequirements = {
  requiredFeatures: string[];
  requiredLimits: Record<string, number>;
};

type Dimensions = {
  physicalWidth: number;
  physicalHeight: number;
  logicalWidth: number;
  logicalHeight: number;
  scale: number;
};

type Callbacks = {
  event: (bytes: Uint8Array) => void;
  capabilities: (bytes: Uint8Array) => void;
  presented: (sequence: number) => void;
  error: (error: Error) => void;
};

function capabilitiesView(bytes: Uint8Array): DataView | null {
  if (bytes.byteLength < 56) {
    return null;
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return view.getUint32(0, true) === 0x31434745 &&
    view.getUint16(4, true) === 1 &&
    view.getUint32(8, true) === bytes.byteLength
    ? view
    : null;
}

function dimensions(canvas: HTMLCanvasElement): Dimensions {
  const bounds = canvas.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  const logicalWidth = Math.max(1, Math.round(bounds.width));
  const logicalHeight = Math.max(1, Math.round(bounds.height));
  return {
    physicalWidth: Math.max(1, Math.round(logicalWidth * scale)),
    physicalHeight: Math.max(1, Math.round(logicalHeight * scale)),
    logicalWidth,
    logicalHeight,
    scale,
  };
}

export function observeSurfaceDimensions(element: HTMLElement, onChange: () => void): () => void {
  const observer = new ResizeObserver(onChange);
  let resolution = window.matchMedia(`(resolution: ${String(window.devicePixelRatio || 1)}dppx)`);
  const scaleChanged = (): void => {
    resolution.removeEventListener('change', scaleChanged);
    resolution = window.matchMedia(`(resolution: ${String(window.devicePixelRatio || 1)}dppx)`);
    resolution.addEventListener('change', scaleChanged);
    onChange();
  };
  resolution.addEventListener('change', scaleChanged);
  observer.observe(element);
  return () => {
    observer.disconnect();
    resolution.removeEventListener('change', scaleChanged);
  };
}

export class WebGpuBridge {
  readonly #worker: Worker;
  readonly #stopObservingDimensions: () => void;
  readonly capabilities: Promise<Uint8Array>;
  #stopped = false;
  #backgrounded = false;
  #physicalWidth = 1;
  #physicalHeight = 1;
  #capabilityTimer: number | undefined;

  constructor(canvas: HTMLCanvasElement, requirements: WebGpuRequirements, callbacks: Callbacks) {
    if (typeof canvas.transferControlToOffscreen !== 'function') {
      throw new Error('WebGPU OffscreenCanvas is unavailable');
    }
    const worker = new Worker(polkaVmRuntimeAssetUrl('polkavm-gpu-worker.js'));
    const offscreen = canvas.transferControlToOffscreen();
    const { promise, resolve, reject } = createDeferred<Uint8Array>();
    this.#capabilityTimer = window.setTimeout(() => {
      this.#capabilityTimer = undefined;
      reject(new Error('WebGPU capability negotiation timed out'));
    }, GPU_READY_TIMEOUT_MS);
    this.#worker = worker;
    this.capabilities = promise;
    const fail = (message: string): void => {
      this.#clearCapabilityTimer();
      const error = new Error(message);
      reject(error);
      callbacks.error(error);
    };
    const receiveCapabilities = (value: Uint8Array): void => {
      const bytes = value.slice();
      const view = capabilitiesView(bytes);
      if (view === null) {
        fail('Invalid WebGPU capability record');
        return;
      }
      this.#physicalWidth = view.getUint32(16, true);
      this.#physicalHeight = view.getUint32(20, true);
      this.#clearCapabilityTimer();
      canvas.dataset['polkavmGpu'] = 'ready';
      callbacks.capabilities(bytes);
      resolve(bytes);
    };
    worker.onmessage = (event: MessageEvent<unknown>): void => {
      const message = event.data;
      if (!isRecord(message)) {
        return;
      }
      switch (message['type']) {
        case 'capabilities':
          if (message['bytes'] instanceof Uint8Array) {
            receiveCapabilities(message['bytes']);
          }
          break;
        case 'event':
          if (message['bytes'] instanceof Uint8Array) {
            callbacks.event(message['bytes']);
          }
          break;
        case 'presented':
          if (!this.#backgrounded && typeof message['sequence'] === 'number') {
            callbacks.presented(message['sequence']);
          }
          break;
        case 'error':
          fail(typeof message['message'] === 'string' ? message['message'] : 'WebGPU worker failed');
          break;
      }
    };
    worker.onerror = (): void => {
      fail('WebGPU worker failed');
    };
    worker.postMessage(
      {
        type: 'init',
        canvas: offscreen,
        requirements,
        dimensions: dimensions(canvas),
        testReadback: false,
        testDeviceLoss: false,
      },
      [offscreen],
    );
    this.#stopObservingDimensions = observeSurfaceDimensions(canvas, () => {
      if (!this.#stopped) {
        worker.postMessage({ type: 'resize', dimensions: dimensions(canvas) });
      }
    });
  }

  #clearCapabilityTimer(): void {
    window.clearTimeout(this.#capabilityTimer);
    this.#capabilityTimer = undefined;
  }

  get physicalWidth(): number {
    return this.#physicalWidth;
  }

  get physicalHeight(): number {
    return this.#physicalHeight;
  }

  submit(bytes: Uint8Array): void {
    if (this.#stopped || bytes.byteLength === 0) {
      return;
    }
    this.#worker.postMessage({ type: 'batch', bytes }, [bytes.buffer]);
  }

  setBackgrounded(backgrounded: boolean): void {
    if (this.#stopped || this.#backgrounded === backgrounded) {
      return;
    }
    this.#backgrounded = backgrounded;
    this.#worker.postMessage({ type: 'background', backgrounded });
  }

  dispose(): void {
    if (this.#stopped) {
      return;
    }
    this.#stopped = true;
    this.#clearCapabilityTimer();
    this.#stopObservingDimensions();
    this.#worker.postMessage({ type: 'stop' });
    this.#worker.terminate();
  }
}
