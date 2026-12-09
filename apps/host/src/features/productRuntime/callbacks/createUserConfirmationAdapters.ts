// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import type { UserConfirmation as UserConfirmationHost } from '@parity/truapi-host';
import { withActiveTld } from '@dotli/config';
import { createDeferred } from '@dotli/shared';
import { ERRORS } from '../../../kit/errors.js';
import type { HoldSlot } from '../../../kit/createBlockingModalCoordinator.js';
import { toBlockingModalAbortError } from '../../../kit/throwIfModalAborted.js';
import type { ModalHandoff, ModalView } from '@dotli/ui';
import { ChatIcon } from '@dotli/ui/icons';
import { SignIcon, UploadIcon } from '../../permissions/index.js';
import { getGrantButtons } from '../../permissions/index.js';
import { phoneWaitingView, WAITING_BACKGROUND } from '../../signing/index.js';
import {
  isDismissed,
  isGranted,
  toPermissionDecision,
  type GrantAnswer,
  type HostPrompts,
} from '../../permissions/index.js';
import { PHONE_METHODS } from '../../signing/index.js';
import { reportPhoneEnd } from '../../signing/index.js';
import type { CoreContext } from '../core/createPageCore.js';
import { matchPhoneReview } from '../../signing/index.js';
import { mediaConsentDialog } from '../media/mediaConsentDialog.js';
import { getConfirmationFields } from './getConfirmationFields.js';
import { servedRequests, type ServedReview } from './servedRequests.js';

type Params = {
  /** The core the confirmations speak for, whose queue they wait in and whose phone requests they claim. */
  core: Pick<CoreContext, 'product' | 'blockingModalScope' | 'phoneRequests'>;
  /** The page's prompts the reviews are shown through. */
  prompts: Pick<HostPrompts, 'confirmReview' | 'notify'>;
};

type ConfirmParams = {
  review: Exclude<ServedReview, { tag: 'Calling' }>;
  signal: AbortSignal;
  /** Whether the review offers "Allow once" beside "Always allow". */
  allowOnce: boolean;
  hold: HoldSlot;
};

const CONFIRMATION_COPY: Record<
  ConfirmParams['review']['tag'],
  { title: string; action: string; cancelAction: string; icon?: ModalView<string>['icon'] }
> = {
  SignPayload: { title: 'Sign transaction', action: 'Sign', cancelAction: 'Cancel', icon: SignIcon },
  SignRaw: { title: 'Sign message', action: 'Sign', cancelAction: 'Cancel', icon: SignIcon },
  StatementStoreProductSign: { title: 'Sign statement', action: 'Sign', cancelAction: 'Cancel', icon: SignIcon },
  SignVrf: { title: 'Sign VRF transcript', action: 'Sign', cancelAction: 'Cancel', icon: SignIcon },
  CreateTransaction: { title: 'Sign transaction', action: 'Sign', cancelAction: 'Cancel', icon: SignIcon },
  AccountAlias: { title: 'Alias permission', action: 'Allow', cancelAction: 'Deny' },
  CreateProof: { title: 'Proof permission', action: 'Allow', cancelAction: 'Deny' },
  AccountAccess: { title: 'Account access', action: 'Allow', cancelAction: 'Deny' },
  IdentityDisclosure: { title: 'Identity disclosure', action: 'Allow', cancelAction: 'Deny' },
  ChatAuthority: { title: 'Use your chat identity?', action: 'Allow', cancelAction: 'Don’t allow', icon: ChatIcon },
  ProfileDisclosure: { title: 'Let this app share its profile?', action: 'Allow', cancelAction: 'Don’t allow' },
  MainPurseChatPayment: { title: 'Send payment?', action: 'Send payment', cancelAction: 'Cancel' },
  ProductSubtree: { title: 'Product account', action: 'Allow', cancelAction: 'Deny' },
  PreimageSubmit: { title: 'Upload data', action: 'Allow once', cancelAction: 'Cancel', icon: UploadIcon },
  ResourceAllocation: { title: 'Approve an allowance', action: 'Allow', cancelAction: 'Cancel' },
};

/**
 * Answers the core's per-action reviews and permission reviews by showing them in the page's prompt queue. A dismissed
 * permission review and a dismissed identity disclosure reject with their error texts. A review of a request this
 * host does not serve is refused without a modal.
 */
export function createUserConfirmationAdapters({ core, prompts }: Params): Required<UserConfirmationHost> {
  const { label } = core.product;

  async function confirm({ review, signal, allowOnce, hold }: ConfirmParams): Promise<GrantAnswer> {
    const copy = CONFIRMATION_COPY[review.tag];
    const fields = getConfirmationFields(label, review);
    if (review.tag === 'PreimageSubmit' && allowOnce) {
      const { automaticMaxBytes, automaticMaxUploads, automaticWindowSeconds } = review.value;
      const size =
        automaticMaxBytes % 1024n === 0n
          ? `${String(automaticMaxBytes / 1024n)} KiB`
          : `${String(automaticMaxBytes)} bytes`;
      const window = automaticWindowSeconds === 3600 ? 'hour' : `${String(automaticWindowSeconds)} seconds`;
      fields.push({
        label: 'Automatic uploads',
        value: `Up to ${String(automaticMaxUploads)} per ${window}, each up to ${size}. Larger uploads or uploads that exceed this limit still ask. You can turn off automatic uploads in Permissions.`,
      });
    }
    const answer = await prompts.confirmReview<GrantAnswer>({
      dialog: {
        ...(copy.icon === undefined ? {} : { icon: copy.icon }),
        title: copy.title,
        fields,
        buttons: getGrantButtons({
          allowOnce,
          ...(review.tag === 'PreimageSubmit' ? { alwaysLabel: 'Allow automatic uploads' } : {}),
          allowLabel: copy.action,
          denyLabel: copy.cancelAction,
        }),
        dismissOnBackdrop: review.tag !== 'PreimageSubmit',
        dismissResult: 'dismissed',
      },
      signal,
      handoff: createPhoneWaitHandoff({ review, signal, hold }),
    });
    if (isDismissed(answer) && review.tag === 'IdentityDisclosure') {
      throw new Error(ERRORS.IDENTITY_DISCLOSURE_DISMISSED);
    }
    if (isDismissed(answer) && (review.tag === 'ChatAuthority' || review.tag === 'ProfileDisclosure')) {
      throw new Error(ERRORS.PERMISSION_DIALOG_DISMISSED);
    }
    return answer;
  }

  // Temporary: the core does not report phone requests to the host, so this infers them from relayed frames. Remove once https://github.com/paritytech/trinity-user-agents/issues/1552 lands.
  /**
   * Swaps an accepted review for the waiting step while its request is on the way to the phone. The step holds the
   * prompt slot until the user sends it to the background or the request ends, and its end shows a toast.
   */
  function createPhoneWaitHandoff({ review, signal, hold }: Pick<ConfirmParams, 'review' | 'signal' | 'hold'>) {
    function handOff(answer: GrantAnswer): ModalHandoff | undefined {
      if (!isGranted(answer)) {
        return undefined;
      }
      const matches = matchPhoneReview(review);
      const claim = matches === undefined ? undefined : core.phoneRequests.claim(matches);
      if (claim === undefined) {
        return undefined;
      }
      const { method } = claim.request;
      const { title } = CONFIRMATION_COPY[review.tag];
      const answered = new AbortController();
      let background = false;
      void claim.ended.then(outcome => {
        answered.abort();
        reportPhoneEnd({ method, outcome, background, title, app: withActiveTld(label) }, prompts.notify);
      });
      const closed = createDeferred<undefined>();
      hold(closed.promise);
      return {
        view: phoneWaitingView({ title, ask: PHONE_METHODS[method].ask }),
        signal: AbortSignal.any([signal, answered.signal]),
        closed(result) {
          background = result === WAITING_BACKGROUND;
          closed.resolve(undefined);
        },
      };
    }

    return handOff;
  }

  return {
    // Per-action reviews confirm a single operation, so there is no lifetime
    // to choose and the modal keeps two buttons.
    confirmUserAction(review) {
      if (!servedRequests.isServed(review)) {
        return Promise.resolve(false);
      }
      return core.blockingModalScope.enqueue(async (signal, hold) => {
        if (review.tag === 'Calling') {
          // The core owns the product/network/account grant. Dismissal must
          // reject rather than returning false, which records a scoped denial.
          const answer = await prompts.confirmReview({ dialog: mediaConsentDialog(label, review.tag), signal });
          if (answer === 'dismissed') {
            throw toBlockingModalAbortError();
          }
          return answer === 'granted';
        }
        return isGranted(await confirm({ review, signal, allowOnce: false, hold }));
      });
    },
    // The core stores AllowAlways and Deny and decides how long AllowOnce lasts. A drain review is refused by a
    // rejection, since a Deny would be stored.
    confirmPermission: review =>
      !servedRequests.isServed(review) || review.tag === 'MainPurseChatPayment' || review.tag === 'Calling'
        ? Promise.reject(new Error(ERRORS.UNSERVED_REQUEST))
        : core.blockingModalScope.enqueue(async (signal, hold) => {
            const answer = await confirm({ review, signal, allowOnce: true, hold });
            if (review.tag === 'PreimageSubmit' && isDismissed(answer)) {
              return 'Deny';
            }
            return toPermissionDecision(answer);
          }),
  };
}
