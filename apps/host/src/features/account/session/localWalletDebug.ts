// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { getActiveServicesConfig } from '@dotli/config';
import type { DebugLocalAccount } from '@dotli/truapi-debug-ui';
import { productState } from '../../page/index.js';
import { authState } from './authState.js';
import { walletModeState } from './walletModeState.js';
import { saveCreatedAccount } from './createCoreStorage.js';
import { readNetworkLiteUsername } from './createLiteUsernameRefresh.js';
import { checkUsernameAvailability, claimLiteUsername } from './local-wallet-username.js';
import { readWalletAllowances } from './wallet-allowances.js';
import { adoptLocalUsername } from './localWalletCore.js';
import { acquireLocalSignerOwnership } from './localSignerOwnership.js';
import { siteWallet } from './siteWallet.js';
import { createRecoveryPhrase, toEntropy } from '../signIn/recoveryPhrase.js';
import { testAccountEnabled } from './testAccountPreference.js';

async function readOwnedAccount(identityAccountId: string) {
  const auth = authState.store.get();
  if (!walletModeState.isLocal() || auth.tag !== 'Connected' || auth.session.identityAccountId !== identityAccountId) {
    throw new Error('This account is not active in this tab. Reload to use it here.');
  }
  const owner = await acquireLocalSignerOwnership();
  owner.throwIfAborted();
  const wallet = await siteWallet.read();
  owner.throwIfAborted();
  if (wallet.status !== 'ok') {
    throw new Error('This account is no longer stored here. Reload to continue.');
  }
  return { owner, wallet };
}

export const localAccount: DebugLocalAccount = {
  createPhrase() {
    if (!testAccountEnabled.get()) {
      throw new Error('Enable test account creation in Settings first.');
    }
    return createRecoveryPhrase();
  },
  async saveNew(phrase) {
    const entropy = toEntropy(phrase);
    if (!testAccountEnabled.get() || entropy === null) {
      throw new Error('Create a new recovery phrase and try again.');
    }
    if (!(await saveCreatedAccount(entropy))) {
      return 'already-exists';
    }
    window.location.reload();
    return 'reloading';
  },
  identityAvailable: () => getActiveServicesConfig().identityBackendBaseUrl !== undefined,
  readUsername: readNetworkLiteUsername,
  async checkUsername(identityAccountId, base) {
    const { owner, wallet } = await readOwnedAccount(identityAccountId);
    owner.throwIfAborted();
    return checkUsernameAvailability(wallet.entropy, identityAccountId, base);
  },
  async claimUsername(identityAccountId, base, onStage) {
    const { owner, wallet } = await readOwnedAccount(identityAccountId);
    owner.throwIfAborted();
    const name = await claimLiteUsername({ entropy: wallet.entropy, identityAccountId, base, onStage, signal: owner });
    owner.throwIfAborted();
    await adoptLocalUsername(wallet, { identityAccountId, liteUsername: name }, owner);
    return name;
  },
  async readAllowances(identityAccountId, productId) {
    const product = productState.store.get();
    if (product.status !== 'loaded' || product.productId !== productId) {
      throw new Error('Open an app to read its allowances.');
    }
    const { owner, wallet } = await readOwnedAccount(identityAccountId);
    owner.throwIfAborted();
    const snapshot = await readWalletAllowances(wallet, identityAccountId, product.productId);
    owner.throwIfAborted();
    return snapshot;
  },
};
