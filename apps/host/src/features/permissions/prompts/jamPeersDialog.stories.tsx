// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { resetAllStoresForTests } from '@dotli/shared/testing';
import { trustedInput } from '@config/storybook/play';
import { modals, Overlays } from '@dotli/ui';
import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { expect, within } from 'storybook/test';
import { jamPeersDialog } from './jamPeersDialog.js';

const meta = {
  title: 'Host/Permissions/JamPeers',
  parameters: { chrome: true, docs: { story: { inline: false, height: '640px' } } },
  args: { app: 'jam.paseo', genesis: `0x${'a5'.repeat(32)}` },
  beforeEach: () => {
    resetAllStoresForTests();
    return resetAllStoresForTests;
  },
  render: args => {
    void modals.open(jamPeersDialog(args));
    return <Overlays />;
  },
} satisfies Meta<Parameters<typeof jamPeersDialog>[0]>;

export default meta;
type Story = StoryObj<typeof meta>;

export const JamPeersPermission: Story = {};

/** V: The network identity appears only after the user chooses to inspect it. */
export const NetworkDetails: Story = {
  play: async ({ step }) => {
    const dialog = await within(document.body).findByRole('dialog');
    const prompt = within(dialog);
    await step('When I open Network details, the network identity becomes visible', async () => {
      await expect(prompt.getByTestId('jam-peers-network-identity')).not.toBeVisible();
      await (await trustedInput()).click(prompt.getByTestId('jam-peers-network-details'));
      await expect(prompt.getByTestId('jam-peers-network-identity')).toBeVisible();
    });
  },
};

export const JamPeersPermissionPhone: Story = {
  tags: ['!autodocs'],
  globals: { viewport: { value: 'phone', isRotated: false } },
};
