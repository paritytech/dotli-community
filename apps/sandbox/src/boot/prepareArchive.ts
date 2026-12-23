// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { ArchiveFiles } from '@dotli/content';
import { isRecord } from '@dotli/shared';
import { assertNoHostOwnedPaths } from '../host-owned-paths.js';
import { NativeRuntimeDisabledError } from '../kit/errors.js';
import { loadPolkaVmRuntime } from './lazy.js';
import type { SandboxParams } from './loadProduct.js';

export type ArchiveLaunch = { kind: 'native' } | { kind: 'web'; entrypoint: string };

type Params = {
  files: ArchiveFiles;
  sandbox: SandboxParams;
  showStatus: (message: string) => void;
};

type AppRuntime = Extract<ArchiveLaunch, { kind: 'web' }> | { kind: 'polkavm' };

function appRuntime(executableManifest: string | null): AppRuntime | null {
  const executable: unknown = executableManifest === null ? null : JSON.parse(executableManifest);
  if (!isRecord(executable) || executable['$v'] !== 2 || executable['kind'] !== 'app') {
    return null;
  }
  const runtime = executable['runtime'];
  if (!isRecord(runtime) || (runtime['kind'] !== 'web' && runtime['kind'] !== 'polkavm')) {
    throw new Error('This app does not specify a supported runtime.');
  }
  return runtime['kind'] === 'web'
    ? { kind: 'web', entrypoint: webEntrypoint(runtime['entrypoint']) }
    : { kind: 'polkavm' };
}

function webEntrypoint(entrypoint: unknown): string {
  if (
    typeof entrypoint !== 'string' ||
    !entrypoint.toLowerCase().endsWith('.html') ||
    entrypoint.includes('\\') ||
    entrypoint.split('/').some(part => part === '' || part === '.' || part === '..')
  ) {
    throw new Error('This app does not specify a relative HTML entrypoint.');
  }
  return entrypoint;
}

/** Opens a verified native archive in the sandbox or names the file the web loader should write. */
export async function prepareArchive({ files, sandbox, showStatus }: Params): Promise<ArchiveLaunch> {
  assertNoHostOwnedPaths(Object.keys(files));
  const runtime = appRuntime(sandbox.executableManifest);
  if (runtime?.kind === 'web') {
    return runtime;
  }
  const nativeManifest = runtime?.kind === 'polkavm';
  if (!nativeManifest && !Object.hasOwn(files, 'manifest.json')) {
    return { kind: 'web', entrypoint: 'index.html' };
  }
  const native = await loadPolkaVmRuntime();
  if (!nativeManifest && !native.isPolkaVmPackage(files)) {
    return { kind: 'web', entrypoint: 'index.html' };
  }
  if (!sandbox.polkaVmEnabled) {
    throw new NativeRuntimeDisabledError();
  }
  const fallback = await native.polkavmWebFallbackEntrypoint(files, sandbox.executableManifest);
  if (fallback !== null) {
    return { kind: 'web', entrypoint: fallback };
  }
  showStatus('Opening app...');
  await native.runPolkaVmApplication({
    files,
    cid: sandbox.cid,
    externalManifest: sandbox.executableManifest,
    parentOrigin: sandbox.parentOrigin,
  });
  return { kind: 'native' };
}
