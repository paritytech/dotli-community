// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { runIdbTransaction } from '@dotli/shared';
import { describe, it, expect, beforeEach } from 'vitest';
import {
  createScheduledNotifications,
  type ScheduledNotificationRecord,
  type ScheduledNotifications,
} from './scheduledNotifications.js';
import { NOTIFICATION_STORE } from './schema.js';
import { createMemoryIdb, type MemoryIdb } from './testing/index.js';

// Each test gets a fresh database, so no test sees another's records.
let idb: MemoryIdb;
let queue: ScheduledNotifications;

beforeEach(() => {
  idb = createMemoryIdb();
  queue = createScheduledNotifications({ idb });
});

async function listRecordsOf(productId: string): Promise<ScheduledNotificationRecord[]> {
  return (await queue.listAll()).filter(record => record.productId === productId);
}

function getTimeFromNow(ms: number): number {
  return Date.now() + ms;
}

function getTimeAgo(ms: number): number {
  return Date.now() - ms;
}

async function schedulePush(productId: string, text: string): Promise<void> {
  await queue.schedule({ productId, title: 'Acme', text, deeplink: null, scheduledAt: getTimeFromNow(60_000) });
}

async function holdGameReminder(productId: string, text: string, scheduledAt = getTimeFromNow(60_000)): Promise<void> {
  await queue.holdGameReminder({ productId, title: 'Jollity', text, scheduledAt });
}

function describeRecords(records: ScheduledNotificationRecord[]): string[] {
  return records.map(record => `${record.kind}:${record.text}`);
}

describe('schedule', () => {
  it('As a dapp, I schedule two notifications and get monotonic per-product ids starting at 1', async () => {
    // Given a product with no scheduled notifications

    // When the dapp schedules two
    const first = await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'first',
      deeplink: null,
      scheduledAt: getTimeFromNow(60_000),
    });
    const second = await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'second',
      deeplink: null,
      scheduledAt: getTimeFromNow(120_000),
    });

    // Then the ids increment from 1
    expect(first).toEqual({ ok: true, id: 1 });
    expect(second).toEqual({ ok: true, id: 2 });
  });

  it('As a dapp, I hit ScheduleLimitReached on the 21st pending notification for one product', async () => {
    // Given a product already at the per-product cap of 20
    for (let index = 0; index < 20; index += 1) {
      await queue.schedule({
        productId: 'acme.dot',
        title: 'Acme',
        text: `n=${String(index)}`,
        deeplink: null,
        scheduledAt: getTimeFromNow(60_000 + index),
      });
    }

    // When it schedules one more
    const overflow = await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'overflow',
      deeplink: null,
      scheduledAt: getTimeFromNow(120_000),
    });

    // Then the schedule is rejected with ScheduleLimitReached
    expect(overflow).toEqual({ ok: false, error: 'ScheduleLimitReached' });
  });

  it('As a dapp, I schedule for one product while another is at the cap and get its own id 1', async () => {
    // Given acme is at the cap of 20
    for (let index = 0; index < 20; index += 1) {
      await queue.schedule({
        productId: 'acme.dot',
        title: 'Acme',
        text: `n=${String(index)}`,
        deeplink: null,
        scheduledAt: getTimeFromNow(60_000 + index),
      });
    }

    // When a different product schedules
    const bravo = await queue.schedule({
      productId: 'bravo.dot',
      title: 'Bravo',
      text: 'ok',
      deeplink: null,
      scheduledAt: getTimeFromNow(60_000),
    });

    // Then it succeeds at its own id 1
    expect(bravo).toEqual({ ok: true, id: 1 });
  });

  it('As a dapp, I schedule again after a cancel and get a new id, not the cancelled one', async () => {
    // Given a scheduled notification that is then cancelled
    await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'a',
      deeplink: null,
      scheduledAt: getTimeFromNow(60_000),
    });
    await queue.cancel('acme.dot', 1);

    // When the dapp schedules again
    const second = await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'b',
      deeplink: null,
      scheduledAt: getTimeFromNow(60_000),
    });

    // Then the new id is 2, not the reclaimed 1
    expect(second).toEqual({ ok: true, id: 2 });
  });
});

describe('the cap of pending pushes', () => {
  it('As a dapp, I schedule my 20th push while I hold a game reminder and it is queued', async () => {
    // Given a product holding a game reminder and 19 pushes
    await holdGameReminder('acme.dot', 'game');
    for (let index = 0; index < 19; index += 1) {
      await schedulePush('acme.dot', `n=${String(index)}`);
    }

    // When it schedules its 20th push
    const twentieth = await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'twentieth',
      deeplink: null,
      scheduledAt: getTimeFromNow(120_000),
    });

    // Then the push is queued
    expect(twentieth).toEqual({ ok: true, id: 20 });
  });

  it('As a game product at the cap of pushes, I hold a game reminder and it is queued', async () => {
    // Given a product already at the cap of 20 pushes
    for (let index = 0; index < 20; index += 1) {
      await schedulePush('acme.dot', `n=${String(index)}`);
    }

    // When it holds a game reminder
    await holdGameReminder('acme.dot', 'game');

    // Then the reminder is queued
    expect(describeRecords(await listRecordsOf('acme.dot'))).toContain('gameReminder:game');
  });
});

describe('holdGameReminder', () => {
  it('As a game product, I hold a second game reminder and it replaces only my first', async () => {
    // Given acme holds a game reminder and a push, and bravo holds a game reminder
    await holdGameReminder('acme.dot', 'first');
    await schedulePush('acme.dot', 'push');
    await holdGameReminder('bravo.dot', 'bravo');

    // When acme holds another game reminder
    await holdGameReminder('acme.dot', 'second');

    // Then acme keeps its push and only the second reminder, and bravo's reminder stays
    expect(describeRecords(await listRecordsOf('acme.dot'))).toEqual(['push:push', 'gameReminder:second']);
    expect(describeRecords(await listRecordsOf('bravo.dot'))).toEqual(['gameReminder:bravo']);
  });
});

describe('cancelGameReminder', () => {
  it('As a game product, I cancel my game reminder twice and both resolve, leaving my push', async () => {
    // Given acme holds a game reminder and a push
    await holdGameReminder('acme.dot', 'game');
    await schedulePush('acme.dot', 'push');

    // When it cancels the game reminder twice
    await queue.cancelGameReminder('acme.dot');
    await queue.cancelGameReminder('acme.dot');

    // Then only the push remains
    expect(describeRecords(await listRecordsOf('acme.dot'))).toEqual(['push:push']);
  });
});

describe('cancel', () => {
  it('As a dapp, I cancel a pending notification and it is removed', async () => {
    // Given one pending notification
    await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'x',
      deeplink: null,
      scheduledAt: getTimeFromNow(60_000),
    });

    // When the dapp cancels it
    const removed = await queue.cancel('acme.dot', 1);

    // Then cancel reports success and the queue is empty
    expect(removed).toBe(true);
    expect(await listRecordsOf('acme.dot')).toEqual([]);
  });

  it('As a dapp, I cancel the same notification twice and the second is a no-op', async () => {
    // Given one pending notification
    await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'x',
      deeplink: null,
      scheduledAt: getTimeFromNow(60_000),
    });

    // When the dapp cancels it twice
    const first = await queue.cancel('acme.dot', 1);
    const second = await queue.cancel('acme.dot', 1);

    // Then the first removes it and the second is a no-op
    expect(first).toBe(true);
    expect(second).toBe(false);
  });

  it("As a dapp, I cannot cancel another product's notification", async () => {
    // Given acme has a pending notification
    await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'x',
      deeplink: null,
      scheduledAt: getTimeFromNow(60_000),
    });

    // When a different product tries to cancel id 1
    const removed = await queue.cancel('bravo.dot', 1);

    // Then nothing is removed and acme's notification survives
    expect(removed).toBe(false);
    expect(await listRecordsOf('acme.dot')).toHaveLength(1);
  });

  it('As a user, I can cancel my app alert but a different account cannot cancel it', async () => {
    // Given
    const activation = {
      product: 'acme.dot',
      account: '01'.repeat(32),
      network: 'testnet',
      artifact: 'verified-archive',
      entryUrl: 'https://host.example/',
    };
    await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'A private reminder',
      deeplink: '/inbox',
      scheduledAt: getTimeFromNow(60_000),
      activation,
    });

    // When
    const unowned = await queue.cancel('acme.dot', 1);
    const other = await queue.cancel('acme.dot', 1, { ...activation, account: '02'.repeat(32) });

    // Then
    expect(unowned).toBe(false);
    expect(other).toBe(false);
    expect(await listRecordsOf('acme.dot')).toEqual([expect.objectContaining({ activation })]);
    await expect(queue.cancel('acme.dot', 1, activation)).resolves.toBe(true);
    expect(await listRecordsOf('acme.dot')).toEqual([]);
  });
});

describe('allocateId', () => {
  it('As the immediate-fire path, I allocate an id without persisting a record', async () => {
    // Given a product with no scheduled notifications

    // When the immediate-fire path allocates an id
    const id = await queue.allocateId('acme.dot');

    // Then it gets id 1 and nothing is queued
    expect(id).toBe(1);
    expect(await listRecordsOf('acme.dot')).toEqual([]);
  });

  it('As the immediate-fire path, I allocate ids around a schedule and all share one monotonic counter', async () => {
    // Given an immediate allocation
    const allocated = await queue.allocateId('acme.dot');

    // When a scheduled notification and another allocation follow
    const scheduled = await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'x',
      deeplink: null,
      scheduledAt: getTimeFromNow(60_000),
    });
    const allocatedAgain = await queue.allocateId('acme.dot');

    // Then ids stay monotonic across both paths
    expect(allocated).toBe(1);
    expect(scheduled).toEqual({ ok: true, id: 2 });
    expect(allocatedAgain).toBe(3);
  });
});

describe('removeById', () => {
  it('As the scheduler, I remove a record by hostId and learn whether it existed', async () => {
    // Given one queued record
    await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'x',
      deeplink: null,
      scheduledAt: getTimeFromNow(60_000),
    });
    const [record] = await listRecordsOf('acme.dot');
    if (record === undefined) {
      throw new Error('expected the scheduled record');
    }

    // When removing it by hostId twice
    const first = await queue.removeById(record.hostId);
    const second = await queue.removeById(record.hostId);

    // Then the first reports it existed and the second does not
    expect(first).toBe(true);
    expect(second).toBe(false);
    expect(await listRecordsOf('acme.dot')).toEqual([]);
  });
});

describe('removeStale', () => {
  it('As the scheduler, I drop records older than the staleness cutoff and keep fresh ones', async () => {
    // Given one record older than the 24h window and one within it
    const dayMs = 24 * 60 * 60 * 1000;
    await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'old',
      deeplink: null,
      scheduledAt: getTimeAgo(dayMs + 60_000),
    });
    await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'fresh',
      deeplink: null,
      scheduledAt: getTimeAgo(60_000),
    });

    // When pruning stale records
    const removed = await queue.removeStale(Date.now());

    // Then only the stale one is gone
    expect(removed).toBe(1);
    const remaining = await listRecordsOf('acme.dot');
    expect(remaining.map(record => record.text)).toEqual(['fresh']);
  });

  it('As the scheduler, I drop a game reminder a minute past its start and keep pushes and newer reminders', async () => {
    // Given acme's reminder started over a minute ago, bravo's started 30s ago, and a push fell due 2 minutes ago
    const now = Date.now();
    await holdGameReminder('acme.dot', 'started', now - 61_000);
    await holdGameReminder('bravo.dot', 'starting', now - 30_000);
    await queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'push',
      deeplink: null,
      scheduledAt: now - 120_000,
    });

    // When pruning stale records
    const removed = await queue.removeStale(now);

    // Then only acme's started reminder is gone
    expect(removed).toBe(1);
    expect(describeRecords(await queue.listAll())).toEqual(['gameReminder:starting', 'push:push']);
  });
});

describe('a record stored before records had a kind', () => {
  it('As the scheduler, I list a record stored without a kind and read it as a push', async () => {
    // Given a push stored before records had a kind
    await runIdbTransaction({
      db: await idb.connect(),
      stores: NOTIFICATION_STORE,
      mode: 'readwrite',
      body: transaction => {
        transaction.objectStore(NOTIFICATION_STORE).add({
          perProductId: 1,
          productId: 'acme.dot',
          title: 'Acme',
          text: 'legacy',
          deeplink: null,
          scheduledAt: 1_000,
        });
      },
    });

    // When the scheduler lists the queue
    const records = await queue.listAll();

    // Then the record reads as a push
    expect(records).toEqual([
      {
        kind: 'push',
        hostId: 1,
        perProductId: 1,
        productId: 'acme.dot',
        title: 'Acme',
        text: 'legacy',
        deeplink: null,
        scheduledAt: 1_000,
      },
    ]);
  });
});

describe('a database connection that is closed', () => {
  it('As the scheduler, I schedule on a closed connection and the call rejects rather than hangs', async () => {
    // Given the cached connection has closed, as it does under an unloading page
    (await idb.connect()).close();

    // When the scheduler schedules a notification
    const scheduled = queue.schedule({
      productId: 'acme.dot',
      title: 'Acme',
      text: 'x',
      deeplink: null,
      scheduledAt: Date.now() + 60_000,
    });

    // Then the call rejects with that error
    await expect(scheduled).rejects.toMatchObject({ name: 'InvalidStateError' });
  });
});
