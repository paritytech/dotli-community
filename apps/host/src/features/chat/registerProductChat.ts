// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { ProductId } from '@parity/truapi';
import type { WorkerExecution } from '@parity/truapi-host';
import { chatConnections } from './createChatConnections.js';
import { readChatImage, type ProductImageRead } from './readChatImage.js';

/** Routes the page's existing chat to the execution the core reports as ready. */
export function registerProductChat(
  productId: ProductId,
  execution: WorkerExecution,
  readImage: ProductImageRead,
): () => void {
  return chatConnections.register(productId, {
    publish: action => execution.publishChatAction(action),
    publishRendererAction: action => execution.publishRendererAction(action),
    render: (request, sink) => execution.render(request, sink),
    loadImage: (source, signal) => readChatImage(source, readImage, signal),
  });
}
