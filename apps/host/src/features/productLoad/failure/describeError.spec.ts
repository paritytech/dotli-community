// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import {
  PROTOCOL_ERRORS,
  ProtocolFatalError,
  ProtocolInitFailedError,
  ProtocolVersionMismatchError,
} from '@dotli/protocol';
import { CHAIN_HALTED_ERROR_DATA } from '@dotli/shared';

import { HOST_ERRORS } from './errorCopy.js';
import { describeError, isFromNewerRelease, isShortLived } from './describeError.js';
import { ManifestRejectedError } from '../resolve/manifestRejectedError.js';

describe('host error classification', () => {
  it.each([
    [
      'a gateway read its chain kept halting under',
      Object.assign(new Error('Chain transport halted'), { name: 'RpcError', data: CHAIN_HALTED_ERROR_DATA }),
    ],
    [
      'a light-client read its chain kept halting under',
      createCrossedError('Chain transport halted', 'ApiStoppedError'),
    ],
    ['a stopped client, whatever its text', createCrossedError('stopped', 'ApiStoppedError')],
  ])('As a dotli user, I see a resolution fail on %s and it says the network dropped', (_case, failure) => {
    // Given the row's halted read, from the table

    // When
    const described = describeError(failure);

    // Then
    expect({
      kind: described.kind,
      message: described.message,
      recovery: described.recovery,
      resetProtocol: described.resetProtocol,
    }).toEqual({
      kind: 'chain-halted',
      message: HOST_ERRORS.NETWORK_DROPPED,
      recovery: 'switch-backend',
      resetProtocol: undefined,
    });
  });

  it('As a dotli user, I see a read that crossed with only the halted text, and no typed halt, described as an unknown failure', () => {
    // Given a gateway read that says it halted but carries no typed halt
    const failure = createCrossedError('Chain transport halted', 'RpcError');

    // When
    const described = describeError(failure);

    // Then it reads as an unknown failure with the same recovery
    expect({ kind: described.kind, recovery: described.recovery }).toEqual({
      kind: 'unknown',
      recovery: 'switch-backend',
    });
  });

  it('As a user on an outdated page, I see only a protocol version mismatch counted as caused by a newer release', () => {
    // Given
    const mismatch = describeError(new ProtocolVersionMismatchError('The peer speaks wire version 2 and this end 1'));
    const other = describeError(new Error('boom'));

    // When
    const verdicts = [isFromNewerRelease(mismatch), isFromNewerRelease(other)];

    // Then
    expect(verdicts).toEqual([true, false]);
  });

  it.each([
    'chain 0xaa connection failed: WebAssembly compilation aborted: Network error: Response body loading was aborted',
    'chain 0xaa connection failed: The light spec of Relay (0xbb) from https://x.example/paseo-local.smol.json could not be fetched: Failed to fetch',
    'chain 0xaa connection failed: Load failed',
    `${PROTOCOL_ERRORS.FRAME_ASSET_FAILED}: Failed to fetch dynamically imported module: https://x.example/createLightClient-1.js`,
    // Safari's loader rejects with no detail.
    `${PROTOCOL_ERRORS.FRAME_ASSET_FAILED}: no detail from the loader`,
  ])('As a dotli user, I hit the protocol failure "%s" and it reads as a fetch failure', message => {
    // When
    const described = describeError(new ProtocolFatalError(message));

    // Then
    expect({ kind: described.kind, message: described.message, recovery: described.recovery }).toEqual({
      kind: 'protocol-fetch-failed',
      message: HOST_ERRORS.FATAL_PANIC,
      recovery: 'switch-backend',
    });
  });

  it('As a dotli user, I hit a chain nobody registered and it stays a protocol fault, not a fetch failure', () => {
    // When
    const described = describeError(
      new ProtocolFatalError('chain 0xaa connection failed: no chain registered for genesis 0xaa'),
    );

    // Then
    expect(described.kind).toBe('protocol-fatal');
  });

  it('As a user whose page failed, I see only a stalled worker and a fetch failure counted as cured by a reload', () => {
    // Given
    const failures = [
      new Error('worker init timed out after 30000ms'),
      new ProtocolFatalError('chain 0xaa connection failed: Load failed'),
      new ProtocolFatalError('chain 0xaa connection failed: no chain registered for genesis 0xaa'),
      new ProtocolVersionMismatchError('The peer speaks wire version 2 and this end 1'),
    ];

    // When
    const verdicts = failures.map(error => isShortLived(describeError(error)));

    // Then
    expect(verdicts).toEqual([true, true, false, false]);
  });

  it('As a user on an outdated page, I am told dot.li was updated and asked to reload', () => {
    // Given
    const mismatch = new ProtocolVersionMismatchError('The peer speaks wire version 2 and this end 1');

    // When
    const described = describeError(mismatch);

    // Then
    expect({ kind: described.kind, message: described.message, recovery: described.recovery }).toEqual({
      kind: 'protocol-version-mismatch',
      message: HOST_ERRORS.PROTOCOL_UPDATED,
      recovery: 'reload',
    });
  });

  describe('a light client that failed to start', () => {
    it('As a dotli user on the shared light client, I see it fail to start and am told to close my other dot.li tabs before I reload', () => {
      // When
      const described = describeError(createInitFailure(), { backend: 'smoldot-shared-worker' });

      // Then
      expect({ kind: described.kind, message: described.message, tips: described.tips }).toEqual({
        kind: 'protocol-init-failed',
        message: HOST_ERRORS.SW_FAILED_TO_START,
        tips: ['Closing other dot.li tabs, then reloading.', 'Checking your internet connection.'],
      });
    });

    it.each(['smoldot-direct', 'rpc-gateway'] as const)(
      'As a dotli user on %s, I see the light client fail to start and get only the connectivity tip',
      backend => {
        // When
        const described = describeError(createInitFailure(), { backend });

        // Then
        expect({ kind: described.kind, tips: described.tips }).toEqual({
          kind: 'protocol-init-failed',
          tips: ['Checking your internet connection.'],
        });
      },
    );
  });

  it.each([
    [
      'a manifest version this host does not read',
      new ManifestRejectedError('unsupported-version', 'app', '$v 2'),
      'manifest-unsupported-version',
      HOST_ERRORS.MANIFEST_UNSUPPORTED_VERSION,
      ['Contacting the app maintainer.'],
    ],
    [
      'an invalid manifest',
      new ManifestRejectedError('invalid', 'root', 'root manifest displayName must be a non-empty string'),
      'manifest-invalid',
      HOST_ERRORS.MANIFEST_INVALID,
      ['Contacting the app maintainer.'],
    ],
    [
      'a non-IPFS contenthash',
      new Error('Resolved a non-IPFS contenthash for example'),
      'contenthash-unsupported',
      HOST_ERRORS.CONTENTHASH_UNSUPPORTED,
      [],
    ],
    [
      'a contenthash that fails to decode',
      new Error('Failed to decode contenthash for example: bad codec'),
      'contenthash-unsupported',
      HOST_ERRORS.CONTENTHASH_UNSUPPORTED,
      [],
    ],
  ])('As a dotli user, I open an app with %s and am offered the landing', (_case, failure, kind, message, tips) => {
    // When
    const described = describeError(failure);

    // Then
    expect({
      kind: described.kind,
      message: described.message,
      recovery: described.recovery,
      tips: described.tips,
    }).toEqual({ kind, message, recovery: 'landing', tips });
  });

  it.each([
    [
      'a chunk that failed to load',
      new TypeError('Failed to fetch dynamically imported module: https://x.example/a.js'),
      'module-fetch-failed',
    ],
    ['a raw browser fetch failure', new TypeError('Failed to fetch'), 'unknown'],
  ])('As a dotli user on the gateway backend, I hit %s and get its own error kind', (_case, failure, kind) => {
    // Given a visitor on the gateway backend
    const context = { backend: 'rpc-gateway' as const };

    // When the failure is described
    const described = describeError(failure, context);

    // Then it gets the error kind of its own cause
    expect(described.kind).toBe(kind);
  });
});

/** Returns an error as the protocol client rebuilds it from a failed response. */
function createCrossedError(message: string, name: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function createInitFailure(): ProtocolInitFailedError {
  return new ProtocolInitFailedError('SharedWorker: chain 0xaa connection failed');
}
