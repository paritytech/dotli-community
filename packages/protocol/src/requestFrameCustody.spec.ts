// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { requestFrameCustody } from './requestFrameCustody.js';

describe('requestFrameCustody', () => {
  it('As a Chat core, I read the stored attachment as a Blob with its original bytes', async () => {
    // Given
    const bytes = Uint8Array.of(1, 2, 3);
    const source = new Blob([bytes]);

    // When
    const result = await requestFrameCustody(
      (_request, port) => {
        port.postMessage({ kind: 'ok', value: source });
        return Promise.resolve();
      },
      { action: 'readSource', lease: 'one-lease', sourceId: 'photo' },
    );

    // Then
    if (!(result instanceof Blob)) {
      throw new Error('Expected an attachment Blob');
    }
    expect(new Uint8Array(await result.arrayBuffer())).toEqual(bytes);
  });

  it('As a Chat core, I cannot mistake a storage record for a stored attachment', async () => {
    // Given
    const record = Uint8Array.of(1, 2, 3);

    // When
    const result = requestFrameCustody(
      (_request, port) => {
        port.postMessage({ kind: 'ok', value: record });
        return Promise.resolve();
      },
      { action: 'readSource', lease: 'one-lease', sourceId: 'photo' },
    );

    // Then
    await expect(result).rejects.toThrow('Invalid native custody response');
  });
});
