// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { ModalView } from '@dotli/ui';

type MediaConsentAnswer = 'dismissed' | 'denied' | 'granted';

export function mediaConsentDialog(
  label: string,
  tag: 'Calling' | 'Camera' | 'Microphone',
): ModalView<MediaConsentAnswer> {
  return {
    title:
      tag === 'Calling'
        ? 'Allow calls from this app?'
        : tag === 'Camera'
          ? 'Use your camera for this call?'
          : 'Use your microphone for this call?',
    fields: [{ label: 'App', value: label }],
    ...(tag === 'Calling'
      ? { notice: 'The browser handles calls and keeps your camera and microphone private from the app.' }
      : {}),
    buttons: [
      { label: 'Not now', variant: 'cancel', result: 'dismissed' },
      { label: 'Don’t allow', variant: 'cancel', result: 'denied' },
      { label: 'Allow', variant: 'primary', result: 'granted' },
    ],
    dismissOnBackdrop: true,
    dismissResult: 'dismissed',
  };
}
