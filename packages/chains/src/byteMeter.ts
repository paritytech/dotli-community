// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Counts the light client's inbound bytes at the socket constructors, since resource timing misses
// WebSocket and WebRTC. It patches its own global scope, a page or a worker. Install before smoldot starts, or its
// earlier connections go uncounted.

// Module state, since the patch target is the realm's global: a second meter would patch it twice.
let received = 0;
let installed = false;

/** The byte meter of this global scope, a page or a worker. */
export const byteMeter = {
  /**
   * Patches the socket constructors on the first call, never at import. A repeated call does nothing. Adds listeners
   * rather than replacing `onmessage`, so smoldot's own handler stays.
   */
  install: installByteMeter,
  /** The bytes received on every metered socket since `install`, `0` before it. Never throws. */
  readBytesReceived,
};

function installByteMeter(): void {
  if (installed || typeof globalThis.WebSocket !== 'function') {
    return;
  }
  installed = true;

  // A subclass keeps the construct signature, statics and prototype that `new WebSocket()` callers need.
  class MeteredWebSocket extends globalThis.WebSocket {
    constructor(url: string | URL, protocols?: string | string[]) {
      super(url, protocols);
      this.addEventListener('message', (event: MessageEvent) => {
        received += getByteSize(event.data);
      });
    }
  }
  globalThis.WebSocket = MeteredWebSocket;

  // webrtc-direct peers carry a real share of the sync where a network publishes them. A worker has no
  // `RTCPeerConnection`, so the bytes a worker's light client relays through a lending tab arrive in that tab's data
  // channels, and its page's meter counts them, not the worker's.
  if (typeof RTCPeerConnection !== 'undefined') {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called back with the original `this`.
    const nativeCreate = RTCPeerConnection.prototype.createDataChannel;
    RTCPeerConnection.prototype.createDataChannel = function (
      this: RTCPeerConnection,
      label: string,
      options?: RTCDataChannelInit,
    ): RTCDataChannel {
      const channel = nativeCreate.call(this, label, options);
      channel.addEventListener('message', (event: MessageEvent) => {
        received += getByteSize(event.data);
      });
      return channel;
    };
  }
}

function readBytesReceived(): number {
  return received;
}

function getByteSize(data: unknown): number {
  if (typeof data === 'string') {
    // UTF-8 is what crossed the wire, not UTF-16 code units.
    return new TextEncoder().encode(data).length;
  }
  if (data instanceof ArrayBuffer) {
    return data.byteLength;
  }
  if (ArrayBuffer.isView(data)) {
    return data.byteLength;
  }
  if (data instanceof Blob) {
    return data.size;
  }
  return 0;
}
