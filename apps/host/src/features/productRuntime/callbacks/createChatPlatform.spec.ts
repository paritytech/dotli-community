// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { asProductId, type HostChatCreateRoomRequest } from '@parity/truapi';
import { describe, expect, it, onTestFinished } from 'vitest';
import type { ProductContext } from '@parity/truapi-host';
import { createChatPlatform } from './createChatPlatform.js';
import { createChatConnections } from '../../chat/index.js';
import { createChatStore } from '../../chat/index.js';
import { createMemoryChatRepo } from '../../chat/createChatStore.fake.js';
import { yielded } from '../../../testing/fixtures.js';

const PRODUCT: ProductContext = { productId: asProductId('chatty.dot'), executionKind: 'Worker' };
const OTHER: ProductContext = { productId: asProductId('other.dot'), executionKind: 'Worker' };

describe('chat platform', () => {
  it('As a product developer, I create rooms and my room list stream hears only mine', async () => {
    // Given
    const chat = createChatStore({ repo: createMemoryChatRepo(), connections: createChatConnections() });
    const platform = createChatPlatform({ chat });
    const stream = platform.subscribeChatRooms(PRODUCT)[Symbol.asyncIterator]();
    onTestFinished(async () => {
      await stream.return?.();
    });
    const initial = await stream.next();

    // When
    await platform.createChatRoom(OTHER, 'elsewhere', buildRoom('elsewhere'));
    await platform.createChatRoom(PRODUCT, 'main', buildRoom('main'));
    const changed = await stream.next();

    // Then
    expect([initial, changed].map(step => yielded(step)._unsafeUnwrap())).toEqual([
      { rooms: [] },
      { rooms: [{ roomId: 'main', participatingAs: 'RoomHost' }] },
    ]);
  });

  it('looks up a hosted room or bot only within the requesting product', async () => {
    const repo = createMemoryChatRepo();
    const platform = createChatPlatform({ chat: createChatStore({ repo, connections: createChatConnections() }) });
    await platform.createChatRoom(PRODUCT, 'main', buildRoom('main'));
    await platform.registerChatBot(PRODUCT, { botId: 'helper', name: 'Helper', icon: '' });

    await expect(platform.chatRoom(PRODUCT, 'main')).resolves.toEqual({
      tag: 'Hosted',
      value: { config: { productSource: false, reactionDetails: false } },
    });
    await expect(platform.chatRoom(PRODUCT, 'helper')).resolves.toEqual({ tag: 'Bot' });
    await expect(platform.chatRoom(OTHER, 'main')).resolves.toEqual({ tag: 'Unknown' });
    await expect(platform.chatRoom(OTHER, 'helper')).resolves.toEqual({ tag: 'Unknown' });
  });

  it('does not replace a hosted room with an unsupported configuration', async () => {
    const repo = createMemoryChatRepo();
    const platform = createChatPlatform({ chat: createChatStore({ repo, connections: createChatConnections() }) });
    await platform.createChatRoom(PRODUCT, 'main', buildRoom('main'));

    const request = buildRoom('renamed');
    request.config.productSource = true;
    await expect(platform.createChatRoom(PRODUCT, 'main', request)).rejects.toThrow('configuration');
    expect(repo.rooms).toMatchObject([{ roomId: 'main', name: 'main' }]);
  });

  it('does not create a room over a bot registered by the product', async () => {
    const repo = createMemoryChatRepo();
    const platform = createChatPlatform({ chat: createChatStore({ repo, connections: createChatConnections() }) });
    await platform.registerChatBot(PRODUCT, { botId: 'helper', name: 'Helper', icon: '' });

    await expect(platform.createChatRoom(PRODUCT, 'helper', buildRoom('helper'))).rejects.toThrow(
      'does not host the chat room',
    );
    expect(repo.rooms).toEqual([]);
  });

  it('creates a room even if its optional icon cannot be loaded', async () => {
    const repo = createMemoryChatRepo();
    const platform = createChatPlatform({ chat: createChatStore({ repo, connections: createChatConnections() }) });

    await expect(
      platform.createChatRoom(PRODUCT, 'main', { ...buildRoom('main'), icon: { tag: 'Archive', value: 'icon.png' } }),
    ).resolves.toBe('New');
    expect(repo.rooms).toMatchObject([{ roomId: 'main', icon: '' }]);
  });

  it('As a product developer, I set the footer of my room and it is stored on the room', async () => {
    // Given
    const repo = createMemoryChatRepo();
    const platform = createChatPlatform({ chat: createChatStore({ repo, connections: createChatConnections() }) });
    await platform.createChatRoom(PRODUCT, 'main', buildRoom('main'));

    // When
    await platform.setChatRoomFooter(PRODUCT, { roomId: 'main', footer: { tag: 'Empty' } });

    // Then
    expect(repo.rooms).toMatchObject([{ productId: PRODUCT.productId, roomId: 'main', footer: 'Empty' }]);
  });

  it('As a product developer, I set a card as the footer of my room and it is stored on the room', async () => {
    // Given
    const repo = createMemoryChatRepo();
    const platform = createChatPlatform({ chat: createChatStore({ repo, connections: createChatConnections() }) });
    await platform.createChatRoom(PRODUCT, 'main', buildRoom('main'));

    // When
    await platform.setChatRoomFooter(PRODUCT, {
      roomId: 'main',
      footer: { tag: 'Card', value: { messageType: 'poll', payload: '0x00' } },
    });

    // Then
    expect(repo.rooms[0]?.footer).toEqual({ tag: 'Card', value: { messageType: 'poll', payload: '0x00' } });
  });

  it("As a product developer, I set the footer of another product's room and the call fails", async () => {
    // Given
    const repo = createMemoryChatRepo();
    const platform = createChatPlatform({ chat: createChatStore({ repo, connections: createChatConnections() }) });
    await platform.createChatRoom(OTHER, 'main', buildRoom('main'));

    // When
    const set = platform.setChatRoomFooter(PRODUCT, { roomId: 'main', footer: 'Empty' });

    // Then
    await expect(set).rejects.toThrow('No chat room main');
    expect(repo.rooms[0]?.footer).toBeUndefined();
  });

  it('As a product developer whose rooms change during a read, I follow my rooms and my stream ends on the newest list after one more read', async () => {
    // Given a repo whose room reads wait for the test
    const repo = createMemoryChatRepo();
    repo.reads.hold.rooms = true;
    const chat = createChatStore({ repo, connections: createChatConnections() });
    const platform = createChatPlatform({ chat });
    const stream = platform.subscribeChatRooms(PRODUCT)[Symbol.asyncIterator]();
    onTestFinished(async () => {
      await stream.return?.();
    });
    const first = stream.next();

    // When two rooms are created while the first read waits, and the reads then land
    await platform.createChatRoom(PRODUCT, 'a', buildRoom('a'));
    await platform.createChatRoom(PRODUCT, 'b', buildRoom('b'));
    repo.reads.releaseOne();
    const firstList = await first;
    const second = stream.next();
    await repo.reads.holding(1);
    repo.reads.releaseOne();
    const secondList = await second;

    // Then
    expect([firstList, secondList].map(step => yielded(step)._unsafeUnwrap())).toEqual([
      { rooms: [] },
      {
        rooms: [
          { roomId: 'a', participatingAs: 'RoomHost' },
          { roomId: 'b', participatingAs: 'RoomHost' },
        ],
      },
    ]);
    expect(repo.reads.count.rooms).toBe(2);
  });

  it('As a product developer, I stop listening to my rooms and a read queued behind a running one is not made', async () => {
    // Given a read that waits for the test, and a change that queues another behind it
    const repo = createMemoryChatRepo();
    repo.reads.hold.rooms = true;
    const chat = createChatStore({ repo, connections: createChatConnections() });
    const platform = createChatPlatform({ chat });
    const stream = platform.subscribeChatRooms(PRODUCT)[Symbol.asyncIterator]();
    await repo.reads.holding(1);
    await platform.createChatRoom(PRODUCT, 'a', buildRoom('a'));

    // When the product stops listening, then the running read lands, with any later read let through at once, and a
    // second subscription's first list arrives after that landing was handled
    await stream.return?.();
    repo.reads.hold.rooms = false;
    const landed = repo.reads.waitForLanded(1);
    repo.reads.releaseOne();
    await landed;
    const second = platform.subscribeChatRooms(PRODUCT)[Symbol.asyncIterator]();
    onTestFinished(async () => {
      await second.return?.();
    });
    await second.next();

    // Then one read for each subscription
    expect(repo.reads.count.rooms).toBe(2);
  });

  it('As a product developer whose room list cannot be read, I follow my rooms and my stream ends on the error with no read after', async () => {
    // Given a repo whose room reads fail
    const repo = createMemoryChatRepo();
    repo.reads.error.rooms = new Error('rooms unreadable');
    const chat = createChatStore({ repo, connections: createChatConnections() });
    const platform = createChatPlatform({ chat });
    const stream = platform.subscribeChatRooms(PRODUCT)[Symbol.asyncIterator]();
    onTestFinished(async () => {
      await stream.return?.();
    });

    // When the first read fails, then a room is created
    const failed = await stream.next();
    const end = await stream.next();
    await platform.createChatRoom(PRODUCT, 'a', buildRoom('a'));

    // Then
    expect(yielded(failed)._unsafeUnwrapErr()).toEqual({ reason: 'rooms unreadable' });
    expect(end.done).toBe(true);
    expect(repo.reads.count.rooms).toBe(1);
  });

  it('As a product developer, I register a bot and post a message and both are stored for my product', async () => {
    // Given
    const repo = createMemoryChatRepo();
    const platform = createChatPlatform({ chat: createChatStore({ repo, connections: createChatConnections() }) });

    // When
    const bot = await platform.registerChatBot(PRODUCT, { botId: 'helper', name: 'Helper', icon: '' });
    const posted = await platform.postChatMessage(PRODUCT, {
      roomId: 'helper',
      payload: { tag: 'Text', value: { text: 'hi' } },
    });

    // Then
    expect(bot).toEqual({ status: 'New' });
    expect(repo.messages).toMatchObject([{ productId: 'chatty.dot', roomId: 'helper', messageId: posted.messageId }]);
  });
});

function buildRoom(source: string): HostChatCreateRoomRequest {
  return {
    roomIdSource: source,
    name: source,
    config: { productSource: false, reactionDetails: false },
  };
}
