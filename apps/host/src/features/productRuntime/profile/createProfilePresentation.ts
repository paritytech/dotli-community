// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { isRecord } from '@dotli/shared';
import { createContactAvatars } from '../callbacks/Profile.js';
import { createContactLabelOverlay, type ContactLabelOverlay } from '../contacts/label-overlay.js';
import type { AvatarSurfaceFit, ContactAvatarOverlay } from './avatar-overlay.js';

/** Layers owned by a frame; a new document in it uses the same layers without retaining the previous content. */
export type ProfilePresentation = {
  avatars: ContactAvatarOverlay;
  labels: ContactLabelOverlay;
  attach(element: HTMLIFrameElement, executableManifest?: string): void;
  clear(): void;
  dispose(): void;
};

export function createProfilePresentation(): ProfilePresentation {
  const avatars = createContactAvatars();
  const labels = createContactLabelOverlay();
  return {
    avatars,
    labels,
    attach(element, executableManifest) {
      const fit = getSurfaceFit(executableManifest);
      avatars.attach(element, fit);
      labels.attach(element, fit);
    },
    clear() {
      avatars.clear();
      labels.clear();
    },
    dispose() {
      avatars.dispose();
      labels.dispose();
    },
  };
}

function getSurfaceFit(executableManifest: string | undefined): AvatarSurfaceFit {
  if (executableManifest === undefined) {
    return 'viewport';
  }
  let manifest: unknown;
  try {
    manifest = JSON.parse(executableManifest);
  } catch {
    return 'viewport';
  }
  if (!isRecord(manifest) || !isRecord(manifest['runtime']) || manifest['runtime']['kind'] !== 'polkavm') {
    return 'viewport';
  }
  const capabilities = manifest['capabilities'];
  const graphics = isRecord(capabilities) ? capabilities['graphics'] : undefined;
  return isRecord(graphics) && graphics['profile'] === 'framebuffer' ? 'contain' : 'fill';
}
