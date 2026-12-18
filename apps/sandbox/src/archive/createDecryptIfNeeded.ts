// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { CONTENT_ERRORS, type ArchiveFiles } from '@dotli/content';
import { getErrorName } from '@dotli/shared';
import { createReporter } from '@dotli/metrics';

import type { HostUnlockKeys } from '../hostLink/createHostUnlockKeys.js';

const report = createReporter({ flow: 'content' });

export type CreateDecryptIfNeededParams = {
  /**
   * Resolves with the visitor's password, showing why the attempt before failed. Rejects when no password is given or
   * the prompt cannot be shown.
   */
  prompt: (options?: { error?: string }) => Promise<string>;
  /** Ends the host's loading screen, which would cover the prompt. A throw rejects the decryption with it. */
  dismissHostLoading: () => void;
  /** Whether `data` is encrypted content. Never throws. */
  isEncrypted: (data: Uint8Array) => boolean;
  /** The key that opens `data` under `password`. Rejects when it cannot derive one. */
  deriveKey: (data: Uint8Array, password: string) => Promise<Uint8Array>;
  /**
   * The plaintext of `data` under `key`. Throws an error named `CONTENT_ERRORS.WRONG_PASSWORD` for a key that does not
   * open it, and any other error for data it cannot decrypt otherwise.
   */
  decryptWithKey: (data: Uint8Array, key: Uint8Array) => Uint8Array;
  /** Where the key of opened content outlives this document. */
  keys: Pick<HostUnlockKeys, 'read' | 'keep' | 'drop'>;
  /** The files the decrypted `data` holds. Rejects on data that holds none. */
  parseIpfsResponse: (data: Uint8Array) => Promise<ArchiveFiles>;
};

/**
 * A function that opens encrypted content, with the key remembered for it or else with the password of the visitor. It
 * resolves the files of the content, or `null` when the data is not encrypted. It asks only when no remembered key
 * opens the content, and asks again after a wrong password. It rejects with what the prompt rejects with, or with any
 * other decryption or parse failure.
 */
export function createDecryptIfNeeded({
  prompt,
  dismissHostLoading,
  isEncrypted,
  deriveKey,
  decryptWithKey,
  keys,
  parseIpfsResponse,
}: CreateDecryptIfNeededParams): (data: Uint8Array, cid: string) => Promise<ArchiveFiles | null> {
  const unlockedKeys = new Map<string, Uint8Array>();

  return decryptIfNeeded;

  async function decryptIfNeeded(data: Uint8Array, cid: string): Promise<ArchiveFiles | null> {
    if (!isEncrypted(data)) {
      return null;
    }

    const rememberedFiles = await openWithRememberedKey(data, cid);
    if (rememberedFiles !== null) {
      return rememberedFiles;
    }

    report.log.event(`Content ${cid} is encrypted, asking for the password`);
    dismissHostLoading();

    let shownError: string | undefined;
    let attempt = 0;

    // Only a wrong password asks again. Any other failure is fatal, rather than an endless misleading prompt.
    for (;;) {
      const password = await prompt(shownError !== undefined ? { error: shownError } : {});
      attempt += 1;
      try {
        const key = await deriveKey(data, password);
        const plaintext = decryptWithKey(data, key);
        unlockedKeys.set(cid, key);
        keys.keep(cid, key);
        return await parseIpfsResponse(plaintext);
      } catch (error: unknown) {
        if (getErrorName(error) !== CONTENT_ERRORS.WRONG_PASSWORD) {
          throw error;
        }
        report.log.event(`Wrong password on attempt ${String(attempt)}, asking again`, { attempt });
        shownError = 'Wrong password. Please try again.';
      }
    }
  }

  /**
   * The files of `data` opened with the key remembered for `cid`, or `null` when none is remembered or the one
   * remembered is wrong, which forgets it. Rejects with any other decryption or parse failure.
   */
  async function openWithRememberedKey(data: Uint8Array, cid: string): Promise<ArchiveFiles | null> {
    const rememberedKey = unlockedKeys.get(cid) ?? (await keys.read(cid));
    if (rememberedKey === null) {
      return null;
    }
    try {
      const plaintext = decryptWithKey(data, rememberedKey);
      report.log.event(`Content ${cid} is encrypted, opened with the remembered key`);
      unlockedKeys.set(cid, rememberedKey);
      return await parseIpfsResponse(plaintext);
    } catch (error: unknown) {
      if (getErrorName(error) !== CONTENT_ERRORS.WRONG_PASSWORD) {
        throw error;
      }
      keys.drop(cid);
      return null;
    }
  }
}
