// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { NETWORK_NAME_TO_SERVICES_CONFIG } from '@dotli/config/networks';
import { parseBootnodeFile } from './parseBootnodeFile.js';

const NETWORK = 'paseo-next-v2';
const SERVICES = NETWORK_NAME_TO_SERVICES_CONFIG[NETWORK];

describe('parseBootnodeFile', () => {
  it('As a developer, I list addresses under role headings and get them by genesis, each once', () => {
    // Given
    const text = ['# relay', '/ip4/1.1.1.1/a', '', '/ip4/1.1.1.1/a', '', '# people', '  /ip4/2.2.2.2/b  ', ''].join(
      '\n',
    );

    // When
    const bootnodes = parseBootnodeFile(text, NETWORK);

    // Then
    expect(bootnodes).toEqual({
      [SERVICES.relay.genesis]: ['/ip4/1.1.1.1/a'],
      [SERVICES.people.genesis]: ['/ip4/2.2.2.2/b'],
    });
  });

  it.each([
    [
      'a heading that is no role',
      '# relay\n/ip4/1.1.1.1/a\n# paseo\n/ip4/2.2.2.2/b',
      "Unknown heading '# paseo' on line 3",
    ],
    ['an address before any heading', '/ip4/1.1.1.1/a\n# relay\n/ip4/2.2.2.2/b', "'/ip4/1.1.1.1/a' on line 1"],
    ['a heading with no addresses', '# relay\n\n# people\n/ip4/2.2.2.2/b', "'# relay' has no addresses"],
    ['a file with no heading', '\n\n', "No '# <role>' heading"],
  ])('As a developer, I write %s and the parse fails naming it', (_case, text, message) => {
    // When
    const parse = () => parseBootnodeFile(text, NETWORK);

    // Then
    expect(parse).toThrow(message);
  });
});
