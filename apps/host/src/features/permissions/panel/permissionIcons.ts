// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { Component } from 'solid-js';
import { BellIcon, ChatIcon, type IconProps } from '@dotli/ui/icons';
import { BiometricsIcon } from './BiometricsIcon.js';
import { BluetoothIcon } from './BluetoothIcon.js';
import { CameraIcon } from './CameraIcon.js';
import { ClipboardIcon } from './ClipboardIcon.js';
import { IdentityIcon } from './IdentityIcon.js';
import { LocationIcon } from './LocationIcon.js';
import { MicrophoneIcon } from './MicrophoneIcon.js';
import { MotionIcon } from './MotionIcon.js';
import { SignIcon } from './SignIcon.js';
import { StatementIcon } from './StatementIcon.js';
import { UploadIcon } from './UploadIcon.js';
import type { EnforceablePermissionName } from '../policy/permissionPolicy.js';

const PERMISSION_ICONS: Readonly<Record<EnforceablePermissionName, Component<IconProps>>> = {
  Notifications: BellIcon,
  Camera: CameraIcon,
  Microphone: MicrophoneIcon,
  Location: LocationIcon,
  Motion: MotionIcon,
  Bluetooth: BluetoothIcon,
  Clipboard: ClipboardIcon,
  Biometrics: BiometricsIcon,
  ChatAuthority: ChatIcon,
  IdentityDisclosure: IdentityIcon,
  ProfileDisclosure: IdentityIcon,
  ChainSubmit: SignIcon,
  PreimageSubmit: UploadIcon,
  StatementSubmit: StatementIcon,
};

/** A permission's icon. Unsized, so each caller sizes it. */
export function permissionIcon(name: EnforceablePermissionName): Component<IconProps> {
  return PERMISSION_ICONS[name];
}
