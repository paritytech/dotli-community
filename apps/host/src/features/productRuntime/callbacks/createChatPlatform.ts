// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The product side of chat. The core checks the product's access before it forwards a call here.

import type { ChatPlatform } from '@parity/truapi-host';
import type { ChatRoomConfig, ChatRoomFooter, HostChatListSubscribeItem } from '@parity/truapi';
import { base64 } from '@scure/base';
import {
  chatStore,
  ImageUnavailableError,
  type ChatStore,
  type ChatRoomFooter as StoredFooter,
} from '../../chat/index.js';
import { createResultStream } from './createResultStream.js';
import { followChatRooms } from './followChatRooms.js';

const HOSTED_ROOM_CONFIG: ChatRoomConfig = { productSource: false, reactionDetails: false };

type Params = {
  /** The chat the product's rooms, bots and messages live in. The page's chat store by default. */
  chat?: ChatStore;
};

/**
 * Serves the product side of chat over the chat store. Each call rejects as the store's call does. The room list
 * stream yields one error item when a read fails, and the stream then ends.
 */
export function createChatPlatform({ chat = chatStore }: Params = {}): Required<ChatPlatform> {
  return {
    async createChatRoom({ productId }, roomId, { name, icon, config }) {
      // The web bridge only encodes successful registration statuses, so unsupported requests reject here.
      if (config.productSource || config.reactionDetails) {
        throw new Error('This host does not support the requested chat room configuration');
      }

      if ((await chat.roomParticipation(productId, roomId)) === 'Bot') {
        throw new Error('This product does not host the chat room');
      }

      let storedIcon = '';
      if (icon !== undefined) {
        try {
          const image = await chat.loadImage(productId, icon, new AbortController().signal);
          storedIcon = `data:${image.type};base64,${base64.encode(image.bytes)}`;
        } catch (error) {
          if (!(error instanceof ImageUnavailableError)) {
            throw error;
          }
        }
      }
      return chat.createRoom(productId, { roomId, name, icon: storedIcon });
    },

    async chatRoom({ productId }, roomId) {
      const participation = await chat.roomParticipation(productId, roomId);
      if (participation === 'RoomHost') {
        return { tag: 'Hosted', value: { config: HOSTED_ROOM_CONFIG } };
      }
      return { tag: participation === 'Bot' ? 'Bot' : 'Unknown' };
    },

    // The generated web bridge requires all methods once Chat is provided.
    setChatRoomMetadata: () => Promise.resolve('Unsupported'),
    setChatRoomPreview: () => Promise.resolve('Unsupported'),
    deleteChatRoom: () => Promise.resolve('Unsupported'),
    updateChatFeed: () => Promise.resolve({ tag: 'Unsupported' }),

    async setChatRoomFooter(product, request) {
      await chat.setRoomFooter({
        productId: product.productId,
        roomId: request.roomId,
        footer: toStoredFooter(request.footer),
      });
    },

    async registerChatBot(product, request) {
      const status = await chat.registerBot(product.productId, {
        botId: request.botId,
        name: request.name,
        icon: request.icon,
      });
      return { status };
    },

    async postChatMessage(product, request) {
      const messageId = await chat.postProductMessage({
        productId: product.productId,
        roomId: request.roomId,
        content: request.payload,
      });
      return { messageId };
    },

    subscribeChatRooms(product) {
      return createResultStream<HostChatListSubscribeItem>([], (push, pushError) =>
        followChatRooms({ chat, productId: product.productId, push, pushError }),
      );
    },
  };
}

/** The footer a room stores for the one a product sets. A card is copied, so the room holds no wire object. */
function toStoredFooter(footer: ChatRoomFooter): StoredFooter {
  if (typeof footer === 'string') {
    return footer;
  }
  if (footer.tag === 'Card') {
    const { messageType, payload } = footer.value;
    return { tag: 'Card', value: { messageType, payload } };
  }
  return footer.tag;
}
