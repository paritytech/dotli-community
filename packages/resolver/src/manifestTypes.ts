// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Manifests from dotNS text records: the root on `<id>.<tld>`, one executable per kind on `<kind>.<id>.<tld>`.
// CIDs live in each name's contenthash, not the JSON.

/** Formats v1 defines. Any other value only loses the icon. */
export type IconFormat = 'jpeg' | 'png';

export type AppVersion = readonly [number, number, number] | readonly [number, number, number, string];

export type Icon = {
  cid: string;
  format: IconFormat | (string & {});
};

export type RootManifest = {
  $v: 1;
  displayName: string;
  description: string;
  icon: Icon;
  /** Keyed by product id, listing what that product may do to this one. Unknown grants are kept. */
  trustedProducts?: Record<string, readonly string[]> | undefined;
};

type CommonExecutableFields = {
  $v: 1;
  appVersion: AppVersion;
};

type AppManifestV1 = { kind: 'app' } & CommonExecutableFields;

type AppManifestV2 = {
  $v: 2;
  kind: 'app';
  appVersion: AppVersion;
} & (
  | { runtime: { kind: 'web'; entrypoint: string } }
  | {
      runtime: {
        kind: 'polkavm';
        abiVersion: 1;
        entrypoint: string;
        fallback?: { kind: 'web'; entrypoint: string } | undefined;
      };
      capabilities: {
        graphics: {
          abiVersion: 1;
          profile: 'framebuffer' | 'tri2d' | 'webgpu-raster' | 'webgpu';
          requiredFeatures: readonly string[];
          requiredLimits?: Readonly<Record<string, number>> | undefined;
        };
        deviceInput?:
          | {
              abiVersion: 1;
              controls?: readonly string[] | undefined;
              requiredFeatures: readonly (
                'pointer' | 'keyboard' | 'touch' | 'wheel' | 'text' | 'ime' | 'focus' | 'motion' | 'camera-ur'
              )[];
            }
          | undefined;
        audio?: { abiVersion: 1; requiredFeatures: readonly string[] } | undefined;
        fileInput?: FileInputRequirement | undefined;
      };
    }
);

export type AppManifest = AppManifestV1 | AppManifestV2;

export type FileInputRequirement = {
  abiVersion: 1;
  handlers: readonly {
    id: string;
    label: string;
    extensions?: readonly string[] | undefined;
    mediaTypes?: readonly string[] | undefined;
    maxBytes: number;
    mountPath: string;
  }[];
};

export type WidgetDimensions = {
  height: readonly number[];
  width?: number | undefined;
};

export type WidgetManifest = {
  kind: 'widget';
  description?: string | undefined;
  dimensions: WidgetDimensions;
} & CommonExecutableFields;

/** An omitted key means `false`. All off is a background-only worker. */
export type WorkerIncludes = {
  chat?: boolean | undefined;
  pocket?: boolean | undefined;
  input?: boolean | undefined;
};

export type WorkerManifest = {
  kind: 'worker';
  entrypoint: string;
  includes: WorkerIncludes;
} & CommonExecutableFields;

export type ExecutableManifest = AppManifest | WidgetManifest | WorkerManifest;
export type ExecutableKind = ExecutableManifest['kind'];

export type ValidationOk<T> = {
  ok: true;
  value: T;
};
export type ValidationErr = {
  ok: false;
  errors: string[];
  /** Set for an unsupported schema version, in which case the fields go unchecked. */
  unsupportedVersion?: unknown;
};
export type ValidationResult<T> = ValidationOk<T> | ValidationErr;

/**
 * `raw` lets a caller keep the text and revalidate it later. `unsupported` means the network has no text
 * records, `unsupported-version` an unrecognized `$v`, with `version` as JSON.
 */
export type ManifestResult<T> =
  | { kind: 'ok'; value: T; raw: string }
  | { kind: 'empty' }
  | { kind: 'unsupported'; reason: string }
  | { kind: 'unsupported-version'; version: string; raw: string }
  | { kind: 'invalid'; errors: string[]; raw: string };

export type ManifestRecordResult<T> = Exclude<ManifestResult<T>, { kind: 'unsupported' }>;
