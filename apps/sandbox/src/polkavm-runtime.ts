// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { ArchiveFiles } from '@dotli/content';
import { createReporter } from '@dotli/metrics';
import { isRecord } from '@dotli/shared';
import type { PolkaVmDebugMessage, PolkaVmDebugSnapshot } from '@dotli/truapi-debug';
import {
  createJamPeerTransportSession,
  JAM_PEER_TRANSPORT_MAX_FRAME_BYTES,
  type JamPeerTransportSession,
} from '@parity/truapi/jam-peer-transport';
import { JAM_PEER_TRANSPORT_DIAL, SYSTEM_HANDSHAKE } from '@parity/truapi/wire-table';
import { jamPeersGrantText, JamPeersPermissionRequester, wireFrameTraitId } from './polkavm-peer-permission.js';
import {
  deliverFileInput,
  filePickerAccept,
  type FileInputCandidate,
  type FileInputDescriptor,
  type FileInputProduct,
  type FileInputRegistration,
  type FileInputRuntimeMessage,
} from '@parity/polkavm-browser-runtime/file-input-router';
import type { FileRelaunch, RuntimeOutput } from '@parity/polkavm-browser-runtime';
import { POLKAVM_RUNTIME_SOURCE, polkaVmRuntimeAssetUrl } from './polkavm-runtime-assets.js';
import { Tri2dRenderer } from './tri2d-renderer.js';
import { installPolkaVmMenu, type PolkaVmMenu } from './polkavm-menu.js';
import { installPolkaVmTouchControls, type PolkaVmTouchControls } from './polkavm-touch-controls.js';
import { installHaloControlReference } from './polkavm-halo-controls.js';
import { WebGpuBridge, observeSurfaceDimensions, type WebGpuRequirements } from './webgpu.js';

const runtimeReport = createReporter({ flow: 'content' });

const MAX_PROGRAM_BYTES = 128 * 1024 * 1024;
const MAX_ASSET_FILES = 2_048;
const MAX_ASSET_FILE_BYTES = 128 * 1024 * 1024;
const MAX_ASSET_BYTES = 256 * 1024 * 1024;
const MAX_AUDIO_BYTES = 48_000 * 2 * 2;
const MAX_SAVE_BYTES = 1024 * 1024;
const MAX_TRANSLATED_WASM_BYTES = 16 * 1024 * 1024;
const MAX_HOST_FRAME_BYTES = 1024 * 1024;
// A JamPeerTransport guest keeps several requests in flight per tick (one recv
// per stream plus events); the byte bound below is what limits memory.
const MAX_PENDING_HOST_FRAMES = 256;
const MAX_PENDING_HOST_FRAME_BYTES = 4 * 1024 * 1024;
const MAX_UI_OUTPUT_COMMANDS = 64;
const MAX_UI_COPY_TEXT_BYTES = 64 * 1024;
const MAX_UI_COPY_IMAGE_PIXELS = 1024 * 1024;
const MAX_UI_COPY_IMAGE_DIMENSION = 2048;
const MAX_UI_OPEN_URL_BYTES = 8 * 1024;
const MAX_MEDIATED_INPUT_BYTES = 1024 * 1024;
const TRUAPI_PORT_TIMEOUT_MS = 10_000;
const TRUAPI_READY_INTERVAL_MS = 50;
const INPUT_SAFE_AREA_INSETS = 16;
const INPUT_KEYBOARD_INSETS = 17;
const MAX_VIEW_INSET_PIXELS = 65_535;
const POLKAVM_VIEW_INSETS = 'dotli:polkavm-view-insets';
const POLKAVM_VIEW_INSETS_REQUEST = 'dotli:polkavm-view-insets-request';
// Both backends execute the same guest-defined initialization work.
const START_TIMEOUT_MS = 180_000;
const SAVE_DB_NAME = 'dotli-polkavm';
const SAVE_DB_VERSION = 2;
const SAVE_STORE = 'saves';
const TRANSLATION_STORE = 'translations';
type GraphicsProfile = 'framebuffer' | 'tri2d' | 'webgpu-raster' | 'webgpu';
const decoder = new TextDecoder('utf-8', { fatal: true });
const encoder = new TextEncoder();
type CompiledProgram = {
  module: WebAssembly.Module;
  parts: WebAssembly.Module[];
};
const compiledPrograms = new Map<string, CompiledProgram>();
let runtimeBytesPromise: Promise<ArrayBuffer> | null = null;

type PolkaVmDescriptor = {
  programPath: string;
  graphicsProfile: GraphicsProfile;
  webGpuRequirements: WebGpuRequirements | null;
  webFallbackPath: string | null;
  controls: string[];
  inputFeatures: string[];
  audioEnabled: boolean;
  requiredAssets: string[];
  manifestVersion: number | null;
};

type WorkerFrame = Extract<RuntimeOutput, { type: 'frame' }>;
type WorkerAudio = Omit<Extract<RuntimeOutput, { type: 'audio' }>, 'type'>;

type PolkaVmFailureDetails = {
  backend: PolkaVmDebugSnapshot['backend'];
  phase: 'startup' | 'running';
  programSha256: string;
  source: string;
  startupStage: string;
};

export type UiPlatformRect = readonly [number, number, number, number];

export type UiPlatformCommand =
  | Readonly<{ type: 'copy-text'; text: string }>
  | Readonly<{
      type: 'copy-image';
      width: number;
      height: number;
      rgba: Uint8Array;
    }>
  | Readonly<{ type: 'open-url'; url: string }>;

export type UiPlatformOutput = {
  cursorIcon: string;
  mutableTextUnderCursor: boolean;
  ime: Readonly<{
    rect: UiPlatformRect;
    cursorRect: UiPlatformRect;
  }> | null;
  commands: readonly UiPlatformCommand[];
};

export type UiPlatformCommandTarget = {
  postMessage(
    message: Readonly<{
      type: 'dotli:polkavm-ui-command';
      command: UiPlatformCommand;
    }>,
    targetOrigin: string,
  ): void;
};

const keyCodes: Readonly<Record<string, number>> = Object.freeze({
  KeyA: 0x04,
  KeyB: 0x05,
  KeyC: 0x06,
  KeyD: 0x07,
  KeyE: 0x08,
  KeyF: 0x09,
  KeyG: 0x0a,
  KeyH: 0x0b,
  KeyI: 0x0c,
  KeyJ: 0x0d,
  KeyK: 0x0e,
  KeyL: 0x0f,
  KeyM: 0x10,
  KeyN: 0x11,
  KeyO: 0x12,
  KeyP: 0x13,
  KeyQ: 0x14,
  KeyR: 0x15,
  KeyS: 0x16,
  KeyT: 0x17,
  KeyU: 0x18,
  KeyV: 0x19,
  KeyW: 0x1a,
  KeyX: 0x1b,
  KeyY: 0x1c,
  KeyZ: 0x1d,
  Digit1: 0x1e,
  Digit2: 0x1f,
  Digit3: 0x20,
  Digit4: 0x21,
  Digit5: 0x22,
  Digit6: 0x23,
  Digit7: 0x24,
  Digit8: 0x25,
  Digit9: 0x26,
  Digit0: 0x27,
  Enter: 0x28,
  Escape: 0x29,
  Backspace: 0x2a,
  Tab: 0x2b,
  Space: 0x2c,
  Minus: 0x2d,
  Equal: 0x2e,
  BracketLeft: 0x2f,
  BracketRight: 0x30,
  Backslash: 0x31,
  Semicolon: 0x33,
  Quote: 0x34,
  Backquote: 0x35,
  Comma: 0x36,
  Period: 0x37,
  Slash: 0x38,
  CapsLock: 0x39,
  F1: 0x3a,
  F2: 0x3b,
  F3: 0x3c,
  F4: 0x3d,
  F5: 0x3e,
  F6: 0x3f,
  F7: 0x40,
  F8: 0x41,
  F9: 0x42,
  F10: 0x43,
  F11: 0x44,
  F12: 0x45,
  Insert: 0x49,
  Home: 0x4a,
  PageUp: 0x4b,
  Delete: 0x4c,
  End: 0x4d,
  PageDown: 0x4e,
  ArrowRight: 0x4f,
  ArrowLeft: 0x50,
  ArrowDown: 0x51,
  ArrowUp: 0x52,
  ControlLeft: 0xe0,
  ShiftLeft: 0xe1,
  AltLeft: 0xe2,
  MetaLeft: 0xe3,
  ControlRight: 0xe4,
  ShiftRight: 0xe5,
  AltRight: 0xe6,
  MetaRight: 0xe7,
});
const pointerButtons: Readonly<Record<number, number>> = Object.freeze({
  0: 1,
  1: 3,
  2: 2,
});
const uiCursorIcons: Readonly<Partial<Record<string, true>>> = Object.freeze({
  default: true,
  none: true,
  'context-menu': true,
  help: true,
  pointer: true,
  progress: true,
  wait: true,
  cell: true,
  crosshair: true,
  text: true,
  'vertical-text': true,
  alias: true,
  copy: true,
  move: true,
  'no-drop': true,
  'not-allowed': true,
  grab: true,
  grabbing: true,
  'all-scroll': true,
  'ew-resize': true,
  'nesw-resize': true,
  'nwse-resize': true,
  'ns-resize': true,
  'e-resize': true,
  'se-resize': true,
  's-resize': true,
  'sw-resize': true,
  'w-resize': true,
  'nw-resize': true,
  'n-resize': true,
  'ne-resize': true,
  'col-resize': true,
  'row-resize': true,
  'zoom-in': true,
  'zoom-out': true,
});

function isUnknownArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

function object(value: unknown): Record<string, unknown> | null {
  return isRecord(value) ? value : null;
}
export type PolkaVmViewInsets = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

function validatedInsets(value: unknown): PolkaVmViewInsets | null {
  const insets = object(value);
  if (insets === null) {
    return null;
  }
  const values = [insets['left'], insets['top'], insets['right'], insets['bottom']];
  if (values.some(inset => !Number.isInteger(inset) || Number(inset) < 0 || Number(inset) > MAX_VIEW_INSET_PIXELS)) {
    return null;
  }
  return {
    left: Number(values[0]),
    top: Number(values[1]),
    right: Number(values[2]),
    bottom: Number(values[3]),
  };
}

export function validatedPolkaVmViewInsets(
  value: unknown,
): { safeArea: PolkaVmViewInsets; keyboard: PolkaVmViewInsets } | null {
  const message = object(value);
  if (message?.['type'] !== POLKAVM_VIEW_INSETS) {
    return null;
  }
  const safeArea = validatedInsets(message['safeArea']);
  const keyboard = validatedInsets(message['keyboard']);
  return safeArea === null || keyboard === null ? null : { safeArea, keyboard };
}

type PageCacheTarget = {
  addEventListener(type: 'pageshow', listener: (event: PageTransitionEvent) => void): void;
};

const pageCacheRestoreTargets = new WeakSet<PageCacheTarget>();

export function installPageCacheRestoreReload(
  target: PageCacheTarget = window,
  reload: () => void = () => {
    location.reload();
  },
): void {
  if (pageCacheRestoreTargets.has(target)) {
    return;
  }
  pageCacheRestoreTargets.add(target);
  let reloadRequested = false;
  target.addEventListener('pageshow', event => {
    if (!event.persisted || reloadRequested) {
      return;
    }
    reloadRequested = true;
    reload();
  });
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isIntegerInRange(value: unknown, minimum: number, maximum: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= minimum && value <= maximum;
}

function finiteOrZero(value: unknown): number {
  return isFiniteNumber(value) ? value : 0;
}

const emptyFields: Record<string, unknown> = {};

function uiPlatformRect(value: unknown): UiPlatformRect | null {
  if (!isUnknownArray(value) || value.length !== 4) {
    return null;
  }
  const [left, top, right, bottom] = value;
  if (!isFiniteNumber(left) || !isFiniteNumber(top) || !isFiniteNumber(right) || !isFiniteNumber(bottom)) {
    return null;
  }
  return right < left || bottom < top ? null : [left, top, right, bottom];
}

function uiPlatformIme(value: unknown): NonNullable<UiPlatformOutput['ime']> | null {
  const rawIme = object(value);
  const rect = uiPlatformRect(rawIme?.['rect']);
  const cursorRect = uiPlatformRect(rawIme?.['cursorRect']);
  return rect === null || cursorRect === null ? null : { rect, cursorRect };
}

function uiPlatformImage(command: Record<string, unknown>): UiPlatformCommand | null {
  const { width, height, rgba } = command;
  if (
    !isIntegerInRange(width, 1, MAX_UI_COPY_IMAGE_DIMENSION) ||
    !isIntegerInRange(height, 1, MAX_UI_COPY_IMAGE_DIMENSION) ||
    width * height > MAX_UI_COPY_IMAGE_PIXELS ||
    !(rgba instanceof Uint8Array) ||
    rgba.byteLength !== width * height * 4
  ) {
    return null;
  }
  return { type: 'copy-image', width, height, rgba };
}

function uiPlatformCommand(value: unknown): UiPlatformCommand | null {
  const command = object(value);
  if (command === null) {
    return null;
  }
  switch (command['type']) {
    case 'copy-text': {
      const text = command['text'];
      return typeof text === 'string' && encoder.encode(text).byteLength <= MAX_UI_COPY_TEXT_BYTES
        ? { type: 'copy-text', text }
        : null;
    }
    case 'copy-image':
      return uiPlatformImage(command);
    case 'open-url': {
      const url = command['url'];
      return typeof url === 'string' &&
        url !== '' &&
        encoder.encode(url).byteLength <= MAX_UI_OPEN_URL_BYTES &&
        typeof command['newSurface'] === 'boolean'
        ? { type: 'open-url', url }
        : null;
    }
    default:
      return null;
  }
}

export function validatedUiPlatformOutput(value: unknown): UiPlatformOutput | null {
  const output = object(value);
  if (
    output === null ||
    typeof output['cursorIcon'] !== 'string' ||
    !Object.hasOwn(uiCursorIcons, output['cursorIcon']) ||
    typeof output['mutableTextUnderCursor'] !== 'boolean' ||
    !isUnknownArray(output['commands']) ||
    output['commands'].length > MAX_UI_OUTPUT_COMMANDS
  ) {
    return null;
  }
  const ime = uiPlatformIme(output['ime']);
  if (output['ime'] !== null && ime === null) {
    return null;
  }
  const commands: UiPlatformCommand[] = [];
  for (const value of output['commands']) {
    const command = uiPlatformCommand(value);
    if (command === null) {
      return null;
    }
    commands.push(command);
  }
  return { cursorIcon: output['cursorIcon'], mutableTextUnderCursor: output['mutableTextUnderCursor'], ime, commands };
}

export function postFirstUiPlatformCommand(
  output: UiPlatformOutput,
  target: UiPlatformCommandTarget,
  targetOrigin: string | null,
): boolean {
  const command = output.commands.at(0);
  if (command === undefined || targetOrigin === null) {
    return false;
  }
  target.postMessage({ type: 'dotli:polkavm-ui-command', command }, targetOrigin);
  return true;
}

function cleanPath(value: unknown): string | null {
  if (typeof value !== 'string' || value === '' || value.includes('\\')) {
    return null;
  }
  const path = value.replace(/^\/+/, '');
  const parts = path.split('/');
  return parts.some(part => part === '' || part === '.' || part === '..') ? null : path;
}

function assertExternalManifest(embedded: Uint8Array, externalManifest: string | null): void {
  if (externalManifest === null) {
    throw new Error('external App manifest is required for App manifest v2');
  }
  const external = encoder.encode(externalManifest);
  if (external.byteLength !== embedded.byteLength || external.some((byte, index) => byte !== embedded[index])) {
    throw new Error('embedded App manifest does not match the external executable record');
  }
}

type ManifestCapabilities = Omit<PolkaVmDescriptor, 'programPath' | 'requiredAssets'>;

const webGpuLimits = [
  'maxTextureDimension2D',
  'maxBufferSize',
  'maxBindingsPerBindGroup',
  'maxBindGroups',
  'maxVertexBuffers',
  'maxVertexAttributes',
  'maxColorAttachments',
  'maxStorageBufferBindingSize',
  'maxStorageBuffersPerShaderStage',
  'maxComputeWorkgroupStorageSize',
  'maxComputeInvocationsPerWorkgroup',
  'maxComputeWorkgroupSizeX',
  'maxComputeWorkgroupSizeY',
  'maxComputeWorkgroupSizeZ',
  'maxComputeWorkgroupsPerDimension',
];

function parseWebGpuLimits(value: unknown): WebGpuRequirements {
  const limits = object(value);
  if (limits === null) {
    throw new Error('WebGPU requires explicit bounded limits');
  }
  const requiredLimits: Record<string, number> = {};
  for (const [name, value] of Object.entries(limits)) {
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0 || !webGpuLimits.includes(name)) {
      throw new Error(`WebGPU requires unsupported limit ${name}`);
    }
    requiredLimits[name] = value;
  }
  return { requiredFeatures: [], requiredLimits };
}

function isGraphicsProfile(value: unknown): value is GraphicsProfile {
  return value === 'framebuffer' || value === 'tri2d' || value === 'webgpu-raster' || value === 'webgpu';
}

function parseAppGraphics(value: unknown): Pick<ManifestCapabilities, 'graphicsProfile' | 'webGpuRequirements'> {
  const graphics = object(value);
  if (graphics?.['abiVersion'] !== 1 || !isGraphicsProfile(graphics['profile'])) {
    throw new Error('dotli supports framebuffer, Tri2D, WebGPU Raster, and WebGPU ABI version 1 PolkaVM Apps');
  }
  const profile = graphics['profile'];
  const features = graphics['requiredFeatures'];
  if (!isUnknownArray(features) || features.length !== 0) {
    throw new Error('PolkaVM App v2 requires unsupported graphics features');
  }
  if (profile === 'webgpu-raster' || profile === 'webgpu') {
    return { graphicsProfile: profile, webGpuRequirements: parseWebGpuLimits(graphics['requiredLimits']) };
  }
  if (graphics['requiredLimits'] !== undefined) {
    throw new Error('non-WebGPU graphics profiles cannot require GPU limits');
  }
  return { graphicsProfile: profile, webGpuRequirements: null };
}

const baselineInputFeatures = ['pointer', 'keyboard', 'text', 'ime', 'focus', 'wheel'];
const appInputFeatures = [...baselineInputFeatures, 'motion', 'camera-ur'];
const deviceInputKeys = ['abiVersion', 'requiredFeatures', 'controls'];

function validControl(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length !== 0 &&
    !/^\p{White_Space}|\p{White_Space}$/u.test(value) &&
    encoder.encode(value).byteLength <= 160
  );
}

function parseAppControls(value: unknown, features: readonly string[]): string[] {
  if (value === undefined) {
    return features.map(feature => feature.charAt(0).toUpperCase() + feature.slice(1));
  }
  if (!isUnknownArray(value) || value.length > 32 || !value.every(validControl)) {
    throw new Error('PolkaVM App v2 requires unsupported device input');
  }
  return value;
}

function parseAppDeviceInput(value: unknown): Pick<ManifestCapabilities, 'controls' | 'inputFeatures'> {
  if (value === undefined) {
    return { controls: [], inputFeatures: [...baselineInputFeatures] };
  }
  const input = object(value);
  const features = input?.['requiredFeatures'];
  if (
    input?.['abiVersion'] !== 1 ||
    Object.keys(input).some(key => !deviceInputKeys.includes(key)) ||
    !isUnknownArray(features) ||
    !features.every((feature): feature is string => typeof feature === 'string' && appInputFeatures.includes(feature))
  ) {
    throw new Error('PolkaVM App v2 requires unsupported device input');
  }
  const controls = parseAppControls(input['controls'], features);
  // Device input is baseline App ABI behavior, not a manifest opt-in.
  const inputFeatures = [...baselineInputFeatures];
  if (features.includes('motion')) {
    inputFeatures.push('motion');
  }
  if (features.includes('camera-ur')) {
    inputFeatures.push('camera-ur');
  }
  return { controls, inputFeatures };
}

function parseWebFallback(value: unknown): string | null {
  if (value === undefined) {
    return null;
  }
  const fallback = object(value);
  const path = cleanPath(fallback?.['entrypoint']);
  if (fallback?.['kind'] !== 'web' || path?.endsWith('.html') !== true) {
    throw new Error('PolkaVM App v2 web fallback requires a relative HTML entrypoint');
  }
  return path;
}

function parseAppCapabilities(
  runtime: Record<string, unknown>,
  capabilities: Record<string, unknown> | null,
): ManifestCapabilities {
  // The manifest version does not change the guest ABI version.
  if (runtime['abiVersion'] !== 1) {
    throw new Error('PolkaVM App v2 runtime requires ABI version 1');
  }
  const webFallbackPath = parseWebFallback(runtime['fallback']);
  const graphics = parseAppGraphics(capabilities?.['graphics']);
  const input = parseAppDeviceInput(capabilities?.['deviceInput']);
  const audio = object(capabilities?.['audio']);
  if (
    audio !== null &&
    (audio['abiVersion'] !== 1 || !isUnknownArray(audio['requiredFeatures']) || audio['requiredFeatures'].length > 0)
  ) {
    throw new Error('PolkaVM App v2 requires unsupported audio features');
  }
  return { ...graphics, ...input, webFallbackPath, audioEnabled: audio !== null, manifestVersion: 2 };
}

function legacyManifestVersion(manifest: Record<string, unknown>): 1 | 2 {
  if (
    manifest['$schema'] === 'epoca:experimental-product/v1' &&
    manifest['$v'] === 1 &&
    manifest['kind'] === 'framebuffer'
  ) {
    return 1;
  }
  if (
    manifest['$schema'] === 'epoca:experimental-product/v2' &&
    manifest['$v'] === 2 &&
    manifest['kind'] === 'application'
  ) {
    return 2;
  }
  throw new Error('PolkaVM package uses an unsupported manifest version');
}

function parseLegacyCapabilities(manifest: Record<string, unknown>): ManifestCapabilities {
  const version = legacyManifestVersion(manifest);
  const modalities = object(manifest['modalities']) ?? emptyFields;
  let controls: unknown;
  let audioEnabled: boolean;
  if (version === 1) {
    const framebuffer = object(modalities['framebuffer']);
    if (framebuffer?.['abiVersion'] !== 1) {
      throw new Error('PolkaVM framebuffer manifest requires ABI version 1');
    }
    controls = framebuffer['controls'];
    audioEnabled = true;
  } else {
    const graphics = object(modalities['graphics']);
    if (graphics?.['abiVersion'] !== 1 || graphics['profile'] !== 'framebuffer') {
      throw new Error('dotli currently supports only framebuffer ABI version 1 PolkaVM applications');
    }
    controls = object(modalities['generalInput'])?.['controls'];
    audioEnabled = modalities['audio'] !== undefined;
  }
  return {
    graphicsProfile: 'framebuffer',
    webGpuRequirements: null,
    webFallbackPath: null,
    controls: isUnknownArray(controls)
      ? controls.filter((control): control is string => typeof control === 'string')
      : [],
    inputFeatures: ['pointer', 'keyboard', 'wheel', 'motion'],
    audioEnabled,
    manifestVersion: null,
  };
}

function requiredContentMounts(contentSlots: unknown): string[] {
  const mounts: string[] = [];
  if (isUnknownArray(contentSlots)) {
    for (const value of contentSlots) {
      const slot = object(value);
      const mount = cleanPath(slot?.['mount']);
      if (slot?.['required'] === true && mount !== null) {
        mounts.push(mount);
      }
    }
  }
  return mounts;
}

function readEmbeddedManifest(files: ArchiveFiles): { bytes: Uint8Array; manifest: Record<string, unknown> } | null {
  const bytes = files['manifest.json'];
  if (!Object.hasOwn(files, 'manifest.json') || bytes === undefined) {
    return null;
  }
  try {
    const manifest = object(JSON.parse(decoder.decode(bytes)));
    return manifest === null ? null : { bytes, manifest };
  } catch {
    return null;
  }
}

function parseManifest(
  files: ArchiveFiles,
  externalManifest: string | null,
  enforceExternal = true,
): PolkaVmDescriptor | null {
  const embedded = readEmbeddedManifest(files);
  if (embedded === null) {
    return null;
  }
  const { bytes, manifest } = embedded;
  const runtime = object(manifest['runtime']);
  if (runtime?.['kind'] !== 'polkavm') {
    return null;
  }
  const appV2 = manifest['$v'] === 2 && manifest['kind'] === 'app';
  if (enforceExternal && (externalManifest !== null || appV2)) {
    assertExternalManifest(bytes, externalManifest);
  }
  const programPath = cleanPath(runtime['entrypoint']);
  if (programPath?.endsWith('.polkavm') !== true) {
    throw new Error('PolkaVM manifest has an invalid runtime entrypoint');
  }
  const capabilities = appV2
    ? parseAppCapabilities(runtime, object(manifest['capabilities']))
    : parseLegacyCapabilities(manifest);
  return { ...capabilities, programPath, requiredAssets: requiredContentMounts(manifest['contentSlots']) };
}

export function isPolkaVmPackage(files: ArchiveFiles): boolean {
  return parseManifest(files, null, false) !== null;
}

export function describePolkaVmPackage(
  files: ArchiveFiles,
  externalManifest: string | null = null,
): PolkaVmDescriptor | null {
  return parseManifest(files, externalManifest);
}

export function webGpuAdapterMeetsRequirements(adapter: GPUAdapter | null, requirements: WebGpuRequirements): boolean {
  if (adapter === null) {
    return false;
  }
  if (requirements.requiredFeatures.some(feature => !adapter.features.has(feature))) {
    return false;
  }
  const limits = adapter.limits as unknown as Record<string, number>;
  return Object.entries(requirements.requiredLimits).every(([name, required]) => (limits[name] ?? 0) >= required);
}

export async function polkavmWebFallbackEntrypoint(
  files: ArchiveFiles,
  externalManifest: string | null,
): Promise<string | null> {
  const descriptor = parseManifest(files, externalManifest);
  if (descriptor === null) {
    return null;
  }
  const { graphicsProfile, webFallbackPath, webGpuRequirements } = descriptor;
  if (
    webFallbackPath === null ||
    (graphicsProfile !== 'webgpu-raster' && graphicsProfile !== 'webgpu') ||
    webGpuRequirements === null
  ) {
    return null;
  }
  const gpu = Reflect.get(navigator, 'gpu') as GPU | undefined;
  let adapter: GPUAdapter | null;
  try {
    adapter = gpu === undefined ? null : await gpu.requestAdapter();
  } catch {
    adapter = null;
  }
  if (webGpuAdapterMeetsRequirements(adapter, webGpuRequirements)) {
    return null;
  }
  if (!Object.hasOwn(files, webFallbackPath)) {
    throw new Error('PolkaVM web fallback entrypoint is missing');
  }
  return webFallbackPath;
}

export function validateFiles(files: ArchiveFiles, descriptor: PolkaVmDescriptor): Uint8Array {
  const program = files[descriptor.programPath];
  if (!Object.hasOwn(files, descriptor.programPath) || program === undefined) {
    throw new Error('PolkaVM package is missing its program');
  }
  if (program.byteLength === 0 || program.byteLength > MAX_PROGRAM_BYTES) {
    throw new Error('PolkaVM package has an oversized program');
  }
  const entries = Object.entries(files).filter(([path]) => path !== 'manifest.json' && path !== descriptor.programPath);
  if (entries.length > MAX_ASSET_FILES) {
    throw new Error('PolkaVM package contains too many assets');
  }
  let total = 0;
  for (const [path, bytes] of entries) {
    if (cleanPath(path) === null || bytes.byteLength > MAX_ASSET_FILE_BYTES) {
      throw new Error(`PolkaVM package has an invalid asset: ${path}`);
    }
    total += bytes.byteLength;
    if (total > MAX_ASSET_BYTES) {
      throw new Error('PolkaVM package exceeds the asset byte limit');
    }
  }
  for (const path of descriptor.requiredAssets) {
    if (!Object.hasOwn(files, path)) {
      throw new Error(`PolkaVM package is missing required content mount ${path}`);
    }
  }
  return program;
}

function ownedBytes(value: Uint8Array): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(value.byteLength);
  bytes.set(value);
  return bytes;
}

type TruapiPortMessage = Pick<MessageEvent<unknown>, 'origin' | 'data' | 'ports'> & { source: unknown };

export type TruapiPortScope = {
  addEventListener: (type: 'message', listener: (event: TruapiPortMessage) => void) => void;
  removeEventListener: (type: 'message', listener: (event: TruapiPortMessage) => void) => void;
};

export type TruapiPortTarget = {
  postMessage: (message: { type: 'truapi-ready'; connectionId: string }, targetOrigin: string) => void;
};

type TruapiPortOptions = {
  scope: TruapiPortScope;
  target: TruapiPortTarget;
  parentOrigin: string;
  timeoutMs?: number;
};

export function waitForTruapiPort({
  scope,
  target,
  parentOrigin,
  timeoutMs = TRUAPI_PORT_TIMEOUT_MS,
}: TruapiPortOptions): Promise<MessagePort> {
  // The PVM owns no web SDK state. Each execution negotiates its own port.
  const connectionId = crypto.randomUUID();
  const { promise, resolve, reject } = Promise.withResolvers<MessagePort>();
  const cleanup = (): void => {
    clearTimeout(timer);
    clearInterval(retry);
    scope.removeEventListener('message', onMessage);
  };
  const onMessage = (event: TruapiPortMessage): void => {
    if (event.source !== target || event.origin !== parentOrigin || object(event.data)?.['type'] !== 'truapi-init') {
      return;
    }
    const [port] = event.ports;
    cleanup();
    if (!(port instanceof MessagePort)) {
      reject(new Error('TrUAPI initialization did not include a MessagePort'));
      return;
    }
    resolve(port);
  };
  const postReady = (): void => {
    try {
      target.postMessage({ type: 'truapi-ready', connectionId }, parentOrigin);
    } catch (error) {
      cleanup();
      reject(error);
    }
  };
  const timer = setTimeout(() => {
    cleanup();
    reject(new Error(`TrUAPI Host port was not available within ${String(timeoutMs)}ms`));
  }, timeoutMs);
  const retry = setInterval(postReady, TRUAPI_READY_INTERVAL_MS);
  scope.addEventListener('message', onMessage);
  postReady();
  return promise;
}

const HOST_FRAME_RETRY_DELAY_MS = 16;
const MAX_HOST_FRAME_RETRIES = 64;

export type HostFrameResponseTarget = {
  postMessage(message: unknown, transfer: Transferable[]): void;
};

type HostFrameRoute = {
  hostFramePort: HostFrameResponseTarget;
  peerSession: JamPeerTransportSession;
  onPeerResponse: (response: Uint8Array) => void;
  onPeerError: (error: Error) => void;
};

/**
 * Route one guest host frame. Every frame goes to the authenticated host port
 * except `JamPeerTransport` (trait 111) requests, which the execution-local peer
 * session answers once the host has granted the dialed JAM network. The
 * handshake is the one frame both must see: the peer session negotiates on a
 * copy and its reply is dropped, so the guest only ever observes the host's
 * answer.
 *
 * Returns `false` when the frame exceeds the bound for its route. Only a
 * JamPeerTransport frame may exceed `MAX_HOST_FRAME_BYTES`, and then only up
 * to a `send` of one maximal message.
 */
export function dispatchHostFrame(
  request: Uint8Array<ArrayBuffer>,
  { hostFramePort, peerSession, onPeerResponse, onPeerError }: HostFrameRoute,
): boolean {
  const trait = wireFrameTraitId(request);
  if (trait === JAM_PEER_TRANSPORT_DIAL.trait) {
    if (request.byteLength > JAM_PEER_TRANSPORT_MAX_FRAME_BYTES) {
      return false;
    }
    void peerSession.handleFrame(request).then(onPeerResponse, (error: unknown) => {
      onPeerError(error instanceof Error ? error : new Error('JamPeerTransport frame dispatch failed'));
    });
    return true;
  }
  if (request.byteLength > MAX_HOST_FRAME_BYTES) {
    return false;
  }
  if (trait === SYSTEM_HANDSHAKE.trait) {
    // The session refuses a malformed handshake itself; the host's verdict on
    // the same bytes is the one the guest receives.
    void peerSession.handleFrame(request.slice()).catch(() => undefined);
  }
  hostFramePort.postMessage(request, [request.buffer]);
  return true;
}

export type HostFrameResponseQueueOptions = {
  maxResponses?: number;
  maxBytes?: number;
  retryDelayMs?: number;
  maxRetries?: number;
  setTimer?: (callback: () => void, delayMs: number) => number;
  clearTimer?: (timer: number) => void;
};

type HostFrameResponseEntry = {
  bytes: Uint8Array<ArrayBuffer>;
  retries: number;
  seq: number;
};

// The canonical worker bounds its internal host-frame response queue and
// acknowledges every sequenced response with a synchronous
// `host-frame-response-accepted` or nonfatal `host-frame-response-rejected`
// ack echoing the delivery's `seq`. This queue attaches a fresh monotonically
// increasing sequence to every post (retries included), dequeues only on the
// matching accepted ack, retries rejected responses in their original order
// on a paced timer, and consumes mismatched or late acks as no-ops. `fail`
// fires only on protocol violations or exhausted retries.
export class HostFrameResponseQueue {
  private readonly target: HostFrameResponseTarget;
  private readonly fail: (error: Error) => void;
  private readonly maxResponses: number;
  private readonly maxBytes: number;
  private readonly retryDelayMs: number;
  private readonly maxRetries: number;
  private readonly setTimer: (callback: () => void, delayMs: number) => number;
  private readonly clearTimer: (timer: number) => void;
  private readonly queue: HostFrameResponseEntry[] = [];
  private queuedBytes = 0;
  private inFlight: HostFrameResponseEntry | null = null;
  private retryTimer: number | null = null;
  private nextSeq = 1;
  private started = false;
  private closed = false;

  constructor(
    target: HostFrameResponseTarget,
    fail: (error: Error) => void,
    options: HostFrameResponseQueueOptions = {},
  ) {
    this.target = target;
    this.fail = fail;
    this.maxResponses = options.maxResponses ?? MAX_PENDING_HOST_FRAMES;
    this.maxBytes = options.maxBytes ?? MAX_PENDING_HOST_FRAME_BYTES;
    this.retryDelayMs = options.retryDelayMs ?? HOST_FRAME_RETRY_DELAY_MS;
    this.maxRetries = options.maxRetries ?? MAX_HOST_FRAME_RETRIES;
    this.setTimer = options.setTimer ?? ((callback, delayMs) => window.setTimeout(callback, delayMs));
    this.clearTimer =
      options.clearTimer ??
      (timer => {
        window.clearTimeout(timer);
      });
  }

  get pendingCount(): number {
    return this.queue.length;
  }

  get pendingBytes(): number {
    return this.queuedBytes;
  }

  enqueue(value: Uint8Array): void {
    if (this.closed) {
      return;
    }
    if (this.queue.length >= this.maxResponses || this.queuedBytes + value.byteLength > this.maxBytes) {
      this.abort(new Error('Host-frame response queue overflow'));
      return;
    }
    this.queue.push({ bytes: ownedBytes(value), retries: 0, seq: 0 });
    this.queuedBytes += value.byteLength;
    this.pump();
  }

  // The worker only accepts host-frame responses once it reported `ready`.
  start(): void {
    if (this.started || this.closed) {
      return;
    }
    this.started = true;
    this.pump();
  }

  // Returns true when the message was a delivery ack consumed by the queue.
  handleMessage(message: Record<string, unknown> | null): boolean {
    const type = message?.['type'];
    if (this.closed || (type !== 'host-frame-response-accepted' && type !== 'host-frame-response-rejected')) {
      return false;
    }
    const entry = this.inFlight;
    // Late acknowledgements cannot affect the current in-flight entry.
    if (entry === null || message?.['seq'] !== entry.seq) {
      return true;
    }
    if (type === 'host-frame-response-accepted') {
      this.inFlight = null;
      this.queue.shift();
      this.queuedBytes -= entry.bytes.byteLength;
      this.pump();
      return true;
    }
    if (message['reason'] !== 'queue-full') {
      this.abort(new Error('PolkaVM worker sent an invalid host-frame rejection'));
      return true;
    }
    entry.retries += 1;
    if (entry.retries > this.maxRetries) {
      this.abort(new Error('Host-frame response retry limit exceeded'));
      return true;
    }
    this.inFlight = null;
    this.scheduleRetry();
    return true;
  }

  close(): void {
    this.closed = true;
    if (this.retryTimer !== null) {
      this.clearTimer(this.retryTimer);
      this.retryTimer = null;
    }
    this.inFlight = null;
    this.queue.length = 0;
    this.queuedBytes = 0;
  }

  private abort(error: Error): void {
    this.close();
    this.fail(error);
  }

  private pump(): void {
    if (!this.started || this.closed || this.inFlight !== null || this.retryTimer !== null || this.queue.length === 0) {
      return;
    }
    const entry = this.queue[0];
    if (entry === undefined) {
      return;
    }
    entry.seq = this.nextSeq++;
    this.inFlight = entry;
    const payload = ownedBytes(entry.bytes);
    this.target.postMessage({ type: 'host-frame-response', bytes: payload, seq: entry.seq }, [payload.buffer]);
  }

  private scheduleRetry(): void {
    if (this.retryTimer !== null) {
      return;
    }
    this.retryTimer = this.setTimer(() => {
      this.retryTimer = null;
      this.pump();
    }, this.retryDelayMs);
  }
}

async function programDigest(program: Uint8Array): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', ownedBytes(program).buffer));
  return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
}

function runtimeBytes(): Promise<ArrayBuffer> {
  runtimeBytesPromise ??= fetch(polkaVmRuntimeAssetUrl('polkavm-browser-runtime.wasm'), {
    cache: 'force-cache',
  }).then(response => {
    if (!response.ok) {
      throw new Error(`PolkaVM runtime fetch failed: HTTP ${String(response.status)}`);
    }
    return response.arrayBuffer();
  });
  return runtimeBytesPromise;
}

function openSaveDb(): Promise<IDBDatabase> {
  const { promise, resolve, reject } = Promise.withResolvers<IDBDatabase>();
  const request = indexedDB.open(SAVE_DB_NAME, SAVE_DB_VERSION);
  request.onerror = () => {
    reject(request.error ?? new Error('save DB failed'));
  };
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains(SAVE_STORE)) {
      request.result.createObjectStore(SAVE_STORE);
    }
    if (!request.result.objectStoreNames.contains(TRANSLATION_STORE)) {
      request.result.createObjectStore(TRANSLATION_STORE);
    }
  };
  request.onsuccess = () => {
    resolve(request.result);
  };
  return promise;
}

async function loadSave(key: string): Promise<Uint8Array | null> {
  const db = await openSaveDb();
  try {
    const transaction = db.transaction(SAVE_STORE, 'readonly');
    const request = transaction.objectStore(SAVE_STORE).get(key);
    const { promise, resolve, reject } = Promise.withResolvers<unknown>();
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error('save read failed'));
    };
    const value = await promise;
    return value instanceof ArrayBuffer && value.byteLength <= MAX_SAVE_BYTES ? new Uint8Array(value) : null;
  } finally {
    db.close();
  }
}

async function storeSave(key: string, bytes: Uint8Array): Promise<void> {
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_SAVE_BYTES) {
    return;
  }
  const db = await openSaveDb();
  try {
    const transaction = db.transaction(SAVE_STORE, 'readwrite');
    transaction.objectStore(SAVE_STORE).put(bytes.slice().buffer, key);
    const { promise, resolve, reject } = Promise.withResolvers<undefined>();
    transaction.oncomplete = () => {
      resolve(undefined);
    };
    transaction.onerror = () => {
      reject(transaction.error ?? new Error('save write failed'));
    };
    await promise;
  } finally {
    db.close();
  }
}

async function loadTranslation(key: string): Promise<Uint8Array<ArrayBuffer> | null> {
  const db = await openSaveDb();
  try {
    const transaction = db.transaction(TRANSLATION_STORE, 'readonly');
    const request = transaction.objectStore(TRANSLATION_STORE).get(key);
    const { promise, resolve, reject } = Promise.withResolvers<unknown>();
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error('translation cache read failed'));
    };
    const value = await promise;
    return value instanceof ArrayBuffer && value.byteLength > 0 && value.byteLength <= MAX_TRANSLATED_WASM_BYTES
      ? new Uint8Array(value)
      : null;
  } finally {
    db.close();
  }
}

async function storeTranslation(key: string, bytes: Uint8Array): Promise<void> {
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_TRANSLATED_WASM_BYTES) {
    return;
  }
  const db = await openSaveDb();
  try {
    const transaction = db.transaction(TRANSLATION_STORE, 'readwrite');
    transaction.objectStore(TRANSLATION_STORE).put(ownedBytes(bytes).buffer, key);
    const { promise, resolve, reject } = Promise.withResolvers<undefined>();
    transaction.oncomplete = () => {
      resolve(undefined);
    };
    transaction.onerror = () => {
      reject(transaction.error ?? new Error('translation cache write failed'));
    };
    await promise;
  } finally {
    db.close();
  }
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, Math.round(value)));
}

type InputRecord = { type: number; code: number; x?: number; y?: number };

export function encodedInput({ type, code, x = 0, y = 0 }: InputRecord): Uint8Array {
  const bytes = new Uint8Array(8);
  const view = new DataView(bytes.buffer);
  bytes[0] = type;
  bytes[1] = code;
  if (type === 6 || type === 14) {
    view.setInt16(2, clamp(x, -32768, 32767), true);
    view.setInt16(4, clamp(y, -32768, 32767), true);
  } else {
    view.setUint16(2, clamp(x, 0, 65535), true);
    view.setUint16(4, clamp(y, 0, 65535), true);
  }
  return bytes;
}

export function encodedWheelInput(deltaX: number, deltaY: number, scale: number): Uint8Array {
  // DOM deltas describe viewport movement; the App ABI follows egui's
  // content-movement convention, so both axes have the opposite sign.
  return encodedInput({ type: 14, code: 0, x: -deltaX * scale, y: -deltaY * scale });
}

const MAX_TEXT_INPUT_BYTES = 4 * 1024;
const TEXT_CHUNK_BYTES = 6;
const TEXT_CHUNK_START = 0x40;
const TEXT_CHUNK_END = 0x80;

export function encodedTextInput(type: 8 | 9 | 10, text: string): Uint8Array[] {
  const encoded = new TextEncoder().encode(text);
  if (encoded.byteLength > MAX_TEXT_INPUT_BYTES) {
    return [];
  }
  const records: Uint8Array[] = [];
  let offset = 0;
  do {
    let end = Math.min(offset + TEXT_CHUNK_BYTES, encoded.byteLength);
    while (end > offset && end < encoded.byteLength) {
      const byte = encoded[end];
      if (byte === undefined || (byte & 0xc0) !== 0x80) {
        break;
      }
      end -= 1;
    }
    const length = end - offset;
    const record = new Uint8Array(8);
    record[0] = type;
    record[1] = length | (offset === 0 ? TEXT_CHUNK_START : 0) | (end === encoded.byteLength ? TEXT_CHUNK_END : 0);
    record.set(encoded.subarray(offset, end), 2);
    records.push(record);
    offset = end;
  } while (offset < encoded.byteLength);
  return records;
}

const MOTION_SAMPLE_BYTES = 48;
const MOTION_FLAG_ACCELERATION = 1;
const MOTION_FLAG_ROTATION = 2;
const MOTION_FLAG_POINTER_EMULATED = 4;
const POINTER_ROTATION_DEGREES_PER_PIXEL = 0.15;
const MAX_POINTER_ROTATION_RATE = 720;

export type MotionSampleValues = {
  flags: number;
  sequence: number;
  timestampMs: number;
  accelerationX: number;
  accelerationY: number;
  accelerationZ: number;
  rotationAlpha: number;
  rotationBeta: number;
  rotationGamma: number;
};

function advanceMotionSequence(sequence: number): number {
  return sequence === 0xffffffff ? 1 : sequence + 1;
}

function validMotionFlags(flags: number): boolean {
  return (
    Number.isInteger(flags) &&
    flags > 0 &&
    (flags & ~7) === 0 &&
    ((flags & MOTION_FLAG_POINTER_EMULATED) === 0 || (flags & MOTION_FLAG_ROTATION) !== 0)
  );
}

export function encodedMotionSample(sample: MotionSampleValues): Uint8Array {
  if (
    !validMotionFlags(sample.flags) ||
    !Number.isInteger(sample.sequence) ||
    sample.sequence <= 0 ||
    sample.sequence > 0xffffffff ||
    !Number.isFinite(sample.timestampMs) ||
    sample.timestampMs < 0 ||
    [
      sample.accelerationX,
      sample.accelerationY,
      sample.accelerationZ,
      sample.rotationAlpha,
      sample.rotationBeta,
      sample.rotationGamma,
    ].some(value => !Number.isFinite(value))
  ) {
    throw new Error('invalid MotionSample v1');
  }
  const bytes = new Uint8Array(MOTION_SAMPLE_BYTES);
  const view = new DataView(bytes.buffer);
  bytes.set([0x50, 0x4d, 0x4f, 0x31]);
  view.setUint16(4, 1, true);
  view.setUint16(6, sample.flags, true);
  view.setUint32(8, MOTION_SAMPLE_BYTES, true);
  view.setUint32(12, sample.sequence, true);
  view.setFloat64(16, sample.timestampMs, true);
  for (const [offset, value] of [
    [24, sample.accelerationX],
    [28, sample.accelerationY],
    [32, sample.accelerationZ],
    [36, sample.rotationAlpha],
    [40, sample.rotationBeta],
    [44, sample.rotationGamma],
  ] as const) {
    view.setFloat32(offset, value, true);
  }
  return bytes;
}

type PointerMotionSample = Pick<MotionSampleValues, 'sequence' | 'timestampMs'> & {
  deltaX: number;
  deltaY: number;
  elapsedMs: number;
};

export function encodedPointerMotionSample({
  deltaX,
  deltaY,
  elapsedMs,
  sequence,
  timestampMs,
}: PointerMotionSample): Uint8Array {
  if (!Number.isFinite(deltaX) || !Number.isFinite(deltaY) || !Number.isFinite(elapsedMs) || elapsedMs <= 0) {
    throw new Error('invalid pointer motion sample');
  }
  const degreesPerSecond = (delta: number): number =>
    Math.max(
      -MAX_POINTER_ROTATION_RATE,
      Math.min(MAX_POINTER_ROTATION_RATE, (delta * POINTER_ROTATION_DEGREES_PER_PIXEL * 1_000) / elapsedMs),
    );
  return encodedMotionSample({
    flags: MOTION_FLAG_ROTATION | MOTION_FLAG_POINTER_EMULATED,
    sequence,
    timestampMs,
    accelerationX: 0,
    accelerationY: 0,
    accelerationZ: 0,
    rotationAlpha: 0,
    rotationBeta: degreesPerSecond(deltaY),
    rotationGamma: degreesPerSecond(deltaX),
  });
}

// CoreVM's mouse ABI is a signed byte. Drop individual samples outside that
// range as pointer-lock discontinuities, then bound the normal backlog
// accumulated before the next display frame.
const MAX_COREVM_POINTER_DELTA = 127;

export function normalizedPointerDelta(
  movementX: number,
  movementY: number,
  firstAfterPointerLock: boolean,
): [number, number] | null {
  if (
    firstAfterPointerLock ||
    !Number.isFinite(movementX) ||
    !Number.isFinite(movementY) ||
    Math.abs(movementX) > MAX_COREVM_POINTER_DELTA ||
    Math.abs(movementY) > MAX_COREVM_POINTER_DELTA
  ) {
    return null;
  }
  return [movementX, movementY];
}

type RelativePointerDelta = { currentX: number; currentY: number; deltaX: number; deltaY: number };

export function accumulateRelativePointerDelta({
  currentX,
  currentY,
  deltaX,
  deltaY,
}: RelativePointerDelta): [number, number] {
  return [
    clamp(currentX + deltaX, -MAX_COREVM_POINTER_DELTA, MAX_COREVM_POINTER_DELTA),
    clamp(currentY + deltaY, -MAX_COREVM_POINTER_DELTA, MAX_COREVM_POINTER_DELTA),
  ];
}

function createShell(): {
  surface: HTMLElement;
  canvas: HTMLCanvasElement;
  status: HTMLElement;
} {
  const style = document.createElement('style');
  style.id = 'dotli-polkavm-style';
  style.textContent = `
    html,body{width:100%;height:100%;margin:0;background:#050505;color:#fff;overflow:hidden;overscroll-behavior:none}
    #dotli-polkavm-shell{width:100%;height:100%;display:grid;grid-template-rows:minmax(0,1fr);position:relative;overflow:hidden;background:#050505}
    #dotli-polkavm-surface{position:relative;min-width:0;min-height:0;overflow:hidden;container-type:size}
    #dotli-polkavm-surface.dotli-file-drag{outline:2px solid #e6007a;outline-offset:-2px}
    #dotli-polkavm-canvas{position:absolute;inset:0;display:block;width:100%;height:100%;min-width:0;min-height:0;image-rendering:pixelated;outline:none;touch-action:none;overscroll-behavior:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
    #dotli-polkavm-canvas[data-polkavm-profile="framebuffer"]{top:50%;right:auto;bottom:auto;left:50%;width:min(100cqw,calc(100cqh * var(--dotli-polkavm-frame-aspect,1)));height:min(100cqh,calc(100cqw * var(--dotli-polkavm-frame-inverse-aspect,1)));transform:translate(-50%,-50%)}
    .dotli-polkavm-overlay{position:absolute;left:12px;background:#090b0de8;border:1px solid #ffffff2b;border-radius:4px;font:11px/1.35 ui-monospace,monospace;color:#f5f5f5}
    #dotli-polkavm-status{top:calc(12px + var(--dotli-polkavm-safe-top,0px));left:calc(12px + var(--dotli-polkavm-safe-left,0px));max-width:calc(100% - 24px - var(--dotli-polkavm-safe-left,0px) - var(--dotli-polkavm-safe-right,0px));box-sizing:border-box;overflow-wrap:anywhere;padding:5px 8px;pointer-events:none}
    #dotli-polkavm-status:empty{display:none}
    #dotli-polkavm-loading{position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;gap:12px;background:#050505b8;color:#fff;font:600 15px/1.4 system-ui,sans-serif;pointer-events:none}
    #dotli-polkavm-loading[hidden]{display:none}
    .dotli-polkavm-loading-spinner{width:22px;height:22px;box-sizing:border-box;border:3px solid #ffffff45;border-top-color:#e6007a;border-radius:50%;animation:dotli-polkavm-spin .8s linear infinite}
    @keyframes dotli-polkavm-spin{to{transform:rotate(360deg)}}
    @media(prefers-reduced-motion:reduce){.dotli-polkavm-loading-spinner{animation:none;border-color:#e6007a}}
    #dotli-polkavm-menu-open{position:absolute;top:calc(12px + var(--dotli-polkavm-safe-top,0px));right:calc(12px + var(--dotli-polkavm-safe-right,0px));z-index:3;border:1px solid #ffffff30;border-radius:7px;padding:7px 11px;background:#090b0de8;color:#fff;font:600 12px/1.2 system-ui,sans-serif;cursor:pointer}
    #dotli-polkavm-menu-open:hover{border-color:#e6007a}
    .dotli-polkavm-menu{position:fixed;inset:calc(52px + var(--dotli-polkavm-safe-top,0px)) calc(12px + var(--dotli-polkavm-safe-right,0px)) auto auto;margin:0;box-sizing:border-box;max-width:calc(100vw - 24px - var(--dotli-polkavm-safe-left,0px) - var(--dotli-polkavm-safe-right,0px));max-height:calc(100dvh - 64px - var(--dotli-polkavm-safe-top,0px) - var(--dotli-polkavm-safe-bottom,0px));overflow:auto;font:14px/1.5 system-ui,sans-serif}
    .dotli-polkavm-menu::backdrop,.dotli-file-consent-backdrop::backdrop{background:#000a}
    .dotli-polkavm-menu>button{display:block;width:100%;margin-top:12px;background:#303238;color:#fff}
    .dotli-polkavm-menu>button[hidden]{display:none}
    .dotli-polkavm-menu button:disabled{opacity:.55;cursor:wait}
    .dotli-polkavm-menu details{margin-top:16px}
    .dotli-polkavm-menu summary{cursor:pointer}
    .dotli-file-consent-backdrop{border:0;padding:0;background:transparent;max-width:calc(100vw - 32px);font:14px/1.45 system-ui,sans-serif}
    .dotli-file-consent{width:min(440px,100%);border:1px solid #ffffff26;border-radius:14px;padding:22px;background:#17181c;color:#fff;box-shadow:0 24px 80px #000b}
    .dotli-file-consent h2{margin:0 0 8px;font-size:20px}
    .dotli-file-consent p{margin:0;color:#b8bbc3}
    .dotli-file-consent-detail{margin:16px 0;padding:12px;border-radius:8px;background:#0b0c0f;font:12px/1.45 ui-monospace,monospace;overflow-wrap:anywhere;white-space:pre-wrap}
    .dotli-file-consent select{width:100%;margin:0 0 16px;padding:8px;border:1px solid #ffffff30;border-radius:7px;background:#0b0c0f;color:#fff}
    .dotli-file-consent-actions{display:flex;justify-content:flex-end;gap:8px}
    .dotli-file-consent button{border:0;border-radius:7px;padding:8px 12px;font:600 13px system-ui,sans-serif;cursor:pointer}
    .dotli-file-consent-cancel{background:#303238;color:#fff}
    .dotli-file-consent-approve{background:#e6007a;color:#fff}
  `;
  const shell = document.createElement('main');
  shell.id = 'dotli-polkavm-shell';
  const surface = document.createElement('div');
  surface.id = 'dotli-polkavm-surface';
  const canvas = document.createElement('canvas');
  canvas.id = 'dotli-polkavm-canvas';
  canvas.tabIndex = 0;
  const status = document.createElement('div');
  status.id = 'dotli-polkavm-status';
  status.className = 'dotli-polkavm-overlay';
  status.textContent = 'Translating PolkaVM application…';
  status.setAttribute('role', 'status');
  surface.append(canvas, status);
  shell.append(surface);
  document.getElementById('dotli-polkavm-style')?.remove();
  document.head.append(style);
  document.body.replaceChildren(shell);
  return { surface, canvas, status };
}

function formatFileBytes(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MiB` : `${(bytes / 1024).toFixed(1)} KiB`;
}

function askFileInputConsent(
  file: Readonly<Pick<File, 'name' | 'size'>>,
  handlers: readonly Readonly<FileInputDescriptor>[],
  signal: AbortSignal,
): Promise<Readonly<FileInputDescriptor> | null> {
  const firstHandler = handlers[0];
  if (firstHandler === undefined || signal.aborted) {
    return Promise.resolve(null);
  }
  return new Promise(resolve => {
    const backdrop = document.createElement('dialog');
    backdrop.className = 'dotli-file-consent-backdrop';
    const modal = document.createElement('div');
    modal.className = 'dotli-file-consent';
    const heading = document.createElement('h2');
    heading.id = 'dotli-file-consent-title';
    backdrop.setAttribute('aria-labelledby', heading.id);
    heading.textContent = 'Give this file to the app?';
    const explanation = document.createElement('p');
    explanation.textContent = 'The app will receive this local file. It is not uploaded by the host.';
    const detail = document.createElement('div');
    detail.className = 'dotli-file-consent-detail';
    detail.textContent = `${file.name} · ${formatFileBytes(file.size)}\n${firstHandler.label}`;
    let selected = firstHandler;
    const select = handlers.length > 1 ? document.createElement('select') : null;
    if (select !== null) {
      for (const handler of handlers) {
        const option = document.createElement('option');
        option.value = handler.id;
        option.textContent = handler.label;
        select.append(option);
      }
      select.addEventListener('change', () => {
        selected = handlers.find(handler => handler.id === select.value) ?? firstHandler;
        detail.textContent = `${file.name} · ${formatFileBytes(file.size)}\n${selected.label}`;
      });
    }
    const actions = document.createElement('div');
    actions.className = 'dotli-file-consent-actions';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'dotli-file-consent-cancel';
    cancel.textContent = 'Cancel';
    const approve = document.createElement('button');
    approve.type = 'button';
    approve.className = 'dotli-file-consent-approve';
    approve.textContent = 'Give to app';
    actions.append(cancel, approve);
    modal.append(heading, explanation, detail);
    if (select !== null) {
      modal.append(select);
    }
    modal.append(actions);
    backdrop.append(modal);
    document.body.append(backdrop);
    const previousFocus = document.activeElement;
    backdrop.showModal();
    let settled = false;
    const finish = (handler: Readonly<FileInputDescriptor> | null): void => {
      if (settled) {
        return;
      }
      settled = true;
      signal.removeEventListener('abort', aborted);
      window.removeEventListener('keydown', keydown, true);
      backdrop.close();
      backdrop.remove();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
      resolve(handler);
    };
    const keydown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        finish(null);
      }
    };
    const aborted = (): void => {
      finish(null);
    };
    signal.addEventListener('abort', aborted, { once: true });
    cancel.addEventListener('click', () => {
      finish(null);
    });
    approve.addEventListener('click', () => {
      finish(selected);
    });
    backdrop.addEventListener('click', event => {
      if (event.target === backdrop) {
        finish(null);
      }
    });
    backdrop.addEventListener('cancel', event => {
      event.preventDefault();
      finish(null);
    });
    window.addEventListener('keydown', keydown, true);
    cancel.focus();
  });
}

/** Host-side controls for runtime-registered local file input. */
export type LocalFileInputControls = {
  update: (registrations: FileInputRegistration[]) => void;
  ready: () => void;
  request: (handle: number) => void;
  cancel: (handle: number) => void;
  cleanup: () => void;
};

type FileInputOptions = {
  surface: HTMLElement;
  product: FileInputProduct;
  send: (
    message:
      | FileInputRuntimeMessage
      | {
          type: 'mediated-input-result';
          handle: number;
          status: 3;
          bytes: Uint8Array;
        },
  ) => void;
  menu: PolkaVmMenu;
};

export function installFileInputControls({ surface, product, send, menu }: FileInputOptions): LocalFileInputControls {
  const status = menu.status;
  const open = menu.changeFile;
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.hidden = true;
  open.after(picker);
  let busy = false;
  let disposed = false;
  let ready = false;
  let requestedHandle: number | undefined;
  let cancellation = new AbortController();
  // Predicates, not narrowed locals: TypeScript keeps `disposed` narrowed across `await`.
  const live = (): boolean => !disposed;
  const cancelRequest = (): void => {
    const handle = requestedHandle;
    requestedHandle = undefined;
    if (handle !== undefined && live()) {
      send({ type: 'mediated-input-result', handle, status: 3, bytes: new Uint8Array() });
    }
  };
  const showRequest = (): void => {
    if (!ready || requestedHandle === undefined || !live()) {
      return;
    }
    menu.open();
    status.textContent = 'The app requested a local file. Select Open file to choose it.';
    // Worker requests have no browser user activation; Open file supplies it.
    open.focus();
  };
  const process = async (file: File): Promise<void> => {
    if (!ready || busy || !live() || product.registrations.length === 0) {
      return;
    }
    menu.open();
    busy = true;
    menu.setBusy(true);
    const signal = cancellation.signal;
    const cancelled = (): boolean => signal.aborted || !live();
    const handle = requestedHandle;
    const selectionProduct: FileInputProduct = {
      ...product,
      get registrations() {
        return signal.aborted
          ? []
          : product.registrations.filter(registration => handle === undefined || registration.handle === handle);
      },
    };
    let approved: FileInputCandidate | undefined;
    try {
      const result = await deliverFileInput({
        products: [selectionProduct],
        file,
        chooseCandidate: async ({ candidates }) => {
          const handler = await askFileInputConsent(
            file,
            candidates.map(candidate => candidate.handler),
            signal,
          );
          approved = candidates.find(candidate => candidate.handler === handler);
          return approved;
        },
        confirmDelivery: async candidate => {
          if (cancelled()) {
            return false;
          }
          const accepted =
            approved !== undefined || (await askFileInputConsent(file, [candidate.handler], signal)) !== null;
          if (accepted && !cancelled()) {
            menu.setLoadingFile(file.name);
          }
          return accepted && !cancelled();
        },
        sendToRuntime: ({ message }) => {
          if (cancelled()) {
            throw new DOMException('File selection cancelled', 'AbortError');
          }
          send(message);
        },
      });
      if (cancelled()) {
        return;
      }
      if (result.status === 'delivered') {
        requestedHandle = undefined;
      } else {
        menu.setLoadingFile(null);
        cancelRequest();
        status.textContent =
          result.status === 'rejected'
            ? `${result.error instanceof Error ? result.error.message : 'File delivery failed.'} Choose another file.`
            : result.status === 'unhandled'
              ? 'This app does not accept that file type or size. Choose another file.'
              : 'File selection cancelled.';
      }
    } finally {
      busy = false;
      if (live()) {
        menu.setBusy(false);
        if (open.isConnected) {
          open.focus();
        }
      }
    }
  };
  const click = (): void => {
    if (!ready || disposed || busy || product.registrations.length === 0) {
      return;
    }
    menu.open();
    picker.accept = filePickerAccept([
      {
        ...product,
        registrations: product.registrations.filter(
          registration => requestedHandle === undefined || registration.handle === requestedHandle,
        ),
      },
    ]);
    picker.click();
  };
  const change = (): void => {
    const file = picker.files?.[0];
    picker.value = '';
    if (file !== undefined) {
      void process(file);
    } else {
      cancelRequest();
    }
  };
  const dragover = (event: DragEvent): void => {
    if (
      ready &&
      !busy &&
      product.registrations.length > 0 &&
      [...(event.dataTransfer?.items ?? [])].some(item => item.kind === 'file')
    ) {
      event.preventDefault();
      if (event.dataTransfer !== null) {
        event.dataTransfer.dropEffect = 'copy';
      }
      surface.classList.add('dotli-file-drag');
    }
  };
  const dragleave = (event: DragEvent): void => {
    if (!(event.relatedTarget instanceof Node) || !surface.contains(event.relatedTarget)) {
      surface.classList.remove('dotli-file-drag');
    }
  };
  const drop = (event: DragEvent): void => {
    const file = event.dataTransfer?.files[0];
    if (file === undefined || product.registrations.length === 0) {
      return;
    }
    event.preventDefault();
    surface.classList.remove('dotli-file-drag');
    void process(file);
  };
  open.addEventListener('click', click);
  picker.addEventListener('change', change);
  picker.addEventListener('cancel', cancelRequest);
  surface.addEventListener('dragover', dragover);
  surface.addEventListener('dragleave', dragleave);
  surface.addEventListener('drop', drop);
  return {
    update: registrations => {
      // Validate the runtime's complete snapshot using the canonical router.
      const accept = filePickerAccept([{ ...product, registrations }]);
      product.registrations = registrations;
      picker.accept = accept;
      menu.setFileInputAvailable(ready && registrations.length > 0);
      cancellation.abort();
      cancellation = new AbortController();
      if (requestedHandle !== undefined && !registrations.some(item => item.handle === requestedHandle)) {
        requestedHandle = undefined;
      }
    },
    ready: () => {
      ready = true;
      menu.setFileInputAvailable(product.registrations.length > 0);
      showRequest();
    },
    request: handle => {
      if (disposed || !product.registrations.some(item => item.handle === handle)) {
        return;
      }
      cancellation.abort();
      cancellation = new AbortController();
      cancelRequest();
      requestedHandle = handle;
      showRequest();
    },
    cancel: handle => {
      if (requestedHandle === handle) {
        requestedHandle = undefined;
      }
      cancellation.abort();
      cancellation = new AbortController();
    },
    cleanup: () => {
      disposed = true;
      product.registrations = [];
      cancellation.abort();
      open.removeEventListener('click', click);
      picker.removeEventListener('change', change);
      picker.removeEventListener('cancel', cancelRequest);
      surface.removeEventListener('dragover', dragover);
      surface.removeEventListener('dragleave', dragleave);
      surface.removeEventListener('drop', drop);
      surface.classList.remove('dotli-file-drag');
      picker.remove();
    },
  };
}

type InputOptions = {
  canvas: HTMLCanvasElement;
  webGpu: WebGpuBridge | null;
  graphicsProfile: GraphicsProfile;
  inputFeatures: readonly string[];
  send: (bytes: Uint8Array) => void;
  sendMotion: (bytes: Uint8Array) => void;
  sendMotionStatus: (availability: 0 | 1 | 2) => void;
  sendPointerCaptureState: (active: boolean) => void;
  pointerCaptureRequested: () => boolean;
  motionRequested: () => boolean;
  parentOrigin: string | null;
  resumeAudio: () => void;
};

function isPasteShortcut(event: KeyboardEvent): boolean {
  return (
    !event.altKey &&
    ((event.code === 'KeyV' && (event.ctrlKey || event.metaKey)) ||
      (event.code === 'Insert' && event.shiftKey && !event.ctrlKey && !event.metaKey))
  );
}

const zeroAcceleration = { x: 0, y: 0, z: 0 };
const zeroRotation = { alpha: 0, beta: 0, gamma: 0 };

function isFiniteAcceleration(value: DeviceMotionEventAcceleration | null): value is typeof zeroAcceleration {
  return value !== null && isFiniteNumber(value.x) && isFiniteNumber(value.y) && isFiniteNumber(value.z);
}

function isFiniteRotation(value: DeviceMotionEventRotationRate | null): value is typeof zeroRotation {
  return value !== null && isFiniteNumber(value.alpha) && isFiniteNumber(value.beta) && isFiniteNumber(value.gamma);
}

function installInput({
  canvas,
  webGpu,
  graphicsProfile,
  inputFeatures,
  send,
  sendMotion,
  sendMotionStatus,
  sendPointerCaptureState,
  pointerCaptureRequested,
  motionRequested,
  parentOrigin,
  resumeAudio,
}: InputOptions): {
  applyUiOutput: (output: UiPlatformOutput) => void;
  cleanup: () => void;
  sendSurfaceMetrics: () => void;
  setPointerCaptureRequest: (capture: boolean) => void;
  supportsPointerCapture: () => boolean;
  setPaused: (paused: boolean) => void;
} {
  let inputPaused = false;
  const pressed = new Set<number>();
  const heldPointerButtons = new Set<number>();
  const touchKeys = new Set<number>();
  const touchButtons = new Set<number>();
  const inputFeatureSet = new Set(inputFeatures);
  const textInput =
    inputFeatureSet.has('text') || inputFeatureSet.has('ime') ? document.createElement('textarea') : null;
  if (textInput !== null) {
    textInput.tabIndex = -1;
    textInput.spellcheck = false;
    textInput.setAttribute('autocomplete', 'off');
    textInput.setAttribute('autocapitalize', 'off');
    textInput.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
    document.body.append(textInput);
  }
  let composing = false;
  let lastPreedit: string | null = null;
  let pendingCompositionCommit: string | null = null;
  // The active guest text context requests focus through UI output. Baseline
  // text support must not open the software keyboard for non-text applications.
  let wantsTextInput = false;
  let reportedFocused = false;
  let firstMoveAfterPointerLock = false;
  let relativeX = 0;
  let relativeY = 0;
  let relativeFrame: number | null = null;
  let pointerCaptureArmed = false;
  let captureRequested = false;
  let touchCaptureActive = false;
  let touchControls: PolkaVmTouchControls | null = null;
  const coarsePointer = window.matchMedia('(any-pointer: coarse)');
  // Like Epoca's compatibility layouts, match the exact product label, never
  // arbitrary display copy or a substring. This grants no guest authority.
  const haloControls = location.hostname.split('.app.')[0] === 'halo' && graphicsProfile === 'webgpu-raster';
  let virtualControls = coarsePointer.matches;
  let virtualControlsChosen = false;
  const touchControlsEligible = (): boolean =>
    (haloControls ? virtualControls : coarsePointer.matches) &&
    inputFeatureSet.has('keyboard') &&
    inputFeatureSet.has('pointer');
  const pointerCaptureSupported =
    typeof canvas.requestPointerLock === 'function' && typeof document.exitPointerLock === 'function';
  canvas.dataset['polkavmPointerCaptureArmed'] = 'false';
  canvas.dataset['polkavmPointerCaptured'] = 'false';
  // Mouse/pen compatibility input remains single-pointer. Touch contacts use
  // independent ABI records with IDs that stay stable for their full lifetime.
  let activePointer: number | null = null;
  const activeTouches = new Map<number, { id: number; x: number; y: number }>();
  let motionSequence = 0;
  let motionX = 0;
  let motionY = 0;
  let motionFrame: number | null = null;
  let motionWindowStarted = performance.now();
  let previousPointer: [number, number] | null = null;
  let motionPermissionRequested = false;
  const nextMotionSequence = (): number => {
    motionSequence = advanceMotionSequence(motionSequence);
    return motionSequence;
  };
  const flushPointerMotion = (now: number): void => {
    motionFrame = null;
    const x = motionX;
    const y = motionY;
    motionX = 0;
    motionY = 0;
    if (x === 0 && y === 0) {
      return;
    }
    const elapsedMs = Math.max(1, now - motionWindowStarted);
    motionWindowStarted = now;
    sendMotion(
      encodedPointerMotionSample({ deltaX: x, deltaY: y, elapsedMs, sequence: nextMotionSequence(), timestampMs: now }),
    );
  };
  const queuePointerMotion = (x: number, y: number): void => {
    if (!motionRequested()) {
      return;
    }
    motionX += x;
    motionY += y;
    motionFrame ??= window.requestAnimationFrame(flushPointerMotion);
  };
  const requestDeviceMotionPermission = (): void => {
    if (!motionRequested() || motionPermissionRequested || typeof DeviceMotionEvent === 'undefined') {
      return;
    }
    motionPermissionRequested = true;
    const constructor = DeviceMotionEvent as typeof DeviceMotionEvent & {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof constructor.requestPermission === 'function') {
      void constructor
        .requestPermission()
        .then(permission => {
          sendMotionStatus(permission === 'granted' || typeof PointerEvent !== 'undefined' ? 1 : 2);
        })
        .catch(() => {
          motionPermissionRequested = false;
          sendMotionStatus(typeof PointerEvent !== 'undefined' ? 1 : 2);
        });
    } else {
      sendMotionStatus(1);
    }
  };
  const deviceMotion = (event: DeviceMotionEvent): void => {
    if (!motionRequested()) {
      return;
    }
    const acceleration = event.accelerationIncludingGravity;
    const rotation = event.rotationRate;
    const hasAcceleration = isFiniteAcceleration(acceleration);
    const hasRotation = isFiniteRotation(rotation);
    if (!hasAcceleration && !hasRotation) {
      return;
    }
    const { x, y, z } = hasAcceleration ? acceleration : zeroAcceleration;
    const { alpha, beta, gamma } = hasRotation ? rotation : zeroRotation;
    sendMotion(
      encodedMotionSample({
        flags: (hasAcceleration ? MOTION_FLAG_ACCELERATION : 0) | (hasRotation ? MOTION_FLAG_ROTATION : 0),
        sequence: nextMotionSequence(),
        timestampMs: performance.now(),
        accelerationX: x,
        accelerationY: y,
        accelerationZ: z,
        rotationAlpha: alpha,
        rotationBeta: beta,
        rotationGamma: gamma,
      }),
    );
  };
  const flushRelativePointer = (): void => {
    relativeFrame = null;
    const x = relativeX;
    const y = relativeY;
    relativeX = 0;
    relativeY = 0;
    if (x !== 0 || y !== 0) {
      send(encodedInput({ type: 6, code: 0, x, y }));
      queuePointerMotion(x, y);
    }
  };
  const queueRelativePointer = (x: number, y: number): void => {
    [relativeX, relativeY] = accumulateRelativePointerDelta({
      currentX: relativeX,
      currentY: relativeY,
      deltaX: x,
      deltaY: y,
    });
    relativeFrame ??= window.requestAnimationFrame(flushRelativePointer);
  };
  const clearPointerMotion = (): void => {
    if (relativeFrame !== null) {
      window.cancelAnimationFrame(relativeFrame);
      relativeFrame = null;
    }
    relativeX = 0;
    relativeY = 0;
    if (motionFrame !== null) {
      window.cancelAnimationFrame(motionFrame);
      motionFrame = null;
    }
    motionX = 0;
    motionY = 0;
    motionWindowStarted = performance.now();
    previousPointer = null;
  };
  const releasePointerLock = (): void => {
    if (document.pointerLockElement !== canvas) {
      return;
    }
    try {
      document.exitPointerLock();
    } catch (error) {
      runtimeReport.log.warn('Could not release PolkaVM pointer lock', error);
    }
  };
  const pointerLockChanged = (): void => {
    clearPointerMotion();
    const locked = document.pointerLockElement === canvas;
    const active = locked || touchCaptureActive;
    firstMoveAfterPointerLock = locked;
    // Escape (or focus loss) ends Pointer Lock without the guest releasing its
    // request: keep the next primary click able to re-acquire it.
    pointerCaptureArmed = !active && captureRequested && pointerCaptureSupported;
    if (pointerCaptureRequested()) {
      sendPointerCaptureState(active);
    }
    canvas.dataset['polkavmPointerCaptureArmed'] = pointerCaptureArmed ? 'true' : 'false';
    canvas.dataset['polkavmPointerCaptured'] = active ? 'true' : 'false';
  };
  const canvasPosition = (event: PointerEvent): [number, number] => {
    const bounds = canvas.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) {
      return [0, 0];
    }
    return [
      ((event.clientX - bounds.left) * (webGpu?.physicalWidth ?? canvas.width)) / bounds.width,
      ((event.clientY - bounds.top) * (webGpu?.physicalHeight ?? canvas.height)) / bounds.height,
    ];
  };
  const allocateTouchId = (): number | null => {
    for (let id = 0; id <= 0xff; id++) {
      let used = false;
      for (const touch of activeTouches.values()) {
        used ||= touch.id === id;
      }
      if (!used) {
        return id;
      }
    }
    return null;
  };
  const activateHost = (event: Event): void => {
    if (event.isTrusted && parentOrigin !== null) {
      window.parent.postMessage({ type: 'dotli:polkavm-user-activation' }, parentOrigin);
    }
  };
  const capturePointer = (pointerId: number): void => {
    try {
      canvas.setPointerCapture(pointerId);
    } catch (error) {
      // A browser that refuses capture still delivers events over the canvas.
      runtimeReport.log.warn('Could not capture the PolkaVM pointer', error);
    }
  };
  const touch = (event: PointerEvent, type: 18 | 19 | 20 | 21): void => {
    const [x, y] = canvasPosition(event);
    let contact = activeTouches.get(event.pointerId);
    if (type === 18) {
      if (contact !== undefined) {
        return;
      }
      const id = allocateTouchId();
      if (id === null) {
        return;
      }
      contact = { id, x, y };
      activeTouches.set(event.pointerId, contact);
      requestDeviceMotionPermission();
      activateHost(event);
      (wantsTextInput && textInput !== null ? textInput : canvas).focus({
        preventScroll: true,
      });
      resumeAudio();
      capturePointer(event.pointerId);
    } else if (contact === undefined) {
      return;
    } else {
      contact.x = x;
      contact.y = y;
    }
    event.preventDefault();
    send(encodedInput({ type, code: contact.id, x, y }));
    if (type === 20 || type === 21) {
      activeTouches.delete(event.pointerId);
      releaseCapturedPointer(event.pointerId);
    }
  };
  const sendTextRecords = (type: 8 | 9 | 10, text: string): void => {
    for (const record of encodedTextInput(type, text)) {
      send(record);
    }
  };
  const clearComposition = (): void => {
    if (composing && inputFeatureSet.has('ime')) {
      send(encodedInput({ type: 12, code: 0 }));
    }
    composing = false;
    lastPreedit = null;
    pendingCompositionCommit = null;
  };
  const releaseFocusedInput = (): void => {
    touchControls?.reset();
    touchCaptureActive = false;
    pointerLockChanged();
    for (const code of pressed) {
      send(encodedInput({ type: 2, code }));
    }
    pressed.clear();
    for (const button of heldPointerButtons) {
      send(encodedInput({ type: 4, code: button }));
    }
    heldPointerButtons.clear();
    if (activePointer !== null) {
      releaseCapturedPointer(activePointer);
      activePointer = null;
    }
    clearComposition();
    if (textInput !== null) {
      textInput.value = '';
    }
    for (const [pointerId, { id, x, y }] of activeTouches) {
      send(encodedInput({ type: 21, code: id, x, y }));
      releaseCapturedPointer(pointerId);
    }
    activeTouches.clear();
  };
  const syncFocus = (): void => {
    const focused =
      !inputPaused &&
      document.visibilityState !== 'hidden' &&
      document.hasFocus() &&
      (document.activeElement === canvas || (textInput !== null && document.activeElement === textInput));
    if (focused === reportedFocused) {
      return;
    }
    reportedFocused = focused;
    if (!focused) {
      releaseFocusedInput();
    }
    if (inputFeatureSet.has('focus')) {
      send(encodedInput({ type: 13, code: focused ? 1 : 0 }));
    }
  };
  const focusChanged = (): void => {
    queueMicrotask(syncFocus);
  };
  const paste = (event: ClipboardEvent): void => {
    if (
      inputPaused ||
      !inputFeatureSet.has('text') ||
      !wantsTextInput ||
      composing ||
      (document.activeElement !== canvas && document.activeElement !== textInput) ||
      event.clipboardData?.types.includes('text/plain') !== true
    ) {
      return;
    }
    event.preventDefault();
    pendingCompositionCommit = null;
    sendTextRecords(8, event.clipboardData.getData('text/plain'));
    if (textInput !== null) {
      textInput.value = '';
    }
  };
  const beforeInput = (event: InputEvent): void => {
    if (inputPaused || !inputFeatureSet.has('text') || composing || event.isComposing || event.data === null) {
      return;
    }
    if (
      pendingCompositionCommit !== null &&
      event.data === pendingCompositionCommit &&
      (event.inputType === 'insertText' || event.inputType === 'insertCompositionText')
    ) {
      pendingCompositionCommit = null;
      if (event.cancelable) {
        event.preventDefault();
      }
      return;
    }
    pendingCompositionCommit = null;
    sendTextRecords(8, event.data);
    if (event.cancelable) {
      event.preventDefault();
    }
  };
  const input = (): void => {
    pendingCompositionCommit = null;
    if (!composing && textInput !== null) {
      textInput.value = '';
    }
  };
  const compositionStart = (): void => {
    if (composing) {
      return;
    }
    composing = true;
    lastPreedit = null;
    pendingCompositionCommit = null;
    if (inputFeatureSet.has('ime')) {
      send(encodedInput({ type: 11, code: 0 }));
    }
  };
  const compositionUpdate = (event: CompositionEvent): void => {
    if (composing && inputFeatureSet.has('ime') && event.data !== lastPreedit) {
      lastPreedit = event.data;
      sendTextRecords(9, event.data);
    }
  };
  const compositionEnd = (event: CompositionEvent): void => {
    if (!composing) {
      return;
    }
    composing = false;
    lastPreedit = null;
    pendingCompositionCommit = event.data;
    if (inputFeatureSet.has('ime')) {
      sendTextRecords(10, event.data);
      send(encodedInput({ type: 12, code: 0 }));
    } else if (inputFeatureSet.has('text')) {
      sendTextRecords(8, event.data);
    }
    if (textInput !== null) {
      textInput.value = '';
    }
  };
  const wheel = (event: WheelEvent): void => {
    if (inputPaused) {
      return;
    }
    event.preventDefault();
    const scale =
      event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
          ? Math.max(1, canvas.clientHeight)
          : 1;
    send(encodedWheelInput(event.deltaX, event.deltaY, scale));
  };
  const inputHasFocus = (): boolean => document.activeElement === canvas || document.activeElement === textInput;
  const releasePreviousPress = (event: KeyboardEvent, code: number): boolean => {
    if (!pressed.has(code) || event.repeat) {
      return true;
    }
    if (!event.metaKey || code >= 0xe0) {
      return false;
    }
    // A fresh Command chord can arrive without macOS releasing its last key.
    send(encodedInput({ type: 2, code }));
    return true;
  };
  const handleBrowserKeyboard = (event: KeyboardEvent): boolean => {
    if (
      inputFeatureSet.has('text') &&
      wantsTextInput &&
      textInput !== null &&
      inputHasFocus() &&
      isPasteShortcut(event)
    ) {
      // The browser delivers clipboard data through a trusted paste event.
      textInput.focus({ preventScroll: true });
      return true;
    }
    if (
      textInput === null ||
      !wantsTextInput ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.code === 'Tab'
    ) {
      event.preventDefault();
    }
    return false;
  };
  const keydown = (event: KeyboardEvent): void => {
    if (inputPaused || !inputHasFocus()) {
      return;
    }
    // Candidate navigation and confirmation belong to the active IME, not the
    // guest's editor shortcuts. Text arrives through the composition records.
    if (composing || event.isComposing) {
      return;
    }
    requestDeviceMotionPermission();
    const code = keyCodes[event.code];
    if (code === undefined || !releasePreviousPress(event, code)) {
      return;
    }
    activateHost(event);
    if (handleBrowserKeyboard(event)) {
      return;
    }
    pressed.add(code);
    resumeAudio();
    if (!touchKeys.has(code) || event.repeat) {
      send(encodedInput({ type: 1, code }));
    }
  };
  const keyup = (event: KeyboardEvent): void => {
    const code = keyCodes[event.code];
    if (code === undefined) {
      return;
    }
    if (!pressed.delete(code)) {
      return;
    }
    event.preventDefault();
    if (!touchKeys.has(code)) {
      send(encodedInput({ type: 2, code }));
    }
    if (!event.metaKey && (code === keyCodes['MetaLeft'] || code === keyCodes['MetaRight'])) {
      // macOS can omit keyup for keys released while Command is held.
      for (const held of pressed) {
        if (held < 0xe0) {
          pressed.delete(held);
          if (!touchKeys.has(held)) {
            send(encodedInput({ type: 2, code: held }));
          }
        }
      }
    }
  };
  const pointer = (event: PointerEvent, type: 3 | 4): void => {
    const button = pointerButtons[event.button];
    if (button === undefined) {
      return;
    }
    event.preventDefault();
    resumeAudio();
    if (type === 3) {
      heldPointerButtons.add(button);
    } else if (!heldPointerButtons.delete(button)) {
      return;
    }
    if (touchButtons.has(button)) {
      return;
    }
    const [x, y] = canvasPosition(event);
    send(encodedInput({ type, code: button, x, y }));
  };
  const move = (event: PointerEvent): void => {
    if (inputPaused) {
      return;
    }
    if (event.pointerType === 'touch') {
      touch(event, 19);
      return;
    }
    if (!event.isPrimary) {
      return;
    }
    if (document.pointerLockElement === canvas) {
      const delta = normalizedPointerDelta(event.movementX, event.movementY, firstMoveAfterPointerLock);
      firstMoveAfterPointerLock = false;
      if (delta !== null) {
        // Pointer events can outpace a guest frame by an order of magnitude.
        // Coalesce them once per display frame so a render stall cannot replay
        // a stale queue as one camera snap.
        queueRelativePointer(delta[0], delta[1]);
      }
      return;
    }
    const [x, y] = canvasPosition(event);
    send(encodedInput({ type: 5, code: 0, x, y }));
    if (previousPointer !== null) {
      queuePointerMotion(event.clientX - previousPointer[0], event.clientY - previousPointer[1]);
    }
    previousPointer = [event.clientX, event.clientY];
  };
  const captureMouse = (event: PointerEvent): void => {
    if (
      pointerCaptureArmed &&
      event.button === 0 &&
      typeof canvas.requestPointerLock === 'function' &&
      document.pointerLockElement !== canvas
    ) {
      void canvas.requestPointerLock().catch(() => undefined);
    }
    if (event.button in pointerButtons && document.pointerLockElement !== canvas) {
      activePointer = event.pointerId;
      capturePointer(event.pointerId);
    }
  };
  const down = (event: PointerEvent): void => {
    if (inputPaused) {
      return;
    }
    if (event.pointerType === 'touch') {
      touch(event, 18);
      return;
    }
    if (!event.isPrimary) {
      return;
    }
    requestDeviceMotionPermission();
    if (event.button in pointerButtons) {
      activateHost(event);
    }
    previousPointer = [event.clientX, event.clientY];
    (wantsTextInput && textInput !== null ? textInput : canvas).focus({
      preventScroll: true,
    });
    move(event);
    pointer(event, 3);
    captureMouse(event);
  };
  const releaseCapturedPointer = (pointerId: number): void => {
    try {
      if (canvas.hasPointerCapture(pointerId)) {
        canvas.releasePointerCapture(pointerId);
      }
    } catch (error) {
      runtimeReport.log.warn('Could not release the PolkaVM pointer capture', error);
    }
  };
  const up = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') {
      touch(event, 20);
      return;
    }
    if (!event.isPrimary) {
      return;
    }
    pointer(event, 4);
    activePointer = null;
    previousPointer = null;
    releaseCapturedPointer(event.pointerId);
  };
  // Chrome cancels the pointer stream when it claims a gesture, and iOS cancels
  // on system edge gestures. Neither delivers `pointerup`, so synthesise the
  // release the guest is waiting for.
  const cancel = (event: PointerEvent): void => {
    if (event.pointerType === 'touch') {
      touch(event, 21);
      return;
    }
    if (
      activePointer !== event.pointerId ||
      (event.type === 'lostpointercapture' && document.pointerLockElement === canvas)
    ) {
      return;
    }
    activePointer = null;
    previousPointer = null;
    const [x, y] = canvasPosition(event);
    for (const button of heldPointerButtons) {
      if (!touchButtons.has(button)) {
        send(encodedInput({ type: 4, code: button, x, y }));
      }
    }
    heldPointerButtons.clear();
    releaseCapturedPointer(event.pointerId);
  };
  const contextmenu = (event: MouseEvent): void => {
    event.preventDefault();
  };
  const surfaceScale = (): number => Math.max(1 / 32, Math.min(4, window.devicePixelRatio || 1));
  // A framebuffer canvas takes its frame's size and is fitted, letterboxed,
  // into the surface, so the space an app can fill is the surface itself.
  // Apps that render at the reported size fill it exactly; fixed-size apps
  // ignore the record and stay letterboxed.
  const metricsElement: HTMLElement = graphicsProfile === 'framebuffer' ? (canvas.parentElement ?? canvas) : canvas;
  const sendSurfaceMetrics = (): void => {
    const bounds = metricsElement.getBoundingClientRect();
    const scale = surfaceScale();
    const width = clamp(bounds.width * scale, 1, 4_096);
    const height = clamp(bounds.height * scale, 1, 4_096);
    send(encodedInput({ type: 7, code: clamp(scale * 32, 1, 128), x: width, y: height }));
  };
  const applyUiOutput = (output: UiPlatformOutput): void => {
    if (inputPaused) {
      return;
    }
    canvas.style.cursor = output.cursorIcon;
    wantsTextInput = output.mutableTextUnderCursor || output.ime !== null;
    if (textInput === null) {
      return;
    }
    if (output.ime === null) {
      if (composing) {
        clearComposition();
      }
      if (document.activeElement === textInput) {
        canvas.focus({ preventScroll: true });
      }
      return;
    }

    const bounds = canvas.getBoundingClientRect();
    const logicalWidth = (webGpu?.physicalWidth ?? canvas.width) / surfaceScale();
    const logicalHeight = (webGpu?.physicalHeight ?? canvas.height) / surfaceScale();
    const scaleX = bounds.width / Math.max(1, logicalWidth);
    const scaleY = bounds.height / Math.max(1, logicalHeight);
    const cursor = output.ime.cursorRect;
    const x = bounds.left + ((cursor[0] + cursor[2]) / 2) * scaleX;
    const y = bounds.top + ((cursor[1] + cursor[3]) / 2) * scaleY;
    textInput.style.left = `${String(Math.max(bounds.left, Math.min(bounds.right - 1, x)))}px`;
    textInput.style.top = `${String(Math.max(bounds.top, Math.min(bounds.bottom - 1, y)))}px`;
    if (document.activeElement === canvas) {
      textInput.focus({ preventScroll: true });
    }
  };
  // Relative-pointer games already request capture through the App ABI. On
  // touch hardware the host supplies that input through an FPS overlay, without
  // changing raw touch delivery for ordinary apps or requiring Pointer Lock.
  const createTouchControls = (): PolkaVmTouchControls =>
    installPolkaVmTouchControls(
      canvas.parentElement ?? canvas,
      {
        activate: event => {
          canvas.focus({ preventScroll: true });
          syncFocus();
          resumeAudio();
          requestDeviceMotionPermission();
          if (captureRequested && !touchCaptureActive) {
            touchCaptureActive = true;
            pointerLockChanged();
          }
          if (event.isTrusted && parentOrigin !== null) {
            window.parent.postMessage({ type: 'dotli:polkavm-user-activation' }, parentOrigin);
          }
        },
        key: (key, down) => {
          const code = keyCodes[key];
          if (code === undefined || touchKeys.has(code) === down) {
            return;
          }
          if (down) {
            touchKeys.add(code);
          } else {
            touchKeys.delete(code);
          }
          if (!pressed.has(code)) {
            send(encodedInput({ type: down ? 1 : 2, code }));
          }
        },
        button: (button, down) => {
          if (touchButtons.has(button) === down) {
            return;
          }
          if (down) {
            touchButtons.add(button);
          } else {
            touchButtons.delete(button);
          }
          if (!heldPointerButtons.has(button)) {
            send(encodedInput({ type: down ? 3 : 4, code: button, x: canvas.width / 2, y: canvas.height / 2 }));
          }
        },
        look: (x, y) => {
          send(encodedInput({ type: 6, code: 0, x, y }));
          queuePointerMotion(x, y);
        },
      },
      haloControls ? 'halo' : 'classic',
    );
  const updateTouchControls = (): void => {
    const enabled = !inputPaused && (haloControls || captureRequested) && touchControlsEligible();
    if (enabled) {
      touchControls ??= createTouchControls();
    }
    touchControls?.setPlaying(captureRequested);
    touchControls?.setEnabled(enabled);
    if ((!enabled || !captureRequested) && touchCaptureActive) {
      touchCaptureActive = false;
      pointerLockChanged();
    }
  };
  const reference = haloControls
    ? installHaloControlReference(canvas.parentElement ?? canvas, virtualControls, enabled => {
        virtualControlsChosen = true;
        virtualControls = enabled;
        updateTouchControls();
      })
    : null;
  const coarsePointerChanged = (): void => {
    if (!virtualControlsChosen) {
      virtualControls = coarsePointer.matches;
      reference?.setVirtual(virtualControls);
    }
    updateTouchControls();
  };
  coarsePointer.addEventListener('change', coarsePointerChanged);
  updateTouchControls();
  document.addEventListener('visibilitychange', focusChanged);
  const stopObservingDimensions = observeSurfaceDimensions(metricsElement, sendSurfaceMetrics);
  canvas.addEventListener('focus', focusChanged);
  canvas.addEventListener('blur', focusChanged);
  window.addEventListener('focus', focusChanged);
  window.addEventListener('blur', focusChanged);
  if (textInput !== null) {
    textInput.addEventListener('beforeinput', beforeInput);
    textInput.addEventListener('input', input);
    textInput.addEventListener('compositionstart', compositionStart);
    textInput.addEventListener('compositionupdate', compositionUpdate);
    textInput.addEventListener('compositionend', compositionEnd);
    textInput.addEventListener('focus', focusChanged);
    textInput.addEventListener('blur', focusChanged);
  }
  if (inputFeatureSet.has('wheel')) {
    canvas.addEventListener('wheel', wheel, { passive: false });
  }
  document.addEventListener('pointerlockchange', pointerLockChanged);
  window.addEventListener('keydown', keydown);
  window.addEventListener('keyup', keyup);
  window.addEventListener('paste', paste);
  window.addEventListener('devicemotion', deviceMotion);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointercancel', cancel);
  canvas.addEventListener('lostpointercapture', cancel);
  canvas.addEventListener('contextmenu', contextmenu);
  return {
    applyUiOutput,
    sendSurfaceMetrics,
    setPaused: paused => {
      inputPaused = paused;
      if (paused) {
        // Force a release even if focus's microtask has not run yet.
        reportedFocused = true;
        syncFocus();
        clearPointerMotion();
        releasePointerLock();
      } else {
        // Menu focus may return before the worker's foreground acknowledgement.
        syncFocus();
      }
      updateTouchControls();
    },
    supportsPointerCapture: () => pointerCaptureSupported || touchControlsEligible(),
    setPointerCaptureRequest: capture => {
      captureRequested = capture;
      updateTouchControls();
      pointerCaptureArmed =
        capture && pointerCaptureSupported && document.pointerLockElement !== canvas && !touchCaptureActive;
      canvas.dataset['polkavmPointerCaptureArmed'] = pointerCaptureArmed ? 'true' : 'false';
      if (!capture) {
        releasePointerLock();
      }
    },
    cleanup: () => {
      coarsePointer.removeEventListener('change', coarsePointerChanged);
      reference?.cleanup();
      document.removeEventListener('visibilitychange', focusChanged);
      touchControls?.cleanup();
      touchCaptureActive = false;
      stopObservingDimensions();
      if (document.activeElement === canvas || (textInput !== null && document.activeElement === textInput)) {
        (document.activeElement as HTMLElement).blur();
      }
      pointerCaptureArmed = false;
      canvas.dataset['polkavmPointerCaptureArmed'] = 'false';
      canvas.dataset['polkavmPointerCaptured'] = 'false';
      releasePointerLock();
      clearPointerMotion();
      document.removeEventListener('pointerlockchange', pointerLockChanged);
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('paste', paste);
      window.removeEventListener('devicemotion', deviceMotion);
      canvas.removeEventListener('focus', focusChanged);
      canvas.removeEventListener('blur', focusChanged);
      window.removeEventListener('focus', focusChanged);
      window.removeEventListener('blur', focusChanged);
      if (textInput !== null) {
        textInput.removeEventListener('beforeinput', beforeInput);
        textInput.removeEventListener('input', input);
        textInput.removeEventListener('compositionstart', compositionStart);
        textInput.removeEventListener('compositionupdate', compositionUpdate);
        textInput.removeEventListener('compositionend', compositionEnd);
        textInput.removeEventListener('focus', focusChanged);
        textInput.removeEventListener('blur', focusChanged);
        textInput.remove();
      }
      canvas.removeEventListener('wheel', wheel);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointercancel', cancel);
      canvas.removeEventListener('lostpointercapture', cancel);
      heldPointerButtons.clear();
      activeTouches.clear();
      canvas.removeEventListener('contextmenu', contextmenu);
    },
  };
}

/** Wait for runtime-owned private-cache cleanup before killing the worker. */
export function installWorkerShutdown(
  worker: Pick<Worker, 'postMessage' | 'terminate' | 'addEventListener' | 'removeEventListener'>,
  report: (message: string) => void,
): () => Promise<void> {
  const { promise, resolve } = Promise.withResolvers<undefined>();
  let finished = false;
  let stopping = false;
  let cancelTimer = (): void => undefined;
  const finish = (cleanupFailed: boolean): void => {
    if (finished) {
      return;
    }
    finished = true;
    cancelTimer();
    worker.removeEventListener('message', receive);
    worker.terminate();
    if (cleanupFailed) {
      report('PolkaVM private file-cache cleanup could not be confirmed.');
    }
    resolve(undefined);
  };
  const receive = (event: MessageEvent<unknown>): void => {
    const message = object(event.data);
    if (message?.['type'] === 'terminated') {
      finish(message['cleanupFailed'] === true);
    } else if (stopping && message?.['type'] === 'error' && message['fatal'] === false) {
      report(String(message['message']));
    }
  };
  worker.addEventListener('message', receive);
  return () => {
    if (!finished && !stopping) {
      stopping = true;
      // Match the public session API's bounded shutdown for an unresponsive worker.
      const timer = setTimeout(() => {
        finish(true);
      }, 1_000);
      cancelTimer = () => {
        clearTimeout(timer);
      };
      worker.postMessage({ type: 'stop' });
    }
    return promise;
  };
}

type ApplicationOptions = {
  files: ArchiveFiles;
  cid: string;
  externalManifest: string | null;
  parentOrigin: string;
};

const startupFailure: PolkaVmFailureDetails = {
  backend: 'starting',
  phase: 'startup',
  programSha256: 'unavailable',
  source: 'sandbox',
  startupStage: 'pre-worker',
};

export async function runPolkaVmApplication({
  files,
  cid,
  externalManifest,
  parentOrigin,
}: ApplicationOptions): Promise<void> {
  const descriptor = parseManifest(files, externalManifest);
  if (descriptor === null) {
    throw new Error('package is not a PolkaVM application');
  }
  const program = validateFiles(files, descriptor);
  const reportedErrors = new WeakSet<Error>();
  const reportFailure = (error: unknown, details = startupFailure): void => {
    const runtimeError = error instanceof Error ? error : new Error(String(error));
    if (reportedErrors.has(runtimeError)) {
      return;
    }
    reportedErrors.add(runtimeError);
    const trapPc = /\btrapped at (\d+)\b/.exec(runtimeError.message)?.[1];
    runtimeReport.capture(runtimeError, {
      step: 'polkavm_runtime',
      tags: {
        surface: 'sandbox_polkavm_runtime',
        cid,
        polkavm_backend: details.backend,
        polkavm_failure_source: details.source,
        polkavm_graphics_profile: descriptor.graphicsProfile,
        polkavm_phase: details.phase,
        polkavm_program_sha256: details.programSha256,
        polkavm_runtime_source: POLKAVM_RUNTIME_SOURCE,
        polkavm_startup_stage: details.startupStage,
        ...(trapPc === undefined ? {} : { polkavm_trap_pc: trapPc }),
      },
    });
  };
  let cleanupRecovery = (): void => undefined;
  const launch = async (fileRelaunch?: FileRelaunch, initial = false): Promise<void> => {
    cleanupRecovery();
    cleanupRecovery = () => undefined;
    const recover = (error: unknown): void => {
      reportFailure(error);
      const { surface, canvas, status } = createShell();
      status.textContent = '';
      const menu = installPolkaVmMenu({
        surface,
        canvas,
        controls: descriptor.controls,
        pause: () => undefined,
        hasFileInput: false,
        hasLauncher: fileRelaunch !== undefined,
        grants: () => [],
        error: error instanceof Error ? error.message : 'Application startup failed.',
        retry: () => {
          void launch(fileRelaunch);
        },
        launcher: () => {
          void launch();
        },
      });
      cleanupRecovery = menu.cleanup;
    };
    try {
      await startPolkaVmApplication({
        files,
        programBytes: program,
        cid,
        parentOrigin,
        descriptor,
        fileRelaunch,
        launch,
        recover,
        reportFailure,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        if (initial) {
          throw error;
        }
        return;
      }
      if (initial) {
        reportFailure(error);
        throw error;
      }
      recover(error);
    }
  };
  await launch(undefined, true);
}

type StartOptions = Pick<ApplicationOptions, 'files' | 'cid' | 'parentOrigin'> & {
  programBytes: Uint8Array;
  descriptor: PolkaVmDescriptor;
  fileRelaunch: FileRelaunch | undefined;
  launch: (fileRelaunch?: FileRelaunch) => Promise<void>;
  recover: (error: unknown) => void;
  reportFailure: (error: unknown, details?: PolkaVmFailureDetails) => void;
};

async function loadLaunchAssets({
  files,
  cid,
  descriptor,
  fileRelaunch,
}: Pick<StartOptions, 'files' | 'cid' | 'descriptor' | 'fileRelaunch'>) {
  let saveIdentity = cid;
  const saveIdentityPaths = new Set(descriptor.requiredAssets);
  if (fileRelaunch !== undefined) {
    saveIdentityPaths.add(fileRelaunch.mountPath);
  }
  if (saveIdentityPaths.size > 0) {
    const fingerprints: string[] = [];
    for (const path of [...saveIdentityPaths].sort()) {
      const bytes =
        path === fileRelaunch?.mountPath
          ? fileRelaunch.bytes instanceof Uint8Array
            ? fileRelaunch.bytes
            : new Uint8Array(fileRelaunch.bytes)
          : files[path];
      if (bytes === undefined) {
        throw new Error(`PolkaVM package is missing required content mount ${path}`);
      }
      fingerprints.push(path, await programDigest(bytes));
    }
    saveIdentity = await programDigest(encoder.encode(fingerprints.join('\u0000')));
  }
  const saveKey = `${location.hostname}:${saveIdentity}`;
  const assets = Object.entries(files)
    .filter(([path]) => path !== 'manifest.json' && path !== descriptor.programPath)
    .map(([path, bytes]) => ({ path, bytes: ownedBytes(bytes) }));
  const save = await loadSave(saveKey);
  if (save !== null && !assets.some(asset => asset.path === 'save/cartridge.sav')) {
    assets.push({ path: 'save/cartridge.sav', bytes: ownedBytes(save) });
  }
  return { saveKey, assets };
}

function openRuntimeSurface(descriptor: PolkaVmDescriptor, forceInterpreter: boolean) {
  const motionAvailability = typeof PointerEvent !== 'undefined' || typeof DeviceMotionEvent !== 'undefined' ? 1 : 0;
  if (descriptor.inputFeatures.includes('motion') && motionAvailability === 0) {
    throw new Error('required motion input is unavailable');
  }
  const shell = createShell();
  const { canvas, status } = shell;
  if (forceInterpreter) {
    status.textContent = 'Starting PolkaVM interpreter…';
  }
  const context = descriptor.graphicsProfile === 'framebuffer' ? canvas.getContext('2d', { alpha: false }) : null;
  if (descriptor.graphicsProfile === 'framebuffer' && context === null) {
    throw new Error('2D canvas is unavailable');
  }
  const tri2d = descriptor.graphicsProfile === 'tri2d' ? new Tri2dRenderer(canvas) : null;
  canvas.dataset['polkavmProfile'] = descriptor.graphicsProfile;
  return { ...shell, context, tri2d, motionAvailability };
}

function validAudioChunk(message: Record<string, unknown>): message is Record<string, unknown> & WorkerAudio {
  const { channels, sampleRate, samples } = message;
  return (
    isIntegerInRange(channels, 1, 2) &&
    isIntegerInRange(sampleRate, 8_000, 96_000) &&
    samples instanceof Uint8Array &&
    samples.byteLength > 0 &&
    samples.byteLength <= MAX_AUDIO_BYTES &&
    samples.byteLength % (channels * 2) === 0
  );
}

function isFramebuffer(message: Record<string, unknown>): message is Record<string, unknown> & WorkerFrame {
  const { type, width, height, pixels } = message;
  return (
    type === 'frame' &&
    isIntegerInRange(width, 1, Infinity) &&
    isIntegerInRange(height, 1, Infinity) &&
    pixels instanceof Uint8Array &&
    pixels.byteLength === width * height * 4
  );
}

type CameraRequest = { handle: number; mediaType: string; maxBytes: number };

function parseCameraRequest(message: Record<string, unknown>): CameraRequest | null {
  const { kind, mediaType } = message;
  const handle = Number(message['handle']);
  const maxBytes = Number(message['maxBytes']);
  if (
    kind !== 'camera-ur' ||
    !isIntegerInRange(handle, 1, 0xffffffff) ||
    typeof mediaType !== 'string' ||
    mediaType.length > 64 ||
    !/^[a-z0-9](?:[a-z0-9+._-]*[a-z0-9])?$/.test(mediaType) ||
    !isIntegerInRange(maxBytes, 1, MAX_MEDIATED_INPUT_BYTES)
  ) {
    return null;
  }
  return { handle, mediaType, maxBytes };
}

async function startPolkaVmApplication({
  files,
  programBytes,
  cid,
  parentOrigin,
  descriptor,
  fileRelaunch,
  launch,
  recover,
  reportFailure,
}: StartOptions): Promise<void> {
  const forceInterpreter = new URLSearchParams(location.search).get('polkavmMode') === 'interpreter';

  const started = performance.now();
  const { surface, canvas, status, context, tri2d, motionAvailability } = openRuntimeSurface(
    descriptor,
    forceInterpreter,
  );

  const runtime = await runtimeBytes();
  const program = ownedBytes(programBytes);
  const programSha256 = await programDigest(program);
  const cacheKey = `${POLKAVM_RUNTIME_SOURCE}:${programSha256}`;
  const compiledProgram = forceInterpreter ? undefined : compiledPrograms.get(cacheKey);
  const compiledBytes = !forceInterpreter && compiledProgram === undefined ? await loadTranslation(cacheKey) : null;
  const { saveKey, assets } = await loadLaunchAssets({ files, cid, descriptor, fileRelaunch });

  const {
    promise: startedPromise,
    resolve: resolveStarted,
    reject: rejectStarted,
  } = Promise.withResolvers<undefined>();
  const hostFramePort = await waitForTruapiPort({ scope: window, target: window.parent, parentOrigin });
  // Every application may dial a JAM network, but only after the host grants
  // `RemotePermission::JamPeers { genesis }` for this product. The request
  // travels over the authenticated host port with the sandbox's own request
  // id and its reply never reaches the guest. The grant is execution-local
  // and carries no account, signing, storage or arbitrary-URL authority.
  const jamPeersPermission = new JamPeersPermissionRequester(hostFramePort, {
    onWebTransportUnavailable: () => {
      window.parent.postMessage({ type: 'dotli:jam-peer-transport-unavailable' }, parentOrigin);
    },
  });
  const peerSession = createJamPeerTransportSession({
    authorize: jamPeersPermission.authorize,
  });
  const worker = new Worker(polkaVmRuntimeAssetUrl('polkavm-worker.js'));
  const stopWorker = installWorkerShutdown(worker, message => {
    runtimeReport.log.warn(message);
  });
  const closeHostFramePort = (): void => {
    hostFramePort.onmessage = null;
    hostFramePort.onmessageerror = null;
    hostFramePort.close();
  };
  canvas.dataset['polkavmHostFrameRequests'] = '0';
  canvas.dataset['polkavmHostFrameResponses'] = '0';
  let failRuntime: (error: Error, source?: string) => void = error => {
    status.textContent = error.message;
    rejectStarted(error);
    jamPeersPermission.close();
    peerSession.close();
    void stopWorker();
    closeHostFramePort();
  };
  const failHostFrame = (error: Error): void => {
    failRuntime(error);
  };
  const hostFrameQueue = new HostFrameResponseQueue(worker, failHostFrame);
  hostFramePort.onmessage = (event: MessageEvent<unknown>): void => {
    if (
      !(event.data instanceof Uint8Array) ||
      event.data.byteLength === 0 ||
      event.data.byteLength > MAX_HOST_FRAME_BYTES
    ) {
      failHostFrame(new Error('Host returned an invalid host frame'));
      return;
    }
    try {
      if (jamPeersPermission.claim(event.data)) {
        return;
      }
    } catch (error) {
      failHostFrame(error instanceof Error ? error : new Error(String(error)));
      return;
    }
    canvas.dataset['polkavmHostFrameResponses'] = String(Number(canvas.dataset['polkavmHostFrameResponses']) + 1);
    hostFrameQueue.enqueue(event.data);
  };
  hostFramePort.onmessageerror = () => {
    failHostFrame(new Error('Host port could not decode a host frame'));
  };
  hostFramePort.start();
  let audioContext: AudioContext | null = null;
  let audioCursor = 0;
  const audioSources = new Set<AudioBufferSourceNode>();
  let menuPaused = false;
  let paused = false;
  let backgroundPending = false;
  let backgroundSequence = 0;
  let pendingFrame: WorkerFrame | null = null;
  let pendingUiOutput: UiPlatformOutput | null = null;
  let pendingPointerCapture: boolean | null = null;
  let firstFrame = false;
  let frameWindowStarted = performance.now();
  let frameWindowCount = 0;
  const polkavmMetrics: PolkaVmDebugSnapshot = {
    backend: 'starting',
    cacheHit: false,
    translationMs: 0,
    compilationMs: 0,
    startupMs: 0,
    startupStage: 'worker-created',
    firstFrameMs: 0,
    translatedWasmBytes: 0,
    frames: 0,
    fps: 0,
    updates: 0,
    updateP50Ms: 0,
    updateP95Ms: 0,
    updateMaxMs: 0,
    audioChunks: 0,
    audioSamples: 0,
  };
  Object.assign(window, { __dotliPolkaVmMetrics: polkavmMetrics });

  const updateMetrics = (): void => {
    canvas.dataset['polkavmBackend'] = polkavmMetrics.backend;
    canvas.dataset['polkavmCacheHit'] = String(polkavmMetrics.cacheHit);
    canvas.dataset['polkavmTranslationMs'] = String(polkavmMetrics.translationMs);
    canvas.dataset['polkavmCompilationMs'] = String(polkavmMetrics.compilationMs);
    canvas.dataset['polkavmStartupMs'] = String(polkavmMetrics.startupMs);
    canvas.dataset['polkavmStartupStage'] = polkavmMetrics.startupStage;
    canvas.dataset['polkavmFirstFrameMs'] = String(polkavmMetrics.firstFrameMs);
    canvas.dataset['polkavmFrames'] = String(polkavmMetrics.frames);
    canvas.dataset['polkavmFps'] = String(polkavmMetrics.fps);
    canvas.dataset['polkavmUpdates'] = String(polkavmMetrics.updates);
    canvas.dataset['polkavmUpdateP50Ms'] = String(polkavmMetrics.updateP50Ms);
    canvas.dataset['polkavmUpdateP95Ms'] = String(polkavmMetrics.updateP95Ms);
    canvas.dataset['polkavmUpdateMaxMs'] = String(polkavmMetrics.updateMaxMs);
    canvas.dataset['polkavmAudioChunks'] = String(polkavmMetrics.audioChunks);
    canvas.dataset['polkavmAudioSamples'] = String(polkavmMetrics.audioSamples);
    const message: PolkaVmDebugMessage = {
      type: 'dotli:polkavm-metrics',
      metrics: polkavmMetrics,
    };
    window.parent.postMessage(message, parentOrigin);
  };
  const setStartupStage = (stage: string): void => {
    if (firstFrame) {
      return;
    }
    polkavmMetrics.startupStage = stage;
    status.textContent = `PolkaVM startup: ${stage.replaceAll('-', ' ')}…`;
    updateMetrics();
  };
  let finishFileLoading = (): void => undefined;
  const presentedFrame = (newContent = true): void => {
    polkavmMetrics.frames++;
    canvas.dataset['polkavmFrames'] = String(polkavmMetrics.frames);
    frameWindowCount++;
    const now = performance.now();
    if (now - frameWindowStarted >= 500) {
      polkavmMetrics.fps = (frameWindowCount * 1000) / (now - frameWindowStarted);
      frameWindowStarted = now;
      frameWindowCount = 0;
      updateMetrics();
    }
    if (!firstFrame) {
      firstFrame = true;
      polkavmMetrics.firstFrameMs = now - started;
      polkavmMetrics.startupStage = 'first-frame';
      status.textContent = '';
      window.clearTimeout(timer);
      updateMetrics();
      resolveStarted(undefined);
    }
    if (newContent) {
      finishFileLoading();
    }
  };

  const resumeAudio = (): void => {
    if (paused || backgroundPending || !descriptor.audioEnabled) {
      return;
    }
    audioContext ??= new AudioContext({ sampleRate: 48_000 });
    if (audioContext.state === 'suspended') {
      void audioContext.resume();
    }
  };
  const playAudio = (message: Record<string, unknown>): void => {
    if (paused || backgroundPending || !descriptor.audioEnabled || !validAudioChunk(message)) {
      return;
    }
    polkavmMetrics.audioChunks++;
    polkavmMetrics.audioSamples += message.samples.byteLength / 2;
    canvas.dataset['polkavmAudioChunks'] = String(polkavmMetrics.audioChunks);
    canvas.dataset['polkavmAudioSamples'] = String(polkavmMetrics.audioSamples);
    if (canvas.dataset['polkavmAudioNonzero'] !== 'true' && message.samples.some(byte => byte !== 0)) {
      canvas.dataset['polkavmAudioNonzero'] = 'true';
    }
    resumeAudio();
    if (audioContext?.state !== 'running') {
      audioCursor = 0;
      return;
    }
    const samples = new DataView(message.samples.buffer, message.samples.byteOffset, message.samples.byteLength);
    const frameCount = message.samples.byteLength / (2 * message.channels);
    const start = Math.max(audioCursor, audioContext.currentTime + 0.02);
    if (start + frameCount / message.sampleRate - audioContext.currentTime > 0.25) {
      return;
    }
    const buffer = audioContext.createBuffer(message.channels, frameCount, message.sampleRate);
    for (let channel = 0; channel < message.channels; channel++) {
      const output = buffer.getChannelData(channel);
      for (let index = 0; index < frameCount; index++) {
        output[index] = samples.getInt16((index * message.channels + channel) * 2, true) / 32768;
      }
    }
    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContext.destination);
    audioSources.add(source);
    source.onended = () => {
      audioSources.delete(source);
      source.disconnect();
    };
    source.start(start);
    audioCursor = start + buffer.duration;
  };

  const onStartTimeout = (): void => {
    const label =
      forceInterpreter || polkavmMetrics.backend === 'interpreter' ? 'PolkaVM interpreter' : 'PolkaVM application';
    failRuntime(
      new Error(
        `${label} did not present a frame within ${String(START_TIMEOUT_MS / 1000)}s (last stage: ${polkavmMetrics.startupStage})`,
      ),
    );
  };
  let timer = window.setTimeout(onStartTimeout, START_TIMEOUT_MS);
  let webGpu: WebGpuBridge | null = null;
  let gpuCapabilities: Uint8Array | null = null;
  let lastSubmittedGpuSequence = 0;
  let loadingGpuSequence = 0;
  if (descriptor.graphicsProfile === 'webgpu-raster' || descriptor.graphicsProfile === 'webgpu') {
    if (descriptor.webGpuRequirements === null) {
      throw new Error('WebGPU requirements are missing');
    }
    webGpu = new WebGpuBridge(canvas, descriptor.webGpuRequirements, {
      capabilities: bytes => {
        const capabilities = ownedBytes(bytes);
        worker.postMessage({ type: 'gpu-capabilities', bytes: capabilities }, [capabilities.buffer]);
      },
      event: bytes => {
        worker.postMessage({ type: 'gpu-event', bytes }, [bytes.buffer]);
      },
      presented: sequence => {
        if (!paused && !backgroundPending) {
          presentedFrame(sequence > loadingGpuSequence);
        }
      },
      error: error => {
        failRuntime(error, 'webgpu');
      },
    });
    try {
      gpuCapabilities = await webGpu.capabilities;
    } catch (error) {
      webGpu.dispose();
      failRuntime(error instanceof Error ? error : new Error('WebGPU startup failed'));
      return startedPromise;
    }
  }

  let usesMotion = false;
  let usesPointerCapture = false;
  let activeMediatedInput: CameraRequest | undefined;
  let relayedMotionSequence = 0;
  let workerReady = false;
  let safeAreaInsets: PolkaVmViewInsets = {
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  };
  let keyboardInsets: PolkaVmViewInsets = {
    left: 0,
    top: 0,
    right: 0,
    bottom: 0,
  };
  const updateViewInsetsSurface = (): void => {
    const dpr = window.devicePixelRatio || 1;
    for (const edge of ['left', 'top', 'right', 'bottom'] as const) {
      surface.style.setProperty(`--dotli-polkavm-safe-${edge}`, `${String(safeAreaInsets[edge] / dpr)}px`);
    }
    canvas.dataset['polkavmSafeAreaInsets'] = [
      safeAreaInsets.left,
      safeAreaInsets.top,
      safeAreaInsets.right,
      safeAreaInsets.bottom,
    ].join(',');
    canvas.dataset['polkavmKeyboardInsets'] = [
      keyboardInsets.left,
      keyboardInsets.top,
      keyboardInsets.right,
      keyboardInsets.bottom,
    ].join(',');
  };
  updateViewInsetsSurface();
  const postViewInsets = (eventType: number, insets: PolkaVmViewInsets): void => {
    worker.postMessage({
      type: 'view-insets',
      eventType,
      left: insets.left,
      top: insets.top,
      right: insets.right,
      bottom: insets.bottom,
    });
  };
  const onParentViewInsets = (event: MessageEvent<unknown>): void => {
    if (event.source !== window.parent || event.origin !== parentOrigin) {
      return;
    }
    const validated = validatedPolkaVmViewInsets(event.data);
    if (validated === null) {
      return;
    }
    safeAreaInsets = validated.safeArea;
    keyboardInsets = validated.keyboard;
    // Recompute CSS pixels even when only DPR changed, not the physical insets.
    updateViewInsetsSurface();
    if (workerReady) {
      postViewInsets(INPUT_SAFE_AREA_INSETS, safeAreaInsets);
      postViewInsets(INPUT_KEYBOARD_INSETS, keyboardInsets);
    }
  };
  const sendMotion = (bytes: Uint8Array): void => {
    if (paused || backgroundPending) {
      return;
    }
    const flags = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint16(6, true);
    canvas.dataset['polkavmMotionSamples'] = String(Number(canvas.dataset['polkavmMotionSamples'] ?? 0) + 1);
    canvas.dataset['polkavmMotionSource'] = (flags & MOTION_FLAG_POINTER_EMULATED) !== 0 ? 'pointer' : 'device';
    worker.postMessage({ type: 'motion', bytes }, [bytes.buffer]);
  };
  const receiveMediatedInput = (message: Record<string, unknown>): void => {
    const active = activeMediatedInput;
    const status = Number(message['status']);
    if (
      active === undefined ||
      message['handle'] !== active.handle ||
      !Number.isInteger(status) ||
      status < 3 ||
      status > 6
    ) {
      return;
    }
    const resultBytes = message['bytes'];
    if (status === 3) {
      if (
        !(resultBytes instanceof Uint8Array) ||
        resultBytes.byteLength === 0 ||
        resultBytes.byteLength > active.maxBytes ||
        resultBytes.byteLength > MAX_MEDIATED_INPUT_BYTES
      ) {
        return;
      }
      activeMediatedInput = undefined;
      const bytes = ownedBytes(resultBytes);
      worker.postMessage({ type: 'mediated-input-result', handle: active.handle, status, bytes }, [bytes.buffer]);
    } else if (resultBytes === undefined) {
      activeMediatedInput = undefined;
      worker.postMessage({ type: 'mediated-input-result', handle: active.handle, status });
    }
  };
  const relayMotionSample = (message: Record<string, unknown>): void => {
    const { x: accelerationX, y: accelerationY, z: accelerationZ } = object(message['acceleration']) ?? emptyFields;
    const {
      alpha: rotationAlpha,
      beta: rotationBeta,
      gamma: rotationGamma,
    } = object(message['rotation']) ?? emptyFields;
    const hasAcceleration =
      isFiniteNumber(accelerationX) && isFiniteNumber(accelerationY) && isFiniteNumber(accelerationZ);
    const hasRotation = isFiniteNumber(rotationAlpha) && isFiniteNumber(rotationBeta) && isFiniteNumber(rotationGamma);
    if (!hasAcceleration && !hasRotation) {
      return;
    }
    relayedMotionSequence = advanceMotionSequence(relayedMotionSequence);
    sendMotion(
      encodedMotionSample({
        flags: (hasAcceleration ? MOTION_FLAG_ACCELERATION : 0) | (hasRotation ? MOTION_FLAG_ROTATION : 0),
        sequence: relayedMotionSequence,
        timestampMs: isFiniteNumber(message['timestampMs']) ? message['timestampMs'] : performance.now(),
        accelerationX: finiteOrZero(accelerationX),
        accelerationY: finiteOrZero(accelerationY),
        accelerationZ: finiteOrZero(accelerationZ),
        rotationAlpha: finiteOrZero(rotationAlpha),
        rotationBeta: finiteOrZero(rotationBeta),
        rotationGamma: finiteOrZero(rotationGamma),
      }),
    );
  };
  const onParentMotion = (event: MessageEvent<unknown>): void => {
    if (event.source !== window.parent || event.origin !== parentOrigin) {
      return;
    }
    const message = object(event.data);
    switch (message?.['type']) {
      case 'dotli:polkavm-mediated-input-result':
        receiveMediatedInput(message);
        break;
      case 'dotli:polkavm-motion-status': {
        const availability = message['availability'];
        if (Number.isInteger(availability) && Number(availability) >= 0 && Number(availability) <= 2) {
          worker.postMessage({ type: 'motion-status', availability: Number(availability) });
        }
        break;
      }
      case 'dotli:polkavm-motion-sample':
        relayMotionSample(message);
        break;
    }
  };
  window.addEventListener('message', onParentMotion);
  window.addEventListener('message', onParentViewInsets);
  window.parent.postMessage({ type: POLKAVM_VIEW_INSETS_REQUEST }, parentOrigin);
  const {
    applyUiOutput,
    cleanup: cleanupInput,
    sendSurfaceMetrics,
    setPointerCaptureRequest,
    supportsPointerCapture,
    setPaused: setInputPaused,
  } = installInput({
    canvas,
    webGpu,
    graphicsProfile: descriptor.graphicsProfile,
    inputFeatures: descriptor.inputFeatures,
    send: bytes => {
      if (paused || backgroundPending) {
        return;
      }
      worker.postMessage({ type: 'input', bytes }, [bytes.buffer]);
    },
    sendMotion,
    sendMotionStatus: availability => {
      worker.postMessage({ type: 'motion-status', availability });
    },
    sendPointerCaptureState: active => {
      worker.postMessage({ type: 'pointer-capture-state', active });
    },
    pointerCaptureRequested: () => usesPointerCapture,
    motionRequested: () => usesMotion,
    parentOrigin,
    resumeAudio,
  });
  let cleanupFileInputControls = (): void => undefined;
  let stopped = false;
  function onTri2dContextLost(event: Event): void {
    event.preventDefault();
    recoverTri2d(new Error('Tri2D WebGL context was lost'));
  }
  const stop = (): void => {
    if (stopped) {
      return;
    }
    stopped = true;
    pendingFrame = null;
    pendingUiOutput = null;
    pendingPointerCapture = null;
    cleanupFileInputControls();
    menu.cleanup();
    document.removeEventListener('visibilitychange', visibilityChanged);
    window.removeEventListener('pagehide', onPageHide);
    window.clearTimeout(timer);
    if (activeMediatedInput !== undefined) {
      window.parent.postMessage(
        {
          type: 'dotli:polkavm-mediated-input-cancel',
          handle: activeMediatedInput.handle,
        },
        parentOrigin,
      );
      activeMediatedInput = undefined;
    }
    cleanupInput();
    window.removeEventListener('message', onParentMotion);
    window.removeEventListener('message', onParentViewInsets);
    canvas.removeEventListener('webglcontextlost', onTri2dContextLost);
    tri2d?.dispose();
    void stopWorker();
    webGpu?.dispose();
    void audioContext?.close();
    jamPeersPermission.close();
    peerSession.close();
    closeHostFramePort();
    hostFrameQueue.close();
  };
  failRuntime = (error: Error, source = 'host-runtime'): void => {
    if (stopped) {
      return;
    }
    reportFailure(error, {
      backend: polkavmMetrics.backend,
      phase: firstFrame ? 'running' : 'startup',
      programSha256,
      source,
      startupStage: polkavmMetrics.startupStage,
    });
    status.textContent = error.message;
    stop();
    rejectStarted(error);
    if (firstFrame) {
      void stopWorker().then(() => {
        recover(error);
      });
    }
  };
  const recoverTri2d = (error: Error): void => {
    if (stopped) {
      return;
    }
    reportFailure(error, {
      backend: polkavmMetrics.backend,
      phase: firstFrame ? 'running' : 'startup',
      programSha256,
      source: 'tri2d-recovery',
      startupStage: polkavmMetrics.startupStage,
    });
    status.textContent = `${error.message}; restoring app…`;
    stop();
    rejectStarted(error);
    void stopWorker().then(() => {
      window.parent.postMessage({ type: 'dotli:sandbox-recover' }, parentOrigin);
    });
  };
  if (tri2d !== null) {
    canvas.addEventListener('webglcontextlost', onTri2dContextLost);
  }
  function onPageHide(): void {
    stop();
    rejectStarted(new DOMException('The sandbox frame went away.', 'AbortError'));
  }
  window.addEventListener('pagehide', onPageHide, { once: true });
  // pagehide stops the runtime, so a back-forward cache restore must recreate
  // it. Ordinary tab/app switches only change visibility and must preserve
  // the live guest and its session-only state.
  installPageCacheRestoreReload();
  const suspendPlayback = (): void => {
    window.clearTimeout(timer);
    for (const source of audioSources) {
      source.stop();
      source.disconnect();
    }
    audioSources.clear();
    audioCursor = 0;
    if (audioContext?.state === 'running') {
      void audioContext.suspend();
    }
  };
  const syncPause = (): void => {
    const next = menuPaused || document.visibilityState === 'hidden';
    if (next === paused || stopped) {
      return;
    }
    // Backgrounding keeps host responses flowing; it is not a hard guest pause.
    // Release controls before closing the input gate.
    if (next) {
      setInputPaused(true);
    }
    paused = next;
    canvas.dataset['polkavmPaused'] = String(paused);
    // Old audio may already be in flight; only a resume ack reopens playback.
    backgroundPending = true;
    if (paused) {
      tri2d?.setBackgrounded(true);
      webGpu?.setBackgrounded(true);
    }
    worker.postMessage({
      type: 'background',
      backgrounded: paused,
      seq: ++backgroundSequence,
    });
    if (paused) {
      suspendPlayback();
    } else if (!firstFrame) {
      timer = window.setTimeout(onStartTimeout, START_TIMEOUT_MS);
    }
  };
  const visibilityChanged = (): void => {
    syncPause();
  };
  const relaunch = (file?: FileRelaunch): void => {
    resolveStarted(undefined);
    stop();
    void stopWorker().then(() => launch(file));
  };
  const menu = installPolkaVmMenu({
    surface,
    canvas,
    controls: descriptor.controls,
    pause: value => {
      menuPaused = value;
      syncPause();
    },
    hasFileInput: false,
    hasLauncher: fileRelaunch !== undefined,
    grants: () => jamPeersGrantText(jamPeersPermission.granted()),
    retry: () => {
      relaunch(fileRelaunch);
    },
    launcher: () => {
      relaunch();
    },
  });
  finishFileLoading = () => {
    menu.setLoadingFile(null);
  };
  const fileControls = installFileInputControls({
    surface,
    product: { id: location.hostname, entrypoint: descriptor.programPath, registrations: [] },
    send: message => {
      worker.postMessage(message);
    },
    menu,
  });
  cleanupFileInputControls = fileControls.cleanup;
  document.addEventListener('visibilitychange', visibilityChanged);

  const receiveFileDelivery = (message: Record<string, unknown>): void => {
    if (message['outcome'] === 'relaunch') {
      // The runtime authorizes the mount. Retain the bytes for Retry.
      const file = object(message['relaunch']);
      if (file === null) {
        failRuntime(new Error('PolkaVM returned an invalid file relaunch'));
        return;
      }
      const { bytes, id, mimeType, mountPath, name } = file;
      if (
        !(bytes instanceof Uint8Array) ||
        typeof id !== 'string' ||
        typeof mimeType !== 'string' ||
        typeof mountPath !== 'string' ||
        typeof name !== 'string'
      ) {
        failRuntime(new Error('PolkaVM returned an invalid file relaunch'));
        return;
      }
      relaunch({ bytes, id, mimeType, mountPath, name });
    } else if (message['outcome'] === 'ready') {
      // A retained GPU surface submitted before selection cannot finish file loading.
      loadingGpuSequence = lastSubmittedGpuSequence;
      menu.loadingReady();
    } else {
      menu.setLoadingFile(null);
      menu.status.textContent = 'The app could not accept this file. Choose another file or resume.';
    }
  };

  const settleBackgroundState = (message: Record<string, unknown>): void => {
    if (message['seq'] !== backgroundSequence || message['backgrounded'] !== paused) {
      return;
    }
    backgroundPending = false;
    if (paused) {
      return;
    }
    try {
      if (tri2d?.setBackgrounded(false) === true) {
        presentedFrame(false);
      }
    } catch (error) {
      recoverTri2d(error instanceof Error ? error : new Error('Tri2D resume failed', { cause: error }));
      return;
    }
    webGpu?.setBackgrounded(false);
    setInputPaused(false);
    // Resize events can arrive while the foreground acknowledgement is pending.
    sendSurfaceMetrics();
    if (pendingPointerCapture !== null) {
      setPointerCaptureRequest(pendingPointerCapture);
      pendingPointerCapture = null;
    }
    if (pendingFrame !== null) {
      const frame = pendingFrame;
      pendingFrame = null;
      handleWorkerMessage(frame);
    }
    if (pendingUiOutput !== null) {
      const output = pendingUiOutput;
      pendingUiOutput = null;
      handleWorkerMessage({ type: 'ui-output', output });
    }
    resumeAudio();
  };

  const receiveTranslation = (message: Record<string, unknown>): void => {
    setStartupStage('translated');
    if (message['cacheKey'] === cacheKey && message['bytes'] instanceof Uint8Array) {
      void storeTranslation(cacheKey, message['bytes']).catch((error: unknown) => {
        runtimeReport.log.warn('PolkaVM translation cache write failed', error);
      });
    }
  };

  const receiveCompiledProgram = (message: Record<string, unknown>): void => {
    setStartupStage('compiled');
    const program = object(message['program']);
    if (
      message['cacheKey'] !== cacheKey ||
      !(program?.['module'] instanceof WebAssembly.Module) ||
      !isUnknownArray(program['parts']) ||
      !program['parts'].every(part => part instanceof WebAssembly.Module)
    ) {
      return;
    }
    compiledPrograms.delete(cacheKey);
    compiledPrograms.set(cacheKey, { module: program['module'], parts: program['parts'] });
    if (compiledPrograms.size > 8) {
      const oldest = compiledPrograms.keys().next().value;
      if (oldest !== undefined) {
        compiledPrograms.delete(oldest);
      }
    }
  };

  const readyStatus = (): string => {
    if (polkavmMetrics.backend === 'compiler') {
      return 'PolkaVM→Wasm JIT ready';
    }
    if (forceInterpreter) {
      return 'PolkaVM interpreter ready (forced)';
    }
    const { compilerFallbackReason: reason, compilerFallbackStage: stage } = polkavmMetrics;
    if (reason === undefined) {
      return 'PolkaVM interpreter ready';
    }
    return `PolkaVM interpreter ready (${stage === undefined ? '' : `${stage}: `}${reason})`;
  };

  const workerBecameReady = (message: Record<string, unknown>): void => {
    const { backend, compilerFallbackReason, compilerFallbackStage } = message;
    if (backend !== 'compiler' && backend !== 'interpreter') {
      failRuntime(new Error('PolkaVM worker reported an invalid backend'));
      return;
    }
    polkavmMetrics.backend = backend;
    delete polkavmMetrics.compilerFallbackReason;
    delete polkavmMetrics.compilerFallbackStage;
    if (backend === 'interpreter' && !forceInterpreter) {
      if (typeof compilerFallbackReason === 'string') {
        polkavmMetrics.compilerFallbackReason = compilerFallbackReason;
      }
      if (typeof compilerFallbackStage === 'string') {
        polkavmMetrics.compilerFallbackStage = compilerFallbackStage;
      }
    }
    polkavmMetrics.cacheHit = message['cacheHit'] === true;
    polkavmMetrics.translationMs = finiteOrZero(message['translationMs']);
    polkavmMetrics.compilationMs = finiteOrZero(message['compilationMs']);
    polkavmMetrics.startupMs = finiteOrZero(message['startupMs']);
    polkavmMetrics.translatedWasmBytes = finiteOrZero(message['translatedWasmBytes']);
    polkavmMetrics.startupStage = 'ready';
    status.textContent = readyStatus();
    canvas.dataset['polkavmReady'] = 'true';
    updateMetrics();
    workerReady = true;
    fileControls.ready();
    postViewInsets(INPUT_SAFE_AREA_INSETS, safeAreaInsets);
    postViewInsets(INPUT_KEYBOARD_INSETS, keyboardInsets);
    usesMotion = message['usesMotion'] === true;
    usesPointerCapture = message['usesPointerCapture'] === true;
    if (usesPointerCapture) {
      worker.postMessage({ type: 'pointer-capture-support', supported: supportsPointerCapture() });
    }
    if (usesMotion) {
      window.parent.postMessage({ type: 'dotli:polkavm-motion-request' }, parentOrigin);
    }
    sendSurfaceMetrics();
    hostFrameQueue.start();
  };

  const receivePointerCapture = (capture: unknown): void => {
    if (!usesPointerCapture || typeof capture !== 'boolean') {
      failRuntime(new Error('PolkaVM guest emitted an invalid pointer capture request'));
      return;
    }
    if (paused || backgroundPending) {
      pendingPointerCapture = capture;
      if (!capture) {
        setPointerCaptureRequest(false);
      }
      return;
    }
    setPointerCaptureRequest(capture);
  };

  const requestCamera = (message: Record<string, unknown>): void => {
    const request = parseCameraRequest(message);
    if (request === null || activeMediatedInput !== undefined || !descriptor.inputFeatures.includes('camera-ur')) {
      rejectStarted(new Error('PolkaVM guest emitted an invalid mediated input request'));
      return;
    }
    if (paused || backgroundPending) {
      // Interactive requests cannot open a camera while the app is inactive.
      worker.postMessage({ type: 'mediated-input-result', handle: request.handle, status: 4 });
      return;
    }
    activeMediatedInput = request;
    window.parent.postMessage(
      { type: 'dotli:polkavm-mediated-input-request', kind: 'camera-ur', ...request },
      parentOrigin,
    );
  };

  const cancelMediatedInput = (handle: number): void => {
    if (activeMediatedInput?.handle !== handle) {
      // Only the active camera handle belongs to the parent.
      fileControls.cancel(handle);
      return;
    }
    activeMediatedInput = undefined;
    window.parent.postMessage({ type: 'dotli:polkavm-mediated-input-cancel', handle }, parentOrigin);
  };

  const route: HostFrameRoute = {
    hostFramePort,
    peerSession,
    onPeerResponse(response) {
      if (stopped || response.byteLength === 0) {
        return;
      }
      canvas.dataset['polkavmHostFrameResponses'] = String(Number(canvas.dataset['polkavmHostFrameResponses']) + 1);
      hostFrameQueue.enqueue(response);
    },
    onPeerError: failRuntime,
  };
  const relayHostFrame = (bytes: unknown): void => {
    if (
      !(bytes instanceof Uint8Array) ||
      bytes.byteLength === 0 ||
      bytes.byteLength > JAM_PEER_TRANSPORT_MAX_FRAME_BYTES
    ) {
      failRuntime(new Error('PolkaVM guest emitted an invalid host frame'));
      return;
    }
    const request = ownedBytes(bytes);
    canvas.dataset['polkavmHostFrameRequests'] = String(Number(canvas.dataset['polkavmHostFrameRequests']) + 1);
    if (!dispatchHostFrame(request, route)) {
      failRuntime(new Error('PolkaVM guest emitted an invalid host frame'));
    }
  };

  const paintFramebuffer = (message: Record<string, unknown>): void => {
    if (context === null || !isFramebuffer(message)) {
      failRuntime(new Error('PolkaVM guest emitted an invalid framebuffer'));
      return;
    }
    const { width, height, pixels } = message;
    const pixelBuffer = pixels.buffer;
    if (!(pixelBuffer instanceof ArrayBuffer)) {
      failRuntime(new Error('PolkaVM guest emitted a shared framebuffer'));
      return;
    }
    if (paused || backgroundPending) {
      pendingFrame = message;
      return;
    }
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      canvas.style.setProperty('--dotli-polkavm-frame-aspect', String(width / height));
      canvas.style.setProperty('--dotli-polkavm-frame-inverse-aspect', String(height / width));
    }
    const pixelView = new Uint8ClampedArray(pixelBuffer, pixels.byteOffset, pixels.byteLength);
    context.putImageData(new ImageData(pixelView, width, height), 0, 0);
    presentedFrame();
  };

  const paintTri2d = (bytes: unknown): void => {
    if (tri2d === null || !(bytes instanceof Uint8Array)) {
      failRuntime(new Error('PolkaVM guest emitted an invalid Tri2D frame'));
      return;
    }
    try {
      const metadata = tri2d.render(bytes);
      canvas.dataset['polkavmTri2dDraws'] = String(metadata.drawCount);
      canvas.dataset['polkavmTri2dVertices'] = String(metadata.vertexCount);
      canvas.dataset['polkavmTri2dIndices'] = String(metadata.indexCount);
      if (!paused && !backgroundPending) {
        presentedFrame();
      }
    } catch (error) {
      const runtimeError =
        error instanceof Error ? error : new Error('PolkaVM Tri2D rendering failed', { cause: error });
      if (tri2d.isContextLost()) {
        recoverTri2d(runtimeError);
      } else {
        failRuntime(runtimeError);
      }
    }
  };

  const receiveUiOutput = (value: unknown): void => {
    const output = validatedUiPlatformOutput(value);
    if (output === null) {
      failRuntime(new Error('PolkaVM guest emitted an invalid UI platform output'));
      return;
    }
    if (paused || backgroundPending) {
      // Cursor and IME state can replay. Clipboard and navigation actions cannot.
      output.commands = [];
      pendingUiOutput = output;
      return;
    }
    applyUiOutput(output);
    canvas.dataset['polkavmCursor'] = output.cursorIcon;
    canvas.dataset['polkavmIme'] = String(output.ime !== null);
    canvas.dataset['polkavmUiCommands'] = String(
      Number(canvas.dataset['polkavmUiCommands'] ?? 0) + output.commands.length,
    );
    canvas.dataset['polkavmUiLastCommands'] = output.commands.map(command => command.type).join(',');
    const command = output.commands.at(0);
    if (command !== undefined) {
      const counter = command.type === 'open-url' ? 'polkavmNavigationRequests' : 'polkavmClipboardRequests';
      canvas.dataset[counter] = String(Number(canvas.dataset[counter] ?? 0) + 1);
    }
    postFirstUiPlatformCommand(output, window.parent, parentOrigin);
  };

  const submitGpuBatch = (bytes: unknown): void => {
    if (
      webGpu === null ||
      !(bytes instanceof Uint8Array) ||
      !(bytes.buffer instanceof ArrayBuffer) ||
      bytes.byteLength < 24 ||
      bytes.byteLength > 4 * 1024 * 1024
    ) {
      failRuntime(new Error('PolkaVM guest emitted an invalid WebGPU batch'));
      return;
    }
    lastSubmittedGpuSequence = Number(
      new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getBigUint64(16, true),
    );
    webGpu.submit(bytes);
  };

  const receiveWorkerMetrics = (message: Record<string, unknown>): void => {
    polkavmMetrics.updates = finiteOrZero(message['updates']);
    polkavmMetrics.updateP50Ms = finiteOrZero(message['updateP50Ms']);
    polkavmMetrics.updateP95Ms = finiteOrZero(message['updateP95Ms']);
    polkavmMetrics.updateMaxMs = finiteOrZero(message['updateMaxMs']);
    updateMetrics();
  };

  const receiveWorkerError = (message: Record<string, unknown>): void => {
    const text = typeof message['message'] === 'string' ? message['message'] : 'PolkaVM runtime failed';
    if (message['fatal'] === false) {
      runtimeReport.log.debug(text);
      menu.status.textContent = text;
    } else {
      failRuntime(new Error(text), 'worker-message');
    }
  };

  const handleWorkerMessage = (data: unknown): void => {
    if (stopped) {
      return;
    }
    const message = object(data);
    if (message === null || hostFrameQueue.handleMessage(message)) {
      return;
    }
    switch (message['type']) {
      case 'file-registrations':
        try {
          // The public router validates the complete registration snapshot.
          fileControls.update(message['registrations'] as FileInputRegistration[]);
        } catch (error) {
          failRuntime(error instanceof Error ? error : new Error('Invalid file registrations', { cause: error }));
        }
        break;
      case 'file-input-request':
        fileControls.request(Number(message['handle']));
        break;
      case 'file-input-delivery':
        receiveFileDelivery(message);
        break;
      case 'terminated':
        resolveStarted(undefined);
        stop();
        break;
      case 'background-state':
        settleBackgroundState(message);
        break;
      case 'startup': {
        const stage = message['stage'];
        if (typeof stage === 'string' && stage !== '') {
          setStartupStage(stage);
        }
        break;
      }
      case 'translated':
        receiveTranslation(message);
        break;
      case 'compiled':
        receiveCompiledProgram(message);
        break;
      case 'ready':
        workerBecameReady(message);
        break;
      case 'pointer-capture':
        receivePointerCapture(message['capture']);
        break;
      case 'mediated-input-request':
        requestCamera(message);
        break;
      case 'mediated-input-cancel':
        cancelMediatedInput(Number(message['handle']));
        break;
      case 'host-frame-request':
        relayHostFrame(message['bytes']);
        break;
      case 'frame':
        paintFramebuffer(message);
        break;
      case 'tri2d':
        paintTri2d(message['bytes']);
        break;
      case 'ui-output':
        receiveUiOutput(message['output']);
        break;
      case 'gpu-batch':
        submitGpuBatch(message['bytes']);
        break;
      case 'audio':
        playAudio(message);
        break;
      case 'save': {
        const bytes = message['bytes'];
        if (bytes instanceof Uint8Array) {
          void storeSave(saveKey, bytes).catch((error: unknown) => {
            runtimeReport.log.warn('PolkaVM save write failed', error);
          });
        }
        break;
      }
      case 'metrics':
        receiveWorkerMetrics(message);
        break;
      case 'log':
        runtimeReport.log.debug('[PolkaVM]', message['message']);
        break;
      case 'error':
        receiveWorkerError(message);
        break;
    }
  };
  worker.onmessage = (event: MessageEvent<unknown>): void => {
    handleWorkerMessage(event.data);
  };
  worker.onerror = (event: ErrorEvent): void => {
    failRuntime(
      new Error(event.message ? `PolkaVM worker failed: ${event.message}` : 'PolkaVM worker failed'),
      'worker-error-event',
    );
  };

  const startWorker = (): void => {
    const runtimeCopy = runtime.slice(0);
    const compiledBytesBuffer = compiledBytes?.buffer;
    const gpuCapabilitiesBuffer = gpuCapabilities?.buffer;
    const transfers: Transferable[] = [runtimeCopy, program.buffer];
    if (compiledBytesBuffer !== undefined) {
      transfers.push(compiledBytesBuffer);
    }
    for (const asset of assets) {
      transfers.push(asset.bytes.buffer);
    }
    if (gpuCapabilitiesBuffer !== undefined) {
      transfers.push(gpuCapabilitiesBuffer);
    }
    worker.postMessage(
      {
        type: 'start',
        runtime: runtimeCopy,
        program,
        assets,
        audioEnabled: descriptor.audioEnabled,
        cacheKey,
        compiledProgram,
        compiledBytes: compiledBytesBuffer,
        graphicsProfile: descriptor.graphicsProfile,
        gpuCapabilities: gpuCapabilitiesBuffer,
        mediatedInputKinds: descriptor.inputFeatures.filter(feature => feature === 'camera-ur'),
        fileInput: { inline: true, relaunch: true, stream: true, entrypoint: descriptor.programPath },
        fileCache: true,
        fileRelaunch,
        motionAvailability,
        forceInterpreter,
      },
      transfers,
    );
  };

  startWorker();

  syncPause();
  await startedPromise.then(
    () => {
      if (!stopped && !menuPaused && !paused) {
        canvas.focus({ preventScroll: true });
      }
    },
    async (error: unknown) => {
      stop();
      await stopWorker();
      throw error;
    },
  );
}
