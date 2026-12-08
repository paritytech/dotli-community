// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

// The runtime's questions to the user, answered with the page's dialogs and notifications. Import it only from lazy
// code, so the dialogs stay out of boot.

import { withActiveTld } from '@dotli/config';
import { isGranted, isRetry, type BrowserBlockAnswer, type GrantAnswer, type HostPrompts } from './hostPrompts.js';
import { modals, showNotification, type ModalHandoff, type ModalOutcome, type ModalView } from '@dotli/ui';
import { hostAccessDialog, permissionRequestDialog } from './permissionDialog.js';
import { browserBlockDialog } from './browserBlockDialog.js';
import { jamPeersDialog } from './jamPeersDialog.js';

type Params = {
  /** Where the dialogs queue. The page's overlays by default. */
  present?: typeof modals.open | undefined;
  notify?: HostPrompts['notify'] | undefined;
};

type AskParams<Result extends string> = {
  view: ModalView<Result>;
  signal: AbortSignal;
  handoff?: ((outcome: ModalOutcome<Result>) => ModalHandoff | undefined) | undefined;
};

/** The host's tests find any of its prompts by this id. */
const HOST_PROMPT_TEST_ID = 'host-prompt';

/** The user's answers come from the page's dialogs, and the runtime's notices are the page's notifications. */
export function createHostPrompts({ present = modals.open, notify = showNotification }: Params = {}): HostPrompts {
  const ask = <Result extends string>({ view, signal, handoff }: AskParams<Result>) =>
    present({ ...view, testId: HOST_PROMPT_TEST_ID }, { signal, handoff });
  return {
    async askPermission({ label, permission, signal, onApprove }) {
      const dialog = permissionRequestDialog({ app: withActiveTld(label), permission });
      // In the handoff, not after the await, so the hook still runs inside the user's click.
      function handoff(outcome: ModalOutcome<GrantAnswer>): undefined {
        if (isGranted(outcome.result)) {
          onApprove();
        }
        return undefined;
      }
      return (await ask({ view: dialog, signal, handoff })).result;
    },
    async askJamPeers({ label, genesis, signal }) {
      return (await ask({ view: jamPeersDialog({ app: withActiveTld(label), genesis }), signal })).result;
    },
    async askHostAccess({ label, host, signal }) {
      return (await ask({ view: hostAccessDialog({ app: withActiveTld(label), host }), signal })).result;
    },
    async askBrowserBlock({ label, permission, signal, retried, onRetry }) {
      const dialog = browserBlockDialog({ app: withActiveTld(label), permission, retried });
      function handoff(outcome: ModalOutcome<BrowserBlockAnswer>): undefined {
        if (isRetry(outcome.result)) {
          onRetry();
        }
        return undefined;
      }
      return (await ask({ view: dialog, signal, handoff })).result;
    },
    confirmReview: async ({ dialog, signal, handoff }) =>
      (await ask({ view: dialog, signal, handoff: outcome => handoff?.(outcome.result) })).result,
    notify,
  };
}

/** The page's prompts, over its dialogs and notifications. */
export const hostPrompts: HostPrompts = createHostPrompts();
