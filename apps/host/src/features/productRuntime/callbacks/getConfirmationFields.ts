// Copyright 2026 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: AGPL-3.0-only

import { formatSize } from '@dotli/shared';
import type {
  AccountAccessReview,
  AccountAliasReview,
  CreateProofReview,
  CreateTransactionReview,
  IdentityDisclosureReview,
  ProductSubtreeReview,
  ResourceAllocationReview,
  SignPayloadReview,
  SignRawReview,
  SignVrfReview,
  StatementStoreProductSignReview,
} from '@parity/truapi-host';
import type {
  AllocatableResource,
  DerivationIndex,
  HostSignPayloadData,
  LegacyAccountTxPayload,
  ProductAccountId,
  ProductAccountTxPayload,
  ProductId,
  RawPayload,
  RingLocationJunction,
} from '@parity/truapi';
import { toHex } from '@dotli/shared';
import { getActiveServicesConfig } from '@dotli/config';
import type { ModalField } from '@dotli/ui';
import type { ServedReview } from './servedRequests.js';

/** The fields a confirmation dialog shows. Refuses payments on a different network or asset. */
export function getConfirmationFields(label: string, review: Exclude<ServedReview, { tag: 'Calling' }>): ModalField[] {
  switch (review.tag) {
    case 'SignPayload':
      return createSignPayloadFields(label, review.value);
    case 'SignRaw':
      return createSignRawFields(label, review.value);
    case 'StatementStoreProductSign':
      return createStatementSignFields(label, review.value);
    case 'SignVrf':
      return createSignVrfFields(review.value);
    case 'CreateTransaction':
      return createTransactionFields(label, review.value);
    case 'AccountAlias':
      return createRingContextFields(review.value);
    case 'CreateProof':
      return createProofFields(review.value);
    case 'AccountAccess':
      return createAccountAccessFields(review.value);
    case 'IdentityDisclosure':
    case 'ProductSubtree':
      return createRequestingProductFields(review.value);
    case 'ChatAuthority':
      return [
        { label: 'App', value: review.value.productId },
        { label: 'Access', value: 'Use your chat identity to send and receive chats in this app.' },
      ];
    case 'ProfileDisclosure':
      return [
        { label: 'App', value: review.value.productId },
        { label: 'Shared with', value: 'The app’s audiences or selected contacts' },
        {
          label: 'What this allows',
          value: 'The app can change who sees its profile. Contacts may see the profile in other apps.',
        },
      ];
    case 'MainPurseChatPayment':
      return createChatPaymentFields(review.value);
    case 'PreimageSubmit':
      return [
        { label: 'App', value: review.value.productId },
        { label: 'Data size', value: formatSize(Number(review.value.size)) },
      ];
    case 'ResourceAllocation':
      return createResourceAllocationFields(review.value);
  }
}

function createChatPaymentFields(
  review: Extract<ServedReview, { tag: 'MainPurseChatPayment' }>['value'],
): ModalField[] {
  const { coinage, people } = getActiveServicesConfig();
  const network = toHex(review.genesisHash);
  if (
    coinage === undefined ||
    review.coinageInstanceId !== coinage.instanceId ||
    network !== people.genesis.toLowerCase()
  ) {
    throw new Error('The payment does not match the configured network and asset');
  }
  const { symbol } = coinage;
  // Amounts are u64 cents: Number would silently round a large review.
  const amount = (cents: bigint): string =>
    `${String(cents / 100n)}.${String(cents % 100n).padStart(2, '0')} ${symbol}`;
  return [
    { label: 'One-time payment', value: 'You’re approving only this payment.', warning: true },
    { label: 'App', value: review.callingProductId },
    { label: 'Recipient', value: review.recipientUsername ?? 'Unnamed person' },
    { label: 'Recipient identity', value: toHex(review.recipientIdentity), mono: true },
    { label: 'Recipient gets', value: amount(review.amountCents) },
    { label: 'Most you’ll pay, including fees', value: amount(review.maxDebitCents) },
    { label: 'Network', value: network, mono: true },
    { label: 'Asset', value: `${symbol} (${String(review.coinageInstanceId)})` },
    { label: 'Payment reference', value: toHex(review.operationId), mono: true },
  ];
}

function truncateHex(value: string): string {
  return value.length > 80 ? `${value.slice(0, 80)}...` : value;
}

function formatRawPayload(payload: RawPayload): string {
  switch (payload.tag) {
    case 'Bytes':
      return truncateHex(payload.value.bytes);
    case 'Payload':
      return truncateHex(payload.value.payload);
  }
}

function formatDerivationIndex(index: DerivationIndex): string {
  switch (index.tag) {
    case 'Index':
      return String(index.value);
    case 'Raw':
      return index.value;
  }
}

function formatProductAccount(account: ProductAccountId): string {
  return `${account.dotNsIdentifier} / ${formatDerivationIndex(account.derivationIndex)}`;
}

/** A manifest `context` grant lets one product sign with another's account, so the prompt must say who asks. */
function prependCallingProduct({
  fields,
  callingProductId,
  account,
}: {
  fields: ModalField[];
  callingProductId: ProductId | undefined;
  account: ProductAccountId;
}): ModalField[] {
  if (callingProductId === undefined || callingProductId === account.dotNsIdentifier) {
    return fields;
  }
  return [{ label: 'Requesting product', value: callingProductId }, ...fields];
}

function createPayloadFields({
  app,
  signer,
  payload,
}: {
  app: string;
  signer: string;
  payload: HostSignPayloadData;
}): ModalField[] {
  return [
    { label: 'App', value: app },
    { label: 'Signer', value: signer, mono: true },
    { label: 'Genesis hash', value: payload.genesisHash, mono: true },
    { label: 'Call data', value: truncateHex(payload.method), mono: true },
    { label: 'Version', value: String(payload.version) },
  ];
}

function createSignPayloadFields(label: string, review: SignPayloadReview): ModalField[] {
  switch (review.tag) {
    case 'Product': {
      const { callingProductId, request } = review.value;
      return prependCallingProduct({
        fields: createPayloadFields({
          app: label,
          signer: formatProductAccount(request.account),
          payload: request.payload,
        }),
        callingProductId,
        account: request.account,
      });
    }
    case 'LegacyAccount': {
      const { request } = review.value;
      return createPayloadFields({ app: label, signer: request.signer, payload: request.payload });
    }
  }
}

function createSignRawFields(label: string, review: SignRawReview): ModalField[] {
  const fields = createSignRawSignerFields(label, review);
  // Without the <Bytes> watermark the signed bytes could be a valid
  // transaction, so the user has to be told before approving.
  if (!review.value.watermarked) {
    fields.push({
      label: 'Warning',
      value: 'Unprotected signature: may authorize transactions',
      warning: true,
    });
  }
  return fields;
}

function createSignRawSignerFields(label: string, review: SignRawReview): ModalField[] {
  switch (review.tag) {
    case 'Product': {
      const { callingProductId, request } = review.value;
      return prependCallingProduct({
        fields: createMessageFields({
          app: label,
          signer: formatProductAccount(request.account),
          payload: request.payload,
        }),
        callingProductId,
        account: request.account,
      });
    }
    case 'LegacyAccount': {
      const { request } = review.value;
      return createMessageFields({ app: label, signer: request.signer, payload: request.payload });
    }
  }
}

function createMessageFields({
  app,
  signer,
  payload,
}: {
  app: string;
  signer: string;
  payload: RawPayload;
}): ModalField[] {
  return [
    { label: 'App', value: app },
    { label: 'Signer', value: signer, mono: true },
    {
      label: 'Message',
      value: formatRawPayload(payload),
      mono: true,
    },
  ];
}

function createTransactionFields(label: string, review: CreateTransactionReview): ModalField[] {
  switch (review.tag) {
    case 'Product': {
      const { callingProductId, payload } = review.value;
      return prependCallingProduct({
        fields: createTransactionPayloadFields({
          app: label,
          signer: formatProductAccount(payload.signer),
          payload,
        }),
        callingProductId,
        account: payload.signer,
      });
    }
    case 'LegacyAccount': {
      const { payload } = review.value;
      return createTransactionPayloadFields({ app: label, signer: payload.signer, payload });
    }
  }
}

function createTransactionPayloadFields({
  app,
  signer,
  payload,
}: {
  app: string;
  signer: string;
  payload: ProductAccountTxPayload | LegacyAccountTxPayload;
}): ModalField[] {
  return [
    { label: 'App', value: app },
    { label: 'Signer', value: signer, mono: true },
    { label: 'Genesis hash', value: payload.genesisHash, mono: true },
    { label: 'Call data', value: truncateHex(payload.callData), mono: true },
    { label: 'Tx ext version', value: String(payload.txExtVersion) },
  ];
}

function formatRingJunction(junction: RingLocationJunction): string {
  return `${junction.tag}(${String(junction.value)})`;
}

function createRingContextFields(review: AccountAliasReview | CreateProofReview): ModalField[] {
  return [
    { label: 'Requesting product', value: review.callingProductId },
    { label: 'Context product', value: review.context.productId },
    {
      label: 'Context suffix',
      value: formatDerivationIndex(review.context.suffix),
      mono: true,
    },
    { label: 'Chain', value: review.ringLocation.chainId, mono: true },
    {
      label: 'Ring path',
      value: review.ringLocation.junctions.map(formatRingJunction).join(' / '),
    },
  ];
}

function createProofFields(review: CreateProofReview): ModalField[] {
  return [...createRingContextFields(review), { label: 'Message', value: toHex(review.message), mono: true }];
}

function createStatementSignFields(label: string, review: StatementStoreProductSignReview): ModalField[] {
  return prependCallingProduct({
    fields: [
      { label: 'App', value: label },
      { label: 'Signer', value: formatProductAccount(review.account), mono: true },
      {
        label: 'Statement',
        value: truncateHex(toHex(review.payload.subarray(0, 41))),
        mono: true,
      },
    ],
    callingProductId: review.callingProductId,
    account: review.account,
  });
}

function createSignVrfFields(review: SignVrfReview): ModalField[] {
  return [
    { label: 'Requesting product', value: review.callingProductId },
    { label: 'Signer', value: formatProductAccount(review.request.account), mono: true },
    {
      label: 'Transcript label',
      value: review.request.transcriptLabel,
      mono: true,
    },
    { label: 'Transcript items', value: String(review.request.items.length) },
  ];
}

function createAccountAccessFields(review: AccountAccessReview): ModalField[] {
  return [
    { label: 'Requesting product', value: review.requestingProductId },
    { label: 'Requested account', value: review.targetProductId },
  ];
}

function createRequestingProductFields(review: IdentityDisclosureReview | ProductSubtreeReview): ModalField[] {
  return [{ label: 'Requesting product', value: review.productId }];
}

function formatResource(resource: AllocatableResource): string {
  switch (resource.tag) {
    case 'SmartContractAllowance':
      return `SmartContractAllowance / ${formatDerivationIndex(resource.value)}`;
    case 'ProductStatementStoreAllowance':
      return resource.value.tag === 'Index'
        ? `App updates for account ${String(resource.value.value)}`
        : 'App updates for an account in this app';
    case 'StatementStoreAllowance':
    case 'BulletinAllowance':
    case 'AutoSigning':
      return resource.tag;
  }
}

function createResourceAllocationFields(review: ResourceAllocationReview): ModalField[] {
  return [
    { label: 'Requesting product', value: review.callingProductId },
    {
      label: 'Resources',
      value: review.resources.map(formatResource).join(', '),
    },
  ];
}
