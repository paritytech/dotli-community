// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { createEffect, createSignal, onCleanup, Show } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { Callout, Hint, Row, Switch, Well } from '@dotli/ui';
import { useStore } from '@dotli/stores-solid';
import { authState } from '../../account/index.js';
import { pagePermissions } from '../policy/pagePermissions.js';
import type { AutomaticUploadSetting } from '../policy/createPermissionAuthorizations.js';

/** Separately scoped upload consent is never changed by a permission preset. */
export function AutomaticUploadPermissions(props: { label: string }): JSX.Element {
  const auth = useStore(authState.store);
  const [setting, setSetting] = createSignal<AutomaticUploadSetting>();
  const [pending, setPending] = createSignal(false);
  const [failed, setFailed] = createSignal(false);
  const rootKey = () => {
    const state = auth();
    return state.tag === 'Connected' ? state.session.publicKey : undefined;
  };

  createEffect(
    () => ({ label: props.label, key: rootKey() }),
    ({ label, key }) => {
      setSetting(undefined);
      setFailed(false);
      setPending(false);
      if (key === undefined) {
        return;
      }
      let live = true;
      onCleanup(() => {
        live = false;
      });
      void pagePermissions.getAutomaticUploads(label, key).then(
        current => {
          if (live) {
            setSetting(current);
          }
        },
        () => {
          if (live) {
            setFailed(true);
          }
        },
      );
    },
  );

  function update(allowed: boolean): void {
    const current = setting();
    if (current === undefined || pending()) {
      return;
    }
    const status = allowed ? 'Authorized' : 'NotDetermined';
    setPending(true);
    setFailed(false);
    void current.set(status).then(
      () => {
        if (setting() === current) {
          setSetting({ ...current, status });
          setPending(false);
        }
      },
      () => {
        if (setting() === current) {
          setFailed(true);
          setPending(false);
        }
      },
    );
  }

  return (
    <>
      <Show when={setting()}>
        {current => (
          <>
            <Well layout="controls">
              <Row label="Automatic uploads">
                <Switch label="Automatic uploads" checked={current().status === 'Authorized'} onChange={update} />
              </Row>
            </Well>
            <Hint>Up to four small uploads per hour for this app and account. Larger or extra uploads still ask.</Hint>
          </>
        )}
      </Show>
      <Show when={failed()}>
        <Callout>
          {setting() === undefined
            ? 'Automatic upload permissions are unavailable. Reopen Permissions to try again.'
            : 'Could not change automatic uploads. Try again.'}
        </Callout>
      </Show>
    </>
  );
}
