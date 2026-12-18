// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

/** The URL `value` names, or null for a string that is not an absolute URL. */
export function parseUrl(value: string): URL | null {
  // A string that is not a URL is a verdict, not a failure to report.
  try {
    return new URL(value);
  } catch {
    return null;
  }
}
