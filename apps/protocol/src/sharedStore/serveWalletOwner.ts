// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { protocolSchema, type ProtocolServing } from '@dotli/protocol';
import { answerAdmitted } from './answerAdmitted.js';
import { createWalletOwner, type WalletOwner } from './createWalletOwner.js';

const { wallet } = protocolSchema.sections;

/** The protocol frame is on the same origin for every host tab, so it arbitrates their local signer. */
export function serveWalletOwner(serving: ProtocolServing, notifyRevoked: (lease: string) => void): void {
  let owner: WalletOwner | undefined;
  serving.handleRequest(wallet.take, payload =>
    answerAdmitted(payload, async () => {
      if (owner === undefined) {
        if (typeof navigator.locks === 'undefined') {
          throw new Error('This browser cannot coordinate the local account across tabs');
        }
        owner = createWalletOwner({
          locks: navigator.locks,
          channel: new BroadcastChannel('dotli:local-wallet-owner'),
          randomId: () => crypto.randomUUID(),
        });
        owner.onRevoked(notifyRevoked);
      }
      const lease = await owner.handle({ action: 'acquire' });
      if (lease === undefined) {
        throw new Error('The local account did not acquire its ownership lease');
      }
      return lease;
    }),
  );
  serving.handleRequest(wallet.release, payload =>
    answerAdmitted(payload, async (): Promise<undefined> => {
      await owner?.handle({ action: 'release', lease: payload.lease });
    }),
  );
  window.addEventListener('pagehide', () => owner?.releaseAll());
}
