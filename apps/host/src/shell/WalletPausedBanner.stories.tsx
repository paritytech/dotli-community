// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { Meta, StoryObj } from 'storybook-solidjs-vite';
import { expect } from 'storybook/test';
import { walletPause, type WalletPauseReason } from '../features/account/index.js';
import { WalletPausedBanner } from './WalletPausedBanner.js';

const meta = {
  title: 'Primitives/WalletPausedBanner',
  component: WalletPausedBanner,
  // Own docs iframes, so each fixed banner sits in its own frame and store.
  parameters: { chrome: true, docs: { story: { inline: false, height: '120px' } } },
} satisfies Meta<typeof WalletPausedBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

function paused(reason: WalletPauseReason, resuming = false): () => () => void {
  return () => {
    walletPause.set({ reason, resuming });
    return () => walletPause.set({ reason: null, resuming: false });
  };
}

export const MovedToAnotherTab: Story = {
  beforeEach: paused('moved'),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveAttribute('data-reason', 'moved');
  },
};

export const ChangedInAnotherTab: Story = {
  beforeEach: paused('changed'),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status')).toHaveAttribute('data-reason', 'changed');
  },
};

export const Resuming: Story = {
  beforeEach: paused('moved', true),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('status', { busy: true })).toBeVisible();
  },
};
