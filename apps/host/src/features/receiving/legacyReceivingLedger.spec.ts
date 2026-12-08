// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { afterEach, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { HostNotificationReplaceReceiverRequest, type ReceivingWatch } from '@parity/truapi';
import {
  ReceivingAuthority,
  createNotificationReceiverCallbacks,
  receivingEventCodec,
  receivingRegistrationsCodec,
} from '@parity/truapi-host';
import init, { WasmNotificationReceiver } from '@parity/truapi-host/wasm/web';
import { openIdb, runIdbTransaction, waitForIdbRequest } from '@dotli/shared';

const NOW = Date.parse('2026-12-01T12:00:00Z');
const PRODUCT = 'receiver.paseo';
const REVISION = 1n;
const EVENT = '03'.repeat(32);
const AUTHORITY: ReceivingAuthority = {
  productId: PRODUCT,
  account: '11'.repeat(32),
  environment: 'paseo',
  artifact: '22'.repeat(32),
  genesis: '33'.repeat(32),
  generation: 1n,
  osPermission: true,
  transportReady: true,
};
const WATCH: ReceivingWatch = {
  id: 'inbox',
  genesis: AUTHORITY.genesis,
  channel: '44'.repeat(32),
  topics: ['55'.repeat(32)],
  senders: ['197f6b23e16c8532c6abc838facd5ea789be0c76b2920334039bfa8b3d368d61'],
  expiresAt: BigInt(NOW + 86_400_000),
  mutedUntil: 0n,
  route: '/inbox',
};

const DATABASE = 'truapi-browser-receiving';
const STORE = 'receiver';

// Produced by dotli 5b791ae3's WasmNotificationReceiver: enroll, ingest a signed event, confirm its display, sync.
const LEGACY_LEDGER = new URL('./fixtures/displayed-v025.scale.base64', import.meta.url);

async function openDatabase(factory: IDBFactory): Promise<IDBDatabase> {
  return openIdb({ factory, name: DATABASE, version: 1, upgrade: db => db.createObjectStore(STORE) });
}

function writeLedger(db: IDBDatabase, bytes: Uint8Array): Promise<void> {
  return runIdbTransaction({
    db,
    stores: STORE,
    mode: 'readwrite',
    body: transaction => transaction.objectStore(STORE).put(bytes, 'ledger'),
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

it('keeps pre-0.33 watches enrolled after restart and attributes a cold click to its displayed revision and scope', async () => {
  vi.spyOn(Date, 'now').mockReturnValue(NOW + 1_000);
  const module = new URL('./truapi_server_bg.wasm', import.meta.resolve('@parity/truapi-host/wasm/web'));
  await init({ module_or_path: await readFile(fileURLToPath(module)) });
  const factory = new IDBFactory();
  const initial = await openDatabase(factory);
  const legacyBytes = Uint8Array.from(Buffer.from(await readFile(LEGACY_LEDGER, 'utf8'), 'base64'));
  await writeLedger(initial, legacyBytes);
  initial.close();

  const reopened = await openDatabase(factory);
  let active = AUTHORITY;
  const receiver = new WasmNotificationReceiver(
    createNotificationReceiverCallbacks({
      receiverAuthority: product => (product === PRODUCT ? active : undefined),
      receiverConsent: () => {
        throw new Error('An unchanged watch must not ask again');
      },
      receiverChanged: () => undefined,
      async readReceivingState() {
        const request: IDBRequest<unknown> = reopened.transaction(STORE).objectStore(STORE).get('ledger');
        const value = await waitForIdbRequest(request);
        if (!(value instanceof Uint8Array)) {
          throw new Error('The browser did not restore the legacy receiving ledger');
        }
        return value;
      },
      writeReceivingState: bytes => writeLedger(reopened, bytes),
    }),
  );
  try {
    const replace = HostNotificationReplaceReceiverRequest.enc({ expectedRevision: REVISION, watches: [WATCH] });
    const reply = await receiver.commandForExecution(ReceivingAuthority.enc(active), 3, replace);
    expect(reply[0]).toBe(0); // SCALE Result::Ok
    expect(receivingRegistrationsCodec.dec(await receiver.receivingPending())).toEqual([
      expect.objectContaining({
        authority: AUTHORITY,
        revision: REVISION,
        enabled: true,
        syncPending: false,
        watches: [WATCH],
      }),
    ]);
    await expect(receiver.receivingActivate(PRODUCT, REVISION + 1n, EVENT)).rejects.toThrow(/Conflict/);
    for (const mismatch of [
      { account: '66'.repeat(32) },
      { artifact: '77'.repeat(32) },
      { environment: 'previewnet' },
    ]) {
      active = { ...AUTHORITY, ...mismatch };
      await expect(receiver.receivingActivate(PRODUCT, REVISION, EVENT)).rejects.toThrow(/Conflict/);
    }
    active = AUTHORITY;
    const click = await receiver.receivingActivate(PRODUCT, REVISION, EVENT);
    expect(receivingEventCodec.dec(click)).toMatchObject({
      revision: REVISION,
      eventId: EVENT,
      kind: 'Activation',
      route: WATCH.route,
    });
    expect(receivingEventCodec.dec(await receiver.receivingActivate(PRODUCT, REVISION, EVENT))).toBeUndefined();
  } finally {
    receiver.free();
    reopened.close();
  }
});
