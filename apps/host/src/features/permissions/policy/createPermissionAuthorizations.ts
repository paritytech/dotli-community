// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The Rust core owns and persists permission authorization. This side routes each product's reads and writes to the
// newest open connection of that product, and maps its device permissions to the iframe `allow` attribute.

import { bytesToHex, hexToBytes } from '@parity/truapi/scale';
import type { ProductId } from '@parity/truapi';
import type {
  PermissionAuthorizationRequest,
  PermissionAuthorizationStatus,
  TrUApiProductProvider,
} from '@parity/truapi-host';
import {
  getAuthorizationRequest,
  getFrameDirective,
  isBrowserConsented,
  isFrameDirectiveOn,
  PERMISSION_NAMES,
  type EnforceablePermissionName,
  type PermissionStatus,
} from './permissionPolicy.js';

type PermissionAuthorizationProvider = Pick<
  TrUApiProductProvider,
  'getPermissionAuthorizationStatuses' | 'setPermissionAuthorizationStatus' | 'trustedRemotePermissions'
> & { productId?: ProductId };

/** Where a product's permissions are read and written: the core, through an open connection of that product. */
export type PermissionAuthorizations = ReturnType<typeof createPermissionAuthorizations>;

/** Scope stays tied to the connection and active root account used for the read. */
export type AutomaticUploadSetting = {
  status: PermissionAuthorizationStatus;
  set: (status: PermissionAuthorizationStatus) => Promise<void>;
};

type SetStatusParams = {
  label: string;
  permission: EnforceablePermissionName;
  status: PermissionStatus;
};

/**
 * Builds a registry with no connection registered. Its reads and writes reject when the core connection's call
 * rejects.
 */
export function createPermissionAuthorizations() {
  const providers = new Map<string, PermissionAuthorizationProvider[]>();

  function getProvider(label: string): PermissionAuthorizationProvider | null {
    return providers.get(label)?.at(-1) ?? null;
  }

  function register(label: string, provider: PermissionAuthorizationProvider): () => void {
    const registered = providers.get(label) ?? [];
    registered.push(provider);
    providers.set(label, registered);
    return unregister;

    function unregister(): void {
      const current = providers.get(label);
      if (current === undefined) {
        return;
      }
      const index = current.lastIndexOf(provider);
      if (index < 0) {
        return;
      }
      current.splice(index, 1);
      if (current.length === 0) {
        providers.delete(label);
      }
    }
  }

  async function getStatuses(
    label: string,
    permissions: readonly EnforceablePermissionName[],
  ): Promise<PermissionStatus[]> {
    const provider = getProvider(label);
    if (provider === null) {
      return permissions.map(() => 'ask');
    }
    const answered = await provider.getPermissionAuthorizationStatuses(permissions.map(getAuthorizationRequest));
    return permissions.map((name, index) => {
      const status = answered.at(index);
      return status === undefined ? 'ask' : fromAuthorizationStatus(name, status);
    });
  }

  async function getStatus(label: string, permission: EnforceablePermissionName): Promise<PermissionStatus> {
    return (await getStatuses(label, [permission])).at(0) ?? 'ask';
  }

  /** A mediated scan asks the host, not the iframe's browser permission. Honor its saved grant. */
  async function getMediatedCameraStatus(label: string): Promise<PermissionStatus> {
    const provider = getProvider(label);
    const [status] = (await provider?.getPermissionAuthorizationStatuses([getAuthorizationRequest('Camera')])) ?? [];
    return status === 'Authorized' ? 'granted' : status === 'Denied' ? 'denied' : 'ask';
  }

  async function setStatus({ label, permission, status }: SetStatusParams): Promise<void> {
    const provider = getProvider(label);
    if (provider === null) {
      throw new Error('The app connection is unavailable');
    }
    await provider.setPermissionAuthorizationStatus(getAuthorizationRequest(permission), toAuthorizationStatus(status));
  }

  async function getAutomaticUploads(
    label: string,
    rootPublicKey: string,
  ): Promise<AutomaticUploadSetting | undefined> {
    const provider = getProvider(label);
    if (provider === null) {
      return;
    }
    const request: PermissionAuthorizationRequest = {
      tag: 'AutomaticPreimageSubmit',
      value: { rootPublicKey: bytesToHex(hexToBytes(rootPublicKey)) },
    };
    const [status] = await provider.getPermissionAuthorizationStatuses([request]);
    if (provider !== getProvider(label) || status === undefined) {
      return;
    }
    return {
      status,
      async set(status) {
        if (provider !== getProvider(label)) {
          throw new Error('The app connection changed');
        }
        await provider.setPermissionAuthorizationStatus(request, status);
      },
    };
  }

  async function getFramePermissions(label: string): Promise<EnforceablePermissionName[]> {
    // A gate with nothing to read lets no device in, although an unread status shows as `ask`.
    if (getProvider(label) === null) {
      return [];
    }
    const names = PERMISSION_NAMES.filter(isBrowserConsented);
    const answered = await getStatuses(label, names);
    return names.filter((name, index) => isFrameDirectiveOn(name, answered[index] ?? 'ask'));
  }

  async function getAllowAttribute(label: string, allowedOrigin: string): Promise<string> {
    // The browser's picker owns screen consent, delegated only to the frame's verified origin.
    const directives = (await getFramePermissions(label)).flatMap(name => getFrameDirective(name) ?? []);
    return ['clipboard-write', `display-capture ${allowedOrigin}`, 'screen-wake-lock', ...directives].join('; ');
  }

  return {
    /**
     * Routes `label`'s permissions through `provider` until the returned unregister. The newest connection answers, as
     * a render on a replacement core registers last. The unregister is idempotent.
     */
    register,
    /**
     * `label`'s status of each of `permissions`, `ask` for each while no connection of `label` is open. A
     * browser-consented permission an earlier version granted reads `ask`, which is what that grant means now.
     */
    getStatuses,
    /** `label`'s status of `permission`, `ask` while no connection of `label` is open. */
    getStatus,
    getMediatedCameraStatus,
    getAutomaticUploads,
    hasTrustedRemotePermissions(label: string, productId: ProductId): boolean {
      const provider = getProvider(label);
      return provider?.productId === productId && provider.trustedRemotePermissions === true;
    },
    /** Sets `label`'s status of `permission`. A no-op while no connection of `label` is open. */
    setStatus,
    /**
     * The iframe `allow` attribute for `label`'s device permissions, plus the directives every product gets, which are
     * all it holds while no connection of `label` is open.
     */
    getAllowAttribute,
  };
}

function fromAuthorizationStatus(
  name: EnforceablePermissionName,
  status: PermissionAuthorizationStatus,
): PermissionStatus {
  switch (status) {
    case 'Authorized':
      return isBrowserConsented(name) ? 'ask' : 'granted';
    case 'Denied':
      return 'denied';
    case 'NotDetermined':
      return 'ask';
  }
}

function toAuthorizationStatus(status: PermissionStatus): PermissionAuthorizationStatus {
  switch (status) {
    case 'granted':
      return 'Authorized';
    case 'denied':
      return 'Denied';
    case 'ask':
      return 'NotDetermined';
  }
}
