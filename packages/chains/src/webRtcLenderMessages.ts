// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The messages between the worker's relay dialer and the tab that lends it WebRTC, over one dedicated port. Bytes cross
// as `ArrayBuffer`s that the sender transfers.

/**
 * A dialer call the relay asks the lender to run, or `end`, which the relay posts as it drops the lend and leaves the
 * port for the lender to close, since a close right after a post may lose the post.
 */
export type LenderCall =
  | { kind: 'dial'; connectionId: number; ip: string; port: number; remoteCertificateSha256: ArrayBuffer }
  | { kind: 'openOutSubstream'; connectionId: number }
  | { kind: 'send'; connectionId: number; substreamId: number; data: ArrayBuffer }
  | { kind: 'closeSubstream'; connectionId: number; substreamId: number }
  | { kind: 'close'; connectionId: number }
  | { kind: 'end' };

/** A connection event the lender reports back to the relay. */
export type LenderEvent =
  | { kind: 'connectionReset'; connectionId: number }
  | { kind: 'data'; connectionId: number; substreamId: number; data: ArrayBuffer }
  | { kind: 'substreamOpened'; connectionId: number; substreamId: number; direction: 'inbound' | 'outbound' }
  | { kind: 'substreamReset'; connectionId: number; substreamId: number }
  | { kind: 'writable'; connectionId: number; substreamId: number; bytes: number };

/** The part of a `MessagePort` one end of the lend uses. */
export type LenderPort<Outgoing, Incoming> = {
  /** Posts `message`, transferring `transfer` with it. */
  postMessage(message: Outgoing, transfer: ArrayBuffer[]): void;
  addEventListener(type: 'message', listener: (event: { data: Incoming }) => void): void;
  /** Starts delivering messages, which a port that `addEventListener` hears needs. */
  start(): void;
  close(): void;
};
