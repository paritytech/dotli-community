// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { For } from 'solid-js';
import type { Bytes32 } from '@parity/truapi';
import { Button, modals } from '@dotli/ui';
import s from './showContactPicker.module.css';

type Props = {
  productId: string;
  contacts: readonly { peerIdentity: Bytes32; username?: string }[];
  signal: AbortSignal;
};

/** Asks for one contact without exposing the directory to the product. */
export async function showContactPicker({ productId, contacts, signal }: Props): Promise<Bytes32 | undefined> {
  const unique = [...new Map(contacts.map(contact => [contact.peerIdentity, contact])).values()];
  function ContactChoices() {
    return (
      <div class={s['choices']}>
        <For each={unique}>
          {contact => {
            const name = contact.username?.trim();
            return (
              <Button
                variant="secondary"
                block
                testId="contact-picker-choice"
                onClick={() => {
                  const entry = modals.store.get()[0];
                  if (entry?.view.body === ContactChoices) {
                    modals.settle(entry.id, contact.peerIdentity);
                  }
                }}
              >
                {name === undefined || name === '' ? 'Chat contact' : name}
              </Button>
            );
          }}
        </For>
      </div>
    );
  }

  const { result } = await modals.open<Bytes32 | 'dismissed'>(
    {
      title: 'Choose a contact',
      testId: 'contact-picker',
      fields: [
        { label: 'Requested by', value: productId },
        { label: 'Shared with this app', value: 'Only the person you choose. The rest of your contacts stay private.' },
      ],
      body: ContactChoices,
      buttons: [{ label: 'Cancel', variant: 'cancel', result: 'dismissed' }],
      dismissOnBackdrop: true,
      dismissResult: 'dismissed',
    },
    { signal },
  );
  return result === 'dismissed' ? undefined : result;
}
