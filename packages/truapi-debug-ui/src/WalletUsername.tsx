// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The local wallet's lite username: what People holds for the identity account, and for an account without one, an
// availability check and a claim through the network's identity backend.

import { createSignal, onCleanup, onSettled, Show, untrack } from 'solid-js';
import type { JSX } from '@solidjs/web';
import type { DebugLocalAccount, UsernameClaimStage, UsernameAvailability } from './host.js';
import { Button } from './shared/Button.js';
import { Code } from './shared/Code.js';
import { Callout } from './shared/Callout.js';
import { Inline } from './shared/Inline.js';
import { KeyValue, KeyValueList } from './shared/KeyValueList.js';
import { Note } from './shared/Note.js';
import { Stack } from './shared/Stack.js';
import { TextInput } from './shared/TextInput.js';

type Verified = { state: 'checking' } | { state: 'read'; name: string | null } | { state: 'failed'; message: string };

const STAGE_TEXT: Record<UsernameClaimStage, string> = {
  authenticating: 'Preparing your request…',
  submitting: 'Sending your request…',
  confirming: 'Request sent. We’ll show the name here when it’s ready.',
};

export function WalletUsername(props: { account: DebugLocalAccount; identityAccountId: string }): JSX.Element {
  const identityAccountId = untrack(() => props.identityAccountId);
  const account = untrack(() => props.account);
  const [verified, setVerified] = createSignal<Verified>({ state: 'checking' });
  const [base, setBase] = createSignal('');
  const [availability, setAvailability] = createSignal<UsernameAvailability | null>(null);
  const [busy, setBusy] = createSignal<'check' | UsernameClaimStage | null>(null);
  const [error, setError] = createSignal<string | null>(null);
  let disposed = false;
  onCleanup(() => {
    disposed = true;
  });

  const verify = (): void => {
    setVerified({ state: 'checking' });
    void account.readUsername(identityAccountId).then(
      name => {
        if (!disposed) {
          setVerified({ state: 'read', name });
        }
      },
      () => {
        if (!disposed) {
          setVerified({ state: 'failed', message: 'Couldn’t check your name. Check again to retry.' });
        }
      },
    );
  };
  onSettled(verify);

  const valid = (): boolean => /^[a-z]{6,29}$/.test(base());

  const check = (): void => {
    const name = base();
    setError(null);
    setAvailability(null);
    setBusy('check');
    void account
      .checkUsername(identityAccountId, name)
      .then(
        result => {
          if (!disposed && base() === name) {
            setAvailability(result);
          }
        },
        () => {
          if (!disposed) {
            setError('Couldn’t check availability. Try again.');
          }
        },
      )
      .finally(() => {
        if (!disposed) {
          setBusy(null);
        }
      });
  };

  const claim = (): void => {
    setError(null);
    void account
      .claimUsername(identityAccountId, base(), stage => {
        if (!disposed) {
          setBusy(stage);
        }
      })
      .then(name => {
        if (!disposed) {
          setVerified({ state: 'read', name });
        }
      })
      .catch(() => {
        if (!disposed) {
          setError('Couldn’t confirm your name. Check again before sending a new request.');
        }
      })
      .finally(() => {
        if (!disposed) {
          setBusy(null);
        }
      });
  };

  const readError = (): string | null => {
    const state = verified();
    return state.state === 'failed' ? state.message : null;
  };
  const unnamed = (): boolean => {
    const state = verified();
    return state.state === 'read' && state.name === null;
  };
  const availabilityText = (value: UsernameAvailability): string =>
    value.status === 'available'
      ? `Available${value.digits.length === 0 ? '' : ` · e.g. ${base()}.${String(value.digits[0])}`}`
      : 'Not available. Try a different name.';

  const verifiedText = (): string => {
    const state = verified();
    switch (state.state) {
      case 'checking':
        return 'Checking your name…';
      case 'failed':
        return 'Name not checked';
      case 'read':
        return state.name ?? 'None registered';
    }
  };

  return (
    <Stack narrow>
      <KeyValueList>
        <KeyValue name="Username">
          <Code testId="td-wallet-username-verified">{verifiedText()}</Code>
        </KeyValue>
      </KeyValueList>
      <Show when={readError()}>
        {text => (
          <Callout testId="td-wallet-username-read-error" tone="danger" alert>
            {text()}
          </Callout>
        )}
      </Show>
      <Show when={unnamed()}>
        <TextInput
          id="td-wallet-username-base"
          testId="td-wallet-username-base"
          label="Username to claim"
          value={base()}
          suffix=".##"
          verbatim
          disabled={busy() !== null}
          onInput={value => {
            setBase(value.trim().toLowerCase());
            setAvailability(null);
          }}
        />
        <Note testId="td-wallet-username-hint">
          Use 6 to 29 letters. Two digits will be added to make your name unique.
        </Note>
        <Show when={availability()}>
          {result => <Code testId="td-wallet-username-availability">{availabilityText(result())}</Code>}
        </Show>
        <Show when={busy()}>
          {stage => (
            <Note testId="td-wallet-username-stage">
              {stage() === 'check' ? 'Checking availability…' : STAGE_TEXT[stage() as UsernameClaimStage]}
            </Note>
          )}
        </Show>
        <Inline>
          <Button testId="td-wallet-username-check" disabled={busy() !== null || !valid()} onClick={check}>
            Check
          </Button>
          <Button
            testId="td-wallet-username-claim"
            disabled={busy() !== null || availability()?.status !== 'available'}
            title="Use this name for your test account"
            onClick={claim}
          >
            Claim
          </Button>
        </Inline>
      </Show>
      <Show when={error()}>
        {text => (
          <Callout testId="td-wallet-username-error" tone="danger" alert>
            {text()}
          </Callout>
        )}
      </Show>
      <Inline>
        <Button testId="td-wallet-username-refresh" disabled={verified().state === 'checking'} onClick={verify}>
          Check again
        </Button>
      </Inline>
    </Stack>
  );
}
