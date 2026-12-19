import { ResultAsync, type Result } from 'neverthrow';
import * as S from '../scale.js';
import type { HexString } from '../scale.js';
import { SubscriptionError } from '../transport.js';
import type { CallOptions, HostInitiatedSubscriptionHandler, HostInitiatedRequestHandler, ObservableLike, Observer, Subscription, TrUApiTransport } from '../transport.js';
import * as T from './types.js';
export { ResultAsync, SubscriptionError };
export type { CallOptions, HostInitiatedSubscriptionHandler, ObservableLike, Observer, Result, Subscription, TrUApiTransport };
export declare const TRUAPI_VERSION: 3;
export declare const TRUAPI_CODEC_VERSION: 3;
export declare const TRUAPI_WIRE_SCHEMA_HASH: "66cdd0ce2d17f033";
/** Account lookup, aliasing, and proof generation. */
export declare class AccountClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Subscribe to account connection status changes. */
    connectionStatusSubscribe(): ObservableLike<T.HostAccountConnectionStatusSubscribeItem, S.CallErrorValue<T.VersionedHostAccountConnectionStatusSubscribeError>>;
    /** Retrieve a product-scoped account. */
    getAccount(request: T.HostAccountGetRequest, options?: CallOptions): ResultAsync<T.HostAccountGetResponse, S.CallErrorValue<T.VersionedHostAccountGetError>>;
    /** Retrieve the contextual alias for a context and ring. */
    getAccountAlias(request: T.HostAccountGetAliasRequest, options?: CallOptions): ResultAsync<T.ContextualAlias, S.CallErrorValue<T.VersionedHostAccountGetAliasError>>;
    /** Generate a ring VRF proof with an explicitly registered member key. */
    createAccountProof(request: T.HostAccountCreateProofRequest, options?: CallOptions): ResultAsync<T.HostAccountCreateProofResponse, S.CallErrorValue<T.VersionedHostAccountCreateProofError>>;
    /**
     * Produce an sr25519 (schnorrkel) VRF signature from a product account.
     *
     * The host builds a Merlin transcript from `transcriptLabel` and `items`
     * and signs it with the account's key, returning the VRF pre-output and
     * proof. Authorized like signing: local when `AutoSigning` covers the
     * account, otherwise a per-call user confirmation.
     */
    signVrf(request: T.HostAccountSignVrfRequest, options?: CallOptions): ResultAsync<T.VrfSignature, S.CallErrorValue<T.VersionedHostAccountSignVrfError>>;
    /** Register a ring-VRF key owned by the calling product. */
    registerRingVrfKey(request: T.HostAccountRegisterRingVrfKeyRequest, options?: CallOptions): ResultAsync<HexString, S.CallErrorValue<T.VersionedHostAccountRegisterRingVrfKeyError>>;
    /** List registered ring-VRF keys owned by a product. */
    listRingVrfKeys(request: T.HostAccountListRingVrfKeysRequest, options?: CallOptions): ResultAsync<Array<T.RegisteredRingVrfKey>, S.CallErrorValue<T.VersionedHostAccountListRingVrfKeysError>>;
    /** Sign bytes directly with a registered ring-VRF member key. */
    ringVrfSign(request: T.HostAccountRingVrfSignRequest, options?: CallOptions): ResultAsync<HexString, S.CallErrorValue<T.VersionedHostAccountRingVrfSignError>>;
    /**
     * List non-product accounts the user owns.
     *
     * Current hosts do not expose non-product accounts, so the list is empty.
     */
    getLegacyAccounts(options?: CallOptions): ResultAsync<T.HostGetLegacyAccountsResponse, S.CallErrorValue<T.VersionedHostGetLegacyAccountsError>>;
    /** Fetch the user's primary identity. */
    getUserId(options?: CallOptions): ResultAsync<T.HostGetUserIdResponse, S.CallErrorValue<T.VersionedHostGetUserIdError>>;
    /**
     * Request the host to present the login flow to the user.
     *
     * Products should call this in response to a user action (e.g. tapping a
     * "Sign in" button), not automatically on load.
     */
    requestLogin(request: T.HostRequestLoginRequest, options?: CallOptions): ResultAsync<T.HostRequestLoginResponse, S.CallErrorValue<T.VersionedHostRequestLoginError>>;
}
/** Chain interaction methods. */
export declare class ChainClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Follow the chain head and receive block events. */
    followHeadSubscribe({ request }: {
        request: T.RemoteChainHeadFollowRequest;
    }): ObservableLike<T.RemoteChainHeadFollowItem, S.CallErrorValue<T.VersionedRemoteChainHeadFollowError>>;
    /** Fetch a block header. */
    getHeadHeader(request: T.RemoteChainHeadHeaderRequest, options?: CallOptions): ResultAsync<T.RemoteChainHeadHeaderResponse, S.CallErrorValue<T.VersionedRemoteChainHeadHeaderError>>;
    /** Fetch a block body. */
    getHeadBody(request: T.RemoteChainHeadBodyRequest, options?: CallOptions): ResultAsync<T.RemoteChainHeadBodyResponse, S.CallErrorValue<T.VersionedRemoteChainHeadBodyError>>;
    /** Query runtime storage at a specific block. */
    getHeadStorage(request: T.RemoteChainHeadStorageRequest, options?: CallOptions): ResultAsync<T.RemoteChainHeadStorageResponse, S.CallErrorValue<T.VersionedRemoteChainHeadStorageError>>;
    /** Invoke a runtime call at a specific block. */
    callHead(request: T.RemoteChainHeadCallRequest, options?: CallOptions): ResultAsync<T.RemoteChainHeadCallResponse, S.CallErrorValue<T.VersionedRemoteChainHeadCallError>>;
    /** Release pinned blocks. */
    unpinHead(request: T.RemoteChainHeadUnpinRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedRemoteChainHeadUnpinError>>;
    /** Continue a paused chain-head operation. */
    continueHead(request: T.RemoteChainHeadContinueRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedRemoteChainHeadContinueError>>;
    /** Stop a chain-head operation. */
    stopHeadOperation(request: T.RemoteChainHeadStopOperationRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedRemoteChainHeadStopOperationError>>;
    /** Fetch the canonical genesis hash for a chain. */
    getSpecGenesisHash(request: T.RemoteChainSpecGenesisHashRequest, options?: CallOptions): ResultAsync<T.RemoteChainSpecGenesisHashResponse, S.CallErrorValue<T.VersionedRemoteChainSpecGenesisHashError>>;
    /** Fetch the display name of a chain. */
    getSpecChainName(request: T.RemoteChainSpecChainNameRequest, options?: CallOptions): ResultAsync<T.RemoteChainSpecChainNameResponse, S.CallErrorValue<T.VersionedRemoteChainSpecChainNameError>>;
    /** Fetch the JSON-encoded properties of a chain. */
    getSpecProperties(request: T.RemoteChainSpecPropertiesRequest, options?: CallOptions): ResultAsync<T.RemoteChainSpecPropertiesResponse, S.CallErrorValue<T.VersionedRemoteChainSpecPropertiesError>>;
    /** Broadcast a signed transaction. */
    broadcastTransaction(request: T.RemoteChainTransactionBroadcastRequest, options?: CallOptions): ResultAsync<T.RemoteChainTransactionBroadcastResponse, S.CallErrorValue<T.VersionedRemoteChainTransactionBroadcastError>>;
    /** Stop a transaction broadcast. */
    stopTransaction(request: T.RemoteChainTransactionStopRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedRemoteChainTransactionStopError>>;
    /**
     * Resolve a chain identifier to its genesis hash against the host's
     * configured environment (RFC 0026).
     */
    getChainInfo(request: T.RemoteChainInfoRequest, options?: CallOptions): ResultAsync<T.RemoteChainInfoResponse, S.CallErrorValue<T.VersionedRemoteChainInfoError>>;
}
/** Chat room, bot, and message APIs. */
export declare class ChatClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Create a chat room. The host derives the room id from the product and
     * `roomIdSource`, so the same source gives the same room again. Every
     * later call names the room with the `roomId` of the answer.
     *
     * `config` declares the parts of the room that the product serves: its
     * messages and the reports of what the user saw (`productSource`), and who
     * reacted (`reactionDetails`). The host keeps it across restarts. Each call
     * replaces it, also for a room that exists, so a product declares its rooms
     * again when it starts.
     *
     * In version 2 the icon is an image source: inline PNG, JPEG or WebP
     * bytes, the CID of a Bulletin preimage, or a path in the product's
     * archive. A URL to fetch is not a source. A version 1 icon keeps its
     * text rules, and an icon that has no image source, such as an `https` URL,
     * creates the room without an icon.
     */
    createRoom(request: T.HostChatCreateRoomRequest, options?: CallOptions): ResultAsync<T.HostChatCreateRoomResponse, S.CallErrorValue<T.VersionedHostChatCreateRoomError>>;
    /** Register a chat bot. */
    registerBot(request: T.HostChatRegisterBotRequest, options?: CallOptions): ResultAsync<T.HostChatRegisterBotResponse, S.CallErrorValue<T.VersionedHostChatRegisterBotError>>;
    /** Subscribe to the list of chat rooms. */
    listSubscribe(): ObservableLike<T.HostChatListSubscribeItem, S.CallErrorValue<T.VersionedHostChatListSubscribeError>>;
    /**
     * Post a message to a chat room.
     *
     * The host bounds and screens what it forwards. Message text is capped at
     * 16 KiB and keeps line breaks and tabs, but is rejected for other
     * control characters and for bidirectional overrides. Identifiers and
     * display names are normalized and screened. A message carries at most 32
     * actions and 32 media items, a custom payload at most 256 KiB, and a URL
     * at most 2 KiB which must be `https` or an inline raster image. A
     * rejection reports `MessageTooLarge` when the body or custom payload is
     * over budget, and `Unknown` with a reason naming the field otherwise.
     *
     * The returned `messageId` is the correlation key for any action the
     * message carries: a later `actionSubscribe` trigger names it.
     */
    postMessage(request: T.HostChatPostMessageRequest, options?: CallOptions): ResultAsync<T.HostChatPostMessageResponse, S.CallErrorValue<T.VersionedHostChatPostMessageError>>;
    /** Subscribe to received chat actions. */
    actionSubscribe(): ObservableLike<T.HostChatActionSubscribeItem, S.CallErrorValue<T.VersionedHostChatActionSubscribeError>>;
    /**
     * Set what a room the product created shows below its messages. A room
     * keeps the footer until the product sets another, and a new room shows
     * the text input. A `Card` is drawn through the product's renderer with a
     * `ChatRoomFooter` context.
     */
    setRoomFooter(request: T.HostChatSetRoomFooterRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostChatSetRoomFooterError>>;
    /**
     * Replace the name, description and empty-room text of a room, and keep,
     * remove or replace its icon. A new icon has the sources of the icon of
     * `createRoom`. A host that does not serve room metadata answers
     * `Unsupported`.
     */
    setRoomMetadata(request: T.HostChatSetRoomMetadataRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostChatSetRoomMetadataError>>;
    /**
     * Replace how a room shows in the chat list. The preview gives the sort time,
     * the badge, whether the room is pinned, and the newest message and reaction
     * for the preview line, or an activity line that replaces it. In a room the
     * host stores, the preview cannot show a message or a reaction of the user.
     * An image badge has the sources of the icon of `createRoom`. A
     * host that does not serve previews answers `Unsupported`.
     */
    setRoomPreview(request: T.HostChatSetRoomPreviewRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostChatSetRoomPreviewError>>;
    /**
     * Delete a room and all the host keeps for it: messages, configuration
     * and cache. A delete of a room that does not exist succeeds. A host that
     * does not serve deletes answers `Unsupported`.
     */
    deleteRoom(request: T.HostChatDeleteRoomRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostChatDeleteRoomError>>;
    /**
     * Push one change to the messages of a room. The change is a new message, an
     * edit, a reaction, a status, new content for a message with no edit mark,
     * or a deletion.
     * The host stores the change for a room it stores, and only shows it for a
     * room the product keeps. In a room the host stores, a change cannot name
     * the user as the author of a message, a quote or a reaction. A host that
     * does not serve feed updates answers `Unsupported`.
     */
    updateFeed(request: T.HostChatUpdateFeedRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostChatUpdateFeedError>>;
    /**
     * Answer one page of messages of a room the product keeps. The host asks
     * only for a room whose configuration sets `productSource`.
     */
    onMessagesQuery(handler: HostInitiatedRequestHandler<Extract<T.VersionedProductChatMessagesQueryRequest, {
        tag: "V2";
    }>["value"], Extract<T.VersionedProductChatMessagesQueryResponse, {
        tag: "V2";
    }>["value"], S.CallErrorValue<T.VersionedProductChatQueryError>>): {
        unsubscribe(): void;
    };
    /**
     * Apply what the user did in a room the product keeps. For a new message,
     * the answer is the stored message. Store it under the `messageId` of the
     * action when the action has one. For each other action, the answer is an
     * acknowledgement.
     */
    onUserAction(handler: HostInitiatedRequestHandler<Extract<T.VersionedProductChatUserActionRequest, {
        tag: "V2";
    }>["value"], Extract<T.VersionedProductChatUserActionResponse, {
        tag: "V2";
    }>["value"], S.CallErrorValue<T.VersionedProductChatUserActionError>>): {
        unsubscribe(): void;
    };
    /**
     * Answer who reacted to one message. The host asks only for a room whose
     * configuration sets `reactionDetails`.
     */
    onReactionsQuery(handler: HostInitiatedRequestHandler<Extract<T.VersionedProductChatReactionsQueryRequest, {
        tag: "V2";
    }>["value"], Extract<T.VersionedProductChatReactionsQueryResponse, {
        tag: "V2";
    }>["value"], S.CallErrorValue<T.VersionedProductChatQueryError>>): {
        unsubscribe(): void;
    };
}
/**
 * CoinPayment operations.
 *
 * RFC 0017 describes `Resolvable<T>` values for long-running operations.
 * TrUAPI represents those as subscriptions whose items are the RFC status
 * updates.
 */
export declare class CoinPaymentClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Create a new firewalled CoinPayment purse. */
    createPurse(request: T.HostCoinPaymentCreatePurseRequest, options?: CallOptions): ResultAsync<T.HostCoinPaymentCreatePurseResponse, S.CallErrorValue<T.VersionedHostCoinPaymentCreatePurseError>>;
    /** Query product-visible purse metadata and balance. */
    queryPurse(request: T.HostCoinPaymentQueryPurseRequest, options?: CallOptions): ResultAsync<T.HostCoinPaymentQueryPurseResponse, S.CallErrorValue<T.VersionedHostCoinPaymentQueryPurseError>>;
    /** Transfer balance between local purses. */
    rebalancePurse({ request }: {
        request: T.HostCoinPaymentRebalancePurseRequest;
    }): ObservableLike<T.CoinPaymentStatus, S.CallErrorValue<T.VersionedHostCoinPaymentRebalancePurseError>>;
    /** Delete a purse after draining its balance into another local purse. */
    deletePurse({ request }: {
        request: T.HostCoinPaymentDeletePurseRequest;
    }): ObservableLike<T.CoinPaymentStatus, S.CallErrorValue<T.VersionedHostCoinPaymentDeletePurseError>>;
    /** Create a receivable public key for depositing into a purse. */
    createReceivable(request: T.HostCoinPaymentCreateReceivableRequest, options?: CallOptions): ResultAsync<T.HostCoinPaymentCreateReceivableResponse, S.CallErrorValue<T.VersionedHostCoinPaymentCreateReceivableError>>;
    /** Create a cheque paying from a local purse to a receivable. */
    createCheque(request: T.HostCoinPaymentCreateChequeRequest, options?: CallOptions): ResultAsync<T.HostCoinPaymentCreateChequeResponse, S.CallErrorValue<T.VersionedHostCoinPaymentCreateChequeError>>;
    /** Claim coins from a cheque into the receivable's purse. */
    deposit({ request }: {
        request: T.HostCoinPaymentDepositRequest;
    }): ObservableLike<T.CoinPaymentStatus, S.CallErrorValue<T.VersionedHostCoinPaymentDepositError>>;
    /** Attempt to return coins associated with a receivable. */
    refund({ request }: {
        request: T.HostCoinPaymentRefundRequest;
    }): ObservableLike<T.CoinPaymentStatus, S.CallErrorValue<T.VersionedHostCoinPaymentRefundError>>;
    /** Listen for a cheque delivered through a standard transmission channel. */
    listenForPayment({ request }: {
        request: T.HostCoinPaymentListenForRequest;
    }): ObservableLike<T.HostCoinPaymentListenForItem, S.CallErrorValue<T.VersionedHostCoinPaymentListenForError>>;
}
/**
 * User-mediated access to the user's contacts.
 *
 * The picker is how every product reaches a contact. It opens an overlay the
 * host draws from the chat lists its chat extensions hold, and returns only
 * the person the user selected. Accounts, and every contact the user did not
 * pick, stay host-side.
 *
 * That is also why there is no permission to request: the user choosing a
 * contact in host UI is the consent. The one exception is the game product,
 * Jollity, which may also read the dotNS usernames of the contacts of the
 * user, never their accounts.
 */
export declare class ContactsClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Ask the host to let the user pick one contact.
     *
     * Resolves with the chosen contact's handle, or with why nothing was
     * chosen. A host that serves no picker answers `Unsupported`.
     *
     * The handle is not an address and cannot be turned into one. A call that
     * carries a handle is signed as given, so a product cannot pay the person
     * it names through `create_transaction`.
     */
    pick(request: T.HostContactsPickRequest, options?: CallOptions): ResultAsync<T.HostContactsPickResponse, S.CallErrorValue<T.VersionedHostContactsPickError>>;
    /**
     * Return the dotNS usernames of the chat contacts of the user.
     *
     * Served only to the game product, `dim2` on every network, with no prompt.
     * Any other product, and a host that lists no usernames, gets `Unsupported`.
     * While nobody is signed in, the game product gets a `Domain` error whose
     * reason is `No active session`.
     */
    usernames(request: T.HostContactsUsernamesRequest, options?: CallOptions): ResultAsync<T.HostContactsUsernamesResponse, S.CallErrorValue<T.VersionedHostContactsUsernamesError>>;
}
/** Deterministic entropy derivation. */
export declare class EntropyClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Derive deterministic entropy. */
    derive(request: T.HostDeriveEntropyRequest, options?: CallOptions): ResultAsync<T.HostDeriveEntropyResponse, S.CallErrorValue<T.VersionedHostDeriveEntropyError>>;
}
/**
 * The card a Widget is shown under.
 *
 * Only a Widget execution may call it.
 */
export declare class ExpandedCardClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Cover or uncover the card under the calling Widget.
     *
     * A covered card stays drawn where it is and touches over it go to the
     * Widget; neither state moves the card or resizes the Widget. Succeeds when
     * the card is already in that state. Fails with `NotPresented` when the Widget
     * is not shown under its card, and `UserMoving` while the user moves or
     * turns the card.
     */
    setCardCovered(request: T.HostExpandedCardSetCardCoveredRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostExpandedCardSetCardCoveredError>>;
    /**
     * Turn the card under the calling Widget so its back or its front is up.
     *
     * Succeeds when that side is already up. Fails with `NotPresented` when
     * the Widget is not shown under its card, `UserMoving` while the user moves
     * or turns the card, `NoBack` when the card has no back to show
     * right now, and `Unsupported` on a host that cannot turn cards.
     */
    turnCard(request: T.HostExpandedCardTurnCardRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostExpandedCardTurnCardError>>;
}
/**
 * Move value into or out of the user's balance and watch it to completion.
 *
 * The host draws the whole flow. The core decides `Delivered` and `Released`
 * itself, from the funds that moved, never from the host's or a provider's
 * word.
 */
export declare class FundingClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Open the funding modality for a direction and, optionally, an amount.
     * Answers at once with the session's `intent`, while the host shows the
     * overlay; watch the session by it. A user who closes the overlay
     * without starting ends the session as `Cancelled`.
     */
    request(request: T.HostFundingRequest, options?: CallOptions): ResultAsync<T.HostFundingResponse, S.CallErrorValue<T.VersionedHostFundingError>>;
    /**
     * Watch one of the caller's funding sessions to completion.
     *
     * Emits the current stage, later stages, then exactly one terminal item.
     */
    statusSubscribe({ request }: {
        request: T.HostFundingStatusSubscribeRequest;
    }): ObservableLike<T.HostFundingStatusSubscribeItem, S.CallErrorValue<T.VersionedHostFundingStatusSubscribeError>>;
}
/** Reminders for a product's next game. */
export declare class GameClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Remind the user when this product's next game starts.
     *
     * Replaces the reminder this product already holds. Served only to the
     * game product: any other product, or a host that cannot hold reminders,
     * gets `Unsupported`. A `startsAt` that is not in the future fails with
     * `StartsInPast`.
     *
     * The host asks the OS for what delivers the reminder on that device and
     * for the calendar, and adds the game to the calendar whatever the lead
     * time. A refusal of either, or any other reminder the host cannot hold,
     * fails as a host failure carrying its reason, and the host drops the
     * reminder the product held. The answer lists what the OS said about each
     * permission.
     */
    remindNextGame(request: T.HostRemindNextGameRequest, options?: CallOptions): ResultAsync<T.HostRemindNextGameResponse, S.CallErrorValue<T.VersionedHostRemindNextGameError>>;
    /** Drop the reminder. Safe to call whether one is held or not. */
    cancelNextGame(request: T.HostCancelNextGameRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostCancelNextGameError>>;
}
/**
 * Serve the funding sessions the user chooses this provider for.
 *
 * The core calls the provider's worker to hand it sessions and cancels, and
 * awaits one answer to each. The worker calls the core to report progress. The core decides
 * `Delivered` and `Released` itself, from the top-ups and payments the worker names.
 *
 * Once the worker has connected and a user is signed in, the core assigns it
 * every session it still serves, then repeats any cancel or cancel
 * settlement it never answered.
 * The worker keeps its own state per session, such as an onramp order id, in
 * its storage under the session's `intent`.
 */
export declare class FundingProviderClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Price an ask for the host's quote list, or say why the provider will
     * not. The core asks every provider and drops a call that has not
     * answered within 10 seconds.
     */
    onQuote(handler: HostInitiatedRequestHandler<Extract<T.VersionedProductFundingQuoteRequest, {
        tag: "V1";
    }>["value"], Extract<T.VersionedProductFundingQuoteResponse, {
        tag: "V1";
    }>["value"], S.CallErrorValue<T.VersionedProductFundingQuoteError>>): {
        unsubscribe(): void;
    };
    /**
     * Take a session the user chose this provider for, or resume one after
     * the worker restarted: `last_update` says where it stopped. The worker
     * answers once it holds the session.
     */
    onAssign(handler: HostInitiatedRequestHandler<Extract<T.VersionedProductFundingAssignRequest, {
        tag: "V1";
    }>["value"], undefined, S.CallErrorValue<T.VersionedProductFundingAssignError>>): {
        unsubscribe(): void;
    };
    /**
     * Stop a session the user wants to cancel. Before money moved the
     * provider answers `Stopped`; after, `Offer` or `Refused`.
     */
    onCancel(handler: HostInitiatedRequestHandler<Extract<T.VersionedProductFundingCancelRequest, {
        tag: "V1";
    }>["value"], Extract<T.VersionedProductFundingCancelResponse, {
        tag: "V1";
    }>["value"], S.CallErrorValue<T.VersionedProductFundingCancelError>>): {
        unsubscribe(): void;
    };
    /**
     * Hear whether the user accepted the provider's cancel offer. On
     * `Accepted` the provider returns the refund: it reports `Refunding` on
     * an outbound session, and ends an inbound one with
     * `Failed { Refunded }`, the only failure the host takes there. On
     * `Declined` it carries on. The worker answers once it has the
     * decision.
     */
    onSettleCancel(handler: HostInitiatedRequestHandler<Extract<T.VersionedProductFundingSettleCancelRequest, {
        tag: "V1";
    }>["value"], undefined, S.CallErrorValue<T.VersionedProductFundingSettleCancelError>>): {
        unsubscribe(): void;
    };
    /**
     * Report progress on a session assigned to the calling provider.
     *
     * The host stores the update before answering.
     */
    report(request: T.HostFundingReportRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostFundingReportError>>;
    /**
     * Show one of the provider's screens, such as KYC or card entry, or an
     * external https page such as an onramp's widget, in a frame the host
     * owns. Answers once it closes.
     *
     * The screen never opens on its own: the host opens it, at once while
     * the user looks at the session, otherwise once the user taps a notice
     * that the provider wants to show something. Until then the call waits.
     * One screen waits per session: a newer call replaces it, and the one it
     * replaced answers `Dismissed`. `close_frame` closes the screen on show
     * and drops a waiting one, which answers `Closed`; so do the session's
     * payment moving and the session ending.
     */
    presentFrame(request: T.HostFundingPresentFrameRequest, options?: CallOptions): ResultAsync<T.HostFundingPresentFrameResponse, S.CallErrorValue<T.VersionedHostFundingPresentFrameError>>;
    /**
     * Close the screen `present_frame` opened for a session once the
     * provider is done with it, such as a card payment the user made. That
     * `present_frame` call answers `Closed`, and the host shows the
     * session's progress in its place. Closing a session with no screen
     * open does nothing.
     */
    closeFrame(request: T.HostFundingCloseFrameRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostFundingCloseFrameError>>;
}
/**
 * Honour votes: one public score per subject that every product reads.
 *
 * The host casts and clears votes with the personhood key after the user
 * confirms them on a sheet. The product receives only the status, never a
 * proof or an alias. A paired host forwards the calls to the device with the
 * personhood key. On a host without Honour on its People chain, `vote` and
 * `clear` answer `Unsupported` and `statusSubscribe` reports `None`. A
 * device with the key but without the durable engine answers `Unsupported`
 * to all three, also when a paired host forwards them.
 */
export declare class HonourClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Shows the user a sheet for a vote on a subject, and submits the vote
     * once they confirm.
     *
     * Returns once the host registers the vote with its durable engine, which
     * submits it. `statusSubscribe` follows it. A cancel stops the call only
     * until the user confirms: after that the host still submits the vote,
     * and `statusSubscribe` reports it.
     */
    vote(request: T.HostHonourVoteRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostHonourVoteError>>;
    /**
     * Shows the user a sheet to withdraw their vote on a subject, and submits
     * the clear once they confirm.
     *
     * Returns once the host registers the clear with its durable engine.
     * `statusSubscribe` follows it. As with `vote`, a cancel after the user
     * confirms does not stop the clear.
     */
    clear(request: T.HostHonourClearRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostHonourClearError>>;
    /**
     * Follow the latest vote or clear by this product on a subject, started
     * on the device with the personhood key or on any host paired with it.
     *
     * Emits the current status first, so a caller that reloads re-attaches,
     * then each change. Ends after `None`, `Done` or `Failed`, which change
     * only with a new vote or clear.
     */
    statusSubscribe({ request }: {
        request: T.HostHonourStatusSubscribeRequest;
    }): ObservableLike<T.HostHonourStatusSubscribeItem, S.CallErrorValue<T.VersionedHostHonourStatusSubscribeError>>;
}
/** Local key/value storage scoped to the calling product. */
export declare class LocalStorageClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Read a value by key. */
    read(request: T.HostLocalStorageReadRequest, options?: CallOptions): ResultAsync<T.HostLocalStorageReadResponse, S.CallErrorValue<T.VersionedHostLocalStorageReadError>>;
    /** Write a value to a key. */
    write(request: T.HostLocalStorageWriteRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostLocalStorageWriteError>>;
    /** Clear a value by key. */
    clear(request: T.HostLocalStorageClearRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostLocalStorageClearError>>;
    /**
     * Subscribe to changes of one key in the product's own storage namespace.
     *
     * Emits the current value immediately, then one item per later write or
     * clear of the key by any of the product's runtimes. A write that leaves
     * the stored bytes unchanged emits nothing.
     */
    subscribe({ request }: {
        request: T.HostLocalStorageSubscribeRequest;
    }): ObservableLike<T.HostLocalStorageChangeItem, S.CallErrorValue<T.VersionedHostLocalStorageSubscribeError>>;
}
/** Host locale subscription. */
export declare class LocaleClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Subscribe to the host's selected locale. */
    subscribe(): ObservableLike<T.HostLocaleSubscribeItem, S.CallErrorValue<T.VersionedHostLocaleSubscribeError>>;
    /** Localize a bounded batch of UTC instants in a host locale snapshot. */
    localizeTimestamps(request: T.HostLocaleLocalizeTimestampsRequest, options?: CallOptions): ResultAsync<T.HostLocaleLocalizeTimestampsResponse, S.CallErrorValue<T.VersionedHostLocaleLocalizeTimestampsError>>;
}
/**
 * Purses of NFT items, each item held by its own host-derived key.
 *
 * A product uses the purses it created without any check. Reading a purse
 * owned by Root or another product needs the `NftPurseRead` permission for
 * that owner; draining one asks the user to confirm each call. A chain
 * operation returns once it is registered under the product's idempotency
 * key, and `observe_operation_status` follows it.
 */
export declare class NftPurseClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Create a purse owned by the calling product.
     *
     * The name is at most 64 bytes of UTF-8. A longer name fails with a
     * generic error carrying its length.
     */
    createPurse(request: T.HostNftPurseCreatePurseRequest, options?: CallOptions): ResultAsync<T.HostNftPurseCreatePurseResponse, S.CallErrorValue<T.VersionedHostNftPurseCreatePurseError>>;
    /** Create new item keys in a purse. */
    createItems(request: T.HostNftPurseCreateItemsRequest, options?: CallOptions): ResultAsync<T.HostNftPurseCreateItemsResponse, S.CallErrorValue<T.VersionedHostNftPurseCreateItemsError>>;
    /** Read one page of the items in a purse that are on chain and not in use. */
    queryPurse(request: T.HostNftPurseQueryPurseRequest, options?: CallOptions): ResultAsync<T.HostNftPurseQueryPurseResponse, S.CallErrorValue<T.VersionedHostNftPurseQueryPurseError>>;
    /**
     * List the purses of an owner, by id.
     *
     * The caller's own purses need no permission. Root's purses, or another
     * product's, need the `NftPurseRead` permission for that owner.
     */
    listPurses(request: T.HostNftPurseListPursesRequest, options?: CallOptions): ResultAsync<T.HostNftPurseListPursesResponse, S.CallErrorValue<T.VersionedHostNftPurseListPursesError>>;
    /**
     * Transfer items from one purse to fresh keys of another. Returns once
     * the transfers are registered under the idempotency key.
     */
    rebalancePurse(request: T.HostNftPurseRebalancePurseRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostNftPurseRebalancePurseError>>;
    /** Create a one-time receive key for a payment into a purse. */
    createReceiveKey(request: T.HostNftPurseCreateReceiveKeyRequest, options?: CallOptions): ResultAsync<T.HostNftPurseCreateReceiveKeyResponse, S.CallErrorValue<T.VersionedHostNftPurseCreateReceiveKeyError>>;
    /**
     * Listen for the cheque sent to a receive key the caller made. Emits the
     * channel, then the first cheque addressed to the key, then ends. Every
     * call emits a cheque the statement store still holds, including one
     * already deposited.
     *
     * The channel's topic is `blake2_256("nft-purse/payment-channel" ‖ key)`.
     * A sender publishes a statement under that topic whose data is the
     * cheque sealed to the receive key: the ephemeral X25519 key, then the
     * 12-byte nonce, then the ChaCha20-Poly1305 ciphertext and tag of
     * `SCALE(version: u8 = 0, topic, cheque)`, keyed by HKDF-SHA256 over the
     * X25519 shared secret. The cheque must fit in one statement.
     */
    listenOneTimePayment({ request }: {
        request: T.HostNftPurseListenOneTimePaymentRequest;
    }): ObservableLike<T.HostNftPurseListenOneTimePaymentItem, S.CallErrorValue<T.VersionedHostNftPurseListenOneTimePaymentError>>;
    /**
     * Hand items off in a cheque that the product delivers. The items are
     * spent from then on. The cheque id is the destination's: derived from
     * the receive key, or the given static `cheque_id`. A product creating a
     * second cheque with the same id gets `OperationExists`.
     * `encrypted_secrets` is the ephemeral X25519 key, then the 12-byte nonce,
     * then the ChaCha20-Poly1305 ciphertext of the SCALE-encoded 64-byte
     * sr25519 secrets in `items` order, each as schnorrkel's
     * `SecretKey::to_bytes` writes it (scalar, then nonce), not the
     * ed25519-expanded form.
     */
    createCheque(request: T.HostNftPurseCreateChequeRequest, options?: CallOptions): ResultAsync<T.HostNftPurseCreateChequeResponse, S.CallErrorValue<T.VersionedHostNftPurseCreateChequeError>>;
    /**
     * Move the items of a cheque the calling product created back into fresh
     * keys of the purse they left, so its secrets no longer reach them.
     * Returns once the moves are registered. Their status is observed under
     * the idempotency key `blake2_256("nft-purse/revoke" ‖ chequeId)`.
     * Revoking again retries only the keys whose move failed.
     */
    revokeCheque(request: T.HostNftPurseRevokeChequeRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostNftPurseRevokeChequeError>>;
    /**
     * Deposit a received cheque into a purse. Returns once the deposit is
     * registered under the cheque id.
     */
    deposit(request: T.HostNftPurseDepositRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostNftPurseDepositError>>;
    /**
     * Return the items of a cheque the calling product deposited to the
     * cheque's keys, once every move of the deposit finalized or failed.
     * Items spent since stay and are listed as unavailable. Asks the user to
     * confirm when the product does not own the purse. Returns once the moves
     * are registered. Their status is observed under the idempotency key
     * `blake2_256("nft-purse/refund" ‖ chequeId)`.
     */
    refund(request: T.HostNftPurseRefundRequest, options?: CallOptions): ResultAsync<T.HostNftPurseRefundResponse, S.CallErrorValue<T.VersionedHostNftPurseRefundError>>;
    /**
     * Transfer one item to a key outside the purses. Returns once the transfer is
     * registered under the idempotency key.
     */
    transferItem(request: T.HostNftPurseTransferItemRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostNftPurseTransferItemError>>;
    /**
     * Follow an operation the calling product registered: a rebalance or
     * transfer by its idempotency key, a deposit by its cheque id, and a
     * revoke or refund by the key derived from its cheque id, as
     * `revokeCheque` and `refund` describe. Ends after a terminal status.
     */
    observeOperationStatus({ request }: {
        request: T.HostNftPurseObserveOperationStatusRequest;
    }): ObservableLike<T.NftPurseStatus, S.CallErrorValue<T.VersionedHostNftPurseObserveOperationStatusError>>;
    /**
     * The X25519 key a sender seals a `Static` cheque to, so the product can
     * publish it. The same for every product.
     */
    staticReceiveKey(request: T.HostNftPurseStaticReceiveKeyRequest, options?: CallOptions): ResultAsync<T.HostNftPurseStaticReceiveKeyResponse, S.CallErrorValue<T.VersionedHostNftPurseStaticReceiveKeyError>>;
    /**
     * Listen to one of the caller's payment inboxes. Emits the channel, then
     * the `Static` cheques already stored there, possibly none, then each
     * batch of new ones. Never ends on its own. Every call emits every cheque
     * the statement store still holds, including ones already deposited, so
     * the product skips those by cheque id.
     *
     * The channel's topic is `blake2_256("nft-purse/payment-inbox" ‖
     * identity_account_id ‖ blake2_256(product_id) ‖ inbox_domain)`, with
     * the session's wallet identity account and the caller's product id as
     * UTF-8. A sender publishes a statement under that topic whose data is
     * the cheque sealed to the static receive key, in the envelope that
     * `listen_one_time_payment` describes. Senders choose `Static` cheque ids,
     * so two cheques may share one.
     */
    listenPaymentInbox({ request }: {
        request: T.HostNftPurseListenPaymentInboxRequest;
    }): ObservableLike<T.HostNftPurseListenPaymentInboxItem, S.CallErrorValue<T.VersionedHostNftPurseListenPaymentInboxError>>;
    /**
     * List the cheques the calling product created on this host, oldest
     * first, each exactly as `createCheque` returned it, so a product that
     * lost a cheque can deliver it again or revoke it. A cheque stays listed
     * whatever happened to it since. Another product's cheques are never
     * listed.
     */
    listCheques(request: T.HostNftPurseListChequesRequest, options?: CallOptions): ResultAsync<T.HostNftPurseListChequesResponse, S.CallErrorValue<T.VersionedHostNftPurseListChequesError>>;
}
/** Notification methods for locally-rendered push notifications. */
export declare class NotificationsClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Send a push notification to the user.
     *
     * Returns a notification id that can be
     * passed to [`cancel_push_notification`](Self::cancel_push_notification)
     * to retract a scheduled notification. When `scheduled_at` is set the host
     * persists the notification across restarts and fires it through the
     * platform-native scheduler. See [RFC 0019].
     *
     * The host titles the notification with the product id. A trusted product,
     * one the core grants every remote permission without a prompt, may name
     * its own `title` instead. The core drops a blank title, and the title any
     * other product sends, and the call still succeeds.
     *
     * [RFC 0019]: https://github.com/paritytech/trinity-user-agents/blob/main/docs/rfcs/0019-scheduled-notifications.md
     */
    sendPushNotification(request: T.HostPushNotificationRequest, options?: CallOptions): ResultAsync<T.HostPushNotificationResponse, S.CallErrorValue<T.VersionedHostPushNotificationError>>;
    /**
     * Cancels a previously issued push notification.
     *
     * Cancellation is idempotent: returns `Ok(())` whether the notification is
     * still pending, already fired, or was never issued. See [RFC 0019].
     *
     * [RFC 0019]: https://github.com/paritytech/trinity-user-agents/blob/main/docs/rfcs/0019-scheduled-notifications.md
     */
    cancelPushNotification(request: T.HostPushNotificationCancelRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostPushNotificationCancelError>>;
}
/** Payment request and balance/status subscription methods. */
export declare class PaymentClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Subscribe to payment balance updates. */
    balanceSubscribe({ request }: {
        request: T.HostPaymentBalanceSubscribeRequest;
    }): ObservableLike<T.HostPaymentBalanceSubscribeItem, S.CallErrorValue<T.VersionedHostPaymentBalanceSubscribeError>>;
    /**
     * Request a payment from the user, followed by `id` through
     * `statusSubscribe`. Returns once the host has accepted it.
     */
    request(request: T.HostPaymentRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostPaymentError>>;
    /**
     * Subscribe to payment lifecycle updates for a specific payment. Emits
     * the current status first, so a caller that reloads re-attaches.
     */
    statusSubscribe({ request }: {
        request: T.HostPaymentStatusSubscribeRequest;
    }): ObservableLike<T.HostPaymentStatusSubscribeItem, S.CallErrorValue<T.VersionedHostPaymentStatusSubscribeError>>;
    /**
     * Top up the user's payment balance, followed by `id` through
     * `topUpStatusSubscribe`.
     */
    topUp(request: T.HostPaymentTopUpRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostPaymentTopUpError>>;
    /**
     * Follow one top-up to its end.
     *
     * Emits the current status first, so a caller that reloads re-attaches.
     */
    topUpStatusSubscribe({ request }: {
        request: T.HostPaymentTopUpStatusSubscribeRequest;
    }): ObservableLike<T.HostPaymentTopUpStatusSubscribeItem, S.CallErrorValue<T.VersionedHostPaymentTopUpStatusSubscribeError>>;
}
/** Permission request methods. */
export declare class PermissionsClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Request a device-capability permission from the user. */
    requestDevicePermission(request: T.HostDevicePermissionRequest, options?: CallOptions): ResultAsync<T.HostDevicePermissionResponse, S.CallErrorValue<T.VersionedHostDevicePermissionError>>;
    /**
     * Request a remote-operation permission.
     *
     * This example makes live requests to Frankfurter after permission is granted.
     */
    requestRemotePermission(request: T.RemotePermissionRequest, options?: CallOptions): ResultAsync<T.RemotePermissionResponse, S.CallErrorValue<T.VersionedRemotePermissionError>>;
}
/**
 * Pocket cards backed by the calling product.
 *
 * The host owns the collection: a product observes its own cards and may
 * remove them, but cannot add one.
 */
export declare class PocketClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Subscribe to the calling product's cards.
     *
     * Emits the whole set on subscribe and again after every change.
     */
    listSubscribe(): ObservableLike<T.HostPocketListSubscribeItem, S.CallErrorValue<T.VersionedHostPocketListSubscribeError>>;
    /**
     * Remove one of the calling product's cards.
     *
     * Removing a card that is not present succeeds. A privileged card is
     * refused with `Privileged`.
     */
    removeCard(request: T.HostPocketRemoveCardRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostPocketRemoveCardError>>;
}
/** Preimage lookup and submission methods. */
export declare class PreimageClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Subscribe to preimage lookups for a given key. */
    lookupSubscribe({ request }: {
        request: T.RemotePreimageLookupSubscribeRequest;
    }): ObservableLike<T.RemotePreimageLookupSubscribeItem, S.CallErrorValue<T.VersionedRemotePreimageLookupSubscribeError>>;
    /**
     * Submit a preimage. Returns the preimage key (hash) on success.
     *
     * Requires the `PreimageSubmit` permission. Upload consent is separate
     * from that capability grant. The host reviews each upload unless an
     * explicit bounded automatic-upload policy approves it. Allocating or
     * renewing the Bulletin allowance may also require approval.
     */
    submit(request: HexString, options?: CallOptions): ResultAsync<HexString, S.CallErrorValue<T.VersionedPreimageSubmitError>>;
}
/**
 * Product-rendered bodies, the actions triggered inside them, and the
 * materials that fell back in them.
 */
export declare class RendererClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Streams renderer trees for one product-rendered body. Each item
     * replaces the previous tree. The stream stays open while the body is
     * displayed so the product can redraw in place. The context may name a
     * card the product docked in a room footer.
     */
    onRender(handler: HostInitiatedSubscriptionHandler<T.ProductRendererRenderRequest, T.RendererNode, S.CallErrorValue<T.VersionedProductRendererRenderError>>): {
        unsubscribe(): void;
    };
    /** Subscribe to actions triggered inside this product's rendered bodies. */
    actionSubscribe(): ObservableLike<T.HostRendererActionSubscribeItem, S.CallErrorValue<T.VersionedHostRendererActionSubscribeError>>;
    /**
     * Subscribe to the `Materials` nodes that fell back in this product's
     * rendered bodies, each reported once per tree.
     */
    failureSubscribe(): ObservableLike<T.HostRendererFailureSubscribeItem, S.CallErrorValue<T.VersionedHostRendererFailureSubscribeError>>;
}
/** Resource pre-allocation (allowance management). */
export declare class ResourceAllocationClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Request the host to pre-allocate one or more resources. */
    request(request: T.HostRequestResourceAllocationRequest, options?: CallOptions): ResultAsync<T.HostRequestResourceAllocationResponse, S.CallErrorValue<T.VersionedHostRequestResourceAllocationError>>;
}
/**
 * QR codes and barcodes scanned through the host's own viewfinder.
 *
 * The product receives the one code the user scanned, never camera frames,
 * so there is no permission to request: pointing the host's viewfinder at a
 * code is the consent. The host does not act on what it scanned, so a link
 * comes back as text. A product that needs the camera for anything else keeps
 * using `getUserMedia` under the `Camera` permission.
 */
export declare class ScannerClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Ask the host to let the user scan one code.
     *
     * The host ignores codes outside `formats` or without `prefix` and keeps
     * the viewfinder open. A host with no scanner answers `Unsupported`, and
     * cancelling the call closes the viewfinder.
     */
    scan(request: T.HostScannerScanRequest, options?: CallOptions): ResultAsync<T.HostScannerScanResponse, S.CallErrorValue<T.VersionedHostScannerScanError>>;
}
/** Signing operations. */
export declare class SigningClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Construct a transaction for a product account.
     *
     * Served locally without a user confirmation when an RFC-0010 `AutoSigning`
     * grant covers the account; otherwise each call is confirmed by the user.
     *
     * Under Extrinsic V5, omitting `VerifyMultiSignature` from `extensions`
     * lets the host sign with the signer's key. Listing it — as `Disabled`,
     * with a proof in a later extension — encodes the given bytes verbatim and
     * returns an unsigned transaction.
     *
     * `txExtVersion` is the version of the transaction extensions in
     * `extensions`, as the runtime numbers them. The host picks the extrinsic
     * format from it. V4 always uses version 0, so a non-zero version builds a
     * V5 general transaction. Version 0 builds V5 when it includes
     * `VerifyMultiSignature`, and a signed V4 transaction otherwise.
     *
     * The host signs `callData` exactly as given.
     *
     * Fails as `ChainUnavailable` when the chain stays unreachable, such as
     * during a halt. Nothing was signed, so the call can be retried. Bound the
     * attempts, and expect a confirmed call to prompt again. When the paired
     * wallet builds the transaction, it reports this only if it answers
     * through the TrUAPI core. Other and older wallets report it as `Unknown`.
     */
    createTransaction(request: T.ProductAccountTxPayload, options?: CallOptions): ResultAsync<T.HostCreateTransactionResponse, S.CallErrorValue<T.VersionedHostCreateTransactionError>>;
    /**
     * Construct a transaction for a non-product (legacy) account.
     *
     * The V5 `VerifyMultiSignature` rule is the same as
     * [`Signing::create_transaction`]: omit it and the host signs, list it and
     * the given bytes are used with no host signature.
     */
    createTransactionWithLegacyAccount(request: T.LegacyAccountTxPayload, options?: CallOptions): ResultAsync<T.HostCreateTransactionWithLegacyAccountResponse, S.CallErrorValue<T.VersionedHostCreateTransactionWithLegacyAccountError>>;
    /** Sign raw bytes with a non-product account. */
    signRawWithLegacyAccount(request: T.HostSignRawWithLegacyAccountRequest, options?: CallOptions): ResultAsync<T.HostSignPayloadResponse, S.CallErrorValue<T.VersionedHostSignRawWithLegacyAccountError>>;
    /** Sign an extrinsic payload with a non-product account. */
    signPayloadWithLegacyAccount(request: T.HostSignPayloadWithLegacyAccountRequest, options?: CallOptions): ResultAsync<T.HostSignPayloadResponse, S.CallErrorValue<T.VersionedHostSignPayloadWithLegacyAccountError>>;
    /**
     * Sign raw bytes or a message.
     *
     * Served locally without a user confirmation when an RFC-0010 `AutoSigning`
     * grant covers the account; otherwise each call is confirmed by the user.
     */
    signRaw(request: T.HostSignRawRequest, options?: CallOptions): ResultAsync<T.HostSignPayloadResponse, S.CallErrorValue<T.VersionedHostSignRawError>>;
    /**
     * Sign an extrinsic payload.
     *
     * Served locally without a user confirmation when an RFC-0010 `AutoSigning`
     * grant covers the account; otherwise each call is confirmed by the user.
     */
    signPayload(request: T.HostSignPayloadRequest, options?: CallOptions): ResultAsync<T.HostSignPayloadResponse, S.CallErrorValue<T.VersionedHostSignPayloadError>>;
    /**
     * Sign the supplied data without adding or removing a watermark.
     *
     * Temporary compatibility API for runtime ownership proofs, including the
     * 32-byte Resources alias used by Humanity. Payload decoding matches
     * watermarked signing, but the decoded bytes are signed exactly as supplied.
     * This permits transaction-shaped data and requires signing authorization
     * and explicit user confirmation.
     *
     * @deprecated Temporary unwatermarked signing; migrate to watermarked signing when the runtime supports it. This API will be removed. See <https://github.com/paritytech/trinity-user-agents/issues/612>
     */
    signRawUnwatermarkedDeprecated(request: T.HostSignRawRequest, options?: CallOptions): ResultAsync<T.HostSignPayloadResponse, S.CallErrorValue<T.VersionedHostSignRawError>>;
    /**
     * Sign the supplied data without adding or removing a watermark.
     *
     * Temporary compatibility API for runtime ownership proofs, including the
     * 32-byte Resources alias used by Humanity. Payload decoding matches
     * watermarked signing, but the decoded bytes are signed exactly as supplied.
     * This permits transaction-shaped data and requires signing authorization
     * and explicit user confirmation.
     *
     * @deprecated Temporary unwatermarked signing; migrate to watermarked signing when the runtime supports it. This API will be removed. See <https://github.com/paritytech/trinity-user-agents/issues/612>
     */
    signRawUnwatermarkedDeprecatedWithLegacyAccount(request: T.HostSignRawWithLegacyAccountRequest, options?: CallOptions): ResultAsync<T.HostSignPayloadResponse, S.CallErrorValue<T.VersionedHostSignRawWithLegacyAccountError>>;
    /**
     * Hand the host a call for `origin`, under the caller's group and key.
     *
     * The host decodes `callData` against the metadata of the chain
     * `genesisHash` names and asks the user to confirm the call unless
     * `origin` is one of the caller's own accounts. It then registers the
     * call and answers `Ok` before it broadcasts anything. From then on it
     * builds, signs and broadcasts every attempt, retries the failures
     * `retryRules` names, and tracks the call across restarts. Read its
     * progress with `queryGroup` or `observeGroup`.
     *
     * The checks run in this order, and the first failure decides the
     * error: a signed-in user who may use `origin`, a chain the host takes
     * calls on, an unused group and key, fewer than 16 live transactions, a
     * call that decodes, then a name and retry rules that fit. Only a
     * signing host outside the browser serves the call. Other hosts answer
     * `Unsupported`.
     */
    createAndSubmitTransaction(request: T.HostCreateAndSubmitTransactionRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostCreateAndSubmitTransactionError>>;
    /**
     * Hand the host a transaction the caller signed, under the caller's group
     * and key.
     *
     * The host broadcasts the transaction and tracks it across restarts to a
     * verdict. It never retries it and never prompts. The transaction must be
     * mortal. The checks run in this order: a signed-in user, a chain the
     * host takes transactions on, an unused group and key, fewer than 16
     * live transactions, bytes that decode as one transaction of the chain, a
     * mortal era, then a name that fits. Only a signing host outside the
     * browser serves the call. Other hosts answer `Unsupported`.
     */
    submitTransaction(request: T.HostSubmitTransactionRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostSubmitTransactionError>>;
    /**
     * Read where every transaction of one of the caller's groups stands, in
     * registration order.
     *
     * A group exists once the caller registered a transaction in it, and a
     * caller reads only its own groups. A success the host finds after a
     * restart shows only once its block is finalized.
     */
    queryGroup(request: T.HostDurableGroupRequest, options?: CallOptions): ResultAsync<T.DurableGroup, S.CallErrorValue<T.VersionedHostDurableGroupError>>;
    /**
     * Emit `queryGroup` for one of the caller's groups, and again after
     * every change.
     *
     * An error ends the subscription, such as `GroupNotFound` before the
     * first item.
     */
    observeGroup({ request }: {
        request: T.HostDurableGroupRequest;
    }): ObservableLike<T.DurableGroup, S.CallErrorValue<T.VersionedHostDurableGroupError>>;
    /**
     * List the caller's groups, in the order of each group's first
     * transaction.
     */
    listGroups(request: T.HostListDurableGroupsRequest, options?: CallOptions): ResultAsync<Array<string>, S.CallErrorValue<T.VersionedHostDurableListError>>;
}
/** Statement store methods. */
export declare class StatementStoreClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Subscribe to statements matching a topic filter. */
    subscribe({ request }: {
        request: T.RemoteStatementStoreSubscribeRequest;
    }): ObservableLike<T.RemoteStatementStoreSubscribeItem, S.CallErrorValue<T.VersionedRemoteStatementStoreSubscribeError>>;
    /**
     * Create a proof for a statement.
     *
     * **Deprecated:** use [`create_proof_authorized`](Self::create_proof_authorized)
     * instead, which uses a pre-allocated allowance account and does not
     * require a per-call signing prompt. Pairing hosts may reject this method
     * when their signing channel cannot sign statement proof payloads exactly.
     */
    createProof(request: T.RemoteStatementStoreCreateProofRequest, options?: CallOptions): ResultAsync<T.RemoteStatementStoreCreateProofResponse, S.CallErrorValue<T.VersionedRemoteStatementStoreCreateProofError>>;
    /**
     * Create a proof for a statement using a pre-allocated allowance account,
     * bypassing the per-call signing prompt.
     */
    createProofAuthorized(request: T.Statement, options?: CallOptions): ResultAsync<T.RemoteStatementStoreCreateProofResponse, S.CallErrorValue<T.VersionedRemoteStatementStoreCreateProofAuthorizedError>>;
    /**
     * Submit a signed statement to the network. The request body is the
     * [`SignedStatement`](crate::v01::SignedStatement) directly (no wrapping
     * struct), matching upstream `triangle-js-sdks`.
     *
     * The answer says how far the statement got. `Stored` means a Statement
     * Store node accepted it. `Broadcast` means the host, on a light client,
     * handed it to the network and no store confirmed holding it: a store can
     * still drop it, for instance when the signer's account is full, and the
     * product is not told.
     *
     * With either answer the product's own subscriptions show the statement
     * before a store serves it, until the statement expires. Another product
     * receives it only from a store.
     */
    submit(request: T.SignedStatement, options?: CallOptions): ResultAsync<T.RemoteStatementStoreSubmitResponse, S.CallErrorValue<T.VersionedRemoteStatementStoreSubmitError>>;
}
/**
 * General-purpose TrUAPI methods for handshake, feature detection,
 * navigation, and runtime information.
 */
export declare class SystemClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Negotiate the wire codec version with the product. */
    handshake(options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostHandshakeError>>;
    /** Query whether the host supports a specific feature. */
    featureSupported(request: T.HostFeatureSupportedRequest, options?: CallOptions): ResultAsync<T.HostFeatureSupportedResponse, S.CallErrorValue<T.VersionedHostFeatureSupportedError>>;
    /**
     * Request the host to open a URL.
     *
     * An `http` or `https` URL outside the ecosystem needs a
     * `RemotePermission::Remote` grant for the target host, and prompts for one
     * on first use. dotNS names, `localhost`, and the app-handoff schemes
     * (`mailto:`, `tel:`, `polkadot:`, `polkadotapp:`) consume no grant. The grant is
     * per host and shared with outbound data access to that host, so approving
     * one covers the other.
     *
     * `polkadotapp://settings/notifications` opens the notification settings the
     * operating system keeps for the host application, with no prompt. A host
     * without such a page can answer `Ok` and open nothing.
     */
    navigateTo(request: T.HostNavigateToRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostNavigateToError>>;
    /**
     * Report the host's identity and version.
     *
     * Returns the host's platform, name, and version so a product knows
     * exactly which host — and which build of it — is running it: for
     * adapting to the host, telemetry, and attributing behaviour to a
     * concrete build in diagnostics and bug reports.
     */
    info(options?: CallOptions): ResultAsync<T.HostInfo, S.CallErrorValue<T.VersionedHostInfoError>>;
    /** Return the product context bound to the current host runtime. */
    getProductContext(options?: CallOptions): ResultAsync<T.HostGetProductContextResponse, S.CallErrorValue<T.VersionedHostGetProductContextError>>;
}
/** Host theme subscription. */
export declare class ThemeClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Subscribe to host theme changes. */
    subscribe(): ObservableLike<T.HostThemeSubscribeItem, S.CallErrorValue<T.VersionedHostThemeSubscribeError>>;
}
export interface TrUApiClient {
    readonly account: AccountClient;
    readonly chain: ChainClient;
    readonly chat: ChatClient;
    readonly coinPayment: CoinPaymentClient;
    readonly contacts: ContactsClient;
    readonly entropy: EntropyClient;
    readonly expandedCard: ExpandedCardClient;
    readonly funding: FundingClient;
    readonly game: GameClient;
    readonly fundingProvider: FundingProviderClient;
    readonly honour: HonourClient;
    readonly localStorage: LocalStorageClient;
    readonly locale: LocaleClient;
    readonly nftPurse: NftPurseClient;
    readonly notifications: NotificationsClient;
    readonly payment: PaymentClient;
    readonly permissions: PermissionsClient;
    readonly pocket: PocketClient;
    readonly preimage: PreimageClient;
    readonly renderer: RendererClient;
    readonly resourceAllocation: ResourceAllocationClient;
    readonly scanner: ScannerClient;
    readonly signing: SigningClient;
    readonly statementStore: StatementStoreClient;
    readonly system: SystemClient;
    readonly theme: ThemeClient;
}
export type Client = TrUApiClient;
/** Creates the generated client facade by binding each service namespace to the
 * shared transport instance. */
export declare function createClient(transport: TrUApiTransport): TrUApiClient;
