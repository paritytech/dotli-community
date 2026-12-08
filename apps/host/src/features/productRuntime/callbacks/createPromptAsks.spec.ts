// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { asProductId } from '@parity/truapi';
import { afterEach, describe, expect, it, onTestFinished } from 'vitest';
import { resetAllStoresForTests } from '@dotli/shared/testing';
import type { PermissionAuthorizationStatus, ProductContext } from '@parity/truapi-host';
import { createBlockingModalCoordinator } from '../../../kit/createBlockingModalCoordinator.js';
import { createFakePrompts } from '../../permissions/prompts/hostPrompts.fake.js';
import { createPhoneRequestTracker } from '../../signing/index.js';
import { createPermissionAuthorizations } from '../../permissions/index.js';
import { createProductPermissions } from '../../permissions/index.js';
import { productState } from '../../page/index.js';
import { createPromptAsks } from './createPromptAsks.js';

const PRODUCT: ProductContext = {
  productId: asProductId('myapp.paseo'),
  executionKind: 'App',
};

afterEach(() => {
  resetAllStoresForTests();
});

describe('one core asks', () => {
  it('As a dotli integrator, I raise a user confirmation and a device permission prompt and the host shows them one at a time', async () => {
    // Given a connected core whose permission still needs the user's decision
    const scope = createBlockingModalCoordinator().createScope();
    onTestFinished(() => {
      scope.dispose();
    });
    const page = createFakePrompts();
    const registry = createPermissionAuthorizations();
    let status: PermissionAuthorizationStatus = 'NotDetermined';
    onTestFinished(
      registry.register('localhost:3000', {
        getPermissionAuthorizationStatuses: requests => Promise.resolve(requests.map(() => status)),
        setPermissionAuthorizationStatus: (_request, next) => {
          status = next;
          return Promise.resolve();
        },
      }),
    );
    const asks = createPromptAsks({
      prompts: page.prompts,
      permissions: { registry, product: createProductPermissions({ registry, product: productState.store }) },
      browser: { read: () => Promise.resolve('unknown'), request: () => null },
    })({
      product: { label: 'localhost:3000' },
      blockingModalScope: scope,
      phoneRequests: createPhoneRequestTracker(),
      ended: new AbortController().signal,
      isInService: () => true,
      sessionInMemory: false,
    });

    // When
    const accountAccess = asks.userConfirmation.confirmUserAction({
      tag: 'AccountAccess',
      value: {
        requestingProductId: asProductId('truapi-playground.dot'),
        targetProductId: asProductId('other-product.dot'),
      },
    });
    const notifications = asks.permissions.devicePermission(PRODUCT, 'Notifications');
    await page.waitForPrompt({
      matches: prompt => prompt.kind === 'review' && prompt.dialog.title === 'Account access',
    });

    // Then
    expect(page.listPending()).toHaveLength(1);

    // When
    page.chooseReviewButton('Allow');
    await page.waitForPrompt({ matches: prompt => prompt.kind === 'permission' });

    // Then
    await expect(accountAccess).resolves.toBe(true);
    expect(page.listPending()).toHaveLength(1);

    // When
    page.decide('granted');

    // Then
    await expect(notifications).resolves.toEqual('AllowAlways');
    expect(page.listPending()).toEqual([]);
  });
});
