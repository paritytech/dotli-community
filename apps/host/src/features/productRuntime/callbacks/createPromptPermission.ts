// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The core keeps "Allow once" for the current execution. Auto-grants answer `AllowOnce` so the core records nothing the
// user never saw, and so does a device whose consent is the browser's own prompt.

import { withActiveTld } from '@dotli/config';
import type { PermissionDecision, Permissions, ProductContext } from '@parity/truapi-host';
import type { HostDevicePermissionRequest, RemotePermissionRequest } from '@parity/truapi';
import type { BrowserPermissions, BrowserPermissionStatus } from '../../permissions/index.js';
import { isBrowserBlocked } from '../../permissions/index.js';
import type { PermissionAuthorizations } from '../../permissions/index.js';
import type { EnforceablePermissionName, PermissionStatus } from '../../permissions/index.js';
import { throwIfModalAborted } from '../../../kit/throwIfModalAborted.js';
import { createSubmitRateLimiter } from './createSubmitRateLimiter.js';
import type { CoreContext } from '../core/createPageCore.js';
import { ERRORS } from '../../../kit/errors.js';
import { servedRequests, type ServeRule } from './servedRequests.js';
import { mediaOwnsCapture } from '../media/createMediaHost.js';
import { isGranted, toPermissionDecision, type HostPrompts } from '../../permissions/index.js';
import { isRemotePermission, isRestricted, resolveBrowserBlock } from '../../permissions/index.js';

/** The permission statuses a prompt reads before it asks. The core owns the commit. */
export type PromptPermissionStores = {
  /** The core's permission store, whose status decides whether the user is asked at all. */
  registry: Pick<PermissionAuthorizations, 'getStatus' | 'hasTrustedRemotePermissions'>;
};

type Params = {
  /** The core the prompts speak for, and whose queue on the page's one coordinator they wait in. */
  core: Pick<CoreContext, 'product' | 'blockingModalScope'>;
  /**
   * Shows the permission dialog, the dialog that the browser blocks a device grant, and the notice that a stored denial
   * blocks the permission.
   */
  prompts: Pick<HostPrompts, 'askPermission' | 'askJamPeers' | 'askBrowserBlock' | 'notify'>;
  /** The stored statuses a prompt reads first and the store its answer is recorded in. */
  permissions: PromptPermissionStores;
  /**
   * The browser's own permissions, asked in the click that allows a device permission and read where it is not asked,
   * or where the browser's prompt is the consent.
   */
  browser: Pick<BrowserPermissions, 'read' | 'request'>;
};

/**
 * Answers the core's device and remote permission asks from the stored status, or else by asking the user in the
 * page's prompt queue. A device whose consent is the browser's own prompt is allowed once with no dialog, and one
 * dot.li does not support is denied with no dialog. Rejects with:
 * - `ERRORS.UNSERVED_REQUEST` when the permission guards a request this host does not serve
 * - `ERRORS.BROWSER_BLOCKED_DEVICE` when the browser blocks such a device
 * - `ERRORS.PERMISSION_PROMPT_RATE_LIMITED` when the prompts go past the rate limit
 * - `ERRORS.PERMISSION_DIALOG_DISMISSED` when the user dismisses the dialog
 * - the modal's AbortError once the page's prompt scope is disposed
 * - the store's error when the stored status fails to read or the answer fails to save
 */
export function createPromptPermission({ core, prompts, permissions, browser }: Params): Permissions {
  const { label } = core.product;
  // Shared by device and remote prompts.
  const limiter = createSubmitRateLimiter();

  async function devicePermission(
    product: ProductContext,
    tag: HostDevicePermissionRequest,
  ): Promise<PermissionDecision> {
    // A persisted denial would also block the host's operation-scoped capture consent.
    if ((tag === 'Camera' || tag === 'Microphone') && mediaOwnsCapture(label)) {
      throw new Error(ERRORS.MEDIA_RAW_CAPTURE_REFUSED);
    }
    return answerFromRule(servedRequests.getDeviceRule(tag), product.productId);
  }

  async function remotePermission(
    _product: ProductContext,
    request: RemotePermissionRequest,
  ): Promise<PermissionDecision> {
    const { permission } = request;
    if (permission.tag === 'JamPeers') {
      const { genesis } = permission.value;
      return core.blockingModalScope.enqueue(async signal => {
        if (!limiter.allow()) {
          throw new Error(ERRORS.PERMISSION_PROMPT_RATE_LIMITED);
        }
        const answer = await prompts.askJamPeers({ label, genesis, signal });
        throwIfModalAborted(signal);
        return toPermissionDecision(answer);
      });
    }
    return answerFromRule(servedRequests.getRemoteRule(permission.tag));
  }

  async function answerFromRule(rule: ServeRule, productId?: ProductContext['productId']): Promise<PermissionDecision> {
    switch (rule.kind) {
      case 'grant':
        return 'AllowOnce';
      case 'deny':
        return 'Deny';
      case 'refuse':
        throw new Error(ERRORS.UNSERVED_REQUEST);
      case 'browser':
        return answerForBrowser(rule.name);
      case 'prompt':
        return decidePromptPermission(rule.name, productId);
    }
  }

  /**
   * The browser's own prompt is the consent, so no dialog shows and the product hears at once. Rejects with
   * `ERRORS.BROWSER_BLOCKED_DEVICE` when the browser blocks `name`.
   */
  async function answerForBrowser(name: EnforceablePermissionName): Promise<PermissionDecision> {
    if (isBrowserBlocked(await browser.read(name))) {
      // A rejection, unlike Deny, is not stored, so the user's choice stays with the browser.
      throw new Error(ERRORS.BROWSER_BLOCKED_DEVICE);
    }
    return 'AllowOnce';
  }

  /** Only a question waits for the dialog queue. A stored answer needs no dialog, so it never waits behind one. */
  async function decidePromptPermission(
    name: EnforceablePermissionName,
    productId?: ProductContext['productId'],
  ): Promise<PermissionDecision> {
    const stored = answerFromStoredStatus(name, await permissions.registry.getStatus(label, name));
    return (
      stored ??
      trustedNotification(name, productId) ??
      core.blockingModalScope.enqueue(signal => decidePromptPermissionWhenActive(name, signal, productId))
    );
  }

  function trustedNotification(
    name: EnforceablePermissionName,
    productId: ProductContext['productId'] | undefined,
  ): PermissionDecision | null {
    // Trust belongs to the authenticated product. Skip only this sheet, not the system's delivery gate.
    return name === 'Notifications' &&
      productId !== undefined &&
      permissions.registry.hasTrustedRemotePermissions(label, productId)
      ? 'AllowOnce'
      : null;
  }

  function answerFromStoredStatus(
    name: EnforceablePermissionName,
    status: PermissionStatus,
  ): PermissionDecision | null {
    switch (status) {
      case 'granted':
        // The status also reflects a pending one-time grant, which AllowAlways would quietly make permanent.
        return 'AllowOnce';
      case 'denied':
        prompts.notify({
          label: withActiveTld(label),
          text: getBlockedText(name),
          tone: 'idle',
          dismissMs: 6000,
          browserNotification: false,
        });
        return 'Deny';
      case 'ask':
        return null;
    }
  }

  async function decidePromptPermissionWhenActive(
    name: EnforceablePermissionName,
    signal: AbortSignal,
    productId: ProductContext['productId'] | undefined,
  ): Promise<PermissionDecision> {
    // An earlier prompt for the same permission may have answered it while this one waited.
    const status = await permissions.registry.getStatus(label, name);
    throwIfModalAborted(signal);
    const stored = answerFromStoredStatus(name, status) ?? trustedNotification(name, productId);
    if (stored !== null) {
      return stored;
    }
    if (!limiter.allow()) {
      throw new Error(ERRORS.PERMISSION_PROMPT_RATE_LIMITED);
    }
    // An object, so TypeScript keeps the type the approving click widens it to.
    const approval: { request: Promise<BrowserPermissionStatus> | null } = { request: null };
    const answer = await prompts.askPermission({
      label,
      permission: name,
      signal,
      onApprove() {
        // The browser prompts only within the click, so it is asked here rather than after the answer settles.
        approval.request = browser.request(name);
      },
    });
    throwIfModalAborted(signal);
    // A permission the browser has no say over, a remote one included, is never blocked.
    if (isGranted(answer)) {
      const resolution = await resolveBrowserBlock({
        label,
        permission: name,
        known: approval.request,
        signal,
        prompts,
        browser,
      });
      if (isRestricted(resolution)) {
        // The core records the restriction against the permission revision it requested.
        return 'Deny';
      }
    }
    return toPermissionDecision(answer);
  }

  return { devicePermission, remotePermission };
}

function getBlockedText(name: EnforceablePermissionName): string {
  if (isRemotePermission(name)) {
    return 'Transaction signing is blocked. Use the permissions menu in the top bar to change this.';
  }
  return `${name} access is blocked. Use the permissions menu in the top bar to change this.`;
}
