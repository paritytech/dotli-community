// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// Layout written by external tooling: magic, salt, nonce, then ciphertext with its Poly1305 tag.
// ChaCha20-Poly1305 comes from @noble/ciphers because Web Crypto lacks it.

import { chacha20poly1305 } from '@noble/ciphers/chacha.js';
import { CONTENT_KEY_BYTES } from '@dotli/config/fixed';
import { setErrorName } from '@dotli/shared';
import { CONTENT_ERRORS } from './errors.js';

const MAGIC = new Uint8Array([
  0x44,
  0x4f,
  0x54,
  0x4c,
  0x49,
  0x5f,
  0x45,
  0x4e,
  0x43,
  0x01, // "DOTLI_ENC\x01"
]);

const SALT_LENGTH = 16;
const NONCE_LENGTH = 12;
const TAG_LENGTH = 16;
const HEADER_LENGTH = MAGIC.length + SALT_LENGTH + NONCE_LENGTH;
const PBKDF2_ITERATIONS = 100_000;

/** Tells whether the bytes start with the encrypted-archive header and are long enough to hold a tag. Never throws. */
export function isEncrypted(data: Uint8Array): boolean {
  if (data.length < HEADER_LENGTH + TAG_LENGTH) {
    return false;
  }
  for (let index = 0; index < MAGIC.length; index++) {
    if (data[index] !== MAGIC[index]) {
      return false;
    }
  }
  return true;
}

/**
 * The key that opens encrypted `data` under `password`. Rejects with what Web Crypto rejects with when it cannot derive
 * the key.
 */
export function deriveContentKey(data: Uint8Array, password: string): Promise<Uint8Array> {
  return deriveKey(password, data.slice(MAGIC.length, MAGIC.length + SALT_LENGTH));
}

/**
 * The plaintext of encrypted `data` under `key`. Throws an error named `CONTENT_ERRORS.WRONG_PASSWORD`, whose cause is
 * the error of the cipher, when the key does not open the data or the bytes were altered.
 */
export function decryptWithKey(data: Uint8Array, key: Uint8Array): Uint8Array {
  const nonce = data.slice(MAGIC.length + SALT_LENGTH, HEADER_LENGTH);
  const ciphertext = data.slice(HEADER_LENGTH);

  const aead = chacha20poly1305(key, nonce, MAGIC);
  try {
    return aead.decrypt(ciphertext);
  } catch (error: unknown) {
    throw setErrorName(
      new Error('The password does not open the encrypted content', { cause: error }),
      CONTENT_ERRORS.WRONG_PASSWORD,
    );
  }
}

async function deriveKey(password: string, salt: Uint8Array): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', encoder.encode(password).buffer, 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      // The salt is sliced into its own buffer, never a SharedArrayBuffer, which the typing of `buffer` cannot tell.
      salt: salt.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    CONTENT_KEY_BYTES * 8,
  );
  return new Uint8Array(bits);
}
