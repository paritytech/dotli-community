// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it, onTestFinished } from 'vitest';

import {
  CONTENT_ERRORS,
  readArchive,
  type ArchiveFiles,
  type ArchiveTransport,
  type FetchResult,
} from '@dotli/content';
import { bindLogSink, setErrorName } from '@dotli/shared';
import { CID as ContentId } from 'multiformats/cid';
import { sha256 } from 'multiformats/hashes/sha2';

import type { HostMessages } from '../hostLink/createHostMessages.js';
import { loadProduct, type LoadProductDeps, type SandboxParams } from './loadProduct.js';
import { prepareArchive } from './prepareArchive.js';

/** What one read was asked, its progress callback left out. */
type Read = { transport: ArchiveTransport } & Omit<
  NonNullable<Parameters<LoadProductDeps['readArchive']>[2]>,
  'onStatus'
>;

/** Deps a case replaces. A host message it replaces leaves the others recording. */
type Overrides = Partial<Omit<LoadProductDeps, 'hostMessages'>> & {
  hostMessages?: Partial<LoadProductDeps['hostMessages']>;
};

type Harness = {
  deps: LoadProductDeps;
  /** What the load did, in order. */
  events: string[];
  /** What each read was asked. */
  fetches: Read[];
  workers: { waitForFreshController: boolean }[];
  written: string[];
  stored: ArchiveFiles[];
  reports: Parameters<HostMessages['reportDebug']>[0][];
};

const CID = 'bafkreigh2akiscaildcqabsyg3dfr6chu3fgpregiymsck7e7aqa4s52zy';
function BLOCK_SOURCE(): Promise<Uint8Array> {
  return Promise.resolve(new Uint8Array());
}

function createParams(overrides: Partial<SandboxParams> = {}): SandboxParams {
  return {
    cid: CID,
    parentOrigin: 'https://dot.li',
    backend: 'rpc-gateway',
    network: 'paseo-next-v2',
    polkaVmEnabled: true,
    executableManifest: null,
    fullReset: false,
    resolutionId: 'flow-1',
    ...overrides,
  };
}

function encode(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

/** The raw-codec CID of `bytes`, as the relay is asked for it. */
async function createRawCid(bytes: Uint8Array): Promise<string> {
  return ContentId.createV1(0x55, await sha256.digest(bytes)).toString();
}

/** A sandbox page whose network, worker and window are fakes. `fetched` is what the fetch gives back or throws. */
function createHarness(fetched: FetchResult | Error, overrides: Overrides = {}): Harness {
  const events: string[] = [];
  const fetches: Read[] = [];
  const workers: { waitForFreshController: boolean }[] = [];
  const written: string[] = [];
  const stored: ArchiveFiles[] = [];
  const reports: Harness['reports'] = [];
  const { hostMessages, ...depOverrides } = overrides;
  const deps: LoadProductDeps = {
    hostMessages: {
      showStatus: message => {
        events.push(`status: ${message}`);
      },
      reportDebug: report => {
        reports.push(report);
      },
      notifyLoadingDone: ({ outcome }) => {
        events.push(outcome);
      },
      ...hostMessages,
    },
    purge() {
      events.push('purge');
      return Promise.resolve();
    },
    registerWorker(options) {
      events.push('worker');
      workers.push(options);
      return Promise.resolve(true);
    },
    readArchive(_cid, transport, options = {}) {
      const { onStatus: _onStatus, ...rest } = options;
      fetches.push({ transport, ...rest });
      return fetched instanceof Error ? Promise.reject(fetched) : Promise.resolve(fetched);
    },
    blockSource: null,
    decrypt: () => Promise.resolve(null),
    prepareArchive: () => Promise.resolve({ kind: 'web', entrypoint: 'index.html' }),
    storeArchive(files) {
      events.push('store');
      stored.push(files);
      return Promise.resolve();
    },
    prepareHtml: html => Promise.resolve(html),
    write(html) {
      events.push('write');
      written.push(html);
    },
    measureSinceStart: () => 42,
    ...depOverrides,
  };
  return { deps, events, fetches, workers, written, stored, reports };
}

describe('loadProduct', () => {
  it('As a visitor on the gateway backend, I get the product page fetched over the gateway and written into the window', async () => {
    // Given a gateway that serves a single page
    const page = createHarness({ type: 'single', content: encode('<h1>hi</h1>') });

    // When the first attempt loads it
    const outcome = await loadProduct({ params: createParams(), attempt: 1 }, page.deps);

    // Then the page is written after the host hears it loaded, and the write is reported
    expect(outcome).toEqual({ outcome: 'loaded' });
    expect(page.fetches).toEqual([{ transport: { kind: 'gateway' }, measure: true }]);
    expect(page.written).toEqual(['<h1>hi</h1>']);
    expect(page.events.slice(-2)).toEqual(['loaded', 'write']);
    expect(page.reports).toEqual([
      { event: 'document_written', flowId: 'flow-1', payload: { cid: CID, totalMs: 42, bytes: 11, fileCount: 1 } },
    ]);
  });

  it("As a visitor on a light client backend, I open the product and its content is read through the host's block relay", async () => {
    // Given a light client backend whose relay holds the page's block
    const bytes = encode('<h1>hi</h1>');
    const root = await createRawCid(bytes);
    const asked: string[] = [];
    const page = createHarness(new Error('the real read runs'), {
      readArchive,
      blockSource: cid => {
        asked.push(cid);
        return Promise.resolve(bytes);
      },
    });

    // When the first attempt loads it
    const outcome = await loadProduct(
      { params: createParams({ cid: root, backend: 'smoldot-direct' }), attempt: 1 },
      page.deps,
    );

    // Then the block came from the relay and the page is written
    expect(outcome).toEqual({ outcome: 'loaded' });
    expect(asked).toEqual([root]);
    expect(page.written).toEqual(['<h1>hi</h1>']);
  });

  it("As a visitor on a light client backend, I open a product whose root block the host's relay altered and see it fail at the verify step", async () => {
    // Given a relay that answers the root with other bytes
    const root = await createRawCid(encode('<h1>hi</h1>'));
    const page = createHarness(new Error('the real read runs'), {
      readArchive,
      blockSource: () => Promise.resolve(encode('<h1>altered</h1>')),
    });

    // When the first attempt loads it
    const outcome = await loadProduct(
      { params: createParams({ cid: root, backend: 'smoldot-direct' }), attempt: 1 },
      page.deps,
    );

    // Then the load fails at the verify step, and nothing is written
    expect(outcome).toMatchObject({ outcome: 'failed', step: 'verify' });
    expect(page.written).toEqual([]);
  });

  it('As an operator, I read the log of a load and see it start before its fetch, and the fetch end before the write', async () => {
    // Given a gateway that serves a single page, and a log that records each line
    const page = createHarness({ type: 'single', content: encode('<h1>hi</h1>') });
    const lines: string[] = [];
    onTestFinished(
      bindLogSink({
        emit: entry => {
          lines.push(entry.message);
        },
      }),
    );

    // When the first attempt loads it
    await loadProduct({ params: createParams(), attempt: 1 }, page.deps);

    // Then the lines come in the order the load ran its steps
    expect(lines).toEqual([
      'Sandbox load started',
      `Fetching ${CID} via IPFS gateway`,
      'Service worker ready',
      'Content fetched via gateway',
      'Writing content into the window',
      'Content rendered',
    ]);
  });

  it('As a visitor, I open an archive and it is handed to the service worker before its index is written', async () => {
    // Given an archive with an index and a script
    const files = { 'index.html': encode('<main>app</main>'), 'app.js': encode('run()') };
    const page = createHarness({ type: 'archive', files });

    // When the first attempt loads it
    const outcome = await loadProduct({ params: createParams(), attempt: 1 }, page.deps);

    // Then the worker holds the files before the index is written
    expect(outcome).toEqual({ outcome: 'loaded' });
    expect(page.stored).toEqual([files]);
    expect(page.written).toEqual(['<main>app</main>']);
    expect(page.events.indexOf('store')).toBeLessThan(page.events.indexOf('write'));
  });

  it('As a visitor, I open a native app without writing or serving product HTML', async () => {
    // Given
    const files = { 'manifest.json': encode('{}'), 'app.polkavm': encode('program') };
    const page = createHarness(
      { type: 'archive', files },
      {
        prepareArchive: () => {
          page.events.push('first native frame');
          return Promise.resolve({ kind: 'native' });
        },
      },
    );

    // When
    const outcome = await loadProduct({ params: createParams(), attempt: 1 }, page.deps);

    // Then
    expect(outcome).toEqual({ outcome: 'loaded' });
    expect(page.events.slice(-2)).toEqual(['first native frame', 'loaded']);
    expect(page.written).toEqual([]);
    expect(page.stored).toEqual([]);
  });

  it('As a visitor, I am not shown a raw web page when my selected native app cannot start', async () => {
    // Given
    const params = createParams({ executableManifest: '{"$v":2,"kind":"app","runtime":{"kind":"polkavm"}}' });
    const page = createHarness(
      { type: 'single', content: encode('<main>unexpected</main>') },
      { prepareArchive: files => prepareArchive({ files, sandbox: params, showStatus: () => {} }) },
    );

    // When
    const outcome = await loadProduct({ params, attempt: 1 }, page.deps);

    // Then
    expect(outcome).toMatchObject({ outcome: 'failed', step: 'polkavm' });
    expect(page.written).toEqual([]);
    expect(page.events).not.toContain('loaded');
  });

  it('As a visitor, I open encrypted content and am served the files it decrypts to', async () => {
    // Given sealed content that decrypts to an archive
    const files = { 'index.html': encode('<p>secret</p>') };
    const page = createHarness(
      { type: 'single', content: encode('sealed') },
      { decrypt: () => Promise.resolve(files) },
    );

    // When the first attempt loads it
    const outcome = await loadProduct({ params: createParams(), attempt: 1 }, page.deps);

    // Then the decrypted archive is stored and its index written
    expect(outcome).toEqual({ outcome: 'loaded' });
    expect(page.stored).toEqual([files]);
    expect(page.written).toEqual(['<p>secret</p>']);
  });

  it('As an operator, I load an archive with no index.html and see it fail at the archive index step', async () => {
    // Given an archive without an index
    const page = createHarness({ type: 'archive', files: { 'app.js': encode('run()') } });

    // When the first attempt loads it
    const outcome = await loadProduct({ params: createParams(), attempt: 1 }, page.deps);

    // Then nothing is written
    expect(outcome).toMatchObject({ outcome: 'failed', step: 'archive_index' });
    expect(page.written).toEqual([]);
  });

  it('As an operator, I load content that does not match its CID and see it fail at the verify step', async () => {
    // Given a fetch that rejects the bytes it got
    const mismatch = Object.assign(new Error(`Content hash mismatch for ${CID}`), { name: 'ContentVerificationError' });
    const page = createHarness(mismatch);

    // When the first attempt loads it
    const outcome = await loadProduct({ params: createParams(), attempt: 1 }, page.deps);

    // Then the failure is the verification, not the fetch
    expect(outcome).toEqual({ outcome: 'failed', step: 'verify', error: mismatch });
  });

  it('As an operator, I load from an unreachable gateway and see it fail at the content fetch step', async () => {
    // Given a gateway the browser cannot reach
    const unreachable = setErrorName(
      new Error('IPFS gateway ipfs.example unreachable for bafy'),
      CONTENT_ERRORS.GATEWAY_UNREACHABLE,
    );
    const page = createHarness(unreachable);

    // When the first attempt loads it
    const outcome = await loadProduct({ params: createParams(), attempt: 1 }, page.deps);

    // Then the failure names the fetch
    expect(outcome).toEqual({ outcome: 'failed', step: 'content_fetch', error: unreachable });
  });

  it.each<[string, FetchResult | Error]>([
    [
      'cannot reach the gateway',
      setErrorName(new Error('IPFS gateway ipfs.example unreachable for bafy'), CONTENT_ERRORS.GATEWAY_UNREACHABLE),
    ],
    ['is torn down with the frame', new DOMException('The sandbox frame was torn down', 'AbortError')],
    ['gives an archive', { type: 'archive', files: { 'index.html': encode('<main>app</main>') } }],
    ['gives a single page', { type: 'single', content: encode('<h1>hi</h1>') }],
  ])(
    'As an operator, I break the worker registration while the fetch %s and see the failure reported at the worker registration',
    async (_fetch, fetched) => {
      // Given a fetch with that outcome and a registration that rejects
      const broken = new Error('sw_register broke');
      const page = createHarness(fetched, { registerWorker: () => Promise.reject(broken) });

      // When the first attempt loads it
      const outcome = await loadProduct({ params: createParams(), attempt: 1 }, page.deps);

      // Then the failure names the registration, the earlier step, and nothing is stored or written
      expect(outcome).toEqual({ outcome: 'failed', step: 'sw_register', error: broken });
      expect(page.stored).toEqual([]);
      expect(page.written).toEqual([]);
    },
  );

  it.each<[string, (broken: Error) => Overrides, FetchResult]>([
    ['decrypt', broken => ({ decrypt: () => Promise.reject(broken) }), { type: 'single', content: encode('sealed') }],
    [
      'sw_store',
      broken => ({ storeArchive: () => Promise.reject(broken) }),
      { type: 'archive', files: { 'index.html': encode('<main>app</main>') } },
    ],
    [
      'render',
      broken => ({ prepareHtml: () => Promise.reject(broken) }),
      { type: 'single', content: encode('<p>hi</p>') },
    ],
  ])(
    'As an operator on a light client backend, I break the %s step and see the failure reported at that step',
    async (step, breaks, fetched) => {
      // Given a light client load whose step throws
      const broken = new Error(`${step} broke`);
      const page = createHarness(fetched, { blockSource: BLOCK_SOURCE, ...breaks(broken) });

      // When the first attempt loads it
      const outcome = await loadProduct({ params: createParams({ backend: 'smoldot-direct' }), attempt: 1 }, page.deps);

      // Then the failure names that step, and nothing is written
      expect(outcome).toEqual({ outcome: 'failed', step, error: broken });
      expect(page.written).toEqual([]);
    },
  );

  it("As an operator, I break the host's notice of the written page and see the failure reported at the render step", async () => {
    // Given an archive with an index and a host notice that throws
    const broken = new Error('notifyLoadingDone broke');
    const page = createHarness(
      { type: 'archive', files: { 'index.html': encode('<main>app</main>') } },
      {
        hostMessages: {
          notifyLoadingDone: () => {
            throw broken;
          },
        },
      },
    );

    // When the first attempt loads it
    const outcome = await loadProduct({ params: createParams(), attempt: 1 }, page.deps);

    // Then the failure names the render, and nothing is written
    expect(outcome).toEqual({ outcome: 'failed', step: 'render', error: broken });
    expect(page.written).toEqual([]);
  });

  it('As an operator, I break the write of the page into the window and see the failure reported at the render step', async () => {
    // Given an archive with an index and a write that throws
    const broken = new Error('write broke');
    const page = createHarness(
      { type: 'archive', files: { 'index.html': encode('<main>app</main>') } },
      {
        write: () => {
          throw broken;
        },
      },
    );

    // When the first attempt loads it
    const outcome = await loadProduct({ params: createParams(), attempt: 1 }, page.deps);

    // Then the failure names the render
    expect(outcome).toEqual({ outcome: 'failed', step: 'render', error: broken });
  });

  it('As an operator asking for a full reset, I break the purge and see the failure reported at the init step', async () => {
    // Given a full reset whose purge rejects
    const broken = new Error('purge broke');
    const page = createHarness(
      { type: 'single', content: encode('<main>app</main>') },
      { purge: () => Promise.reject(broken) },
    );

    // When the first attempt loads it
    const outcome = await loadProduct({ params: createParams({ fullReset: true }), attempt: 1 }, page.deps);

    // Then the failure names the init step, and no worker registered
    expect(outcome).toEqual({ outcome: 'failed', step: 'init', error: broken });
    expect(page.workers).toEqual([]);
  });

  it('As a visitor, I leave mid-load and the fetch the frame tore down ends the load quietly', async () => {
    // Given a relay fetch aborted by the frame's teardown
    const page = createHarness(new DOMException('The sandbox frame was torn down', 'AbortError'));

    // When the first attempt loads it
    const outcome = await loadProduct({ params: createParams({ backend: 'smoldot-direct' }), attempt: 1 }, page.deps);

    // Then the load ends as torn down, not failed
    expect(outcome).toEqual({ outcome: 'torn_down' });
  });

  it('As a visitor, I hit a plain error whose message reads like a teardown and it is still shown as a failure', async () => {
    // Given a fetch that failed with an ordinary error, not an abort
    const broken = new Error('bitswap-relay: aborted, the sandbox frame was torn down');
    const page = createHarness(broken);

    // When the first attempt loads it
    const outcome = await loadProduct({ params: createParams({ backend: 'smoldot-direct' }), attempt: 1 }, page.deps);

    // Then the load fails at the content fetch with that error
    expect(outcome).toEqual({ outcome: 'failed', step: 'content_fetch', error: broken });
  });

  it('As a visitor asking for a full reset, I get the origin wiped and a fresh worker awaited on the first attempt only', async () => {
    // Given a full reset whose fetch fails
    const page = createHarness(
      setErrorName(new Error('IPFS gateway ipfs.example unreachable for bafy'), CONTENT_ERRORS.GATEWAY_UNREACHABLE),
    );

    // When the first attempt fails and the visitor retries
    await loadProduct({ params: createParams({ fullReset: true }), attempt: 1 }, page.deps);
    await loadProduct({ params: createParams({ fullReset: true }), attempt: 2 }, page.deps);

    // Then only the first attempt purged, before its worker registered
    expect(page.events.filter(event => event === 'purge')).toHaveLength(1);
    expect(page.events.indexOf('purge')).toBeLessThan(page.events.indexOf('worker'));
    expect(page.workers).toEqual([{ waitForFreshController: true }, { waitForFreshController: false }]);
  });
});
