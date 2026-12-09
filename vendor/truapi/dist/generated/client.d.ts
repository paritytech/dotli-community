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
export declare const TRUAPI_WIRE_SCHEMA_HASH: "74d5a22ac303875d";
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
     * Use a non-exportable Host Chat device for native cryptographic operations
     * and reviewed main-purse payments. The product owns native lifecycle frames,
     * subscriptions, delivery, retries, history, and acknowledgments.
     *
     * `Bind` resolves the peer independently. `Prepare` validates native plaintext
     * and returns signed ciphertext for product submission. `Open` authenticates
     * complete external statements and rejects reflected local output; it is not
     * an arbitrary decryption primitive. Incoming plaintext can contain incoming
     * bearer coin keys: persist the import intent securely and use generic payment
     * top-up before acknowledging. Wallet/device keys and outgoing main-purse
     * coin secrets never leave the Host.
     *
     * `Initialize` also advances private file transfers. Persist any legacy
     * migration view and ordinary prepared statements before `CommitMigration`.
     * `ContinueOpen` retrieves the next bounded page of an authenticated batch.
     * `ContinueState` retrieves remaining pages of a stable public state snapshot;
     * persist every page before committing its migration.
     *
     * Method 11 (the former raw-crypto interface) and method 12's former V1 actor
     * operations are retired, not forwarded. This boundary uses V2 payloads.
     */
    deviceChat(request: T.HostProductDeviceChatRequest, options?: CallOptions): ResultAsync<T.HostProductDeviceChatResponse, S.CallErrorValue<T.VersionedHostProductDeviceChatError>>;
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
     * messages (`productSource`), who reacted (`reactionDetails`) and the
     * reports of what the user saw (`reportSeen`). The host keeps it across
     * restarts. Each call replaces it, also for a room that exists, so a
     * product declares its rooms again when it starts.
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
     * Replace the name, description and empty-room text of a room, and its
     * icon when the metadata names one.
     */
    setRoomMetadata(request: T.HostChatSetRoomMetadataRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostChatSetRoomMetadataError>>;
    /**
     * Replace how a room shows in the chat list. The preview gives the sort time,
     * the badge, whether the room is pinned, and the newest message and reaction
     * for the preview line, or an activity line that replaces it. In a room the
     * host stores, the preview cannot show a message or a reaction of the user.
     */
    setRoomPreview(request: T.HostChatSetRoomPreviewRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostChatSetRoomPreviewError>>;
    /**
     * Delete a room and all the host keeps for it: messages, configuration
     * and cache. A delete of a room that does not exist succeeds.
     */
    deleteRoom(request: T.HostChatDeleteRoomRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostChatDeleteRoomError>>;
    /**
     * Push one change to the messages of a room. The change is a new message, an
     * edit, a reaction, a status, new content for a message with no edit mark,
     * or a deletion.
     * The host stores the change for a room it stores, and only shows it for a
     * room the product keeps.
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
     * The handle is not an address and cannot be turned into one. To pay the
     * person it names, put the handle where the recipient goes in the call and
     * list it in `contacts` on the transaction payload: the host replaces it
     * with their account before anything is signed or shown. A handle sent
     * anywhere else is 32 bytes that resolve to nobody.
     *
     * Profile also accepts handles as recipients and selectors without
     * returning accounts or profile data.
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
    /**
     * Edit a complete selection in the host's multi-select contact picker.
     *
     * `selected` preselects existing handles. Confirming none returns `Picked`
     * with an empty list; closing without confirming returns `Dismissed`.
     * An unresolved handle rejects the whole request.
     */
    pickMany(request: T.HostContactsPickManyRequest, options?: CallOptions): ResultAsync<T.HostContactsPickManyResponse, S.CallErrorValue<T.VersionedHostContactsPickManyError>>;
    /**
     * Draw contact names in host-owned rectangles over the product surface.
     *
     * Labels do not require a shared Profile photo or disclosure. The response
     * reveals no name, identity or per-slot availability. Each call replaces
     * the previous placement; empty `slots` clears it.
     */
    placeLabels(request: T.HostContactsPlaceLabelsRequest, options?: CallOptions): ResultAsync<T.HostContactsPlaceLabelsResponse, S.CallErrorValue<T.VersionedHostContactsPlaceLabelsError>>;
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
     * Cover or uncover the face under the calling Widget.
     *
     * A covered face stays where it is and its touches go to the Widget;
     * neither state moves the face or resizes the Widget. Succeeds when the
     * face is already in that state. Fails with `NotPresented` when the Widget
     * is not shown under its card, and `UserMoving` while the user moves or
     * turns the card.
     */
    setFaceShown(request: T.HostExpandedCardSetFaceShownRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostExpandedCardSetFaceShownError>>;
    /**
     * Turn the card under the calling Widget so its back or its front is up.
     *
     * Succeeds when that side is already up. Fails with `NotPresented` when
     * the Widget is not shown under its card, `UserMoving` while the user moves
     * or turns the card, `NoBack` when the card has no back to show
     * right now, and `Unsupported` on a host that cannot turn cards.
     */
    setBackShown(request: T.HostExpandedCardSetBackShownRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostExpandedCardSetBackShownError>>;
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
     * `StartsInPast`, and a reminder the host cannot hold fails as a host
     * failure carrying its reason.
     */
    remindNextGame(request: T.HostRemindNextGameRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostRemindNextGameError>>;
    /** Drop the reminder. Safe to call whether one is held or not. */
    cancelNextGame(request: T.HostCancelNextGameRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostCancelNextGameError>>;
}
/**
 * Host-terminated QUIC/WebTransport streams to JAM peers (JAMNP-S).
 *
 * The host owns TLS, certificate verification and length framing; the guest
 * verifies every byte it consumes. Access is a runtime permission, not a
 * manifest declaration: `dial` requires
 * [`RemotePermission::JamPeers`](crate::v01::RemotePermission::JamPeers) for
 * its `genesis`, checking the product's stored decision, prompting when it is
 * undetermined and persisting the answer per product and genesis. `listen`
 * additionally requires separate trusted, execution-only consent for the exact
 * policy and custodied identity; a stored outbound grant never authorizes it.
 * Other methods act only on this execution's outgoing or accepted connections.
 * A grant is separate from account, signing and storage authority.
 */
export declare class JamPeerTransportClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Dial one peer. Native QUIC builds the ALPN from `genesis` and requires
     * the peer certificate to carry `ed25519`. WebTransport negotiates
     * HTTP/3 and pins the certificate derived from `p256`. These checks
     * authenticate the caller-supplied peer identity, not chain membership.
     */
    dial(request: T.HostJamPeerTransportDialRequest, options?: CallOptions): ResultAsync<T.HostJamPeerTransportDialResponse, S.CallErrorValue<T.VersionedHostJamPeerTransportDialError>>;
    /** Open a bidirectional stream on a connection and send its kind byte. */
    open(request: T.HostJamPeerTransportOpenRequest, options?: CallOptions): ResultAsync<T.HostJamPeerTransportOpenResponse, S.CallErrorValue<T.VersionedHostJamPeerTransportOpenError>>;
    /**
     * Queue one message with a `u32` little-endian length prefix. An empty
     * message with `fin: true` sends only FIN, without a zero-length frame.
     * An empty nonterminal message still sends the zero-length prefix.
     */
    send(request: T.HostJamPeerTransportSendRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostJamPeerTransportSendError>>;
    /** Poll one complete message without blocking; the host strips the length. */
    recv(request: T.HostJamPeerTransportRecvRequest, options?: CallOptions): ResultAsync<T.HostJamPeerTransportRecvResponse, S.CallErrorValue<T.VersionedHostJamPeerTransportRecvError>>;
    /** Abort a stream in both directions. */
    reset(request: T.HostJamPeerTransportResetRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostJamPeerTransportResetError>>;
    /** Close a connection and every stream on it. */
    close(request: T.HostJamPeerTransportCloseRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostJamPeerTransportCloseError>>;
    /** Drain connection, stream-finish and inbound-stream events. */
    events(options?: CallOptions): ResultAsync<T.HostJamPeerTransportEventsResponse, S.CallErrorValue<T.VersionedHostJamPeerTransportEventsError>>;
    /**
     * Listen using the execution's already acquired custody identity.
     *
     * Experimental desktop hosts admit only loopback. The trusted confirmation
     * names product, artifact, custodied public key, full genesis, bind endpoint
     * and allowed peers. Configure one immutable policy before any connection;
     * attempts to change or rebind it fail rather than replacing live resources.
     * Cancellation, revocation and disposal fence accepts and drain the listener
     * and connections before custody ownership is released. Unsupported hosts
     * explicitly refuse.
     */
    listen(request: T.HostJamPeerTransportListenRequest, options?: CallOptions): ResultAsync<T.HostJamPeerTransportListenResponse, S.CallErrorValue<T.VersionedHostJamPeerTransportListenError>>;
    /**
     * Queue a fragment of one logical JAMNP-S message (at most 64 MiB).
     * Fragments are at most 256 KiB, ordered, contiguous and not interleaved
     * with `send`. `Limit` leaves the next offset unchanged. Malformed
     * sequences reset the stream; FIN is allowed only on the final fragment.
     */
    sendChunk(request: T.HostJamPeerTransportSendChunkRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostJamPeerTransportSendChunkError>>;
    /**
     * Poll up to 256 KiB of a message without whole-message allocation.
     * Includes already prefetched bytes. `total: Some(0)` is an empty message,
     * unlike `None` (no arrival). Reset invalidates any incomplete message.
     * Do not switch to `recv` in the middle of a logical message.
     */
    recvChunk(request: T.HostJamPeerTransportRecvChunkRequest, options?: CallOptions): ResultAsync<T.HostJamPeerTransportRecvChunkResponse, S.CallErrorValue<T.VersionedHostJamPeerTransportRecvChunkError>>;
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
     * `Accepted` the provider returns the refund and reports `Failed`; on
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
 * Host-owned real-time media, eligible in both foreground App and Worker runtimes.
 *
 * Ownership is immutable to the authenticated product/account/network authority
 * and runtime. Calling consent is distinct from browser WebRTC permission; local
 * microphone/camera additionally require their capture grants, and screen capture
 * always uses the trusted picker. Revoking any calling/microphone/camera grant or
 * losing identity ends affected sessions, including receive-only sessions. A host
 * indicator and hangup control remain visible until termination, even without a
 * product view. Host screen-stop ends only that track and fences old intent work.
 *
 * Subscribe and receive the first snapshot before mutations. Known-resource
 * teardown, refusal, cancellation, and all-off intent remain possible after
 * subscription loss. Passive incoming delivery does not prompt, capture, or wake
 * a cold product. Dropping a listener never implicitly hangs up sessions.
 *
 * Correlated mutations reserve finite capacity before effects. Identical requests
 * under one operation key join/replay; different requests conflict. A lost reply
 * is recovered through get_operation, never by retrying with a fresh key or
 * guessing from session enumeration. Host timeouts cancel pending work; a client
 * wait timeout alone is not host cancellation. No late callback may resurrect a
 * cancelled, superseded, or ended resource.
 *
 * Prototype trait 218 (Contacts owns 20 on main) and these ordinals are assigned
 * on this implementation branch pending upstream review; they are not a claim of
 * globally reserved or shipped support.
 */
export declare class MediaClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Discover the complete service without permission, capture, or signaling.
     * Hosts missing any mandatory V1 facility return framework Unsupported.
     */
    getCapabilities(options?: CallOptions): ResultAsync<T.MediaCapabilities, S.CallErrorValue<T.VersionedHostMediaGetCapabilitiesError>>;
    /**
     * Subscribe runtime-wide, including before any session exists.
     * The initial snapshot is atomic with event publication; future sequences
     * strictly increase. Overflow interrupts with EventOverflow rather than
     * dropping state. Resubscribe to recover a fresh authoritative snapshot.
     */
    sessionSubscribe(): ObservableLike<T.MediaEvent, S.CallErrorValue<T.VersionedHostMediaSessionSubscribeError>>;
    /**
     * Create a ready session after calling and requested capture consent.
     * No peer is connected or signaled. Local self-preview can start only after
     * consent and stays in unreadable host composition; no view is required.
     */
    createSession(request: T.HostMediaCreateSessionRequest, options?: CallOptions): ResultAsync<T.HostMediaCreateSessionResponse, S.CallErrorValue<T.VersionedHostMediaCreateSessionError>>;
    /**
     * Admit an invitation after peer, authority, consent, and capacity checks.
     * Returns an inviting participant, not the remote answer. A duplicate live
     * peer returns its participant without another capacity slot. Invitations
     * expire in 60 seconds, then initial connection has a 30-second bound;
     * identical retries never extend either deadline. One local plus five
     * remote endpoints is the mandatory floor, not six remote participants.
     */
    addParticipant(request: T.HostMediaAddParticipantRequest, options?: CallOptions): ResultAsync<T.HostMediaAddParticipantResponse, S.CallErrorValue<T.VersionedHostMediaAddParticipantError>>;
    /**
     * Atomically decide an authenticated, expiring single-use incoming offer.
     * Failed preconditions do not consume it; once acceptance/consent begins,
     * cancellation or denial resolves it without replay. AcceptExisting must
     * match the offer's existing session and cannot merge arbitrary calls.
     * Refusal is cleanup and needs neither subscription nor operation quota.
     */
    respondIncoming(request: T.HostMediaRespondIncomingRequest, options?: CallOptions): ResultAsync<T.MediaIncomingResponse, S.CallErrorValue<T.VersionedHostMediaRespondIncomingError>>;
    /**
     * Remove an owned endpoint without ending the other participants or session.
     * Repeated removal of a previously owned terminal capability succeeds without
     * new events, permission, subscription, quota, or successful network exchange.
     */
    removeParticipant(request: T.HostMediaRemoveParticipantRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostMediaRemoveParticipantError>>;
    /**
     * Replace complete capture intent, ordered at admission before async consent.
     * New intent supersedes older uncommitted work with InvalidState; its consent,
     * picker, and device work must stop, and late capture must be released. If the
     * newer intent is denied, retain the last committed intent, not the superseded
     * request. All-off intent is allowed without a listener. Picker cancellation
     * leaves the last accepted intent unchanged; committed Off stops sending.
     */
    setLocalTracks(request: T.HostMediaSetLocalTracksRequest, options?: CallOptions): ResultAsync<T.HostMediaSetLocalTracksResponse, S.CallErrorValue<T.VersionedHostMediaSetLocalTracksError>>;
    /**
     * Queue one atomic complete session layout on the authorized runtime viewport.
     * Validate every handle, rectangle, key, bound, and revision before changing
     * anything. Identical current-revision retries succeed, conflicting reuse is
     * InvalidSurface, and older layouts are StaleLayout. Viewport changes discard
     * the whole stale queued set; detach clears all runtime layouts. Empty sets
     * clear pictures. No attachment yields SurfaceUnavailable, also for workers.
     * Host clipping may reduce but never expand the submitted visible region;
     * pictures remain unreadable siblings below trusted UI, not product textures.
     */
    setSurfaces(request: T.HostMediaSetSurfacesRequest, options?: CallOptions): ResultAsync<T.HostMediaSetSurfacesResponse, S.CallErrorValue<T.VersionedHostMediaSetSurfacesError>>;
    /**
     * End an owned session, linearizing before concurrent track/layout mutations.
     * Release capture, playback, decoders, signaling, and surfaces, resolve pending
     * offers, and emit one terminal snapshot. Repeated known teardown succeeds
     * without permission or new quota. Tombstones last until runtime destruction;
     * random and unowned handles both return InvalidHandle without ownership leaks.
     */
    endSession(request: T.HostMediaEndSessionRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostMediaEndSessionError>>;
    /**
     * Recover the exact authoritative operation outcome after a lost reply.
     * Unknown keys return InvalidOperation; discovery of another runtime's keys
     * is never possible. Does not require an active listener or new consent.
     */
    getOperation(request: T.HostMediaGetOperationRequest, options?: CallOptions): ResultAsync<T.MediaOperationSnapshot, S.CallErrorValue<T.VersionedHostMediaGetOperationError>>;
    /**
     * Cancel pending work authoritatively, including consent and late capture.
     * Linearizes against commit: if commit won, return Committed without undoing
     * or lying about it. Cancelling an unknown key reserves a Cancelled tombstone
     * so a delayed original request cannot act; budget exhaustion precedes effects.
     * Known cancellation needs no subscription, new quota, or permission prompt.
     */
    cancelOperation(request: T.HostMediaCancelOperationRequest, options?: CallOptions): ResultAsync<T.MediaOperationSnapshot, S.CallErrorValue<T.VersionedHostMediaCancelOperationError>>;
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
/** Local notification scheduling, activation, and consent-scoped background receiving. */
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
    /** Inspect current host support, consent and durable registration state. */
    receiverStatus(options?: CallOptions): ResultAsync<T.HostNotificationReceiverStatus, S.CallErrorValue<T.VersionedHostNotificationReceivingError>>;
    /** Atomically replace watches under explicit receiving consent. */
    replaceReceiver(request: T.HostNotificationReplaceReceiverRequest, options?: CallOptions): ResultAsync<T.HostNotificationReceiverStatus, S.CallErrorValue<T.VersionedHostNotificationReceivingError>>;
    /** Disable locally and queue transport revocation without waiting for it. */
    disableReceiver(request: T.HostNotificationDisableReceiverRequest, options?: CallOptions): ResultAsync<T.HostNotificationReceiverStatus, S.CallErrorValue<T.VersionedHostNotificationReceivingError>>;
    /**
     * Record foreground handling, reading or actual OS display, and return the
     * confirmed/pending display outcome. A reservation is not proof of display.
     */
    recordReceipt(request: T.HostNotificationRecordReceiptRequest, options?: CallOptions): ResultAsync<T.HostNotificationReceiptResult, S.CallErrorValue<T.VersionedHostNotificationReceivingError>>;
    /** Poll bounded durable delivery and activation events. */
    receiverEvents(request: T.HostNotificationReceiverEventsRequest, options?: CallOptions): ResultAsync<Array<T.ReceivingEvent>, S.CallErrorValue<T.VersionedHostNotificationReceivingError>>;
    /** Acknowledge an event after application handling. */
    acknowledgeReceiverEvent(request: T.HostNotificationAcknowledgeReceiverEventRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostNotificationReceivingError>>;
    /**
     * Retrieve up to 32 pending activations for this runtime's authenticated
     * product, account and environment. Retrieval does not consume events,
     * prompt for permissions or enroll a background receiver.
     */
    activationEvents(options?: CallOptions): ResultAsync<T.NotificationActivations, S.CallErrorValue<T.VersionedNotificationActivationEventsError>>;
    /**
     * Acknowledge exactly one activation after the product router handles it.
     * Unknown or already acknowledged sequences are idempotent, and can never
     * remove an activation from another product, account or environment.
     */
    acknowledgeActivation(request: T.NotificationActivationAcknowledgeRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedNotificationActivationAcknowledgeError>>;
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
 * Profiles shown in host-owned UI.
 *
 * The product hands over an opaque reference; the host resolves, decrypts and
 * renders it. Profile bytes never return to the product.
 */
export declare class ProfileClient {
    #private;
    constructor(transport: TrUApiTransport);
    /**
     * Show the referenced profile in host-owned UI.
     *
     * Resolves once the host has taken the presentation, not when the user
     * dismisses it. Loading and fetch failures are shown to the user, not
     * returned; a reference this host cannot parse is `InvalidReference`.
     */
    present(request: T.HostProfilePresentRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostProfilePresentError>>;
    /**
     * Store the user's profile and replace its independent delivery audiences.
     *
     * `ChatApps` shares within every ready Chat App. `App` selects one Chat
     * App's audience. `Contacts` shares personally with picked opaque handles;
     * those received profiles may render in any App. An empty audience list
     * retains the own profile but withdraws all grants. Unknown handles reject
     * the whole disclosure. App executions only. The first disclosure asks
     * the user once per product; a refusal is `PermissionDenied`.
     * v0.1 callers retain the `ChatApps` audience.
     */
    disclose(request: T.HostProfileDiscloseRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostProfileDiscloseError>>;
    /**
     * Withdraw the reference this product disclosed. Contacts are told to
     * drop what they hold. A product that did not disclose it is refused.
     */
    retract(options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostProfileRetractError>>;
    /**
     * Show a contact's available profile in host-owned UI.
     *
     * The selector names a Chat peer or a picked opaque handle. App-scoped
     * profiles take precedence over personal profiles. References, names,
     * resolved accounts and availability never return to the product. Unknown
     * handles, absent profiles and host presentation failures return the same
     * success. v0.1 callers retain their `NotShared` and presentation errors
     * for App-scoped shares only; personal drawers require v0.2 so a legacy
     * raw-peer request cannot disclose personal sharing availability.
     */
    presentContact(request: T.HostProfilePresentContactRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostProfilePresentContactError>>;
    /**
     * Tell the host where this product draws contacts' avatars, and
     * optionally the signed-in user's own, so it can draw each shared photo
     * and mood ring over them on its own layer.
     *
     * Each call replaces the product's placement; an empty `slots` and no
     * `own` clears it. The own slot is filled only while the user has
     * disclosed a profile, and redrawn when they disclose or retract one.
     * The host draws only for contacts who shared a profile with the user,
     * and keeps the placement current as they share or withdraw one, until
     * the product replaces it or goes away. The answer is the same whoever
     * shared: nothing about any slot, and no profile data, returns to the
     * product. Taps still reach the product, which opens a profile with
     * `presentContact`.
     *
     * App executions only. Rects are in the units of the surface size the
     * product gives: framebuffer pixels for a PolkaVM product, CSS pixels of
     * its viewport for a web product. A placement with more than 64 slots, a
     * surface side outside 1 to 16384, an avatar that is not square or is
     * outside 1 to 1024 a side, or a `slot` repeated across `own` and `slots`
     * is `Unknown`. A host that cannot draw over the product is
     * `Unsupported`; with no user signed in the call is `NotConnected`.
     */
    placeContactAvatars(request: T.HostProfilePlaceContactAvatarsRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostProfilePlaceContactAvatarsError>>;
    /**
     * Report whether the signed-in user has configured a profile.
     *
     * Only the boolean status returns. The profile reference and contents
     * remain host-owned.
     */
    ownStatus(options?: CallOptions): ResultAsync<T.HostProfileOwnStatusResponse, S.CallErrorValue<T.VersionedHostProfileOwnStatusError>>;
    /** Show the signed-in user's profile in host-owned UI. */
    presentOwn(options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostProfilePresentOwnError>>;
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
     * `contacts` lists the contact handles `callData` names, and the host
     * replaces each with the account it resolves to before the call is shown
     * or signed. A declared handle the call does not contain, or one no
     * contact matches, refuses the whole call as `UnknownContact` rather than
     * signing something that names somebody else. A call paying nobody from
     * the picker leaves it empty. Deprecated for contacts: the returned
     * transaction carries the account each declared handle resolves to, so a
     * product learns the account of every contact it pays, and products that
     * pay the same contact can link it. Contact payments will move to a call
     * where the host submits the transaction and returns only its outcome.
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
     */
    submit(request: T.SignedStatement, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedRemoteStatementStoreSubmitError>>;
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
/**
 * Worker background-operation APIs.
 *
 * The host keeps a product's worker running while it holds at least one open
 * operation, which is how a worker outlives the surface that started it.
 */
export declare class WorkerClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Begin a pending operation. */
    beginOperation(request: T.HostWorkerBeginOperationRequest, options?: CallOptions): ResultAsync<T.HostWorkerBeginOperationResponse, S.CallErrorValue<T.VersionedHostWorkerBeginOperationError>>;
    /**
     * End a pending operation. Idempotent: an unknown or already-ended id
     * succeeds, so a retry after an ambiguous failure is safe.
     */
    endOperation(request: T.HostWorkerEndOperationRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostWorkerEndOperationError>>;
}
/**
 * Host custody only: consensus, replay, target validity and broadcast remain in
 * the guest. Acquiring custody requires a distinct execution/account-scoped
 * Validator permission and trusted artifact consent. Keys never cross this API.
 */
export declare class ValidatorClient {
    #private;
    constructor(transport: TrUApiTransport);
    /** Acquire an enrolled identity, fetch bounded recovery material, or acknowledge replay. */
    open(request: T.HostValidatorOpenRequest, options?: CallOptions): ResultAsync<T.HostValidatorOpenResponse, S.CallErrorValue<T.VersionedHostValidatorOpenError>>;
    /** Upload complete recovery material or compare-and-commit a durable checkpoint. */
    commit(request: T.HostValidatorCommitRequest, options?: CallOptions): ResultAsync<T.HostValidatorCommitResponse, S.CallErrorValue<T.VersionedHostValidatorCommitError>>;
    /** Durably guard and sign one typed GRANDPA domain, never arbitrary bytes. */
    sign(request: T.HostValidatorSignRequest, options?: CallOptions): ResultAsync<T.HostValidatorSignResponse, S.CallErrorValue<T.VersionedHostValidatorSignError>>;
    /** Stop admission, drain accepted work and peer transport, then release custody. */
    close(request: T.HostValidatorCloseRequest, options?: CallOptions): ResultAsync<undefined, S.CallErrorValue<T.VersionedHostValidatorCloseError>>;
    /** Return deterministic Safrole eligibility output under authoring consent. */
    vrfOutput(request: T.HostValidatorVrfOutputRequest, options?: CallOptions): ResultAsync<T.HostValidatorVrfOutputResponse, S.CallErrorValue<T.VersionedHostValidatorVrfOutputError>>;
    /** Prove one bounded ticket attempt against the ordered waiting ring. */
    ticketProve(request: T.HostValidatorTicketProveRequest, options?: CallOptions): ResultAsync<T.HostValidatorTicketProveResponse, S.CallErrorValue<T.VersionedHostValidatorTicketProveError>>;
    /** Sign only the typed JAM entropy-source domain. */
    entropySource(request: T.HostValidatorEntropySourceRequest, options?: CallOptions): ResultAsync<T.HostValidatorEntropySourceResponse, S.CallErrorValue<T.VersionedHostValidatorEntropySourceError>>;
    /** Persist a canonical block-seal intent before signing, one payload per slot. */
    seal(request: T.HostValidatorSealRequest, options?: CallOptions): ResultAsync<T.HostValidatorSealResponse, S.CallErrorValue<T.VersionedHostValidatorSealError>>;
    /** Durably guard and sign a typed full-validator domain under explicit role-4 consent. */
    fullSign(request: T.HostValidatorFullSignRequest, options?: CallOptions): ResultAsync<T.HostValidatorFullSignResponse, S.CallErrorValue<T.VersionedHostValidatorFullSignError>>;
    /** Prove a typed initial or subsequent audit selection under role-4 consent. */
    auditProve(request: T.HostValidatorAuditProveRequest, options?: CallOptions): ResultAsync<T.HostValidatorAuditProveResponse, S.CallErrorValue<T.VersionedHostValidatorAuditProveError>>;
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
    readonly jamPeerTransport: JamPeerTransportClient;
    readonly fundingProvider: FundingProviderClient;
    readonly localStorage: LocalStorageClient;
    readonly locale: LocaleClient;
    readonly media: MediaClient;
    readonly nftPurse: NftPurseClient;
    readonly notifications: NotificationsClient;
    readonly payment: PaymentClient;
    readonly permissions: PermissionsClient;
    readonly pocket: PocketClient;
    readonly preimage: PreimageClient;
    readonly profile: ProfileClient;
    readonly renderer: RendererClient;
    readonly resourceAllocation: ResourceAllocationClient;
    readonly scanner: ScannerClient;
    readonly signing: SigningClient;
    readonly statementStore: StatementStoreClient;
    readonly system: SystemClient;
    readonly theme: ThemeClient;
    readonly worker: WorkerClient;
    readonly validator: ValidatorClient;
}
export type Client = TrUApiClient;
/** Creates the generated client facade by binding each service namespace to the
 * shared transport instance. */
export declare function createClient(transport: TrUApiTransport): TrUApiClient;
