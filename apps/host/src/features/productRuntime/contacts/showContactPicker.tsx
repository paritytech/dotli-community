// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { createMemo, createSignal, For } from 'solid-js';
import type { Bytes32 } from '@parity/truapi';
import { Button, modals } from '@dotli/ui';
import s from './showContactPicker.module.css';

type Props = {
  productId: string;
  contacts: readonly { peerIdentity: Bytes32; username?: string }[];
  signal: AbortSignal;
};

export const MAX_CONTACTS = 256;

function uniqueContacts(contacts: Props['contacts']): Props['contacts'] {
  return [...new Map(contacts.map(contact => [contact.peerIdentity, contact])).values()];
}

function contactLabel(contact: Props['contacts'][number]): string {
  const name = contact.username?.trim();
  return name === undefined || name === '' ? 'Chat contact' : name;
}

/** Asks for one contact without exposing the directory to the product. */
export async function showContactPicker({ productId, contacts, signal }: Props): Promise<Bytes32 | undefined> {
  const unique = uniqueContacts(contacts);
  function ContactChoices() {
    return (
      <div class={s['choices']}>
        <For each={unique}>
          {contact => {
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
                {contactLabel(contact)}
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

/** Asks for a set of contacts without disclosing any contact before the user shares the selection. */
export async function showContactMultiPicker({
  productId,
  contacts,
  signal,
  initial,
}: Props & { initial: readonly Bytes32[] }): Promise<Bytes32[] | undefined> {
  const unique = uniqueContacts(contacts);
  const [selected, setSelected] = createSignal(new Set(initial));
  const [query, setQuery] = createSignal('');
  const search = createMemo(() => query().trim().toLowerCase());
  function ContactChoices() {
    return (
      <div class={s['choices']}>
        <input
          type="search"
          class={s['search']}
          placeholder="Search contacts"
          aria-label="Search contacts"
          data-testid="contact-picker-search"
          autocomplete="off"
          spellcheck={false}
          onInput={event => setQuery(event.currentTarget.value)}
        />
        <p class={s['selection']} role="status">
          {selected().size === 0
            ? 'No contacts selected. Use selection to remove everyone.'
            : `${String(selected().size)} selected${selected().size === MAX_CONTACTS ? ' (selection limit)' : ''}`}
        </p>
        <For each={unique}>
          {contact => {
            const account = contact.peerIdentity;
            const checked = () => selected().has(account);
            return (
              <label
                class={s['choice']}
                data-testid="contact-picker-choice"
                hidden={!contactLabel(contact).toLowerCase().includes(search())}
              >
                <input
                  type="checkbox"
                  checked={checked()}
                  disabled={!checked() && selected().size >= MAX_CONTACTS}
                  onChange={event => {
                    const next = new Set(selected());
                    if (event.currentTarget.checked) {
                      next.add(account);
                    } else {
                      next.delete(account);
                    }
                    setSelected(next);
                  }}
                />
                {contactLabel(contact)}
              </label>
            );
          }}
        </For>
      </div>
    );
  }

  const { result } = await modals.open<'chosen' | 'dismissed'>(
    {
      title: 'Choose contacts',
      testId: 'contact-picker',
      fields: [
        { label: 'Requested by', value: productId },
        { label: 'Shared with this app', value: 'Only the people you choose. The rest of your contacts stay private.' },
      ],
      body: ContactChoices,
      buttons: [
        { label: 'Cancel', variant: 'cancel', result: 'dismissed' },
        { label: 'Use selection', variant: 'primary', result: 'chosen' },
      ],
      dismissOnBackdrop: true,
      dismissResult: 'dismissed',
    },
    { signal },
  );
  return result === 'chosen' ? [...selected()] : undefined;
}
