// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from 'vitest';
import { CONTENT_ERRORS, type ArchiveFiles } from '@dotli/content';
import { setErrorName } from '@dotli/shared';

import { createDecryptIfNeeded, type CreateDecryptIfNeededParams } from './createDecryptIfNeeded.js';

type KeyStore = CreateDecryptIfNeededParams['keys'];

type Visitor = {
  /** The page the decrypt runs against, answered as this visitor would. */
  deps: CreateDecryptIfNeededParams;
  /** The error each prompt showed, in order. */
  prompts: (string | undefined)[];
  /** How often the host's loading screen was ended. */
  dismissed: () => number;
  /** What the decrypt asked of the page, in order. */
  steps: string[];
};

const CID = 'bafyEncrypted';
const CIPHERTEXT = new Uint8Array([1, 2, 3]);
const FILES: ArchiveFiles = { 'index.html': new TextEncoder().encode('<html></html>') };
const SECRET_KEY = new Uint8Array([42]);

/** An in-memory key store that holds one key and the CID it opened, and lists every key it was asked to keep. */
function createKeyStore(): KeyStore & { kept: Uint8Array[] } {
  let current: { cid: string; key: Uint8Array } | null = null;
  const kept: Uint8Array[] = [];
  return {
    read: cid => Promise.resolve(current?.cid === cid ? current.key : null),
    keep(cid, key) {
      kept.push(key);
      current = { cid, key };
    },
    drop() {
      current = null;
    },
    kept,
  };
}

function createWrongPasswordError(): Error {
  return setErrorName(new Error('The password does not open the encrypted content'), CONTENT_ERRORS.WRONG_PASSWORD);
}

/**
 * A visitor who types `passwords` in turn, in a browser that remembers keys in `keys`. Only `secret` opens the
 * content, and a corrupt archive fails any password.
 */
function createVisitor(passwords: string[], options: { corrupt?: boolean; keys?: KeyStore } = {}): Visitor {
  const prompts: (string | undefined)[] = [];
  let dismissed = 0;
  const steps: string[] = [];
  const decryption = {
    keys: options.keys ?? createKeyStore(),
    deriveKey(_data: Uint8Array, password: string): Promise<Uint8Array> {
      return Promise.resolve(password === 'secret' ? SECRET_KEY : new TextEncoder().encode(password));
    },
    decryptWithKey(_data: Uint8Array, key: Uint8Array): Uint8Array {
      if (options.corrupt === true) {
        throw new Error('ciphertext is truncated');
      }
      if (key !== SECRET_KEY) {
        throw createWrongPasswordError();
      }
      return new Uint8Array([9]);
    },
  };
  const deps: CreateDecryptIfNeededParams = {
    ...decryption,
    prompt({ error } = {}) {
      steps.push('prompt');
      prompts.push(error);
      const password = passwords.shift();
      return password === undefined ? new Promise<string>(() => undefined) : Promise.resolve(password);
    },
    dismissHostLoading() {
      steps.push('dismiss');
      dismissed += 1;
    },
    isEncrypted: data => data === CIPHERTEXT,
    parseIpfsResponse: () => Promise.resolve(FILES),
  };
  return { deps, prompts, dismissed: () => dismissed, steps };
}

describe('createDecryptIfNeeded', () => {
  it('As a visitor, I enter a wrong password and am asked again, and the right one opens the content', async () => {
    // Given
    const { deps, prompts, dismissed } = createVisitor(['guess', 'secret']);
    const decryptIfNeeded = createDecryptIfNeeded(deps);

    // When
    const files = await decryptIfNeeded(CIPHERTEXT, CID);

    // Then
    expect(files).toBe(FILES);
    expect(prompts).toEqual([undefined, 'Wrong password. Please try again.']);
    expect(dismissed()).toBe(1);
  });

  it('As a visitor of encrypted content, I open it and the loading screen goes once, before the prompt asks me', async () => {
    // Given
    const { deps, steps } = createVisitor(['guess', 'secret']);
    const decryptIfNeeded = createDecryptIfNeeded(deps);

    // When
    await decryptIfNeeded(CIPHERTEXT, CID);

    // Then
    expect(steps).toEqual(['dismiss', 'prompt', 'prompt']);
  });

  it('As a visitor, I open a corrupt archive and it fails at once rather than asking me again', async () => {
    // Given
    const { deps, prompts } = createVisitor(['secret'], { corrupt: true });
    const decryptIfNeeded = createDecryptIfNeeded(deps);

    // When
    const opened = decryptIfNeeded(CIPHERTEXT, CID);

    // Then
    await expect(opened).rejects.toThrow('ciphertext is truncated');
    expect(prompts).toHaveLength(1);
  });

  it('As a visitor, I fetch the same content again in my tab and it opens without a second prompt', async () => {
    // Given
    const forgetful: KeyStore = { read: () => Promise.resolve(null), keep: () => undefined, drop: () => undefined };
    const { deps, prompts } = createVisitor(['secret'], { keys: forgetful });
    const decryptIfNeeded = createDecryptIfNeeded(deps);
    await decryptIfNeeded(CIPHERTEXT, CID);

    // When
    const files = await decryptIfNeeded(CIPHERTEXT, CID);

    // Then
    expect(files).toBe(FILES);
    expect(prompts).toHaveLength(1);
  });

  it('As a visitor who opened a password protected app, I open it again in a new tab and it opens without asking me', async () => {
    // Given
    const keys = createKeyStore();
    const firstTab = createVisitor(['secret'], { keys });
    await createDecryptIfNeeded(firstTab.deps)(CIPHERTEXT, CID);
    const secondTab = createVisitor(['secret'], { keys });
    const decryptInSecondTab = createDecryptIfNeeded(secondTab.deps);

    // When
    const files = await decryptInSecondTab(CIPHERTEXT, CID);

    // Then
    expect(files).toBe(FILES);
    expect(secondTab.prompts).toEqual([]);
  });

  it('As a visitor whose host forgot the key while my tab stayed open, I fetch the content again and it opens without asking me', async () => {
    // Given
    const keys = createKeyStore();
    keys.keep(CID, SECRET_KEY);
    const { deps, prompts } = createVisitor(['secret'], { keys });
    const decryptIfNeeded = createDecryptIfNeeded(deps);
    await decryptIfNeeded(CIPHERTEXT, CID);
    keys.drop(CID);

    // When
    const files = await decryptIfNeeded(CIPHERTEXT, CID);

    // Then
    expect(files).toBe(FILES);
    expect(prompts).toEqual([]);
  });

  it('As a visitor, I enter a wrong password and only the right one I enter after is remembered', async () => {
    // Given
    const keys = createKeyStore();
    const { deps } = createVisitor(['guess', 'secret'], { keys });
    const decryptIfNeeded = createDecryptIfNeeded(deps);

    // When
    await decryptIfNeeded(CIPHERTEXT, CID);

    // Then
    expect(keys.kept).toEqual([SECRET_KEY]);
  });

  it.each([
    { remembered: 'a key for other content', cid: 'bafyOldRelease', key: SECRET_KEY },
    { remembered: 'a key that does not open the content', cid: CID, key: new Uint8Array([7]) },
  ])(
    'As a visitor with $remembered, I am asked once with no error and the right password is remembered',
    async ({ cid, key }) => {
      // Given
      const keys = createKeyStore();
      keys.keep(cid, key);
      const { deps, prompts } = createVisitor(['secret'], { keys });
      const decryptIfNeeded = createDecryptIfNeeded(deps);

      // When
      const files = await decryptIfNeeded(CIPHERTEXT, CID);
      const remembered = await keys.read(CID);

      // Then
      expect(files).toBe(FILES);
      expect(prompts).toEqual([undefined]);
      expect(remembered).toBe(SECRET_KEY);
    },
  );

  it('As a visitor whose remembered key no longer opens the content, I am asked and the key is forgotten', async () => {
    // Given
    const dropped: string[] = [];
    const keys: KeyStore = {
      read: () => Promise.resolve(new Uint8Array([7])),
      keep: () => undefined,
      drop: cid => {
        dropped.push(cid);
      },
    };
    const { deps } = createVisitor(['secret'], { keys });
    const decryptIfNeeded = createDecryptIfNeeded(deps);

    // When
    await decryptIfNeeded(CIPHERTEXT, CID);

    // Then
    expect(dropped).toEqual([CID]);
  });

  it('As a visitor with a remembered key whose content is corrupt, I open it and it fails without asking me', async () => {
    // Given
    const keys = createKeyStore();
    keys.keep(CID, SECRET_KEY);
    const { deps, prompts } = createVisitor(['secret'], { corrupt: true, keys });
    const decryptIfNeeded = createDecryptIfNeeded(deps);

    // When
    const opened = decryptIfNeeded(CIPHERTEXT, CID);

    // Then
    await expect(opened).rejects.toThrow('ciphertext is truncated');
    expect(prompts).toEqual([]);
  });

  it('As a visitor, I open content that is not encrypted and it passes through without a prompt', async () => {
    // Given
    const { deps, prompts, steps } = createVisitor([]);
    const decryptIfNeeded = createDecryptIfNeeded(deps);

    // When
    const files = await decryptIfNeeded(new Uint8Array([7]), CID);

    // Then
    expect(files).toBeNull();
    expect(prompts).toEqual([]);
    expect(steps).toEqual([]);
  });
});
