// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { toHex } from '@dotli/shared';
import type { ReceivingAuthority } from '@parity/truapi-host/browser-receiving';
import { CID } from 'multiformats/cid';

export type VerifiedReceivingTarget = Readonly<{ productId: string; archiveCid: string }>;

const readyListeners = new Set<() => void>();

function storageKey({ productId, artifact }: ReceivingAuthority): string {
  return `dotli:receiving-target:${productId}:${artifact}`;
}

export function receivingArchiveArtifact(archiveCid: string): string | undefined {
  const { code, digest } = CID.parse(archiveCid).multihash;
  return code === 0x12 && digest.length === 32 ? toHex(digest).slice(2) : undefined;
}

export function readReceivingTarget(
  storage: Pick<Storage, 'getItem'>,
  authority: ReceivingAuthority,
): VerifiedReceivingTarget | undefined {
  const stored = storage.getItem(storageKey(authority));
  if (stored === null) {
    return undefined;
  }
  const value: unknown = JSON.parse(stored);
  // Earlier hosts stored a whole launch descriptor. Only its matching CID is needed.
  const archiveCid = typeof value === 'object' && value !== null && 'cid' in value ? value.cid : value;
  if (typeof archiveCid === 'string' && receivingArchiveArtifact(archiveCid) === authority.artifact) {
    return { productId: authority.productId, archiveCid };
  }
  return undefined;
}

export function retainReceivingTarget(
  storage: Pick<Storage, 'setItem'>,
  authority: ReceivingAuthority,
  archiveCid: string,
): void {
  storage.setItem(storageKey(authority), JSON.stringify(archiveCid));
}

export function signalReceivingTargetReady(): void {
  for (const listener of readyListeners) {
    listener();
  }
}

export function onReceivingTargetReady(listener: () => void): () => void {
  readyListeners.add(listener);
  return () => readyListeners.delete(listener);
}
