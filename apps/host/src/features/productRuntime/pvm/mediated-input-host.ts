// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { isRecord } from '@dotli/shared';

const MAX_INPUT_BYTES = 1024 * 1024;
const TOKEN = /^[a-z0-9](?:[a-z0-9+._-]*[a-z0-9])?$/;

export const MEDIATED_INPUT_STATUS = Object.freeze({
  ready: 3,
  cancelled: 4,
  permissionDenied: 5,
  failed: 6,
} as const);

export type MediatedInputRequest = {
  handle: number;
  kind: 'camera-ur';
  mediaType: string;
  maxBytes: number;
};

export type MediatedInputHostDependencies = {
  authorize(label: string, signal: AbortSignal): Promise<boolean>;
  scan(label: string, request: Readonly<MediatedInputRequest>, signal: AbortSignal): Promise<Uint8Array>;
  send(owner: object, result: { handle: number; status: number; bytes?: Uint8Array | undefined }): void;
  isCancellation(error: unknown): boolean;
  isPermissionDenied(error: unknown): boolean;
};

type ActiveMediatedInput = {
  owner: object;
  request: MediatedInputRequest;
  controller: AbortController;
  suppressResult: boolean;
};

function isPositiveIntegerAtMost(value: unknown, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= max;
}

export function isMediatedInputHandle(value: unknown): value is number {
  return isPositiveIntegerAtMost(value, 0xffff_ffff);
}

export function validatedMediatedInputRequest(value: unknown): MediatedInputRequest | null {
  if (!isRecord(value)) {
    return null;
  }
  const { type, handle, kind, mediaType, maxBytes } = value;
  if (
    type !== 'dotli:polkavm-mediated-input-request' ||
    kind !== 'camera-ur' ||
    !isMediatedInputHandle(handle) ||
    !isPositiveIntegerAtMost(maxBytes, MAX_INPUT_BYTES) ||
    typeof mediaType !== 'string' ||
    mediaType.length > 64 ||
    !TOKEN.test(mediaType) ||
    !Object.keys(value).every(key => ['type', 'handle', 'kind', 'mediaType', 'maxBytes'].includes(key))
  ) {
    return null;
  }
  return { handle, kind, mediaType, maxBytes };
}

export class MediatedInputHost {
  readonly #dependencies: MediatedInputHostDependencies;
  #active: ActiveMediatedInput | undefined;

  constructor(dependencies: MediatedInputHostDependencies) {
    this.#dependencies = dependencies;
  }

  request(owner: object, label: string, request: MediatedInputRequest): void {
    if (this.#active !== undefined) {
      this.#dependencies.send(owner, { handle: request.handle, status: MEDIATED_INPUT_STATUS.failed });
      return;
    }
    const active = {
      owner,
      request,
      controller: new AbortController(),
      suppressResult: false,
    };
    this.#active = active;
    void this.#run(label, active);
  }

  cancel(owner: object, handle: number): void {
    const active = this.#active;
    if (active?.owner !== owner || active.request.handle !== handle) {
      return;
    }
    active.suppressResult = true;
    active.controller.abort('guest cancelled mediated input');
  }

  stop(): void {
    const active = this.#active;
    if (active === undefined) {
      return;
    }
    active.suppressResult = true;
    active.controller.abort('mediated input host stopped');
  }

  async #run(label: string, active: ActiveMediatedInput): Promise<void> {
    try {
      if (!(await this.#dependencies.authorize(label, active.controller.signal))) {
        this.#sendIfCurrent(active, MEDIATED_INPUT_STATUS.permissionDenied);
        return;
      }
      if (active.controller.signal.aborted) {
        return;
      }
      const bytes = await this.#dependencies.scan(label, active.request, active.controller.signal);
      if (!bytes.byteLength || bytes.byteLength > active.request.maxBytes || bytes.byteLength > MAX_INPUT_BYTES) {
        throw new Error('mediated input result exceeds its registered bound');
      }
      this.#sendIfCurrent(active, MEDIATED_INPUT_STATUS.ready, bytes);
    } catch (error) {
      if (!active.suppressResult) {
        const status = this.#dependencies.isCancellation(error)
          ? MEDIATED_INPUT_STATUS.cancelled
          : this.#dependencies.isPermissionDenied(error)
            ? MEDIATED_INPUT_STATUS.permissionDenied
            : MEDIATED_INPUT_STATUS.failed;
        this.#sendIfCurrent(active, status);
      }
    } finally {
      if (this.#active === active) {
        this.#active = undefined;
      }
    }
  }

  #sendIfCurrent(active: ActiveMediatedInput, status: number, bytes?: Uint8Array): void {
    if (this.#active !== active || active.suppressResult) {
      return;
    }
    this.#dependencies.send(active.owner, { handle: active.request.handle, status, bytes });
  }
}
