// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { expect, type Locator, type Page } from '@playwright/test';
import type { SandboxContractMessage } from '@dotli/sandbox-wire';

type ObservedContract = Pick<SandboxContractMessage, 'chainBackend' | 'executableManifest'>;

declare global {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- augments the DOM Window interface.
  interface Window {
    __polkavmSandboxContract?: ObservedContract;
  }
}

/** Record the reply in the receiving frame without posting or interfering with the sandbox's listener. */
export async function observeSandboxContract(page: Page, hostUrl: string): Promise<void> {
  await page.addInitScript(hostOrigin => {
    if (window.parent === window) {
      return;
    }
    window.addEventListener('message', function observe(event: MessageEvent<unknown>) {
      if (event.source !== window.parent || event.origin !== hostOrigin) {
        return;
      }
      const data = event.data;
      if (typeof data !== 'object' || data === null || !('type' in data) || data.type !== 'dotli:sandbox-contract') {
        return;
      }
      window.__polkavmSandboxContract = {
        ...('chainBackend' in data && typeof data.chainBackend === 'string' ? { chainBackend: data.chainBackend } : {}),
        ...('executableManifest' in data && typeof data.executableManifest === 'string'
          ? { executableManifest: data.executableManifest }
          : {}),
      };
      window.removeEventListener('message', observe);
    });
  }, new URL(hostUrl).origin);
}

export async function assertPolkaVmContract(
  iframe: Locator,
  { label, timeout, chainBackend }: { label: string; timeout: number; chainBackend?: string },
): Promise<unknown> {
  await expect(iframe).toBeAttached({ timeout });
  await expect(iframe).not.toHaveAttribute('src', /[?&]executableManifest=/);
  const document = iframe.contentFrame().locator('html');
  let contract: ObservedContract | undefined;
  await expect
    .poll(
      async () => {
        contract = await document.evaluate(element => element.ownerDocument.defaultView?.__polkavmSandboxContract);
        return contract;
      },
      { timeout, message: `${label}: the product iframe must receive its contract from the host parent` },
    )
    .toBeDefined();
  if (contract?.executableManifest === undefined) {
    throw new Error(`${label}: the sandbox contract carries no executableManifest`);
  }
  if (chainBackend !== undefined) {
    expect(contract.chainBackend, `${label}: backend delivered by the host`).toBe(chainBackend);
  }
  const manifest: unknown = JSON.parse(contract.executableManifest);
  expect(manifest, `${label}: App v2 manifest with a PolkaVM ABI 1 runtime`).toMatchObject({
    $v: 2,
    kind: 'app',
    runtime: { kind: 'polkavm', abiVersion: 1 },
  });
  return manifest;
}
