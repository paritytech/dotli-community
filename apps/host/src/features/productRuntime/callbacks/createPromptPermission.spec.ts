// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { asProductId } from '@parity/truapi';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi, type Mock } from 'vitest';
import { createDeferred } from '@dotli/shared';
import { resetAllStoresForTests } from '@dotli/shared/testing';
import type { ProductContext } from '@parity/truapi-host';
import type { PermissionAuthorizationStatus } from '@parity/truapi-host';
import { createPermissionAuthorizations, type PermissionAuthorizations } from '../../permissions/index.js';
import { createProductPermissions, type PermissionsChange, type ProductPermissions } from '../../permissions/index.js';
import { productState } from '../../page/index.js';
import {
  createBlockingModalCoordinator,
  type BlockingModalScope,
} from '../../../kit/createBlockingModalCoordinator.js';
import type { BrowserPermissions, BrowserPermissionStatus } from '../../permissions/index.js';
import { createPromptPermission } from './createPromptPermission.js';
import { SUBMIT_MAX_PER_WINDOW } from './createSubmitRateLimiter.js';
import type { GrantAnswer } from '../../permissions/index.js';
import { createFakePrompts, type FakePrompt, type FakePrompts } from '../../permissions/prompts/hostPrompts.fake.js';

const capture = vi.hoisted(() => ({ protected: false }));
vi.mock('../media/createMediaHost.js', () => ({ mediaOwnsCapture: () => capture.protected }));

type Params = {
  /** The product the prompts speak for, `myapp` by default. */
  label?: string;
  /** Where the prompts queue, a scope of a new coordinator by default. */
  scope?: BlockingModalScope;
  /** The browser's own permissions, which allow every read and have no prompt by default. */
  browser?: FakeBrowser;
};

type FakeBrowser = {
  read: Mock<BrowserPermissions['read']>;
  request: Mock<BrowserPermissions['request']>;
};

type PromptButton = 'Deny' | 'Always allow' | 'Allow once';

const PRODUCT: ProductContext = {
  productId: asProductId('myapp.paseo'),
  executionKind: 'App',
};

const DECISIONS: Record<PromptButton, GrantAnswer> = {
  Deny: 'denied',
  'Always allow': 'granted',
  'Allow once': 'granted-once',
};

let page: FakePrompts = createFakePrompts();
// Each test builds its own registry and store, so no registration carries over.
let registry: PermissionAuthorizations;
let store: ProductPermissions;
let unregisterMyapp: (() => void) | null = null;

beforeEach(() => {
  capture.protected = false;
  registry = createPermissionAuthorizations();
  store = createProductPermissions({ registry, product: productState.store });
  page = createFakePrompts();
  unregisterMyapp = registerTestProvider('myapp');
});

afterEach(() => {
  unregisterMyapp?.();
  unregisterMyapp = null;
  resetAllStoresForTests();
});

describe('device permission prompts', () => {
  it('skips the notification sheet for a core-verified trusted app but honors a saved refusal', async () => {
    onTestFinished(registerTestProvider('myapp', true));
    const permissions = createPrompts();
    await expect(permissions.devicePermission(PRODUCT, 'Notifications')).resolves.toBe('AllowOnce');
    await registry.setStatus({ label: 'myapp', permission: 'Notifications', status: 'denied' });
    await expect(permissions.devicePermission(PRODUCT, 'Notifications')).resolves.toBe('Deny');
    expect(page.listPending()).toEqual([]);
  });

  it.each(['Camera', 'Microphone'] as const)(
    'As an app user, raw %s access cannot set a lasting denial in protected Media',
    async device => {
      capture.protected = true;
      const changes = recordChanges();
      const browser = createFakeBrowser({ read: () => Promise.resolve('unknown') });
      await expect(createPrompts({ browser }).devicePermission(PRODUCT, device)).rejects.toThrow('owned by the host');
      expect(browser.read).not.toHaveBeenCalled();
      expect(changes).toEqual([]);
    },
  );
  it('As a product developer, I ask for OpenUrl and it is granted once without a prompt', async () => {
    // Given a product with no stored permissions and no prompt on show

    // When
    const answer = await createPrompts().devicePermission(PRODUCT, 'OpenUrl');

    // Then
    expect(answer).toBe('AllowOnce');
    expect(page.listPending()).toEqual([]);
  });

  it('As a product developer, I ask for NFC and it is denied without a prompt', async () => {
    // Given a product with no stored permissions and no prompt on show

    // When
    const answer = await createPrompts().devicePermission(PRODUCT, 'NFC');

    // Then
    expect(answer).toBe('Deny');
    expect(page.listPending()).toEqual([]);
  });

  it('As a product developer, I ask for the camera while the browser cannot say its status and it is granted once without a dot.li prompt', async () => {
    // Given
    const browser = createFakeBrowser({ read: () => Promise.resolve('unknown') });

    // When
    const answer = await createPrompts({ browser }).devicePermission(PRODUCT, 'Camera');

    // Then
    expect(answer).toBe('AllowOnce');
    expect(page.listPending()).toEqual([]);
  });

  it('As a product developer, I ask for a camera my user blocked in the browser and the ask rejects with nothing stored', async () => {
    // Given
    const recorded = recordChanges();
    const browser = createFakeBrowser({ read: () => Promise.resolve('denied') });

    // When
    const response = createPrompts({ browser }).devicePermission(PRODUCT, 'Camera');

    // Then
    await expect(response).rejects.toThrow('The browser blocks this device');
    expect(page.listPending()).toEqual([]);
    expect(recorded).toEqual([]);
  });
});

describe('remote permissions without a prompt', () => {
  it('As a product, I ask for BalanceAccess and the host refuses it unstored', async () => {
    // Given a product with no stored permissions
    const changes = recordChanges();

    // When
    const response = createPrompts().remotePermission(PRODUCT, { permission: { tag: 'BalanceAccess' } });

    // Then
    await expect(response).rejects.toThrow('This host does not serve the request');
    expect(changes).toEqual([]);
  });
});

describe('three-way permission prompts', () => {
  it.each([
    { button: 'Allow once', answer: 'AllowOnce' },
    { button: 'Always allow', answer: 'AllowAlways' },
    { button: 'Deny', answer: 'Deny' },
  ] as const)('returns $answer for $button without committing the core-owned grant', async ({ button, answer }) => {
    // Given
    const recorded = recordChanges();
    const response = createPrompts().remotePermission(PRODUCT, {
      permission: { tag: 'ChainSubmit' },
    });

    // When
    await clickPromptButton(button);
    const heard = await response;
    const stored = await registry.getStatus('myapp', 'ChainSubmit');

    // Then
    expect({ heard, stored, recorded }).toEqual({ heard: answer, stored: 'ask', recorded: [] });
  });

  it('As a user with a stored notification denial, I am asked for notifications and it is denied with a quiet blocked notice and no prompt', async () => {
    // Given
    await registry.setStatus({ label: 'myapp', permission: 'Notifications', status: 'denied' });

    // When
    const response = createPrompts().devicePermission(PRODUCT, 'Notifications');

    // Then
    await expect(response).resolves.toBe('Deny');
    expect(page.listPending()).toEqual([]);
    expect(page.notices).toEqual([expect.objectContaining({ tone: 'idle' })]);
  });

  it('As a user, I dismiss a notification prompt and no decision is recorded', async () => {
    // Given
    const response = createPrompts().devicePermission(PRODUCT, 'Notifications');
    await page.waitForPrompt();

    // When
    page.dismiss();
    const failure = await response.then(
      () => null,
      (error: unknown) => error,
    );
    const stored = await registry.getStatus('myapp', 'Notifications');

    // Then
    expect(failure).toMatchObject({ message: 'User dismissed permission dialog' });
    expect(stored).toBe('ask');
  });
});

describe('queued permission prompts', () => {
  it('As a product developer with notifications granted, I ask while another dialog is open and get my answer', async () => {
    // Given a dialog that holds the queue until the user answers it
    await registry.setStatus({ label: 'myapp', permission: 'Notifications', status: 'granted' });
    const scope = createBlockingModalCoordinator().createScope();
    void scope.enqueue(signal =>
      page.prompts.askPermission({ label: 'myapp', permission: 'ChainSubmit', signal, onApprove: () => undefined }),
    );
    await page.waitForPrompt();

    // When
    const response = createPrompts({ scope }).devicePermission(PRODUCT, 'Notifications');

    // Then
    await expect(response).resolves.toBe('AllowOnce');
    expect(page.getShown()).toMatchObject({ permission: 'ChainSubmit' });
  });
});

describe('the browser asked at approval', () => {
  it('As a dotli user, I allow notifications and the browser is asked inside my click before the product hears the answer', async () => {
    // Given the browser's notification prompt, which waits for the user
    const asked = createDeferred<BrowserPermissionStatus>();
    const browser = createFakeBrowser({ request: () => asked.promise });
    const response = createPrompts({ browser }).devicePermission(PRODUCT, 'Notifications');
    await page.waitForPrompt();

    // When
    page.decide('granted');
    const heardBeforeBrowser = await Promise.race([response, untilPromisesSettled().then(() => 'pending')]);

    // Then
    expect(browser.request.mock.calls).toEqual([['Notifications']]);
    expect(heardBeforeBrowser).toBe('pending');

    // When
    asked.resolve('granted');

    // Then
    await expect(response).resolves.toBe('AllowAlways');
  });

  it('As a dotli user, I deny a permission and the browser is not asked', async () => {
    // Given
    const browser = createFakeBrowser();
    const response = createPrompts({ browser }).devicePermission(PRODUCT, 'Notifications');

    // When
    await clickPromptButton('Deny');
    await response;

    // Then
    expect(browser.request).not.toHaveBeenCalled();
  });

  it('returns a core-owned denial when the user restricts blocked notifications', async () => {
    // Given a browser that blocks notifications
    const recorded = recordChanges();
    const browser = createFakeBrowser({ request: () => Promise.resolve('denied') });
    const response = createPrompts({ browser }).devicePermission(PRODUCT, 'Notifications');
    await clickPromptButton('Always allow');
    await page.waitForPrompt({ matches: isBrowserBlock });

    // When
    page.answerBrowserBlock('restrict');
    const heard = await response;
    const stored = await registry.getStatus('myapp', 'Notifications');

    // Then
    expect({ heard, stored, recorded }).toEqual({ heard: 'Deny', stored: 'ask', recorded: [] });
  });

  it('As a dotli user, I allow notifications my browser blocks and close the warning, and the grant stands', async () => {
    // Given a browser that blocks notifications
    const browser = createFakeBrowser({ request: () => Promise.resolve('denied') });
    const response = createPrompts({ browser }).devicePermission(PRODUCT, 'Notifications');
    await clickPromptButton('Always allow');
    await page.waitForPrompt({ matches: isBrowserBlock });

    // When
    page.dismiss();

    // Then
    await expect(response).resolves.toBe('AllowAlways');
  });

  it("As a dotli integrator, I dispose the prompt scope while the browser asks and the product's ask rejects with an AbortError", async () => {
    // Given the browser's notification prompt, which waits for the user after they allowed it
    const asked = createDeferred<BrowserPermissionStatus>();
    const browser = createFakeBrowser({ request: () => asked.promise });
    const scope = createBlockingModalCoordinator().createScope();
    const response = createPrompts({ browser, scope }).devicePermission(PRODUCT, 'Notifications');
    await clickPromptButton('Always allow');

    // When
    scope.dispose();
    asked.resolve('granted');

    // Then
    await expect(response).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('JAM peer permission prompts', () => {
  const genesis = `0x${'35'.repeat(31)}ff` as const;
  const request = { permission: { tag: 'JamPeers', value: { genesis } } } as const;

  it.each([
    ['granted', 'AllowAlways'],
    ['granted-once', 'AllowOnce'],
    ['denied', 'Deny'],
  ] as const)('returns %s for the requested JAM network without an administrative write', async (answer, decision) => {
    const recorded = recordChanges();
    const response = createPrompts().remotePermission(PRODUCT, request);
    await expect(page.waitForPrompt()).resolves.toEqual({ kind: 'jamPeers', label: 'myapp', genesis });
    page.decideJamPeers(answer);

    await expect(response).resolves.toBe(decision);
    expect(recorded).toEqual([]);
  });

  it('leaves JAM consent undetermined after dismissal', async () => {
    const recorded = recordChanges();
    const response = createPrompts().remotePermission(PRODUCT, request);
    await page.waitForPrompt();
    page.dismiss();

    await expect(response).rejects.toThrow('User dismissed permission dialog');
    expect(recorded).toEqual([]);
  });
});

describe('prompt rate limiting', () => {
  it('As a dotli integrator, I spend the prompt budget on one permission and a prompt for another is rate limited', async () => {
    // Given notification prompts granted once, so each one asks again, until they spend the whole window budget
    const permissions = createPrompts();
    for (let prompt = 0; prompt < SUBMIT_MAX_PER_WINDOW; prompt += 1) {
      const answer = permissions.devicePermission(PRODUCT, 'Notifications');
      await clickPromptButton('Allow once');
      await answer;
    }

    // When
    const overBudget = permissions.remotePermission(PRODUCT, { permission: { tag: 'ChainSubmit' } });

    // Then it shares that budget and is rate limited instead of showing one modal over the budget
    await expect(overBudget).rejects.toThrow('Permission prompt rate limited');
    expect(page.listPending()).toEqual([]);
  });
});

/** The prompt adapters over the fake prompts and this test's permissions. */
function createPrompts({
  label = 'myapp',
  scope = createBlockingModalCoordinator().createScope(),
  browser = createFakeBrowser(),
}: Params = {}): ReturnType<typeof createPromptPermission> {
  return createPromptPermission({
    core: { product: { label }, blockingModalScope: scope },
    prompts: page.prompts,
    permissions: { registry },
    browser,
  });
}

/** The browser's own permissions, which allow every read and have no prompt unless the test gives them. */
function createFakeBrowser({
  read = () => Promise.resolve('granted'),
  request = () => null,
}: Partial<Pick<BrowserPermissions, 'read' | 'request'>> = {}): FakeBrowser {
  return { read: vi.fn(read), request: vi.fn(request) };
}

function isBrowserBlock(prompt: FakePrompt): boolean {
  return prompt.kind === 'browserBlock';
}

/**
 * Resolves after one macrotask turn, so every promise reaction queued now, and every one those queue in turn, has run.
 * It waits for no time.
 */
function untilPromisesSettled(): Promise<void> {
  return new Promise(resolve => {
    setImmediate(resolve);
  });
}

/** Records every change the product's permissions announce until the test finishes. */
function recordChanges(): PermissionsChange[] {
  const changes: PermissionsChange[] = [];
  onTestFinished(
    store.subscribeChanges(change => {
      changes.push(change);
    }),
  );
  return changes;
}

/** A core provider for `label` that keeps every status set on it, keyed by its request. */
function registerTestProvider(label: string, trustedRemotePermissions = false): () => void {
  const statuses = new Map<string, PermissionAuthorizationStatus>();
  return registry.register(label, {
    productId: PRODUCT.productId,
    trustedRemotePermissions,
    getPermissionAuthorizationStatuses(requests) {
      return Promise.resolve(requests.map(request => statuses.get(JSON.stringify(request)) ?? 'NotDetermined'));
    },
    setPermissionAuthorizationStatus(request, status) {
      const key = JSON.stringify(request);
      if (status === 'NotDetermined') {
        statuses.delete(key);
      } else {
        statuses.set(key, status);
      }
      return Promise.resolve();
    },
  });
}

/** Presses the permission dialog's button with this label, once the dialog is up. */
async function clickPromptButton(text: PromptButton): Promise<void> {
  await page.waitForPrompt({ matches: prompt => prompt.kind === 'permission' });
  page.decide(DECISIONS[text]);
}
