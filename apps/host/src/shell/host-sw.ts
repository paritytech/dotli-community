// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

/// <reference lib="webworker" />
declare const self: ServiceWorkerGlobalScope;

import { retireShellWorker } from './retireShellWorker.js';

const receiving = import.meta.env.VITE_RECEIVING_PUSH_ORIGIN === self.location.origin;
const notifications = receiving || new URL(self.location.href).searchParams.has('notifications');
if (receiving) {
  self.importScripts('/host-receiving.js');
}
if (notifications) {
  self.importScripts('/host-notifications.js');
}
retireShellWorker({ scope: self, caches, keepRegistration: notifications });
