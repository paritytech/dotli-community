// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

/// <reference types="node" />

import { defineConfig } from 'eslint/config';
import { config, importBans, onlyAllowedScopes } from '@config/eslint/vite';

export default defineConfig([
  // Byte-pinned upstream runtime assets are attested by the runtime sync check.
  { ignores: ['public/polkavm-runtime/**'] },
  ...config,
  {
    languageOptions: {
      parserOptions: {
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  ...importBans([
    onlyAllowedScopes(
      [
        '@dotli/config',
        '@dotli/content',
        '@dotli/metrics',
        '@dotli/sandbox-wire',
        '@dotli/truapi-debug',
        '@parity/polkavm-browser-runtime',
        '@parity/truapi',
        '@dotli/shared',
        '@dotli/ui',
        '@config/eslint',
        '@config/vite',
      ],
      'The sandbox renders a product, and never takes the runtime, the chains or the storage.',
    ),
    {
      regex: '^@dotli/truapi-debug$',
      allowTypeImports: true,
      message: 'Debug instrumentation stays in the host.',
    },
    {
      regex: '^@dotli/truapi-debug/',
      message: 'Only public debug DTOs cross into the sandbox.',
    },
    {
      regex: '^@parity/polkavm-browser-runtime$',
      allowTypeImports: true,
      message: 'The sandbox loads its renderer from the attested worker files.',
    },
    {
      regex: '^@parity/polkavm-browser-runtime/(?!file-input-router$)',
      message: 'Only the public file input router is bundled by the sandbox.',
    },
    {
      regex: '^@parity/truapi$',
      allowImportNames: [
        'decodeWireMessage',
        'encodeWireMessage',
        'MESSAGE_TYPE_REQUEST',
        'MESSAGE_TYPE_RESPONSE',
        'TRUAPI_CODEC_VERSION',
        'VersionedHostHandshakeRequest',
        'VersionedHostJamPeerTransportDialError',
        'VersionedHostJamPeerTransportDialRequest',
        'VersionedHostJamPeerTransportDialResponse',
        'VersionedHostJamPeerTransportEventsRequest',
        'VersionedRemotePermissionError',
        'VersionedRemotePermissionRequest',
        'VersionedRemotePermissionResponse',
      ],
      message: 'Only the wire envelope and the codecs needed for JAM peer consent cross into the sandbox.',
    },
    {
      regex: '^@parity/truapi/(?!jam-peer-transport$|scale$|wire-table$)',
      message: 'Only the execution-local JAM session and its wire helpers run in the sandbox.',
    },
  ]),
]);
