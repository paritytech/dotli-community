// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { CarWriter } from '@ipld/car';
import * as dagPb from '@ipld/dag-pb';
import type { PBLink } from '@ipld/dag-pb';
import type { Page } from '@playwright/test';
import { UnixFS } from 'ipfs-unixfs';
import { CID } from 'multiformats/cid';
import * as raw from 'multiformats/codecs/raw';
import { sha256 } from 'multiformats/hashes/sha2';
import type { SandboxContractMessage, SandboxContractRequestMessage } from '@dotli/sandbox-wire';
// Playwright runs in Node, so use the wire version without importing the browser config barrel.
import { SANDBOX_SCHEMA_VERSION } from '../../../../../packages/sandbox-wire/src/contractParams.js';

export type TestCar = {
  cid: string;
  bytes: Uint8Array;
};

/** Build the flat UnixFS directory CAR consumed by the sandbox archive reader. */
export async function archiveCar(sourceFiles: readonly (readonly [string, Uint8Array])[]): Promise<TestCar> {
  const files = await Promise.all(
    sourceFiles.map(async ([name, bytes]) => ({
      name,
      bytes,
      cid: CID.createV1(raw.code, await sha256.digest(bytes)),
    })),
  );
  const links: PBLink[] = files
    .map(({ name, bytes, cid }) => ({
      Name: name,
      Tsize: bytes.length,
      Hash: cid,
    }))
    .sort((left, right) => left.Name.localeCompare(right.Name));
  const rootBytes = dagPb.encode({
    Data: new UnixFS({ type: 'directory' }).marshal(),
    Links: links,
  });
  const root = CID.createV1(dagPb.code, await sha256.digest(rootBytes));
  const { writer, out } = CarWriter.create([root]);
  const chunksPromise = (async (): Promise<Uint8Array[]> => {
    const chunks: Uint8Array[] = [];
    for await (const chunk of out) {
      chunks.push(chunk);
    }
    return chunks;
  })();
  for (const { cid, bytes } of files) {
    await writer.put({ cid, bytes });
  }
  await writer.put({ cid: root, bytes: rootBytes });
  await writer.close();
  const chunks = await chunksPromise;
  const length = chunks.reduce((total, chunk) => total + chunk.length, 0);
  const car = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    car.set(chunk, offset);
    offset += chunk.length;
  }
  return { cid: root.toString(), bytes: car };
}

type FixtureFrame = {
  id: string;
  url: string;
  artifact: { cid: string; manifest: string };
  style?: string;
  container?: string;
  polkaVmEnabled?: boolean;
  fullReset?: boolean;
};

/** Mount a frame for a local fixture and stand in for the host's contract responder. */
export async function mountPolkaVmFixture(
  page: Page,
  { id, url, artifact, style, container, polkaVmEnabled = true, fullReset = false }: FixtureFrame,
): Promise<void> {
  const contract: SandboxContractMessage = {
    type: 'dotli:sandbox-contract',
    cid: artifact.cid,
    v: String(SANDBOX_SCHEMA_VERSION),
    chainBackend: 'rpc-gateway',
    network: 'paseo-next-v2',
    polkaVmEnabled: polkaVmEnabled ? '1' : '0',
    executableManifest: artifact.manifest,
    ...(fullReset ? { fullReset: '1' } : {}),
  };
  const request: SandboxContractRequestMessage = { type: 'dotli:sandbox-contract-request' };
  await page.evaluate(
    ({ id, url, style, container, contract, request }) => {
      const target = container === undefined ? document.body : document.querySelector(container);
      if (target === null) {
        throw new Error(`Missing fixture frame container ${container ?? 'body'}`);
      }
      const origin = new URL(url).origin;
      const iframe = document.createElement('iframe');
      iframe.id = id;
      if (style !== undefined) {
        iframe.style.cssText = style;
      }
      window.addEventListener('message', (event: MessageEvent<unknown>) => {
        const frame = iframe.contentWindow;
        if (frame === null || event.source !== frame || event.origin !== origin) {
          return;
        }
        const data = event.data;
        if (typeof data !== 'object' || data === null || !('type' in data)) {
          return;
        }
        if (data.type === request.type) {
          frame.postMessage(contract, { targetOrigin: origin });
        } else if (data.type === 'truapi-ready') {
          const channel = new MessageChannel();
          channel.port2.onmessage = (portEvent: MessageEvent<unknown>) => {
            const bytes = portEvent.data;
            if (!(bytes instanceof Uint8Array)) {
              return;
            }
            const first = bytes[0];
            if (first === undefined || (first & 3) !== 0) {
              return;
            }
            const kindOffset = 1 + (first >> 2);
            if (
              bytes.length !== kindOffset + 3 ||
              bytes[kindOffset] !== 0 ||
              bytes[kindOffset + 1] !== 0 ||
              bytes[kindOffset + 2] !== 1
            ) {
              return;
            }
            const response = new Uint8Array(kindOffset + 3);
            response.set(bytes.subarray(0, kindOffset));
            response[kindOffset] = 1;
            channel.port2.postMessage(response, [response.buffer]);
          };
          frame.postMessage({ type: 'truapi-init' }, { targetOrigin: origin, transfer: [channel.port1] });
        }
      });
      iframe.src = url;
      target.replaceChildren(iframe);
    },
    { id, url, style, container, contract, request },
  );
}
