// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { defineCount } from '@dotli/metrics';

/**
 * A sandbox run that failed outside the load's own handling, or that the visitor or the browser cut short. Tagged
 * `outcome` and `reason` (`load_rejected`, `show_threw`, `action_threw`, `fallback_missing`, `top_level`,
 * `decrypt_cancelled` or `no_service_worker`). The last three are expected: a top-level load of the sandbox, a visitor
 * who cancelled the password prompt, and a browser with no service workers.
 */
export const appRunMetric = defineCount<'error'>('app.run');
