// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

export function reportWorkerWarning(message: string, ...details: unknown[]): void {
  // eslint-disable-next-line no-console -- service workers have no page log sink.
  console.warn(message, ...details);
}
