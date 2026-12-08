// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { parseUrl } from './parseUrl.js';

describe('parseUrl', () => {
  it('As a developer, I parse an absolute URL and get it as a URL', () => {
    // When an absolute URL is parsed
    const result = parseUrl('https://dot.li/path?q=1');

    // Then its parts are read
    expect(result?.href).toBe('https://dot.li/path?q=1');
  });

  it.each([
    { name: 'a relative path', value: '/path' },
    { name: 'a bare host', value: 'dot.li' },
    { name: 'an empty string', value: '' },
    { name: 'a port past 65535', value: 'http://localhost:70000' },
  ])('As a developer, I parse $name and get null', ({ value }) => {
    // When a string that is no absolute URL is parsed
    const result = parseUrl(value);

    // Then it names no URL
    expect(result).toBeNull();
  });
});
