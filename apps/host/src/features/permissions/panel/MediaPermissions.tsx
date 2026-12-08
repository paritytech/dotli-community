// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { createSignal, For, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { Button, Callout, Row, SectionLabel, Stack, Well } from '@dotli/ui';
import { InfoIcon } from '@dotli/ui/icons';
import type { CallingPermissionSetting } from '../../productRuntime/index.js';
import s from './MediaPermissions.module.css';

export type MediaPermissionsProps = {
  /** The execution's container is protected: the trusted host owns capture. */
  protectedMedia: boolean;
  /** Current Calling scopes derived by the trusted core. */
  calling: readonly CallingPermissionSetting[];
  /** Switch this execution between protected host Media and raw capture. */
  onSwitchContainer: () => void;
};

/** Calling consent and capture ownership for this app. */
export function MediaPermissions(props: MediaPermissionsProps): JSX.Element {
  return (
    <Stack role="group" aria-labelledby="permissions-popover-group-media" testId="permissions-popover-media">
      <SectionLabel as="h3" text="Calls and media" id="permissions-popover-group-media" />
      <For each={props.calling}>{setting => <CallingScope setting={setting} />}</For>
      <Callout icon={InfoIcon} testId="permissions-popover-media-notice">
        {props.protectedMedia
          ? 'The browser handles calls and keeps your camera and microphone private from the app. Removing a calling permission ends any active calls that use it.'
          : 'If allowed, this app can use your camera or microphone directly. Let the browser handle calls to keep capture private from the app.'}
      </Callout>
      <Button
        size="sm"
        block
        onClick={() => {
          props.onSwitchContainer();
        }}
        testId="permissions-popover-media-container"
      >
        {props.protectedMedia ? 'Let this app handle capture (reloads)' : 'Keep capture private (reloads)'}
      </Button>
    </Stack>
  );
}

/** One account and network that the app has requested calling for. */
function CallingScope(props: { setting: CallingPermissionSetting }): JSX.Element {
  const [failed, setFailed] = createSignal(false);
  const [pending, setPending] = createSignal(false);
  const revoke = (): void => {
    setPending(true);
    setFailed(false);
    void props.setting.revoke().then(
      () => {
        setPending(false);
      },
      () => {
        setPending(false);
        setFailed(true);
      },
    );
  };
  return (
    <Well layout="controls" testId="permissions-popover-calling">
      <Row label={props.setting.productId}>
        <span data-testid="permissions-popover-calling-status">
          {props.setting.status === 'Authorized' ? 'Allowed' : 'Not allowed'}
        </span>
      </Row>
      <details>
        <summary>Scope details</summary>
        <p>Account: {props.setting.account}</p>
        <p>Network: {props.setting.network}</p>
      </details>
      <Button
        size="sm"
        variant="secondary"
        disabled={pending()}
        onClick={revoke}
        class={s['action']}
        testId="permissions-popover-calling-revoke"
      >
        Ask again next time
      </Button>
      <Show when={failed()}>
        <p class={s['error']} role="alert">
          We couldn't change calling permissions. Try again.
        </p>
      </Show>
    </Well>
  );
}
