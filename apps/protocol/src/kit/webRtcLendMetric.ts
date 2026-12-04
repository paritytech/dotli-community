// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineCount } from '@dotli/metrics';

/**
 * One count for a WebRTC lend, from both ends: the worker counts a lend starting and ending with its reason, and either
 * end counts a lend that failed with the step that failed.
 */
export const webRtcLendMetric = defineCount<'started' | 'ended' | 'error'>('webrtc.lend');
