// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineCount } from '@dotli/metrics';

/**
 * One count for the worker's lifetime lock, from both ends: the worker counts a lock it could not take, and the tab a
 * wait on the lock it could not start, each with the step that failed.
 */
export const workerLifetimeLockMetric = defineCount<'error'>('protocol.worker_lifetime_lock');
