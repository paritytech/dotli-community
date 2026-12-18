// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Keeps the key that opened the encrypted content of a product and hands it back to the frame of that product, so a
// reload, a new tab or a later visit opens the same content without the password.

import type { SandboxChannel, SandboxSender, UnlockKeyMessage } from '@dotli/sandbox-wire';
import type { UnlockKeyStore } from '@dotli/storage';
import { createReporter, defineCount } from '@dotli/metrics';

const report = createReporter({ flow: 'content' });

/** Count. The page could not post a product frame its unlock key answer. Tagged `outcome` (error) and `reason`. */
const unlockKeyAnswerMetric = defineCount<'error'>('product.unlock_key_answer');

/** The product a frame shows, by its label and the content it was given. */
export type UnlockKeyProduct = {
  label: string;
  cid: string;
};

type Params = {
  /** Where the frames ask. */
  channel: SandboxChannel;
  /** Where the keys are kept, which reports its own failures. */
  keys: UnlockKeyStore;
  /** The product the sender shows when it is the frame on screen with content, else `null`. */
  findProduct: (sender: SandboxSender) => UnlockKeyProduct | null;
};

type Ask = {
  product: UnlockKeyProduct;
  cid: string;
  id: string;
  source: MessageEventSource;
  origin: string;
};

/**
 * Answers the unlock key asks of the frame on screen, for the content it was given only, and returns the stop that
 * ends the answers. Any other sender gets no answer and changes nothing.
 */
export function answerUnlockKeyAsks({ channel, keys, findProduct }: Params): () => void {
  const stops = [
    channel.on('dotli:unlock-key-get', ({ id, cid }, sender) => {
      const product = findProduct(sender);
      const { source, origin } = sender;
      if (product === null || source === null) {
        return;
      }
      void answer({ product, cid, id, source, origin });
    }),
    channel.on('dotli:unlock-key-keep', ({ cid, key }, sender) => {
      const product = findProduct(sender);
      if (product?.cid !== cid) {
        return;
      }
      void keys.set({ label: product.label, cid, key });
    }),
    channel.on('dotli:unlock-key-drop', ({ cid }, sender) => {
      const product = findProduct(sender);
      if (product?.cid !== cid) {
        return;
      }
      void keys.remove(product.label);
    }),
  ];

  return () => {
    for (const stop of stops) {
      stop();
    }
  };

  async function answer({ product, cid, id, source, origin }: Ask): Promise<void> {
    // An ask for other content is answered at once, so the frame does not wait out its timeout.
    const key = cid === product.cid ? await keys.get(product.label, cid) : null;
    const reply: UnlockKeyMessage = { type: 'dotli:unlock-key', id, ...(key !== null ? { key } : {}) };
    try {
      source.postMessage(reply, { targetOrigin: origin });
    } catch (error) {
      report.defect(error, {
        step: 'unlock_key_answer',
        metric: unlockKeyAnswerMetric,
        message: '[dot.li] The page could not answer a product frame its unlock key',
      });
    }
  }
}
