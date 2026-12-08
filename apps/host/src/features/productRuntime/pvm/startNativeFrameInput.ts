// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { DEBUG, withActiveTld } from '@dotli/config';
import { createDeferred, isRecord, log } from '@dotli/shared';
import { debugBus, type PolkaVmDebugSnapshot } from '@dotli/truapi-debug';
import { modals, toasts } from '@dotli/ui';
import type { BlockingModalScope } from '../../../kit/createBlockingModalCoordinator.js';
import { pagePermissions } from '../../permissions/index.js';
import { isMediatedInputHandle, MediatedInputHost, validatedMediatedInputRequest } from './mediated-input-host.js';
import { installPolkaVmViewInsetsRelay } from './polkavm-view-insets.js';
import { jamPeerTransportUnavailableMessage } from './jam-peer-browser-support.js';

const ACTIVATION_MS = 5_000;
const encoder = new TextEncoder();

/** Host effects for a native app's exact frame and origin. The frame receives no raw device handle. */
export function startNativeFrameInput({
  iframe,
  origin,
  label,
  scope,
  signal,
  recover,
  native,
}: {
  iframe: HTMLIFrameElement;
  origin: string;
  label: string;
  scope: BlockingModalScope;
  signal: AbortSignal;
  recover: () => void;
  native: boolean;
}): void {
  signal.throwIfAborted();
  const insets = native ? installPolkaVmViewInsetsRelay(iframe, origin) : undefined;
  let activationAt = -Infinity;
  let motion: 0 | 1 | 2 | undefined;
  let motionPrompt: Promise<void> | undefined;
  let motionOffer: number | undefined;
  const source = (): Window | null => (!signal.aborted && iframe.isConnected ? iframe.contentWindow : null);
  const post = (message: object, transfer: Transferable[] = []): void => {
    source()?.postMessage(message, origin, transfer);
  };
  const scan = new MediatedInputHost({
    async authorize(_, capture) {
      const status = await pagePermissions.getMediatedCameraStatus(label);
      if (status !== 'ask') {
        return status === 'granted';
      }
      capture.throwIfAborted();
      const { result } = await scope.enqueue(promptSignal =>
        modals.open(
          {
            title: 'Scan with the camera?',
            testId: 'native-camera-consent',
            fields: [{ label: 'App', value: withActiveTld(label) }],
            notice: 'The app only receives the scanned item, not your camera feed.',
            buttons: [
              { label: 'Not now', variant: 'cancel', result: 'dismissed' },
              { label: "Don't allow", variant: 'secondary', result: 'deny' },
              { label: 'Always allow', variant: 'secondary', result: 'always' },
              { label: 'Scan', variant: 'primary', result: 'scan' },
            ],
            dismissOnBackdrop: true,
            dismissResult: 'dismissed',
          },
          { signal: AbortSignal.any([signal, capture, promptSignal]) },
        ),
      );
      capture.throwIfAborted();
      if (result === 'always' || result === 'deny') {
        await pagePermissions.setStatus({
          label,
          permission: 'Camera',
          status: result === 'always' ? 'granted' : 'denied',
        });
      }
      return result === 'scan' || result === 'always';
    },
    async scan(forLabel, request, capture) {
      const { scanCameraUr } = await import('./mediated-input-camera.js');
      capture.throwIfAborted();
      return scanCameraUr(forLabel, request, capture);
    },
    send(owner, { handle, status, bytes }) {
      if (source() !== owner) {
        return;
      }
      if (bytes === undefined) {
        post({ type: 'dotli:polkavm-mediated-input-result', handle, status });
      } else {
        const data = new Uint8Array(bytes);
        post({ type: 'dotli:polkavm-mediated-input-result', handle, status, bytes: data }, [data.buffer]);
      }
    },
    isCancellation: error =>
      error instanceof Error && (error.name === 'CameraInputCancelledError' || error.name === 'AbortError'),
    isPermissionDenied: error => error instanceof Error && error.name === 'CameraInputPermissionError',
  });

  window.addEventListener('message', onMessage, { signal });
  signal.addEventListener(
    'abort',
    () => {
      scan.stop();
      insets?.();
      if (motionOffer !== undefined) {
        toasts.remove(motionOffer);
      }
      if (native && DEBUG) {
        debugBus.setPolkaVmSnapshot(null);
      }
    },
    { once: true },
  );

  function onMessage(event: MessageEvent<unknown>): void {
    const frame = source();
    const data = event.data;
    if (frame === null || event.source !== frame || event.origin !== origin || !isRecord(data)) {
      return;
    }
    if (data['type'] === 'dotli:sandbox-recover') {
      recover();
      return;
    }
    if (native) {
      handleNativeMessage(frame, data);
    }
  }

  function handleNativeMessage(frame: Window, data: Record<string, unknown>): void {
    // The surrounding listener authenticates the sandbox and rejects messages from retired frames.
    switch (data['type']) {
      case 'dotli:jam-peer-transport-unavailable':
        if (typeof Reflect.get(globalThis, 'WebTransport') !== 'function') {
          toasts.push({
            label: 'Live JAM unavailable',
            text: jamPeerTransportUnavailableMessage(navigator.userAgent),
            dismissMs: 0,
          });
        }
        break;
      case 'dotli:polkavm-motion-request':
        reportMotion();
        break;
      case 'dotli:polkavm-mediated-input-request': {
        const request = validatedMediatedInputRequest(data);
        if (request !== null) {
          scan.request(frame, label, request);
        }
        break;
      }
      case 'dotli:polkavm-mediated-input-cancel': {
        const handle = data['handle'];
        if (isMediatedInputHandle(handle)) {
          scan.cancel(frame, handle);
        }
        break;
      }
      case 'dotli:polkavm-user-activation':
        if (hasUserActivation(navigator)) {
          activationAt = performance.now();
        }
        break;
      case 'dotli:polkavm-ui-command':
        runActivatedCommand(data['command']);
        break;
      case 'dotli:polkavm-metrics':
        if (DEBUG && isMetrics(data['metrics'])) {
          debugBus.setPolkaVmSnapshot(data['metrics']);
        }
        break;
    }
  }

  function reportMotion(): void {
    if (motion !== undefined) {
      post({ type: 'dotli:polkavm-motion-status', availability: motion });
    } else if (motionOffer === undefined && motionPrompt === undefined) {
      offerMotion();
    }
  }

  function runActivatedCommand(command: unknown): void {
    const active = performance.now() - activationAt <= ACTIVATION_MS && hasUserActivation(navigator);
    activationAt = -Infinity;
    if (active) {
      void handleCommand(command).catch((error: unknown) => {
        log.warn('[dot.li] Native app action unavailable:', error);
      });
    }
  }

  function offerMotion(): void {
    const api =
      typeof DeviceMotionEvent === 'undefined'
        ? undefined
        : (DeviceMotionEvent as typeof DeviceMotionEvent & {
            requestPermission?: () => Promise<'granted' | 'denied'>;
          });
    if (api === undefined) {
      publishMotion(0);
      return;
    }
    motionOffer = toasts.push({
      label: withActiveTld(label),
      text: 'Tilt your device to control this app.',
      dismissMs: 0,
      onDismiss: () => {
        if (motionOffer !== undefined) {
          motionOffer = undefined;
          publishMotion(2);
        }
      },
      action: {
        label: 'Use motion',
        onClick: () => {
          const offer = motionOffer;
          if (offer === undefined || source() === null) {
            return;
          }
          motionOffer = undefined;
          // iOS requires the request to begin inside the click, before any await.
          motionPrompt = enableMotion(api).finally(() => {
            motionPrompt = undefined;
          });
          toasts.dismiss(offer);
        },
      },
    });
  }

  async function enableMotion(api: { requestPermission?: () => Promise<'granted' | 'denied'> }): Promise<void> {
    try {
      const granted = api.requestPermission === undefined || (await api.requestPermission()) === 'granted';
      if (signal.aborted) {
        return;
      }
      if (granted) {
        window.addEventListener(
          'devicemotion',
          event => {
            post({
              type: 'dotli:polkavm-motion-sample',
              timestampMs: performance.now(),
              acceleration: readAcceleration(event),
              rotation: readRotation(event),
            });
          },
          { signal },
        );
      }
      publishMotion(granted ? 1 : 2);
    } catch (error) {
      if (signal.aborted) {
        return;
      }
      log.warn('[dot.li] Native app motion unavailable:', error);
      publishMotion(2);
    }
  }

  function publishMotion(status: 0 | 1 | 2): void {
    motion = status;
    post({ type: 'dotli:polkavm-motion-status', availability: status });
  }
}

function readAcceleration({ accelerationIncludingGravity: a }: DeviceMotionEvent) {
  return a === null ? null : { x: a.x, y: a.y, z: a.z };
}

function readRotation({ rotationRate: r }: DeviceMotionEvent) {
  return r === null ? null : { alpha: r.alpha, beta: r.beta, gamma: r.gamma };
}

function hasUserActivation({ userActivation }: { userActivation?: UserActivation | null }): boolean {
  return userActivation?.isActive === true;
}

function isBoundedString(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.length <= limit;
}

function isBoundedUtf8(value: unknown, limit: number): value is string {
  return isBoundedString(value, limit) && encoder.encode(value).length <= limit;
}

async function handleCommand(command: unknown): Promise<void> {
  if (!isRecord(command)) {
    return;
  }
  const { type, text, width, height, rgba, url } = command;
  switch (type) {
    case 'copy-text':
      if (isBoundedUtf8(text, 65_536)) {
        await navigator.clipboard.writeText(text);
      }
      break;
    case 'copy-image':
      await copyImage(width, height, rgba);
      break;
    case 'open-url':
      if (isBoundedUtf8(url, 8192)) {
        openHttpsUrl(url);
      }
      break;
  }
}

function isImageDimension(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 2048;
}

async function copyImage(width: unknown, height: unknown, rgba: unknown): Promise<void> {
  if (
    !isImageDimension(width) ||
    !isImageDimension(height) ||
    width * height > 1024 * 1024 ||
    !(rgba instanceof Uint8Array) ||
    rgba.byteLength !== width * height * 4
  ) {
    return;
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('Image encoding is unavailable');
  }
  context.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
  const { promise, resolve, reject } = createDeferred<Blob>();
  canvas.toBlob(blob => (blob === null ? reject(new Error('Image encoding failed')) : resolve(blob)), 'image/png');
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': promise })]);
}

function openHttpsUrl(url: string): void {
  let target: URL;
  try {
    target = new URL(url);
  } catch {
    return;
  }
  if (target.protocol === 'https:' && target.username === '' && target.password === '') {
    window.open(target.href, '_blank', 'noopener,noreferrer');
  }
}

const METRIC_VALUES = [
  'translationMs',
  'compilationMs',
  'startupMs',
  'firstFrameMs',
  'translatedWasmBytes',
  'frames',
  'fps',
  'updates',
  'updateP50Ms',
  'updateP95Ms',
  'updateMaxMs',
  'audioChunks',
  'audioSamples',
] as const;

function isMetrics(value: unknown): value is PolkaVmDebugSnapshot {
  if (!isRecord(value)) {
    return false;
  }
  const { backend, cacheHit, startupStage, compilerFallbackReason, compilerFallbackStage } = value;
  return (
    (backend === 'compiler' || backend === 'interpreter' || backend === 'starting') &&
    typeof cacheHit === 'boolean' &&
    isBoundedString(startupStage, 100) &&
    (compilerFallbackStage === undefined || isBoundedString(compilerFallbackStage, 100)) &&
    (compilerFallbackReason === undefined || isBoundedString(compilerFallbackReason, 600)) &&
    METRIC_VALUES.every(key => typeof value[key] === 'number' && Number.isFinite(value[key]))
  );
}
