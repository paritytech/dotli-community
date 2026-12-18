import type { ChatMessageContent, ChatFeedUpdate, ChatRoom, ChatRoomConfig, ChatRoomMetadata, ChatRoomPreview, HostChatRegisterBotRequest, ThemeVariant } from "@parity/truapi";
import type { AuthState, HostScan, PermissionDecision, RequiredHostCallbacks, UserConfirmationReview } from "../generated/host-callbacks.js";
import type { ProductRuntimeConfig, ReservedValuesPolicy } from "../runtime.js";
/** How the mock answers a permission prompt for one capability. */
export type PermissionPolicy = "allow-all" | "deny-all";
/**
 * The denying policy under the name `@parity/host-api-test-sdk` gives it.
 *
 * Recognised rather than merely unequal to `"allow-all"`: a policy name the
 * mock does not know is refused, so a typo says so instead of denying every
 * permission with nothing to explain the refusals.
 */
export type PermissionPolicyAlias = "reject-all";
/**
 * The product's own key inside a core-namespaced one, or `undefined`.
 *
 * Reading the tail rather than any `:key` suffix is what keeps a prefixed store
 * distinct from an unprefixed one: a product writing `demo:mykey` and `mykey`
 * produces two keys that both end in `:mykey`, so a suffix search for `mykey`
 * answers with whichever comes first and a test asserting they do not collide
 * can never fail.
 *
 * The product id is length-prefixed by the core precisely because it may hold
 * colons -- `localhost:3000` is an ordinary one -- so the length is what says
 * where the id ends, not the next separator.
 */
export declare function coreProductStorageKey(stored: string): string | undefined;
import type { StatementInput } from "./loopback-statements.js";
export interface ChainProxy {
    /**
     * Genesis hash to route on. Omit to take every request no hashed entry
     * claims.
     *
     * Omitting it is usually right for a single-chain suite, and is immune to a
     * reset: a public testnet's genesis changes when it is reset, which silently
     * breaks hash routing and is exactly how a pinned hash goes stale. Give a
     * hash only when routing between several chains, and expect to re-pin it.
     */
    genesisHash?: string;
    /** WebSocket endpoint, e.g. `wss://paseo-asset-hub-next-rpc.polkadot.io`. */
    rpcUrl: string;
    /**
     * Serve the statement store in-page for this chain rather than forwarding it.
     *
     * Everything else still goes to `rpcUrl`, so a chain can carry real reads and
     * a local statement store at once. A statement accepted here is registered
     * nowhere, so a real store would refuse it.
     */
    loopbackStatements?: boolean;
}
/** Optional error injection, mirroring the Rust `MockFaults`. */
export interface MockFaults {
    /** Product and core storage reads/writes/clears fail with this reason. */
    storageError?: string;
    /** `navigateTo` fails with this reason. */
    navigateError?: string;
    /** `pushNotification` fails with this reason. */
    notificationError?: string;
    /**
     * `confirmUserAction` fails with this reason instead of answering.
     *
     * Distinct from a declined confirmation: the host could not put the question
     * to the user at all, which the core must not read as a refusal.
     */
    confirmationError?: string;
    /** Device and remote permission prompts fail with this reason. */
    permissionError?: string;
    /** `featureSupported` fails with this reason. */
    featureError?: string;
    /** Chat room, bot, and message calls fail with this reason. */
    chatError?: string;
}
/** Which prompt surface a permission decision came from. */
export type PermissionKind = "device" | "remote";
/**
 * One notification the product pushed, recorded for assertions.
 *
 * Field names are `@parity/host-api-test-sdk`'s `NotificationLogEntry`, so an
 * assertion written against that shape reads this one. The entry outlives the
 * request:
 * `cancelled` flips in place when the product cancels by id, which is what a
 * suite asserts on rather than a separate cancellation list.
 */
export interface NotificationLogEntry {
    /** Host-assigned id, the same one `cancelNotification` takes. */
    id: number;
    /** Title the core let through, or undefined when the host shows the product id. */
    title: string | undefined;
    /** Notification text. */
    text: string;
    /** Optional URL to open on tap. */
    deeplink: string | undefined;
    /** Delivery time in epoch-ms, or undefined for immediate. */
    scheduledAt: bigint | undefined;
    /** Set once the product cancels this notification. */
    cancelled: boolean;
    /** When the mock recorded it. */
    timestamp: number;
}
/**
 * One permission answer the mock gave, recorded for assertions.
 *
 * Field names are `@parity/host-api-test-sdk`'s `PermissionLogEntry`, so an
 * assertion written against that shape reads this one.
 */
/**
 * One statement the store holds, in the shape a suite reads it.
 *
 * Field names are `@parity/host-api-test-sdk`'s `StatementEntry`, so an
 * assertion written against that shape reads this one.
 */
export interface StatementEntry {
    /** Topics the statement carries, `0x`-hex, in the order encoded. */
    topics: string[];
    /** The statement's payload, or `undefined` when it carries none. */
    data: string | undefined;
    /** The signature proof, when the statement carries a signing one. */
    proof: {
        signature: string;
        signer: string;
    } | undefined;
    /** The 32-byte channel, `0x`-hex, or `undefined` when it carries none. */
    channel: string | undefined;
    /**
     * The expiry as encoded: the expiration timestamp in seconds in the high 32
     * bits and a sequence number in the low 32. `undefined` when it carries none.
     */
    expiry: bigint | undefined;
    /** The 32-byte decryption key, `0x`-hex, or `undefined` when it carries none. */
    decryptionKey: string | undefined;
    /** True when the product submitted it, false when a test injected it. */
    fromProduct: boolean;
    /** When the store took it, as epoch milliseconds. */
    timestamp: number;
}
export interface PermissionLogEntry {
    /** The request's tag, the same key `grantPermission` takes. */
    tag: string;
    /** The full request, for a permission that carries one. */
    value: unknown;
    /** What the mock answered. */
    approved: boolean;
    /** Which prompt surface asked. */
    kind: PermissionKind;
    /**
     * The answer's lifetime, as the core records it.
     *
     * A mock policy is two-valued, so this is `AllowAlways` or `Deny`; a host
     * that offered `AllowOnce` would record that instead. Carried because an
     * assertion on a refusal reads the lifetime, not just the boolean: a suite
     * checking that a denial was durable has nothing else to look at.
     */
    decision: PermissionDecision;
    /** When the mock answered, as epoch milliseconds. */
    timestamp: number;
}
/**
 * One signing request the core put to the host.
 *
 * The signing-shaped view of {@link MockHost.reviews}: a TrUAPI host confirms
 * signatures rather than performing them, so what it sees is the review, and
 * `payload` is that review's own payload rather than a host-assembled one.
 */
export interface SigningLogEntry {
    /** Which signing request was reviewed. */
    type: "payload" | "raw" | "createTransaction";
    /** The reviewed request. */
    payload: unknown;
}
/** One chat message the product posted through the mock. */
export interface ChatMessageRecord {
    /** Id the mock assigned and returned to the product. */
    messageId: string;
    /** Room the message was posted to. */
    roomId: string;
    /** What was posted. */
    payload: ChatMessageContent;
}
/** One feed update that the product sent through the mock. */
export interface ChatFeedRecord {
    /** The update. */
    update: ChatFeedUpdate;
    /**
     * The host had to store the update, because it keeps the messages of the
     * room. Otherwise it only shows the update.
     */
    persist: boolean;
}
/**
 * What the product declared for one chat room, as the Rust mock keeps it.
 *
 * The mock does not tell products apart: it keeps every room by its id alone.
 */
export interface ChatRoomDeclarations {
    /**
     * The configuration of the last `createChatRoom`, or undefined for a room
     * the product did not create through the mock.
     */
    config?: ChatRoomConfig;
    /** The last metadata from `setChatRoomMetadata`. */
    metadata?: ChatRoomMetadata;
    /** The last chat list preview since the last change of `productSource`. */
    preview?: ChatRoomPreview;
    /** Every feed update since the last change of `productSource`, in order. */
    feed: ChatFeedRecord[];
}
/** State of the mock's chain connection, as the host sees it. */
export type ChainStatus = "Idle" | "Connected" | "Disconnected";
/** Behavior knobs for {@link createMockHost}. */
export interface MockHostConfig {
    /** Answer for `devicePermission`. Default `"allow-all"`. */
    devicePermissions?: PermissionPolicy;
    /** Answer for `remotePermission`. Default `"allow-all"`. */
    remotePermissions?: PermissionPolicy;
    /** Whether `featureSupported` reports chain support. The core answers materials questions itself. Default `true`. */
    featureSupported?: boolean;
    /**
     * When set, `featureSupported` answers from `servedChains`, as a real host
     * does, so a chain outside that set is unsupported. Default `true`. `false`
     * reports every chain as supported. The Rust
     * `MockConfig::only_served_chains` is the same option.
     */
    onlyServedChains?: boolean;
    /** Theme emitted by `subscribeTheme`. Default `"Dark"`. */
    theme?: ThemeVariant;
    /** BCP 47 tag emitted by `subscribeLocale`. Default `"en"`. */
    languageTag?: string;
    /** IANA time zone emitted by `subscribeLocale`. Default is the host zone. */
    timeZone?: string;
    /**
     * Whether `confirmUserAction` confirms reviewed actions. Default `true`.
     * {@link MockHost.setConfirmUserActions} changes it for one test.
     */
    confirmUserActions?: boolean;
    /** The scanner's answer. Unset serves no scanner, so scans are `Unsupported`. */
    scanner?: HostScan;
    /**
     * JSON-RPC response frames the chain connection replays, in order. Empty
     * (the default) means a silent connection: it records outbound requests and
     * never answers, so chain-dependent flows park.
     */
    chainResponses?: string[];
    /**
     * When `true`, the chain response stream ends immediately instead of parking,
     * so disconnect/timeout paths can be asserted (fail-fast). Ignored when
     * `chainResponses` is non-empty.
     */
    chainClosed?: boolean;
    /**
     * Error injection. When a field is set, the matching host call rejects with
     * that reason instead of succeeding.
     */
    faults?: MockFaults;
    /**
     * Chains to proxy to a real node instead of answering from memory.
     *
     * Empty by default, which keeps the host hermetic: nothing reaches the
     * network. Supplying an entry trades that away for real chain behaviour --
     * inclusion, finalization, live state -- and inherits the flakiness that
     * comes with it, including state other runs left behind and contracts that
     * were reaped. Proxy only the chains a suite genuinely needs.
     *
     * Connections open lazily, on the first request for a matching hash, so a
     * declared proxy that is never used opens no socket.
     */
    chainProxies?: ChainProxy[];
    /**
     * Genesis hashes of the chains the host serves, which `featureSupported`
     * answers from when `onlyServedChains` is set. Defaults to the three
     * {@link MOCK_GENESIS} chains, the ones {@link mockRuntimeConfig}'s stack
     * names. `getChainInfo` answers from that stack, not from this list.
     */
    servedChains?: string[];
}
/** A mock host: the callbacks to wire into a provider, plus assertion oracles. */
export interface MockHost {
    /**
     * The nested host-callback surface. Pass to `createWasmRawCallbacks` or hand
     * to `createWebWorkerPairingHostRuntime` (both accept `RequiredHostCallbacks`).
     */
    callbacks: RequiredHostCallbacks;
    /** URLs the core asked the host to open, in order. */
    getNavigationLog(): string[];
    /** Notifications the core asked the host to show, in order. */
    getNotificationLog(): NotificationLogEntry[];
    /**
     * Deliver a statement to the product as a chain notification, answering the
     * entry the store retained.
     *
     * Takes the topics and payload as a structure, or the SCALE wire bytes the
     * chain would have sent. Retained either way, so a suite that injects before
     * its product subscribes has the statement replayed to it on subscribe
     * rather than losing it.
     */
    injectStatement(statement: StatementInput | Uint8Array | string): StatementEntry;
    /** Statements injected so far, in order, as `0x` hex. */
    getInjectedStatements(): string[];
    /**
     * Every statement the store holds, submitted or injected, in order.
     *
     * Decoded, because the wire form is the core's business: a suite asserting on
     * a topic or a payload should not have to know the codec to read one back.
     */
    getStatements(): StatementEntry[];
    /**
     * Statements the product submitted, decoded, read off the chain transport.
     *
     * The core sends `statement_submit` without consulting an allowance, so a
     * product that signs its own statements is observable here. One that asks the
     * host to sign first (`createProofAuthorized`) needs a statement allowance to
     * get that far, and this stays empty until it has one.
     */
    getSubmittedStatements(): StatementEntry[];
    /** Forget the injected statements. Delivered ones cannot be recalled. */
    clearStatements(): void;
    /** Raw JSON-RPC the core sent over the chain connection, in order. */
    sentRpc(): string[];
    /** Auth-state transitions the core emitted, in order. */
    authStates(): AuthState[];
    /**
     * Full confirmation reviews the core requested, in order.
     *
     * Carries the reviewed payload, not just its kind: a `SignRaw` review holds
     * the bytes the product asked to have signed, so a test can assert *what*
     * was put to the user rather than only that something was.
     */
    reviews(): UserConfirmationReview[];
    /** Confirmation kinds the core requested (review `tag`s), in order. */
    confirmations(): string[];
    /**
     * Signing requests the core put to the host, in order.
     *
     * A filtered view of {@link MockHost.reviews}: only the reviews that gate a
     * signature, shaped the way a signing log is usually read.
     */
    getSigningLog(): SigningLogEntry[];
    /**
     * How many calls the core has made into the host.
     *
     * Non-zero is the first observable evidence that frames are crossing the
     * wire, which is what a harness waits on before asserting anything.
     */
    getHostCallCount(): number;
    /** Whether the core has reported an authenticated session. */
    getIsAuthenticated(): boolean;
    /**
     * Whether the product-host link is up.
     *
     * The mock has no transport of its own, so this reports the chain-side
     * connection it does model; a harness owning the real product link should
     * report that instead.
     */
    getConnectionStatus(): ChainStatus;
    /** Switch the answer both permission prompts fall back to. */
    setPermissionBehavior(behavior: PermissionPolicy | PermissionPolicyAlias): void;
    /**
     * Release the mock's state and drop every live subscription.
     *
     * {@link MockHost.reset} leaves subscriptions open and tells them what
     * changed; this ends them, so a host kept across a suite does not carry a
     * previous case's subscribers.
     */
    dispose(): void;
    /** Permission answers the mock gave, in order. */
    getPermissionLog(): PermissionLogEntry[];
    /** Permissions with an explicit grant, in key order. */
    getGrantedPermissions(): string[];
    /** Answer `permission` with a grant, whatever the configured policy says. */
    grantPermission(permission: string): void;
    /** Answer `permission` with a denial, whatever the configured policy says. */
    revokePermission(permission: string): void;
    /** Drop the explicit answer for `permission`, restoring policy fallback. */
    resetPermission(permission: string): void;
    /**
     * When enforcing, deny every permission without an explicit grant instead of
     * falling back to the configured policy. Off by default.
     */
    setEnforcePermissions(enforce: boolean): void;
    /** The theme the mock currently reports. */
    getTheme(): ThemeVariant;
    /** Replace the reported theme. */
    setTheme(variant: ThemeVariant): void;
    /** Set the next scan's answer. Throws unless created with a `scanner` answer. */
    setScanAnswer(answer: HostScan): void;
    /**
     * Answer reviews from now on with `confirm`, as `confirmUserActions` does at
     * boot. A review already answered keeps its answer, and so does a
     * permission the core has cached. `reset` restores the configured value.
     */
    setConfirmUserActions(confirm: boolean): void;
    /** State of the mock's chain connection. */
    getChainStatus(): ChainStatus;
    /** Mark the chain disconnected, as a dropped transport would. */
    simulateDisconnect(): void;
    /** Allow connections again after a simulated disconnect. */
    simulateReconnect(): void;
    /** Chat rooms the product registered. */
    getChatRooms(): ChatRoom[];
    /** Chat bots the product registered. */
    getChatBots(): HostChatRegisterBotRequest[];
    /** Messages the product posted, with the ids the mock assigned. */
    getChatMessageLog(): ChatMessageRecord[];
    /**
     * What the product declared for `roomId`, or undefined for a room it
     * declared nothing for or deleted.
     */
    chatRoomDeclarations(roomId: string): ChatRoomDeclarations | undefined;
    /**
     * Product-scoped storage the core has written, keyed without the internal
     * namespace prefix.
     *
     * A test asserting what the product stored should read it here rather than
     * reach into whatever the host keeps underneath: the namespacing is an
     * implementation detail and tying a suite to it is what makes a host
     * impossible to replace.
     */
    getProductStorage(): Record<string, Uint8Array>;
    /**
     * The value the product stored under `key`, decoded as UTF-8.
     *
     * Synchronous, because `@parity/host-api-test-sdk` publishes it that way and
     * a suite compares the result inside a `page.waitForFunction` predicate.
     * The core namespaces the key before the host sees it, so this reads the
     * product's own key out of that shape rather than matching the whole string.
     *
     * `undefined` for a value that is not UTF-8, the same answer a key nothing
     * wrote gets: read those through {@link MockHost.getProductStorage}, which
     * hands back bytes.
     */
    getProductStorageValue(key: string): string | undefined;
    /** Seeded preimage values. */
    getPreimages(): Uint8Array[];
    /** Drop the recorded navigations. */
    clearNavigationLog(): void;
    /** Drop the recorded shown and cancelled notifications. */
    clearNotificationLog(): void;
    /** Drop the recorded confirmation reviews. */
    clearSigningLog(): void;
    /** Drop the recorded permission answers, keeping explicit grants. */
    clearPermissionLog(): void;
    /** Drop every explicit permission grant and denial. */
    clearPermissionDecisions(): void;
    /** Drop the recorded auth-state transitions. */
    clearAuthStates(): void;
    /** Drop the recorded outbound JSON-RPC. */
    clearSentRpc(): void;
    /** Drop the seeded preimages. */
    clearPreimages(): void;
    /** Drop the product and core storage contents. */
    clearStorage(): void;
    /** Drop the registered rooms and bots and the posted-message log. */
    clearChatState(): void;
    /**
     * Return the mock to its freshly-constructed state, keeping its config.
     *
     * Tests reset between cases; doing it in one call is what keeps a recording
     * from one case out of the assertions of the next.
     */
    reset(): void;
    /**
     * The statement store, which the core owns and submits over the people
     * chain. Every access throws: there is no host seam to record or inject
     * through, so the mock cannot model it without chain support.
     */
    statements: never;
    /**
     * Payments, which only native and Rust hosts serve: the browser bridge
     * cannot carry the payment platforms yet. Every access throws; see
     * {@link notModeled}.
     */
    payment: never;
    /** Coin payments, unimplemented in the same way as {@link MockHost.payment}. */
    coinPayment: never;
    /** Notification ids the core asked the host to cancel, in order. */
    cancelledNotifications(): number[];
    /**
     * Seed a preimage so a later `preimage.lookupPreimage` resolves it, and
     * return the deterministic lookup key. The core (not the host) owns Bulletin
     * submission on current core; this is the host-side content store the mock's
     * `lookupPreimage` reads from. Lookups already open for the key receive it.
     */
    seedPreimage(value: Uint8Array): Uint8Array;
    /**
     * Store `value` under `storedKey`, the key the core reads product storage
     * by, as an entry persisted from an earlier session would be. Subscribers to
     * that key are notified, and it does not count as a host call. The host page
     * builds `storedKey` from the product's own key with `seedProductStorage`.
     */
    writeProductStorage(storedKey: string, value: Uint8Array): void;
}
/**
 * Build an in-memory mock host. The returned `callbacks` implement every
 * `RequiredHostCallbacks` capability; the accessor methods expose what the core
 * did.
 */
export declare function createMockHost(config?: MockHostConfig): MockHost;
/**
 * Genesis hashes the mock host serves, one distinct non-zero value per chain.
 *
 * Distinct matters: chain routing is keyed on the genesis hash, so equal
 * hashes make the chains indistinguishable and a chain-routed call resolves to
 * whichever entry is found first. Non-zero matters for the same reason -- an
 * all-zero hash is also the natural placeholder a caller passes by accident.
 */
export declare const MOCK_GENESIS: {
    readonly people: "0x1111111111111111111111111111111111111111111111111111111111111111";
    readonly bulletin: "0x2222222222222222222222222222222222222222222222222222222222222222";
    readonly assetHub: "0x3333333333333333333333333333333333333333333333333333333333333333";
};
/** One chain of a {@link TestStack}. */
export interface TestStackChain {
    /** The chain's genesis hash, as hex or bytes. The `0x` prefix is optional. */
    genesisHash: string | Uint8Array;
}
/**
 * The stack a test host runs, built from its parts because a test host has no
 * signed descriptor to bundle. Only the testing wasm bundle reads it; the
 * production bundle takes a {@link ProductRuntimeConfig.stack} only.
 */
export interface TestStack {
    /**
     * Tells this stack apart from others. Any non-empty string; a host with a
     * bundled descriptor takes the key in the stack's link.
     */
    id: string;
    /**
     * The run of the stack's chains, which changes when they restart, as after
     * a wipe. Any non-empty string; a host with a bundled descriptor takes the
     * descriptor's `generation`.
     */
    generation: string;
    /** The network `getChainInfo` reports. */
    network: string;
    /** The dotNS TLD a signing host derives its reserved identities under. */
    tld: string;
    /** The People chain, which the core runs SSO over. */
    people: TestStackChain;
    /** The Bulletin chain, which takes the core's own preimage submissions. */
    bulletin: TestStackChain;
    /**
     * Asset Hub, where product manifests resolve from dotNS. An all-zero hash
     * is refused.
     */
    assetHub: TestStackChain;
    /** The relay chain. */
    relay?: TestStackChain;
    /**
     * The host's policy on reserved values. Defaults to refusing the core's, as on
     * a real host.
     */
    reservedValues?: ReservedValuesPolicy;
    /**
     * The URLs of the HOP nodes the stack lists, as a descriptor's `hop`
     * service writes them. The core takes chat media only from one of these, so
     * a stack without them refuses every HOP media item.
     */
    hopNodes?: string[];
}
/** A {@link ProductRuntimeConfig} for a test host, with a {@link TestStack}. */
export type MockRuntimeConfig = Omit<ProductRuntimeConfig, "stack"> & {
    testStack: TestStack;
};
/**
 * The stack a mock host runs by default: network `mock` under the `paseo`
 * TLD, over the {@link MOCK_GENESIS} chains, with `mock` as its `id` and its
 * `generation`.
 */
export declare function mockTestStack(): TestStack;
/**
 * `stack` with a `generation` named after its genesis hashes as lowercase,
 * `0x`-prefixed hex, however they are written, for a stack whose chains were
 * replaced: other chains are another run. A stack still on the
 * {@link mockTestStack} chains keeps its `mock` generation.
 */
export declare function withChainsGeneration(stack: TestStack): TestStack;
/**
 * A default {@link MockRuntimeConfig} for a mock host. Override any field;
 * the stack and product id are placeholders suitable for tests. The default
 * product is `mock` under the test stack's TLD, an id that stack serves.
 */
export declare function mockRuntimeConfig(overrides?: Partial<MockRuntimeConfig>): MockRuntimeConfig;
