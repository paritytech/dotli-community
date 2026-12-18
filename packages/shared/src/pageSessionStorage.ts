// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { createSafeStorage, type ListableStorage } from './createSafeStorage.js';

/** This tab's sessionStorage. */
export const pageSessionStorage: ListableStorage = createSafeStorage(() => sessionStorage);
