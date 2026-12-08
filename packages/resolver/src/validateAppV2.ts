// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { isRecord } from '@dotli/shared';
import { isNonEmptyString } from './manifestFieldChecks.js';
import type { FileInputRequirement } from './manifestTypes.js';

function relativePath(value: unknown): value is string {
  return (
    isNonEmptyString(value) &&
    !value.startsWith('/') &&
    !value.includes('\\') &&
    !value.split('/').some(part => part === '' || part === '.' || part === '..')
  );
}

function relativeEntrypoint(value: unknown, suffix: string): boolean {
  return relativePath(value) && value.toLowerCase().endsWith(suffix);
}

function requiredFeatures(value: unknown, allowed: readonly string[]): boolean {
  return (
    Array.isArray(value) &&
    new Set(value).size === value.length &&
    value.every(feature => typeof feature === 'string' && allowed.includes(feature))
  );
}

function validFileInput(value: unknown, programPath: string): boolean {
  if (
    !isRecord(value) ||
    value['abiVersion'] !== 1 ||
    !Array.isArray(value['handlers']) ||
    value['handlers'].length === 0 ||
    value['handlers'].length > 16 ||
    Object.keys(value).some(key => !['abiVersion', 'handlers'].includes(key))
  ) {
    return false;
  }
  const ids = new Set<string>();
  const mountPaths = new Set<string>();
  const encoder = new TextEncoder();
  for (const handler of value['handlers']) {
    if (
      !validFileHandler(handler, encoder) ||
      ids.has(handler.id) ||
      handler.mountPath === programPath ||
      mountPaths.has(handler.mountPath)
    ) {
      return false;
    }
    ids.add(handler.id);
    mountPaths.add(handler.mountPath);
  }
  return true;
}

function validFileHandler(
  handler: unknown,
  encoder: TextEncoder,
): handler is Pick<FileInputRequirement['handlers'][number], 'id' | 'mountPath'> {
  return (
    isRecord(handler) &&
    Object.keys(handler).every(key =>
      ['id', 'label', 'extensions', 'mediaTypes', 'maxBytes', 'mountPath'].includes(key),
    ) &&
    typeof handler['id'] === 'string' &&
    /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(handler['id']) &&
    typeof handler['label'] === 'string' &&
    handler['label'].trim() !== '' &&
    encoder.encode(handler['label']).byteLength <= 80 &&
    validFileLimits(handler, encoder) &&
    validFileSelectors(handler['extensions'] ?? [], handler['mediaTypes'] ?? [])
  );
}

function validFileLimits(handler: Record<string, unknown>, encoder: TextEncoder): boolean {
  const maxBytes = handler['maxBytes'];
  const mountPath = handler['mountPath'];
  return (
    typeof maxBytes === 'number' &&
    Number.isSafeInteger(maxBytes) &&
    maxBytes >= 1 &&
    maxBytes <= 128 * 1024 * 1024 &&
    relativePath(mountPath) &&
    encoder.encode(mountPath).byteLength <= 1_024
  );
}

function validFileSelectors(extensions: unknown, mediaTypes: unknown): boolean {
  return (
    Array.isArray(extensions) &&
    Array.isArray(mediaTypes) &&
    (extensions.length > 0 || mediaTypes.length > 0) &&
    new Set(extensions).size === extensions.length &&
    extensions.every(extension => typeof extension === 'string' && /^\.[a-z0-9]{1,16}$/.test(extension)) &&
    new Set(mediaTypes).size === mediaTypes.length &&
    mediaTypes.every(
      mediaType =>
        typeof mediaType === 'string' &&
        mediaType.length <= 127 &&
        /^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/.test(mediaType),
    )
  );
}

export function validateAppV2(input: Record<string, unknown>, p: string): string[] {
  const errors: string[] = [];
  const runtime = isRecord(input['runtime']) ? input['runtime'] : null;
  if (runtime === null) {
    return [`${p}runtime must be an object`];
  }
  if (runtime['kind'] === 'web') {
    return validateWebApp(runtime['entrypoint'], input['capabilities'], p);
  }
  if (runtime['kind'] !== 'polkavm') {
    return [`${p}runtime.kind must be web or polkavm`];
  }
  // The App manifest version ($v) and the runtime ABI version are independent:
  // v2 manifests select the PolkaVM application runtime ABI v1, which is the
  // only version the runtime contract defines and every published App declares.
  if (runtime['abiVersion'] !== 1) {
    errors.push(`${p}PolkaVM runtime abiVersion must be 1`);
  }
  if (!relativeEntrypoint(runtime['entrypoint'], '.polkavm')) {
    errors.push(`${p}PolkaVM entrypoint must be a relative .polkavm path`);
  }
  if (runtime['fallback'] !== undefined) {
    const fallback = isRecord(runtime['fallback']) ? runtime['fallback'] : null;
    if (fallback?.['kind'] !== 'web' || !relativeEntrypoint(fallback['entrypoint'], '.html')) {
      errors.push(`${p}PolkaVM runtime fallback must be a relative web entrypoint`);
    }
  }
  validateCapabilities(input['capabilities'], runtime['entrypoint'], { prefix: p, errors });
  return errors;
}

function validateWebApp(entrypoint: unknown, capabilities: unknown, p: string): string[] {
  const errors: string[] = [];
  if (!relativeEntrypoint(entrypoint, '.html')) {
    errors.push(`${p}web runtime entrypoint must be a relative HTML path`);
  }
  if (capabilities !== undefined) {
    errors.push(`${p}web runtime must not declare PolkaVM capabilities`);
  }
  return errors;
}

function validateCapabilities(value: unknown, entrypoint: unknown, label: { prefix: string; errors: string[] }): void {
  const { prefix: p, errors } = label;
  if (!isRecord(value)) {
    validateGraphics(undefined, p, errors);
    return;
  }
  validateGraphics(value['graphics'], p, errors);
  if (value['deviceInput'] !== undefined && !validDeviceInput(value['deviceInput'])) {
    errors.push(`${p}deviceInput capability is unsupported`);
  }
  if (value['audio'] !== undefined) {
    const audio = value['audio'];
    if (!isRecord(audio) || audio['abiVersion'] !== 1 || !requiredFeatures(audio['requiredFeatures'], [])) {
      errors.push(`${p}audio capability is unsupported`);
    }
  }
  if (
    value['fileInput'] !== undefined &&
    (typeof entrypoint !== 'string' || !validFileInput(value['fileInput'], entrypoint))
  ) {
    errors.push(`${p}fileInput capability is unsupported`);
  }
}

function validateGraphics(value: unknown, p: string, errors: string[]): void {
  const graphics = isRecord(value) ? value : null;
  if (graphics === null) {
    errors.push(`${p}PolkaVM capabilities.graphics must be an object`);
    return;
  }
  if (
    graphics['abiVersion'] !== 1 ||
    typeof graphics['profile'] !== 'string' ||
    !['framebuffer', 'tri2d', 'webgpu-raster', 'webgpu'].includes(graphics['profile'])
  ) {
    errors.push(`${p}graphics must select a supported ABI version 1 profile`);
  }
  if (!requiredFeatures(graphics['requiredFeatures'], [])) {
    errors.push(`${p}graphics.requiredFeatures contains unsupported values`);
  }
}

function validDeviceInput(value: unknown): boolean {
  return (
    isRecord(value) &&
    Object.keys(value).every(key => ['abiVersion', 'requiredFeatures', 'controls'].includes(key)) &&
    (value['controls'] === undefined || validControls(value['controls'])) &&
    value['abiVersion'] === 1 &&
    requiredFeatures(value['requiredFeatures'], [
      'pointer',
      'keyboard',
      'touch',
      'wheel',
      'text',
      'ime',
      'focus',
      'motion',
      'camera-ur',
    ])
  );
}

function validControls(value: unknown): boolean {
  const encoder = new TextEncoder();
  return (
    Array.isArray(value) &&
    value.length <= 32 &&
    value.every(
      control =>
        typeof control === 'string' &&
        control.length > 0 &&
        !/^\p{White_Space}|\p{White_Space}$/u.test(control) &&
        encoder.encode(control).byteLength <= 160,
    )
  );
}
