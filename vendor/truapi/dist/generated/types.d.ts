import * as S from '../scale.js';
import type { HexString } from '../scale.js';
/**
 * A press on a button the host draws for a `ChatMessageContent::Actions`
 * message.
 */
export interface ActionTrigger {
    /**
     * Message containing the action, as returned by `Chat::post_message` in
     * [`HostChatPostMessageResponse::message_id`].
     */
    messageId: string;
    /** Which action was triggered. */
    actionId: string;
    /** Optional additional data. */
    payload?: HexString;
}
export declare const ActionTrigger: S.Codec<ActionTrigger>;
/**
 * A resource the host can pre-allocate on behalf of the product (RFC 0010).
 *
 * For the slot-table allowances (`StatementStoreAllowance`,
 * `BulletinAllowance`, `SmartContractAllowance`), pre-allocation is
 * opportunistic and the host may also fulfil the allowance implicitly on the
 * first submission. `AutoSigning` must be requested explicitly through this
 * call.
 */
export type AllocatableResource = 
/** Statement Store slot allowance for the product's own allowance account. */
{
    tag: "StatementStoreAllowance";
    value?: undefined;
}
/** Bulletin chain slot allowance for the product's own allowance account. */
 | {
    tag: "BulletinAllowance";
    value?: undefined;
}
/**
 * Pre-warmed PGAS balance for the product account selected by this
 * derivation index.
 */
 | {
    tag: "SmartContractAllowance";
    value: DerivationIndex;
}
/** Permission to sign on the product's behalf without per-call user prompts. */
 | {
    tag: "AutoSigning";
    value?: undefined;
}
/**
 * Current UTC-day Statement Store allowance whose target is the product
 * account selected by this derivation index.
 */
 | {
    tag: "ProductStatementStoreAllowance";
    value: DerivationIndex;
};
export declare const AllocatableResource: S.Codec<AllocatableResource>;
/** Outcome of allocating a single resource (RFC 0010). */
export type AllocationOutcome = "Allocated" | "Rejected" | "NotAvailable";
export declare const AllocationOutcome: S.Codec<AllocationOutcome>;
/** Main-axis distribution of children. */
export type Arrangement = "Start" | "End" | "Center" | "SpaceBetween" | "SpaceAround" | "SpaceEvenly";
export declare const Arrangement: S.Codec<Arrangement>;
/** A rectangle in surface units, relative to the surface's top-left corner. */
export interface AvatarRect {
    /** Left edge. */
    x: number;
    /** Top edge. */
    y: number;
    /** Width. */
    width: number;
    /** Height. */
    height: number;
}
export declare const AvatarRect: S.Codec<AvatarRect>;
/** Background styling. A shaped background also clips the node's content to its shape. */
export interface Background {
    /** Background color. */
    color: ColorToken;
    /** Background shape. */
    shape?: Shape;
}
export declare const Background: S.Codec<Background>;
/**
 * How a node composites with what is behind it. The values are those common
 * to CSS `mix-blend-mode`, SwiftUI `BlendMode` and Compose `BlendMode`.
 */
export type BlendingMode = "Normal" | "Multiply" | "Screen" | "Overlay" | "Darken" | "Lighten" | "ColorDodge" | "ColorBurn" | "HardLight" | "SoftLight" | "Difference" | "Exclusion" | "Hue" | "Saturation" | "Color" | "Luminosity";
export declare const BlendingMode: S.Codec<BlendingMode>;
/** Border styling. Drawn inside the node, so it never covers a neighbour. */
export interface BorderStyle {
    /** Border width. */
    width: Size;
    /** Border color. */
    color: ColorToken;
    /** Border shape. */
    shape?: Shape;
}
export declare const BorderStyle: S.Codec<BorderStyle>;
/** Properties of a `Box`. */
export interface BoxProps {
    /** Placement of content within the box. Top start when absent. */
    contentAlignment?: ContentAlignment;
}
export declare const BoxProps: S.Codec<BoxProps>;
/** Properties of a `Button`. */
export interface ButtonProps {
    /** Button label. */
    text: string;
    /** Button emphasis. */
    variant?: ButtonVariant;
    /** Whether the button accepts presses. Absent leaves the default to the host. */
    enabled?: boolean;
    /**
     * Whether the button shows a loading state. A loading button accepts no
     * presses. Absent leaves the default to the host.
     */
    loading?: boolean;
    /** Action triggered on press. A button without one is inert. */
    clickAction?: string;
}
export declare const ButtonProps: S.Codec<ButtonProps>;
/** Button emphasis. */
export type ButtonVariant = "Primary" | "Secondary" | "Text";
export declare const ButtonVariant: S.Codec<ButtonVariant>;
/**
 * A 32-byte value, passed as plain bytes on FFI surfaces. Version-neutral:
 * the FFI conversion in `uniffi_types` applies to `[u8; 32]` fields in every
 * protocol version.
 */
export type Bytes32 = HexString;
export declare const Bytes32: S.Codec<Bytes32>;
/**
 * A 64-byte value, such as an sr25519 secret key, passed as plain bytes on
 * FFI surfaces. Named only because `uniffi::custom_type!` takes an ident, not
 * an array type.
 */
export type Bytes64 = HexString;
export declare const Bytes64: S.Codec<Bytes64>;
/**
 * Role of a chain within the host's configured environment.
 *
 * Each variant's name is the role a Trinity stack descriptor lists that chain
 * under.
 */
export type ChainIdentifier = "Relay" | "AssetHub" | "People" | "Bulletin";
export declare const ChainIdentifier: S.Codec<ChainIdentifier>;
/** A clickable action button in a chat message. */
export interface ChatAction {
    /** Action identifier. */
    actionId: string;
    /** Button label. */
    title: string;
}
export declare const ChatAction: S.Codec<ChatAction>;
/** Layout for action buttons. */
export type ChatActionLayout = "Column" | "Grid";
export declare const ChatActionLayout: S.Codec<ChatActionLayout>;
/** Payload of a received chat action. */
export type ChatActionPayload = 
/** A peer posted a message. */
{
    tag: "MessagePosted";
    value: ChatMessageContent;
}
/** A user pressed a host-drawn `Actions` button. */
 | {
    tag: "ActionTriggered";
    value: ActionTrigger;
}
/** A user issued a command. */
 | {
    tag: "Command";
    value: ChatCommand;
};
export declare const ChatActionPayload: S.Codec<ChatActionPayload>;
/** A set of action buttons with optional text. */
export interface ChatActions {
    /** Optional message text. */
    text?: string;
    /** List of action buttons. */
    actions: Array<ChatAction>;
    /** `Column` or `Grid` layout. */
    layout: ChatActionLayout;
}
export declare const ChatActions: S.Codec<ChatActions>;
/** Whether the bot was newly registered or already existed. */
export type ChatBotRegistrationStatus = "New" | "Exists";
export declare const ChatBotRegistrationStatus: S.Codec<ChatBotRegistrationStatus>;
/** How a call ended. */
export interface ChatCallClose {
    /** Milliseconds since the Unix epoch. */
    at: bigint;
    /** `true`: the user ended or declined the call. `false`: the contact did. */
    byUser: boolean;
}
export declare const ChatCallClose: S.Codec<ChatCallClose>;
/**
 * A call of the room. The time of the message is the time of the offer, and
 * its origin is the caller. The host draws the call bubble in the state that
 * these give.
 */
export interface ChatCallRecord {
    /** The call has video. */
    video: boolean;
    /**
     * Milliseconds since the Unix epoch when a participant answered the call.
     * `None`: nobody answered.
     */
    answeredAt?: bigint;
    /** How the call ended. `None`: the call has not ended. */
    closed?: ChatCallClose;
}
export declare const ChatCallRecord: S.Codec<ChatCallRecord>;
/** A slash command from a chat user. */
export interface ChatCommand {
    /** Command name. */
    command: string;
    /** Command arguments. */
    payload: string;
}
export declare const ChatCommand: S.Codec<ChatCommand>;
/**
 * A line about the conversation that the host draws with its own strings.
 * The origin of the message says whose event it is.
 */
export type ChatContactEvent = "RequestAccepted" | "ContactAdded" | "LeftChat" | "Unavailable" | "Unsupported";
export declare const ChatContactEvent: S.Codec<ChatContactEvent>;
/**
 * A custom message body with an application-defined type and binary payload.
 * The host draws it through `Renderer::render`, with a `ChatMessage` context
 * carrying `message_type` and `payload` as the render payload.
 */
export interface ChatCustomBody {
    /** Application-defined type key. */
    messageType: string;
    /** Binary payload. */
    payload: HexString;
}
export declare const ChatCustomBody: S.Codec<ChatCustomBody>;
/**
 * A custom message with application-defined type and binary payload. The
 * host draws it through `Renderer::render`, with a `ChatMessage` context
 * carrying `message_type` and `payload` as the render payload.
 */
export interface ChatCustomMessage {
    /** Application-defined type key. */
    messageType: string;
    /** Binary payload. */
    payload: HexString;
}
export declare const ChatCustomMessage: S.Codec<ChatCustomMessage>;
/** One change to the messages of a room. */
export type ChatFeedUpdate = 
/** A new message. */
{
    tag: "New";
    value: ChatMessage;
}
/** A new body for a message. */
 | {
    tag: "Edited";
    value: {
        messageId: string;
        body: ChatMessageBody;
        editedAt: bigint;
    };
}
/** A participant reacted to a message. */
 | {
    tag: "ReactionPlaced";
    value: {
        messageId: string;
        participantId: string;
        emoji: string;
    };
}
/** A participant removed a reaction. */
 | {
    tag: "ReactionRemoved";
    value: {
        messageId: string;
        participantId: string;
        emoji: string;
    };
}
/** A message has a new status. */
 | {
    tag: "StatusChanged";
    value: {
        messageId: string;
        status: ChatMessageStatus;
    };
}
/**
 * A message changed, but not by an edit. For example, a participant answered
 * or ended its call. The host draws it again with this content in the same
 * place, and does not mark it edited.
 */
 | {
    tag: "Replaced";
    value: ChatMessage;
}
/** A message is gone. The host removes it from the room. */
 | {
    tag: "Deleted";
    value: {
        messageId: string;
    };
};
export declare const ChatFeedUpdate: S.Codec<ChatFeedUpdate>;
/** A file attachment in a chat message. */
export interface ChatFile {
    /** File download URL. */
    url: string;
    /** File name. */
    fileName: string;
    /** MIME type. */
    mimeType: string;
    /** File size in bytes. */
    sizeBytes: bigint;
    /** Optional caption text. */
    text?: string;
}
export declare const ChatFile: S.Codec<ChatFile>;
/** A media attachment. */
export interface ChatMedia {
    /** Media URL. */
    url: string;
}
export declare const ChatMedia: S.Codec<ChatMedia>;
/** One media item of a message. */
export type ChatMediaItem = 
/** A still image. */
{
    tag: "Image";
    value: {
        resource: ChatResource;
        meta: ChatMediaMeta;
    };
}
/** A video the host plays in its own player. */
 | {
    tag: "Video";
    value: {
        resource: ChatResource;
        meta: ChatMediaMeta;
    };
}
/** A file the user can open or share. */
 | {
    tag: "File";
    value: {
        resource: ChatResource;
        meta: ChatMediaMeta;
        fileName: string;
    };
};
export declare const ChatMediaItem: S.Codec<ChatMediaItem>;
/** What a timeline needs to draw a media item before its bytes arrive. */
export interface ChatMediaMeta {
    /** Media type of the item, for example `image/jpeg`. */
    mimeType: string;
    /** Size the product states. */
    sizeBytes?: bigint;
    /** Width in pixels. */
    width?: number;
    /** Height in pixels. */
    height?: number;
    /** BlurHash string the host draws until the bytes arrive. */
    placeholder?: string;
    /** Accessibility text. */
    alt?: string;
    /** Length of a video, in milliseconds. */
    durationMs?: bigint;
}
export declare const ChatMediaMeta: S.Codec<ChatMediaMeta>;
/** One message of a room. */
export interface ChatMessage {
    /** Identifier the product chose, unique in the room. */
    messageId: string;
    /** Who wrote the message. */
    origin: ChatMessageOrigin;
    /** Milliseconds since the Unix epoch. */
    timestamp: bigint;
    /** What the message says. */
    body: ChatMessageBody;
    /** Where the message is on its way. */
    status: ChatMessageStatus;
    /** The message this one replies to. */
    reply?: ChatReply;
    /** Milliseconds since the Unix epoch of the last edit. */
    editedAt?: bigint;
    /** Reactions, one entry for each emoji. */
    reactions: Array<ChatReactionSummary>;
    /** `true`: the message is the welcome message of a chat request. */
    request: boolean;
}
export declare const ChatMessage: S.Codec<ChatMessage>;
/** What a message says. A reaction is not content; see `ChatFeedUpdate`. */
export type ChatMessageBody = 
/** Plain text. The host detects links but applies no Markdown. */
{
    tag: "Text";
    value: {
        text: string;
    };
}
/** Plain text with media below it. */
 | {
    tag: "RichText";
    value: {
        text?: string;
        media: Array<ChatMediaItem>;
    };
}
/**
 * A line about the conversation. The host shows it as a row with no bubble
 * and no menu.
 */
 | {
    tag: "Event";
    value: ChatContactEvent;
}
/** A call. */
 | {
    tag: "Call";
    value: ChatCallRecord;
}
/** A payment. */
 | {
    tag: "Payment";
    value: ChatPaymentRecord;
}
/**
 * A message the product draws through `Renderer::render`, with a
 * `ChatMessage` render context.
 */
 | {
    tag: "Custom";
    value: {
        message: ChatCustomBody;
        alt?: string;
    };
};
export declare const ChatMessageBody: S.Codec<ChatMessageBody>;
/** Content of a chat message -- one of several types. */
export type ChatMessageContent = 
/** Plain text message. */
{
    tag: "Text";
    value: {
        text: string;
    };
}
/** Rich text with media. */
 | {
    tag: "RichText";
    value: ChatRichText;
}
/** Action button set. */
 | {
    tag: "Actions";
    value: ChatActions;
}
/** File attachment. */
 | {
    tag: "File";
    value: ChatFile;
}
/** Emoji reaction. */
 | {
    tag: "Reaction";
    value: ChatReaction;
}
/** Reaction removal. */
 | {
    tag: "ReactionRemoved";
    value: ChatReaction;
}
/** Custom message. */
 | {
    tag: "Custom";
    value: ChatCustomMessage;
};
export declare const ChatMessageContent: S.Codec<ChatMessageContent>;
/** Who wrote a message. */
export interface ChatMessageOrigin {
    /**
     * A participant id of the room. The id `"user"` is the user of the host,
     * the id `"product"` is the product, and the id `"contact"` is the
     * contact of the room.
     */
    participantId: string;
}
export declare const ChatMessageOrigin: S.Codec<ChatMessageOrigin>;
/** Where a message is on its way to the other participants. */
export type ChatMessageStatus = "Preparing" | "Sent" | "Delivered" | "Read" | "Failed";
export declare const ChatMessageStatus: S.Codec<ChatMessageStatus>;
/** Where a page of messages starts. */
export type ChatPageAnchor = 
/** Messages newer than the cursor. `None` starts at the oldest message. */
{
    tag: "After";
    value: {
        cursor?: string;
    };
}
/** Messages older than the cursor. `None` starts at the newest message. */
 | {
    tag: "Before";
    value: {
        cursor?: string;
    };
};
export declare const ChatPageAnchor: S.Codec<ChatPageAnchor>;
/**
 * A payment between the user and the contact. The origin of the message is
 * the payer.
 */
export interface ChatPaymentRecord {
    /** The amount, in the smallest unit. */
    amount: bigint;
    /**
     * `true`: a transfer of the earlier chat, which the host draws as its
     * legacy transfer bubble.
     */
    legacy: boolean;
}
export declare const ChatPaymentRecord: S.Codec<ChatPaymentRecord>;
/**
 * A message as the chat list shows it in the preview line of a room. It has
 * no reactions: the preview shows them through `last_reaction` and
 * `unseen_reactions`.
 */
export interface ChatPreviewMessage {
    /** Identifier the product chose, unique in the room. */
    messageId: string;
    /** Who wrote the message. */
    origin: ChatMessageOrigin;
    /** Milliseconds since the Unix epoch. */
    timestamp: bigint;
    /** What the message says. */
    body: ChatMessageBody;
    /** Where the message is on its way. */
    status: ChatMessageStatus;
    /** The id of the message this one replies to. */
    replyTo?: string;
    /** Milliseconds since the Unix epoch of the last edit. */
    editedAt?: bigint;
    /** `true`: the message is the welcome message of a chat request. */
    request: boolean;
}
export declare const ChatPreviewMessage: S.Codec<ChatPreviewMessage>;
/** The newest event of a room when it is a reaction. */
export interface ChatPreviewReaction {
    /** The emoji. */
    emoji: string;
    /** `true`: the user reacted. `false`: the contact of the room did. */
    byUser: boolean;
    /** The message the reaction is on, when the product still has it. */
    message?: ChatPreviewMessage;
    /** `true`: the newest event is the removal of this reaction. */
    removed: boolean;
}
export declare const ChatPreviewReaction: S.Codec<ChatPreviewReaction>;
/** A reaction to a chat message. */
export interface ChatReaction {
    /** Message being reacted to. */
    messageId: string;
    /** Emoji reaction. */
    emoji: string;
}
export declare const ChatReaction: S.Codec<ChatReaction>;
/** One reaction of one participant. */
export interface ChatReactionDetail {
    /** The participant. */
    participantId: string;
    /** The emoji. */
    emoji: string;
    /** Milliseconds since the Unix epoch when the participant reacted. */
    timestamp: bigint;
}
export declare const ChatReactionDetail: S.Codec<ChatReactionDetail>;
/** How many participants reacted to a message with one emoji. */
export interface ChatReactionSummary {
    /** The emoji. */
    emoji: string;
    /** Number of participants that reacted with this emoji. */
    count: number;
    /** `true` when the user is one of them. */
    reactedByUser: boolean;
    /**
     * `true`: the contact reacted with this emoji and the user has not seen
     * that reaction yet.
     */
    unseen: boolean;
}
export declare const ChatReactionSummary: S.Codec<ChatReactionSummary>;
/** The message that a message replies to. */
export interface ChatReply {
    /** The id of the quoted message. */
    messageId: string;
    /**
     * The quoted message, as the host shows it. `None` when the product no
     * longer has that message.
     */
    preview?: ChatReplyPreview;
}
export declare const ChatReply: S.Codec<ChatReply>;
/**
 * The message that a reply quotes. With it, the host draws the quote and does
 * not load that message.
 */
export interface ChatReplyPreview {
    /** Who wrote the quoted message. */
    origin: ChatMessageOrigin;
    /** What the quoted message says. */
    body: ChatMessageBody;
}
export declare const ChatReplyPreview: S.Codec<ChatReplyPreview>;
/** Bytes the host shows: a media item of a message. */
export type ChatResource = 
/**
 * A file in the HOP pool of the person-to-person chat, as its
 * `P2PMixnet` attachments name it. Only a holder of the ticket reads the
 * bytes, so a product sends the resource only through an encrypted
 * channel.
 */
{
    tag: "Hop";
    value: {
        identifier: HexString;
        ticket: HexString;
        node: string;
        size: bigint;
    };
};
export declare const ChatResource: S.Codec<ChatResource>;
/** Rich text message with optional media. */
export interface ChatRichText {
    /** Optional text content. */
    text?: string;
    /** Attached media items. */
    media: Array<ChatMedia>;
}
export declare const ChatRichText: S.Codec<ChatRichText>;
/** A chat room the product participates in. */
export interface ChatRoom {
    /** Room identifier. */
    roomId: string;
    /** `RoomHost` or `Bot`. */
    participatingAs: ChatRoomParticipation;
}
export declare const ChatRoom: S.Codec<ChatRoom>;
/** A line that the chat list shows for a room in place of its newest message. */
export interface ChatRoomActivity {
    /** The text of the line. */
    text: string;
    /** The activity continues, so the host animates the line. */
    ongoing: boolean;
}
export declare const ChatRoomActivity: S.Codec<ChatRoomActivity>;
/** The badge the chat list shows on a room. */
export type ChatRoomBadge = 
/** A number. The value `0` shows no badge. */
{
    tag: "UnreadCount";
    value: {
        count: number;
    };
}
/** An image, with the rules of the icon of `create_room`. */
 | {
    tag: "Image";
    value: {
        icon: string;
    };
};
export declare const ChatRoomBadge: S.Codec<ChatRoomBadge>;
/**
 * The parts of a room the product serves itself. A field at its default
 * value keeps the host behaviour for that part.
 */
export interface ChatRoomConfig {
    /**
     * `true`: the product keeps the messages and answers `messages_query` and
     * `user_action`, and the host keeps only a page cache.
     * `false`: the host stores the messages.
     */
    productSource: boolean;
    /** `true`: the host shows who reacted, and asks `reactions_query`. */
    reactionDetails: boolean;
    /**
     * `true`: the host sends a `Seen` user action when the user sees the
     * newest message.
     */
    reportSeen: boolean;
}
export declare const ChatRoomConfig: S.Codec<ChatRoomConfig>;
/** The name, description, icon and empty-room text of a room. */
export interface ChatRoomMetadata {
    /** Room display name. */
    name: string;
    /** One or more lines the host shows in the room header. */
    description?: string;
    /**
     * An icon that replaces the icon of `create_room`, with the same rules.
     * An empty string removes the icon. `None` keeps the current icon.
     */
    icon?: string;
    /**
     * The text that the room shows while it has no messages. `None` shows
     * nothing.
     */
    placeholder?: string;
}
export declare const ChatRoomMetadata: S.Codec<ChatRoomMetadata>;
/** How the product participates in a chat room. */
export type ChatRoomParticipation = "RoomHost" | "Bot";
export declare const ChatRoomParticipation: S.Codec<ChatRoomParticipation>;
/**
 * How a room shows in the chat list. A field at `None` keeps the host
 * default.
 */
export interface ChatRoomPreview {
    /**
     * Milliseconds since the Unix epoch. The chat list orders the rooms by
     * it, newest first. `None` uses the time of the newest message.
     */
    timestamp?: bigint;
    /** The badge on the room. `None` keeps the unread count of the host. */
    badge?: ChatRoomBadge;
    /**
     * The newest message the user sees in the room. The host makes the
     * preview line from it. `None` lets the host use the newest message it
     * holds.
     */
    lastMessage?: ChatPreviewMessage;
    /**
     * The newest event of the room, when it is a reaction newer than
     * `last_message`.
     */
    lastReaction?: ChatPreviewReaction;
    /**
     * The number of reactions of the contact of the room that the user did
     * not see yet.
     */
    unseenReactions: number;
    /**
     * The chat list shows the room above the rooms that are not pinned.
     * Pinned rooms keep the order of `timestamp` among themselves.
     */
    pinned: boolean;
    /**
     * A line that replaces the preview line, for example "Ben is typing".
     * `None` shows the preview line of the newest message.
     */
    activity?: ChatRoomActivity;
}
export declare const ChatRoomPreview: S.Codec<ChatRoomPreview>;
/** Something the user did in a room the product keeps. */
export type ChatUserAction = 
/** The user sent a message. */
{
    tag: "NewMessage";
    value: {
        body: ChatMessageBody;
        replyTo?: string;
        messageId?: string;
        timestamp?: bigint;
    };
}
/** The user edited a message. */
 | {
    tag: "EditMessage";
    value: {
        messageId: string;
        body: ChatMessageBody;
    };
}
/** The user reacted to a message. */
 | {
    tag: "ReactionPlaced";
    value: {
        messageId: string;
        emoji: string;
    };
}
/** The user removed a reaction. */
 | {
    tag: "ReactionRemoved";
    value: {
        messageId: string;
        emoji: string;
    };
}
/** The user saw this message, the newest one on the screen. */
 | {
    tag: "Seen";
    value: {
        messageId: string;
    };
}
/** The user accepted the chat request of the contact. */
 | {
    tag: "AcceptRequest";
    value?: undefined;
}
/** The user declined the chat request of the contact. */
 | {
    tag: "DeclineRequest";
    value?: undefined;
}
/** The user blocked the contact. */
 | {
    tag: "Block";
    value?: undefined;
}
/** The user unblocked the contact. */
 | {
    tag: "Unblock";
    value?: undefined;
}
/** The user left the chat. */
 | {
    tag: "Leave";
    value?: undefined;
}
/**
 * The user paid the contact. This version carries no payment: the core
 * answers this action with `Unsupported` and does not send it to the
 * product. A later change gives it the payment as a `CoinPaymentCheque`.
 */
 | {
    tag: "SendPayment";
    value?: undefined;
}
/** The user deleted a message. */
 | {
    tag: "DeleteMessage";
    value: {
        messageId: string;
    };
};
export declare const ChatUserAction: S.Codec<ChatUserAction>;
/** Code formats the host scanner reads: the set both platform decoders share. */
export type CodeFormat = "Qr" | "Aztec" | "DataMatrix" | "Pdf417" | "Ean13" | "Ean8" | "UpcE" | "Code128" | "Code39" | "Code93" | "Itf" | "Codabar";
export declare const CodeFormat: S.Codec<CodeFormat>;
/** Standardized encrypted Coinage secret transmission payload. */
export interface CoinPaymentCheque {
    /** Receivable public key protecting the cheque contents. */
    id: HexString;
    /** Claimed payment amount. */
    amount: number;
    /** Concatenated coin secrets encrypted to the receivable. */
    encryptedSecrets: HexString;
}
export declare const CoinPaymentCheque: S.Codec<CoinPaymentCheque>;
/** Product-visible clearing reference for reconciliation and receipts. */
export interface CoinPaymentClearingReference {
    /** Clearing Merkle root. */
    root: HexString;
    /** Product-visible coin key and transaction hash leaves. */
    leaves: Array<[HexString, HexString]>;
}
export declare const CoinPaymentClearingReference: S.Codec<CoinPaymentClearingReference>;
/** Errors returned by CoinPayment host operations. */
export type CoinPaymentError = "BalanceLow" | "Denied" | "BadCoins" | "SnipedCoins" | "PurseNotFound" | "ReceivableNotFound" | "UnsupportedChannel" | "UserAgentCapabilityUnavailable" | "Internal";
export declare const CoinPaymentError: S.Codec<CoinPaymentError>;
/** Product-visible metadata and balance state for a CoinPayment purse. */
export interface CoinPaymentPurseInfo {
    /** Human-readable purse name supplied by the creating product. */
    name: string;
    /** Creation timestamp. */
    created: bigint;
    /** Product that created the purse. */
    creator: string;
    /** Current product-visible balance. */
    balance: number;
}
export declare const CoinPaymentPurseInfo: S.Codec<CoinPaymentPurseInfo>;
/** Clearing status stream item. */
export type CoinPaymentStatus = 
/** More coins have cleared. */
{
    tag: "Clearing";
    value: {
        clearing: number;
        cleared: number;
    };
}
/** Some or all coins failed to transfer. */
 | {
    tag: "Failed";
    value: {
        error: CoinPaymentError;
        cleared: number;
        reference: CoinPaymentClearingReference;
    };
}
/** All coins cleared. */
 | {
    tag: "Done";
    value: {
        cleared: number;
        reference: CoinPaymentClearingReference;
    };
};
export declare const CoinPaymentStatus: S.Codec<CoinPaymentStatus>;
/** Standardized cheque transmission channel. */
export type CoinPaymentTransmissionChannel = 
/** Statement-store/HOP handoff identified by an SSS topic. */
{
    tag: "Standard";
    value: {
        sssTopic: HexString;
    };
};
export declare const CoinPaymentTransmissionChannel: S.Codec<CoinPaymentTransmissionChannel>;
/** Semantic color tokens, resolved by the host's theme. */
export type ColorToken = "FgPrimary" | "FgSecondary" | "FgTertiary" | "BgSurfaceMain" | "BgSurfaceContainer" | "BgSurfaceNested" | "FgSuccess" | "FgError" | "FgWarning";
export declare const ColorToken: S.Codec<ColorToken>;
/** Properties of a `Column`. */
export interface ColumnProps {
    /** Cross-axis alignment of children. */
    horizontalAlignment?: HorizontalAlignment;
    /**
     * Main-axis distribution of the height the column was given. Children
     * have no gap between them, and a column with no height of its own hugs them.
     */
    verticalArrangement?: Arrangement;
}
export declare const ColumnProps: S.Codec<ColumnProps>;
/**
 * A contact as a product knows them: 32 bytes and nothing else.
 *
 * Its own type rather than a bare [`Bytes32`], because an account id is also
 * 32 bytes. A product that could pass one where the other is expected would
 * build a valid-looking transfer to an address nobody controls. A handle is
 * not an address, and the type is where that is said.
 */
export interface ContactHandle {
    /** The handle's bytes. */
    bytes: Bytes32;
}
export declare const ContactHandle: S.Codec<ContactHandle>;
/** Geometry for a host-owned contact name, independent of profile sharing. */
export interface ContactLabelSlot {
    /** Product-chosen id, unique within this placement. */
    slot: number;
    /** Opaque handle for the contact whose name the host draws. */
    handle: ContactHandle;
    /** Name bounds in surface units, with sides from 1 to 16384. */
    rect: AvatarRect;
    /** Visible region in surface units; a zero side hides the label. */
    clip: AvatarRect;
}
export declare const ContactLabelSlot: S.Codec<ContactLabelSlot>;
/** Selection confirmed in the host's multi-contact picker. */
export type ContactPickManyOutcome = 
/** The user confirmed this complete selection, including an empty one. */
{
    tag: "Picked";
    value: {
        handles: Array<ContactHandle>;
    };
}
/** The user closed the picker without confirming a change. */
 | {
    tag: "Dismissed";
    value?: undefined;
}
/** There are no contacts to show. */
 | {
    tag: "NoContacts";
    value?: undefined;
};
export declare const ContactPickManyOutcome: S.Codec<ContactPickManyOutcome>;
/**
 * How a contact pick ended.
 *
 * Distinguishing these matters to a product deciding what to do next: a
 * dismissal is worth retrying, an empty list is not.
 */
export type ContactPickOutcome = 
/**
 * The user chose someone.
 *
 * `handle` is the same value for this person on every host of this user,
 * and a different one in every other product. It is not an address and cannot be turned into
 * one: the core resolves it when it builds a transaction, so a product can name
 * a recipient it never learns the account of.
 */
{
    tag: "Picked";
    value: {
        handle: ContactHandle;
    };
}
/** The user closed the picker without choosing. */
 | {
    tag: "Dismissed";
    value?: undefined;
}
/** The user has no contacts, so no picker was shown. */
 | {
    tag: "NoContacts";
    value?: undefined;
};
export declare const ContactPickOutcome: S.Codec<ContactPickOutcome>;
/** Placement of content within a `Box`. */
export type ContentAlignment = "TopStart" | "TopCenter" | "TopEnd" | "CenterStart" | "Center" | "CenterEnd" | "BottomStart" | "BottomCenter" | "BottomEnd";
export declare const ContentAlignment: S.Codec<ContentAlignment>;
/** A privacy-preserving alias derived via ring VRF, bound to a specific context. */
export interface ContextualAlias {
    /** 32-byte context identifier the alias is bound to. */
    context: HexString;
    /** Ring VRF alias (variable length). */
    alias: HexString;
}
export declare const ContextualAlias: S.Codec<ContextualAlias>;
/**
 * Account selector within a product subtree. Encodes as
 * `Either<u32, [u8; 32]>` on the wire (`Index` = left, `Raw` = right).
 *
 * `Index` is the primary form — plain indices keep a product's accounts
 * enumerable. `Raw` carries a raw 32-byte derivation index for cases where
 * bytes are genuinely necessary. Hosts expand `Index(n)` to the internal
 * 32-byte index (`u32` little-endian plus the index magic).
 */
export type DerivationIndex = 
/** Plain account index. */
{
    tag: "Index";
    value: number;
}
/** Raw 32-byte derivation index. */
 | {
    tag: "Raw";
    value: HexString;
};
export declare const DerivationIndex: S.Codec<DerivationIndex>;
/** Edge dimensions. `bottom` defaults to `top` and `start` to `end` when absent. */
export interface Dimensions {
    /** Top edge. */
    top: Size;
    /** End edge. */
    end: Size;
    /** Bottom edge; defaults to `top`. */
    bottom?: Size;
    /** Start edge; defaults to `end`. */
    start?: Size;
}
export declare const Dimensions: S.Codec<Dimensions>;
/**
 * Trusted kind of product executable attached to a TrUAPI connection.
 *
 * Mirrors the executable kinds a product manifest declares. The variants are
 * capability classes: a connection reaches an execution-gated service only
 * when its kind matches exactly, so `App` and `Widget` carry the same
 * capability and differ only in how the host presents them, and `Worker` is
 * the only kind that may serve the Chat modality. Its `&'static str` form is
 * the dotNS prefix of the kind's executable records.
 */
export type ExecutableKind = "App" | "Widget" | "Worker";
export declare const ExecutableKind: S.Codec<ExecutableKind>;
/** A funding session as the provider serving it receives it. */
export interface FundingAssignment {
    /** Session id, used in every report about it. */
    intent: string;
    /** Which way value moves. */
    direction: FundingDirection;
    /**
     * Amount sought, in the user's payment balance units. `None` when the
     * user left it to the provider's screens.
     */
    amount?: bigint;
    /**
     * When the session ends as `Expired` if nothing changes, in Unix
     * milliseconds: 7 days after the provider's last update while no funds
     * move. `None` once a top-up or payment request is moving funds, as only
     * its outcome ends the session then.
     */
    expiresAt?: bigint;
    /**
     * The last update the provider reported, so a restarted worker resumes
     * where it stopped.
     */
    lastUpdate?: FundingUpdate;
    /** The quote the user chose this provider on, when it was quoted. */
    quote?: FundingQuote;
}
export declare const FundingAssignment: S.Codec<FundingAssignment>;
/** How a provider answers a cancel. */
export type FundingCancelAnswer = 
/**
 * No money had moved and the provider stopped. The core ends the
 * session as cancelled.
 */
{
    tag: "Stopped";
    value?: undefined;
}
/**
 * Money has moved, and the provider can return `refund` and keep `fee`.
 * The user accepts or declines in the host.
 */
 | {
    tag: "Offer";
    value: {
        fee: bigint;
        refund: bigint;
        expiresAt?: bigint;
    };
}
/** The provider will not stop. The session carries on. */
 | {
    tag: "Refused";
    value: {
        reason: string;
    };
};
export declare const FundingCancelAnswer: S.Codec<FundingCancelAnswer>;
/** What the user decided about a cancel offer. */
export type FundingCancelDecision = 
/**
 * Accepted on these terms, as the host showed them. The provider returns
 * `refund`: it refunds an outbound session with `Refunding`, or ends an
 * inbound one with `Failed { Refunded }`.
 */
{
    tag: "Accepted";
    value: {
        fee: bigint;
        refund: bigint;
    };
}
/** Declined, or the offer lapsed. The session carries on. */
 | {
    tag: "Declined";
    value?: undefined;
};
export declare const FundingCancelDecision: S.Codec<FundingCancelDecision>;
/** Where and what the user pays a provider. */
export type FundingDeposit = 
/** A transfer to an address on a chain. */
{
    tag: "Crypto";
    value: {
        address: string;
        network: string;
        asset: string;
        amount: bigint;
        decimals: number;
        exact: boolean;
        uri?: string;
        expiresAt?: bigint;
    };
}
/** A bank transfer. */
 | {
    tag: "Bank";
    value: {
        amount: bigint;
        currency: string;
        decimals: number;
        beneficiary?: string;
        account?: string;
        bankCode?: string;
        reference: string;
        expiresAt?: bigint;
    };
};
export declare const FundingDeposit: S.Codec<FundingDeposit>;
/**
 * The line under a session's status: a fact about the current step, and
 * when it happened or is due. The host words it.
 */
export interface FundingDetail {
    /** What the provider reports. */
    fact: FundingFact;
    /**
     * When it happened, in Unix milliseconds, shown as an age ("3s ago"),
     * or when it is due, shown as a countdown ("about 12s left").
     */
    atMs?: bigint;
}
export declare const FundingDetail: S.Codec<FundingDetail>;
/**
 * Which way value crosses the boundary between the user's Polkadot balance
 * and everything outside it.
 *
 * Parses from the name a Worker manifest's route `directions` use.
 */
export type FundingDirection = "In" | "Out";
export declare const FundingDirection: S.Codec<FundingDirection>;
/**
 * A fact a provider reports within a step, which the host words in the
 * user's language.
 */
export type FundingFact = 
/**
 * The provider checked and nothing changed: "Checked with the
 * provider".
 */
{
    tag: "Checked";
    value?: undefined;
}
/**
 * A crypto transfer's confirmations: "Confirmation 7 of 13", with the
 * time of the last block. Crypto sessions only.
 */
 | {
    tag: "Confirmations";
    value: {
        done: number;
        required: number;
    };
}
/** The provider is waiting for a stable price: "Price checked". */
 | {
    tag: "PriceChecked";
    value?: undefined;
}
/**
 * The conversion runs in parts: "Part 2 of 4", with the time of the
 * last part.
 */
 | {
    tag: "Parts";
    value: {
        done: number;
        total: number;
    };
}
/** The next step is scheduled: "About 12s left" until `at_ms`. */
 | {
    tag: "Scheduled";
    value?: undefined;
}
/**
 * The user's bank sent the transfer: "Sent by your bank", at `at_ms`.
 * Inbound bank sessions only.
 */
 | {
    tag: "SentByBank";
    value?: undefined;
}
/** The money is expected to arrive by `at_ms`: "Expected by Thu 3 Nov". */
 | {
    tag: "ExpectedBy";
    value?: undefined;
}
/**
 * The provider is reviewing the payment: "The provider is reviewing
 * the payment".
 */
 | {
    tag: "InReview";
    value?: undefined;
}
/**
 * The provider is retrying: "Attempt 2 of 3", with the next try at
 * `at_ms`.
 */
 | {
    tag: "Attempt";
    value: {
        n: number;
        of?: number;
    };
}
/**
 * Last resort, for a step none of the others describes. Shown as given,
 * so not translated: at most [`FUNDING_DETAIL_MAX_CHARS`] characters
 * and [`FUNDING_DETAIL_MAX_BYTES`] bytes of plain text on one line.
 */
 | {
    tag: "Other";
    value: {
        text: string;
    };
};
export declare const FundingFact: S.Codec<FundingFact>;
/**
 * Why a session ended without success.
 *
 * Carries an outcome, never a rule, so a client renders these without holding
 * any part of the operator's compliance logic.
 */
export type FundingFailure = 
/** Not offered in the user's market. */
{
    tag: "RegionUnavailable";
    value?: undefined;
}
/** The user must complete verification first. */
 | {
    tag: "VerificationRequired";
    value?: undefined;
}
/** Verification was attempted and refused. */
 | {
    tag: "VerificationRefused";
    value?: undefined;
}
/** Below the route's minimum. */
 | {
    tag: "BelowMinimum";
    value?: undefined;
}
/** Above the route's maximum. */
 | {
    tag: "AboveMaximum";
    value?: undefined;
}
/** The user's balance does not cover an outbound session. */
 | {
    tag: "InsufficientBalance";
    value?: undefined;
}
/** The session's window closed before it completed. */
 | {
    tag: "Expired";
    value?: undefined;
}
/** Funds arrived in the wrong asset or on the wrong chain. */
 | {
    tag: "WrongAssetOrChain";
    value?: undefined;
}
/** The provider stopped responding. */
 | {
    tag: "ProviderTimeout";
    value?: undefined;
}
/**
 * The user abandoned the flow, or declined to authorize an outbound
 * release.
 */
 | {
    tag: "Cancelled";
    value?: undefined;
}
/** The provider returned the user's payment instead of crediting it. */
 | {
    tag: "Refunded";
    value?: undefined;
}
/** The user's bank or card issuer refused the payment. */
 | {
    tag: "Declined";
    value?: undefined;
}
/**
 * Outcome not covered by the other variants. A client shows `message`,
 * except for the codes the core sets itself, which it may show in its
 * own words.
 */
 | {
    tag: "Other";
    value: {
        code: string;
        message: string;
    };
};
export declare const FundingFailure: S.Codec<FundingFailure>;
/** How a provider screen closed. */
export type FundingFrameOutcome = 
/** The provider's screen finished and closed itself. */
{
    tag: "Closed";
    value?: undefined;
}
/** The user closed it. */
 | {
    tag: "Dismissed";
    value?: undefined;
}
/** The page navigated to the request's `return_url`. */
 | {
    tag: "Returned";
    value: {
        url: string;
    };
};
export declare const FundingFrameOutcome: S.Codec<FundingFrameOutcome>;
/** What a provider frame shows. */
export type FundingFrameTarget = 
/** A route of the provider's own App, such as its KYC or card entry. */
{
    tag: "App";
    value: {
        route: string;
    };
}
/**
 * An external https page, such as an onramp's widget, shown with its
 * origin visible.
 */
 | {
    tag: "Page";
    value: {
        url: string;
        returnUrl?: string;
    };
};
export declare const FundingFrameTarget: S.Codec<FundingFrameTarget>;
/**
 * A step of an inbound session: the user pays the provider, which credits
 * the user's balance.
 */
export type FundingInboundUpdate = 
/** Waiting for the user to pay the provider. */
{
    tag: "AwaitingPayment";
    value?: undefined;
}
/** The provider has seen the user's payment. */
 | {
    tag: "PaymentReceived";
    value: {
        finalized: boolean;
        mismatch?: FundingReceived;
    };
}
/** The provider is converting the payment to the user's balance asset. */
 | {
    tag: "Converting";
    value?: undefined;
}
/**
 * The provider started a top-up with `payment.topUp` to credit the user.
 * A partial claim may be followed by further top-ups.
 */
 | {
    tag: "Crediting";
    value: {
        topUpId: HexString;
        amount: bigint;
    };
}
/**
 * The provider started every top-up it will. The session is delivered
 * with what they claimed.
 */
 | {
    tag: "Delivered";
    value?: undefined;
}
/**
 * Where and what the user pays, for the host to draw. Allowed until
 * funds move, outside the order of the others, so a provider can ask
 * for the rest of a short payment; the latest is shown.
 */
 | {
    tag: "Deposit";
    value: {
        deposit: FundingDeposit;
    };
};
export declare const FundingInboundUpdate: S.Codec<FundingInboundUpdate>;
/**
 * A step of an outbound session: the provider collects the user's balance
 * and pays the user out.
 */
export type FundingOutboundUpdate = 
/**
 * The provider asked the user to pay it with `payment.request`. The
 * session is released once that payment completes.
 */
{
    tag: "Collecting";
    value: {
        paymentId: HexString;
        amount: bigint;
    };
}
/**
 * After release, the provider is converting what it collected before
 * paying the user out. Reported at most once, before `Payout`.
 */
 | {
    tag: "Converting";
    value?: undefined;
}
/**
 * How the provider's payout went after the session was released.
 * Allowed once, after `Released`.
 */
 | {
    tag: "Payout";
    value: {
        outcome: FundingPayout;
    };
}
/**
 * After a failed payout, or a cancel the user accepted, the provider
 * started a top-up with `payment.topUp` to give the user back what it
 * holds. Allowed once. The session records what the top-up claimed as
 * refunded.
 */
 | {
    tag: "Refunding";
    value: {
        topUpId: HexString;
        amount: bigint;
    };
}
/**
 * A payout attempt failed and the provider is trying again. Allowed
 * after `Released` and before `Payout`, as often as it retries.
 */
 | {
    tag: "PayoutRetrying";
    value?: undefined;
};
export declare const FundingOutboundUpdate: S.Codec<FundingOutboundUpdate>;
/**
 * How a provider's payout to the user went after an outbound session was
 * released.
 */
export type FundingPayout = 
/** The funds reached the user's bank, card or wallet. */
{
    tag: "PaidOut";
    value?: undefined;
}
/**
 * The payout failed; the provider holds the funds until it refunds
 * them, reported with `Refunding`.
 */
 | {
    tag: "Failed";
    value: {
        reason: string;
    };
};
export declare const FundingPayout: S.Codec<FundingPayout>;
/** A provider's price for an ask. */
export interface FundingQuote {
    /** The provider's id for this quote, handed back when the user picks it. */
    quoteId: string;
    /**
     * What the user pays, in the smallest unit of the ask's asset for In and
     * in balance units for Out.
     */
    sendAmount: bigint;
    /**
     * What the user receives, in balance units for In and in the smallest
     * unit of the ask's asset for Out.
     */
    receiveAmount: bigint;
    /** The provider's fee, in the unit of `send_amount`. */
    providerFee: bigint;
    /** Network fees, in the unit of `send_amount`. */
    networkFee: bigint;
    /** Expected seconds until the funds arrive, when the provider says. */
    etaSecs?: bigint;
    /** When the provider stops honouring the quote, in Unix milliseconds. */
    expiresAt?: bigint;
    /**
     * Decimals of the ask's asset, so the host shows its amounts without
     * knowing the asset.
     */
    assetDecimals: number;
}
export declare const FundingQuote: S.Codec<FundingQuote>;
/** A provider's answer to an ask. */
export type FundingQuoteAnswer = 
/** The provider's price. */
{
    tag: "Quoted";
    value: {
        quote: FundingQuote;
    };
}
/** The provider will not price it. */
 | {
    tag: "Refused";
    value: {
        reason: FundingQuoteRefusal;
    };
};
export declare const FundingQuoteAnswer: S.Codec<FundingQuoteAnswer>;
/** What the host asks a provider to price. */
export interface FundingQuoteAsk {
    /** Which way value moves. */
    direction: FundingDirection;
    /** How the user pays or is paid. */
    rail: FundingRail;
    /**
     * Symbol the user pays with (In) or receives (Out), as the provider's
     * manifest names it.
     */
    asset: string;
    /**
     * Crypto only: the network the asset moves on, one the provider's route
     * declares, such as `polkadot`.
     */
    network?: string;
    /**
     * Amount in the user's payment balance units: credited for In, debited
     * for Out.
     */
    amount: bigint;
    /** ISO 3166-1 alpha-2 code of the user's country, when the host knows it. */
    country?: string;
}
export declare const FundingQuoteAsk: S.Codec<FundingQuoteAsk>;
/** Why a provider will not price an ask. */
export type FundingQuoteRefusal = 
/** Not offered in the user's country. */
{
    tag: "CountryUnsupported";
    value?: undefined;
}
/** Below the provider's minimum, in the ask's balance units. */
 | {
    tag: "BelowMinimum";
    value: {
        min: bigint;
    };
}
/** Above the provider's maximum, in the ask's balance units. */
 | {
    tag: "AboveMaximum";
    value: {
        max: bigint;
    };
}
/** The provider cannot serve the ask right now. */
 | {
    tag: "Unavailable";
    value?: undefined;
}
/** Outcome not covered above. */
 | {
    tag: "Other";
    value: {
        message: string;
    };
};
export declare const FundingQuoteRefusal: S.Codec<FundingQuoteRefusal>;
/**
 * How the user pays or is paid.
 *
 * Parses from the name a Worker manifest's route `mode` uses.
 */
export type FundingRail = "Card" | "Bank" | "Crypto";
export declare const FundingRail: S.Codec<FundingRail>;
/** What arrived for a payment that differs from what was asked. */
export interface FundingReceived {
    /** Symbol of the asset that arrived. */
    asset: string;
    /** Amount in that asset's smallest unit. */
    amount: bigint;
}
export declare const FundingReceived: S.Codec<FundingReceived>;
/**
 * Progress a provider reports for a session it serves.
 *
 * Steps only move forward, each in the direction of its session; `Details`
 * and `Deposit` sit outside that order, and a session keeps a bounded
 * number of each. Once funds are moving the host decides the outcome: an
 * inbound session is delivered from the claims of the top-ups it names, an
 * outbound one is released once the user's payment completes.
 */
export type FundingUpdate = 
/** A step of an inbound session. */
{
    tag: "In";
    value: FundingInboundUpdate;
}
/** A step of an outbound session. */
 | {
    tag: "Out";
    value: FundingOutboundUpdate;
}
/** The session ended without success, before any funds moved. */
 | {
    tag: "Failed";
    value: {
        reason: FundingFailure;
    };
}
/**
 * The provider's own references for the session, which the user can
 * quote to it. Allowed at any point while the session is open, outside
 * the order of the others; the latest value of each is shown.
 */
 | {
    tag: "Details";
    value: {
        transactionId?: string;
        reference?: string;
    };
}
/**
 * What the provider is doing within the current step, for the line
 * under the host's status, such as the deposit's confirmations. Allowed
 * while the provider works on the session, as often as it checks; the
 * latest is shown until the session moves to another step. Each one
 * counts as hearing from the provider but is not kept in the session's
 * history.
 */
 | {
    tag: "Progress";
    value: {
        detail: FundingDetail;
    };
};
export declare const FundingUpdate: S.Codec<FundingUpdate>;
/**
 * Generic error payload carrying a human-readable reason string. Used by many
 * methods as a catch-all error type.
 */
export interface GenericError {
    /** Human-readable failure reason. */
    reason: string;
}
export declare const GenericError: S.Codec<GenericError>;
/** Cross-axis alignment of `Column` children. */
export type HorizontalAlignment = "Start" | "Center" | "End";
export declare const HorizontalAlignment: S.Codec<HorizontalAlignment>;
/** Versioned envelope for [`HostAccountConnectionStatusSubscribeError`]. */
export type VersionedHostAccountConnectionStatusSubscribeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostAccountConnectionStatusSubscribeError: S.Codec<VersionedHostAccountConnectionStatusSubscribeError>;
/** Versioned envelope for [`HostAccountConnectionStatusSubscribeItem`]. */
export type VersionedHostAccountConnectionStatusSubscribeItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountConnectionStatusSubscribeItem;
};
export declare const VersionedHostAccountConnectionStatusSubscribeItem: S.Codec<VersionedHostAccountConnectionStatusSubscribeItem>;
/** Versioned envelope for [`HostAccountConnectionStatusSubscribeRequest`]. */
export type VersionedHostAccountConnectionStatusSubscribeRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostAccountConnectionStatusSubscribeRequest: S.Codec<VersionedHostAccountConnectionStatusSubscribeRequest>;
/** Versioned envelope for [`HostAccountCreateProofError`]. */
export type VersionedHostAccountCreateProofError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountCreateProofError;
};
export declare const VersionedHostAccountCreateProofError: S.Codec<VersionedHostAccountCreateProofError>;
/** Versioned envelope for [`HostAccountCreateProofRequest`]. */
export type VersionedHostAccountCreateProofRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountCreateProofRequest;
};
export declare const VersionedHostAccountCreateProofRequest: S.Codec<VersionedHostAccountCreateProofRequest>;
/** Versioned envelope for [`HostAccountCreateProofResponse`]. */
export type VersionedHostAccountCreateProofResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountCreateProofResponse;
};
export declare const VersionedHostAccountCreateProofResponse: S.Codec<VersionedHostAccountCreateProofResponse>;
/** Versioned envelope for [`HostAccountGetAliasError`]. */
export type VersionedHostAccountGetAliasError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountGetAliasError;
};
export declare const VersionedHostAccountGetAliasError: S.Codec<VersionedHostAccountGetAliasError>;
/** Versioned envelope for [`HostAccountGetAliasRequest`]. */
export type VersionedHostAccountGetAliasRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountGetAliasRequest;
};
export declare const VersionedHostAccountGetAliasRequest: S.Codec<VersionedHostAccountGetAliasRequest>;
/** Versioned envelope for [`HostAccountGetAliasResponse`]. */
export type VersionedHostAccountGetAliasResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: ContextualAlias;
};
export declare const VersionedHostAccountGetAliasResponse: S.Codec<VersionedHostAccountGetAliasResponse>;
/** Versioned envelope for [`HostAccountGetError`]. */
export type VersionedHostAccountGetError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountGetError;
};
export declare const VersionedHostAccountGetError: S.Codec<VersionedHostAccountGetError>;
/** Versioned envelope for [`HostAccountGetRequest`]. */
export type VersionedHostAccountGetRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountGetRequest;
};
export declare const VersionedHostAccountGetRequest: S.Codec<VersionedHostAccountGetRequest>;
/** Versioned envelope for [`HostAccountGetResponse`]. */
export type VersionedHostAccountGetResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountGetResponse;
};
export declare const VersionedHostAccountGetResponse: S.Codec<VersionedHostAccountGetResponse>;
/** Versioned envelope for [`HostAccountListRingVrfKeysError`]. */
export type VersionedHostAccountListRingVrfKeysError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountListRingVrfKeysError;
};
export declare const VersionedHostAccountListRingVrfKeysError: S.Codec<VersionedHostAccountListRingVrfKeysError>;
/** Versioned envelope for [`HostAccountListRingVrfKeysRequest`]. */
export type VersionedHostAccountListRingVrfKeysRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountListRingVrfKeysRequest;
};
export declare const VersionedHostAccountListRingVrfKeysRequest: S.Codec<VersionedHostAccountListRingVrfKeysRequest>;
/** Versioned envelope for [`HostAccountListRingVrfKeysResponse`]. */
export type VersionedHostAccountListRingVrfKeysResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: Array<RegisteredRingVrfKey>;
};
export declare const VersionedHostAccountListRingVrfKeysResponse: S.Codec<VersionedHostAccountListRingVrfKeysResponse>;
/** Versioned envelope for [`HostAccountRegisterRingVrfKeyError`]. */
export type VersionedHostAccountRegisterRingVrfKeyError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountRegisterRingVrfKeyError;
};
export declare const VersionedHostAccountRegisterRingVrfKeyError: S.Codec<VersionedHostAccountRegisterRingVrfKeyError>;
/** Versioned envelope for [`HostAccountRegisterRingVrfKeyRequest`]. */
export type VersionedHostAccountRegisterRingVrfKeyRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountRegisterRingVrfKeyRequest;
};
export declare const VersionedHostAccountRegisterRingVrfKeyRequest: S.Codec<VersionedHostAccountRegisterRingVrfKeyRequest>;
/** Versioned envelope for [`HostAccountRegisterRingVrfKeyResponse`]. */
export type VersionedHostAccountRegisterRingVrfKeyResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HexString;
};
export declare const VersionedHostAccountRegisterRingVrfKeyResponse: S.Codec<VersionedHostAccountRegisterRingVrfKeyResponse>;
/** Versioned envelope for [`HostAccountRingVrfSignError`]. */
export type VersionedHostAccountRingVrfSignError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountRingVrfSignError;
};
export declare const VersionedHostAccountRingVrfSignError: S.Codec<VersionedHostAccountRingVrfSignError>;
/** Versioned envelope for [`HostAccountRingVrfSignRequest`]. */
export type VersionedHostAccountRingVrfSignRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountRingVrfSignRequest;
};
export declare const VersionedHostAccountRingVrfSignRequest: S.Codec<VersionedHostAccountRingVrfSignRequest>;
/** Versioned envelope for [`HostAccountRingVrfSignResponse`]. */
export type VersionedHostAccountRingVrfSignResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HexString;
};
export declare const VersionedHostAccountRingVrfSignResponse: S.Codec<VersionedHostAccountRingVrfSignResponse>;
/** Versioned envelope for [`HostAccountSignVrfError`]. */
export type VersionedHostAccountSignVrfError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountSignVrfError;
};
export declare const VersionedHostAccountSignVrfError: S.Codec<VersionedHostAccountSignVrfError>;
/** Versioned envelope for [`HostAccountSignVrfRequest`]. */
export type VersionedHostAccountSignVrfRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountSignVrfRequest;
};
export declare const VersionedHostAccountSignVrfRequest: S.Codec<VersionedHostAccountSignVrfRequest>;
/** Versioned envelope for [`HostAccountSignVrfResponse`]. */
export type VersionedHostAccountSignVrfResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: VrfSignature;
};
export declare const VersionedHostAccountSignVrfResponse: S.Codec<VersionedHostAccountSignVrfResponse>;
/** Versioned envelope for [`HostCancelNextGameError`]. */
export type VersionedHostCancelNextGameError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostCancelNextGameError: S.Codec<VersionedHostCancelNextGameError>;
/** Versioned envelope for [`HostCancelNextGameRequest`]. */
export type VersionedHostCancelNextGameRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCancelNextGameRequest;
};
export declare const VersionedHostCancelNextGameRequest: S.Codec<VersionedHostCancelNextGameRequest>;
/** Versioned envelope for [`HostCancelNextGameResponse`]. */
export type VersionedHostCancelNextGameResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostCancelNextGameResponse: S.Codec<VersionedHostCancelNextGameResponse>;
/** Versioned envelope for [`HostChatActionSubscribeError`]. */
export type VersionedHostChatActionSubscribeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostChatActionSubscribeError: S.Codec<VersionedHostChatActionSubscribeError>;
/** Versioned envelope for [`HostChatActionSubscribeItem`]. */
export type VersionedHostChatActionSubscribeItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostChatActionSubscribeItem;
};
export declare const VersionedHostChatActionSubscribeItem: S.Codec<VersionedHostChatActionSubscribeItem>;
/** Versioned envelope for [`HostChatActionSubscribeRequest`]. */
export type VersionedHostChatActionSubscribeRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostChatActionSubscribeRequest: S.Codec<VersionedHostChatActionSubscribeRequest>;
/** Versioned envelope for [`HostChatCreateRoomError`]. */
export type VersionedHostChatCreateRoomError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatCreateRoomError;
};
export declare const VersionedHostChatCreateRoomError: S.Codec<VersionedHostChatCreateRoomError>;
/** Versioned envelope for [`HostChatCreateRoomRequest`]. */
export type VersionedHostChatCreateRoomRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatCreateRoomRequest;
};
export declare const VersionedHostChatCreateRoomRequest: S.Codec<VersionedHostChatCreateRoomRequest>;
/** Versioned envelope for [`HostChatCreateRoomResponse`]. */
export type VersionedHostChatCreateRoomResponse = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatCreateRoomResponse;
};
export declare const VersionedHostChatCreateRoomResponse: S.Codec<VersionedHostChatCreateRoomResponse>;
/** Versioned envelope for [`HostChatDeleteRoomError`]. */
export type VersionedHostChatDeleteRoomError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatDeleteRoomError;
};
export declare const VersionedHostChatDeleteRoomError: S.Codec<VersionedHostChatDeleteRoomError>;
/** Versioned envelope for [`HostChatDeleteRoomRequest`]. */
export type VersionedHostChatDeleteRoomRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatDeleteRoomRequest;
};
export declare const VersionedHostChatDeleteRoomRequest: S.Codec<VersionedHostChatDeleteRoomRequest>;
/** Versioned envelope for [`HostChatDeleteRoomResponse`]. */
export type VersionedHostChatDeleteRoomResponse = 
/** Version 2 (no payload). */
{
    tag: "V2";
    value?: undefined;
};
export declare const VersionedHostChatDeleteRoomResponse: S.Codec<VersionedHostChatDeleteRoomResponse>;
/** Versioned envelope for [`HostChatListSubscribeError`]. */
export type VersionedHostChatListSubscribeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostChatListSubscribeError: S.Codec<VersionedHostChatListSubscribeError>;
/** Versioned envelope for [`HostChatListSubscribeItem`]. */
export type VersionedHostChatListSubscribeItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostChatListSubscribeItem;
};
export declare const VersionedHostChatListSubscribeItem: S.Codec<VersionedHostChatListSubscribeItem>;
/** Versioned envelope for [`HostChatListSubscribeRequest`]. */
export type VersionedHostChatListSubscribeRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostChatListSubscribeRequest: S.Codec<VersionedHostChatListSubscribeRequest>;
/** Versioned envelope for [`HostChatPostMessageError`]. */
export type VersionedHostChatPostMessageError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatPostMessageError;
};
export declare const VersionedHostChatPostMessageError: S.Codec<VersionedHostChatPostMessageError>;
/** Versioned envelope for [`HostChatPostMessageRequest`]. */
export type VersionedHostChatPostMessageRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatPostMessageRequest;
};
export declare const VersionedHostChatPostMessageRequest: S.Codec<VersionedHostChatPostMessageRequest>;
/** Versioned envelope for [`HostChatPostMessageResponse`]. */
export type VersionedHostChatPostMessageResponse = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatPostMessageResponse;
};
export declare const VersionedHostChatPostMessageResponse: S.Codec<VersionedHostChatPostMessageResponse>;
/** Versioned envelope for [`HostChatRegisterBotError`]. */
export type VersionedHostChatRegisterBotError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostChatRegisterBotError;
};
export declare const VersionedHostChatRegisterBotError: S.Codec<VersionedHostChatRegisterBotError>;
/** Versioned envelope for [`HostChatRegisterBotRequest`]. */
export type VersionedHostChatRegisterBotRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostChatRegisterBotRequest;
};
export declare const VersionedHostChatRegisterBotRequest: S.Codec<VersionedHostChatRegisterBotRequest>;
/** Versioned envelope for [`HostChatRegisterBotResponse`]. */
export type VersionedHostChatRegisterBotResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostChatRegisterBotResponse;
};
export declare const VersionedHostChatRegisterBotResponse: S.Codec<VersionedHostChatRegisterBotResponse>;
/** Versioned envelope for [`HostChatSetRoomFooterError`]. */
export type VersionedHostChatSetRoomFooterError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatSetRoomFooterError;
};
export declare const VersionedHostChatSetRoomFooterError: S.Codec<VersionedHostChatSetRoomFooterError>;
/** Versioned envelope for [`HostChatSetRoomFooterRequest`]. */
export type VersionedHostChatSetRoomFooterRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatSetRoomFooterRequest;
};
export declare const VersionedHostChatSetRoomFooterRequest: S.Codec<VersionedHostChatSetRoomFooterRequest>;
/** Versioned envelope for [`HostChatSetRoomFooterResponse`]. */
export type VersionedHostChatSetRoomFooterResponse = 
/** Version 2 (no payload). */
{
    tag: "V2";
    value?: undefined;
};
export declare const VersionedHostChatSetRoomFooterResponse: S.Codec<VersionedHostChatSetRoomFooterResponse>;
/** Versioned envelope for [`HostChatSetRoomMetadataError`]. */
export type VersionedHostChatSetRoomMetadataError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatSetRoomMetadataError;
};
export declare const VersionedHostChatSetRoomMetadataError: S.Codec<VersionedHostChatSetRoomMetadataError>;
/** Versioned envelope for [`HostChatSetRoomMetadataRequest`]. */
export type VersionedHostChatSetRoomMetadataRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatSetRoomMetadataRequest;
};
export declare const VersionedHostChatSetRoomMetadataRequest: S.Codec<VersionedHostChatSetRoomMetadataRequest>;
/** Versioned envelope for [`HostChatSetRoomMetadataResponse`]. */
export type VersionedHostChatSetRoomMetadataResponse = 
/** Version 2 (no payload). */
{
    tag: "V2";
    value?: undefined;
};
export declare const VersionedHostChatSetRoomMetadataResponse: S.Codec<VersionedHostChatSetRoomMetadataResponse>;
/** Versioned envelope for [`HostChatSetRoomPreviewError`]. */
export type VersionedHostChatSetRoomPreviewError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatSetRoomPreviewError;
};
export declare const VersionedHostChatSetRoomPreviewError: S.Codec<VersionedHostChatSetRoomPreviewError>;
/** Versioned envelope for [`HostChatSetRoomPreviewRequest`]. */
export type VersionedHostChatSetRoomPreviewRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatSetRoomPreviewRequest;
};
export declare const VersionedHostChatSetRoomPreviewRequest: S.Codec<VersionedHostChatSetRoomPreviewRequest>;
/** Versioned envelope for [`HostChatSetRoomPreviewResponse`]. */
export type VersionedHostChatSetRoomPreviewResponse = 
/** Version 2 (no payload). */
{
    tag: "V2";
    value?: undefined;
};
export declare const VersionedHostChatSetRoomPreviewResponse: S.Codec<VersionedHostChatSetRoomPreviewResponse>;
/** Versioned envelope for [`HostChatUpdateFeedError`]. */
export type VersionedHostChatUpdateFeedError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatUpdateFeedError;
};
export declare const VersionedHostChatUpdateFeedError: S.Codec<VersionedHostChatUpdateFeedError>;
/** Versioned envelope for [`HostChatUpdateFeedRequest`]. */
export type VersionedHostChatUpdateFeedRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostChatUpdateFeedRequest;
};
export declare const VersionedHostChatUpdateFeedRequest: S.Codec<VersionedHostChatUpdateFeedRequest>;
/** Versioned envelope for [`HostChatUpdateFeedResponse`]. */
export type VersionedHostChatUpdateFeedResponse = 
/** Version 2 (no payload). */
{
    tag: "V2";
    value?: undefined;
};
export declare const VersionedHostChatUpdateFeedResponse: S.Codec<VersionedHostChatUpdateFeedResponse>;
/** Versioned envelope for [`HostCoinPaymentCreateChequeError`]. */
export type VersionedHostCoinPaymentCreateChequeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: CoinPaymentError;
};
export declare const VersionedHostCoinPaymentCreateChequeError: S.Codec<VersionedHostCoinPaymentCreateChequeError>;
/** Versioned envelope for [`HostCoinPaymentCreateChequeRequest`]. */
export type VersionedHostCoinPaymentCreateChequeRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCoinPaymentCreateChequeRequest;
};
export declare const VersionedHostCoinPaymentCreateChequeRequest: S.Codec<VersionedHostCoinPaymentCreateChequeRequest>;
/** Versioned envelope for [`HostCoinPaymentCreateChequeResponse`]. */
export type VersionedHostCoinPaymentCreateChequeResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCoinPaymentCreateChequeResponse;
};
export declare const VersionedHostCoinPaymentCreateChequeResponse: S.Codec<VersionedHostCoinPaymentCreateChequeResponse>;
/** Versioned envelope for [`HostCoinPaymentCreatePurseError`]. */
export type VersionedHostCoinPaymentCreatePurseError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: CoinPaymentError;
};
export declare const VersionedHostCoinPaymentCreatePurseError: S.Codec<VersionedHostCoinPaymentCreatePurseError>;
/** Versioned envelope for [`HostCoinPaymentCreatePurseRequest`]. */
export type VersionedHostCoinPaymentCreatePurseRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCoinPaymentCreatePurseRequest;
};
export declare const VersionedHostCoinPaymentCreatePurseRequest: S.Codec<VersionedHostCoinPaymentCreatePurseRequest>;
/** Versioned envelope for [`HostCoinPaymentCreatePurseResponse`]. */
export type VersionedHostCoinPaymentCreatePurseResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCoinPaymentCreatePurseResponse;
};
export declare const VersionedHostCoinPaymentCreatePurseResponse: S.Codec<VersionedHostCoinPaymentCreatePurseResponse>;
/** Versioned envelope for [`HostCoinPaymentCreateReceivableError`]. */
export type VersionedHostCoinPaymentCreateReceivableError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: CoinPaymentError;
};
export declare const VersionedHostCoinPaymentCreateReceivableError: S.Codec<VersionedHostCoinPaymentCreateReceivableError>;
/** Versioned envelope for [`HostCoinPaymentCreateReceivableRequest`]. */
export type VersionedHostCoinPaymentCreateReceivableRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCoinPaymentCreateReceivableRequest;
};
export declare const VersionedHostCoinPaymentCreateReceivableRequest: S.Codec<VersionedHostCoinPaymentCreateReceivableRequest>;
/** Versioned envelope for [`HostCoinPaymentCreateReceivableResponse`]. */
export type VersionedHostCoinPaymentCreateReceivableResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCoinPaymentCreateReceivableResponse;
};
export declare const VersionedHostCoinPaymentCreateReceivableResponse: S.Codec<VersionedHostCoinPaymentCreateReceivableResponse>;
/** Versioned envelope for [`HostCoinPaymentDeletePurseError`]. */
export type VersionedHostCoinPaymentDeletePurseError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: CoinPaymentError;
};
export declare const VersionedHostCoinPaymentDeletePurseError: S.Codec<VersionedHostCoinPaymentDeletePurseError>;
/** Versioned envelope for [`HostCoinPaymentDeletePurseItem`]. */
export type VersionedHostCoinPaymentDeletePurseItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: CoinPaymentStatus;
};
export declare const VersionedHostCoinPaymentDeletePurseItem: S.Codec<VersionedHostCoinPaymentDeletePurseItem>;
/** Versioned envelope for [`HostCoinPaymentDeletePurseRequest`]. */
export type VersionedHostCoinPaymentDeletePurseRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCoinPaymentDeletePurseRequest;
};
export declare const VersionedHostCoinPaymentDeletePurseRequest: S.Codec<VersionedHostCoinPaymentDeletePurseRequest>;
/** Versioned envelope for [`HostCoinPaymentDepositError`]. */
export type VersionedHostCoinPaymentDepositError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: CoinPaymentError;
};
export declare const VersionedHostCoinPaymentDepositError: S.Codec<VersionedHostCoinPaymentDepositError>;
/** Versioned envelope for [`HostCoinPaymentDepositItem`]. */
export type VersionedHostCoinPaymentDepositItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: CoinPaymentStatus;
};
export declare const VersionedHostCoinPaymentDepositItem: S.Codec<VersionedHostCoinPaymentDepositItem>;
/** Versioned envelope for [`HostCoinPaymentDepositRequest`]. */
export type VersionedHostCoinPaymentDepositRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCoinPaymentDepositRequest;
};
export declare const VersionedHostCoinPaymentDepositRequest: S.Codec<VersionedHostCoinPaymentDepositRequest>;
/** Versioned envelope for [`HostCoinPaymentListenForError`]. */
export type VersionedHostCoinPaymentListenForError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: CoinPaymentError;
};
export declare const VersionedHostCoinPaymentListenForError: S.Codec<VersionedHostCoinPaymentListenForError>;
/** Versioned envelope for [`HostCoinPaymentListenForItem`]. */
export type VersionedHostCoinPaymentListenForItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCoinPaymentListenForItem;
};
export declare const VersionedHostCoinPaymentListenForItem: S.Codec<VersionedHostCoinPaymentListenForItem>;
/** Versioned envelope for [`HostCoinPaymentListenForRequest`]. */
export type VersionedHostCoinPaymentListenForRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCoinPaymentListenForRequest;
};
export declare const VersionedHostCoinPaymentListenForRequest: S.Codec<VersionedHostCoinPaymentListenForRequest>;
/** Versioned envelope for [`HostCoinPaymentQueryPurseError`]. */
export type VersionedHostCoinPaymentQueryPurseError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: CoinPaymentError;
};
export declare const VersionedHostCoinPaymentQueryPurseError: S.Codec<VersionedHostCoinPaymentQueryPurseError>;
/** Versioned envelope for [`HostCoinPaymentQueryPurseRequest`]. */
export type VersionedHostCoinPaymentQueryPurseRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCoinPaymentQueryPurseRequest;
};
export declare const VersionedHostCoinPaymentQueryPurseRequest: S.Codec<VersionedHostCoinPaymentQueryPurseRequest>;
/** Versioned envelope for [`HostCoinPaymentQueryPurseResponse`]. */
export type VersionedHostCoinPaymentQueryPurseResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCoinPaymentQueryPurseResponse;
};
export declare const VersionedHostCoinPaymentQueryPurseResponse: S.Codec<VersionedHostCoinPaymentQueryPurseResponse>;
/** Versioned envelope for [`HostCoinPaymentRebalancePurseError`]. */
export type VersionedHostCoinPaymentRebalancePurseError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: CoinPaymentError;
};
export declare const VersionedHostCoinPaymentRebalancePurseError: S.Codec<VersionedHostCoinPaymentRebalancePurseError>;
/** Versioned envelope for [`HostCoinPaymentRebalancePurseItem`]. */
export type VersionedHostCoinPaymentRebalancePurseItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: CoinPaymentStatus;
};
export declare const VersionedHostCoinPaymentRebalancePurseItem: S.Codec<VersionedHostCoinPaymentRebalancePurseItem>;
/** Versioned envelope for [`HostCoinPaymentRebalancePurseRequest`]. */
export type VersionedHostCoinPaymentRebalancePurseRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCoinPaymentRebalancePurseRequest;
};
export declare const VersionedHostCoinPaymentRebalancePurseRequest: S.Codec<VersionedHostCoinPaymentRebalancePurseRequest>;
/** Versioned envelope for [`HostCoinPaymentRefundError`]. */
export type VersionedHostCoinPaymentRefundError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: CoinPaymentError;
};
export declare const VersionedHostCoinPaymentRefundError: S.Codec<VersionedHostCoinPaymentRefundError>;
/** Versioned envelope for [`HostCoinPaymentRefundItem`]. */
export type VersionedHostCoinPaymentRefundItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: CoinPaymentStatus;
};
export declare const VersionedHostCoinPaymentRefundItem: S.Codec<VersionedHostCoinPaymentRefundItem>;
/** Versioned envelope for [`HostCoinPaymentRefundRequest`]. */
export type VersionedHostCoinPaymentRefundRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCoinPaymentRefundRequest;
};
export declare const VersionedHostCoinPaymentRefundRequest: S.Codec<VersionedHostCoinPaymentRefundRequest>;
/** Versioned envelope for [`HostContactsPickError`]. */
export type VersionedHostContactsPickError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostContactsPickError;
};
export declare const VersionedHostContactsPickError: S.Codec<VersionedHostContactsPickError>;
/** Versioned envelope for [`HostContactsPickManyError`]. */
export type VersionedHostContactsPickManyError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostContactsPickManyError;
};
export declare const VersionedHostContactsPickManyError: S.Codec<VersionedHostContactsPickManyError>;
/** Versioned envelope for [`HostContactsPickManyRequest`]. */
export type VersionedHostContactsPickManyRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostContactsPickManyRequest;
};
export declare const VersionedHostContactsPickManyRequest: S.Codec<VersionedHostContactsPickManyRequest>;
/** Versioned envelope for [`HostContactsPickManyResponse`]. */
export type VersionedHostContactsPickManyResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostContactsPickManyResponse;
};
export declare const VersionedHostContactsPickManyResponse: S.Codec<VersionedHostContactsPickManyResponse>;
/** Versioned envelope for [`HostContactsPickRequest`]. */
export type VersionedHostContactsPickRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostContactsPickRequest;
};
export declare const VersionedHostContactsPickRequest: S.Codec<VersionedHostContactsPickRequest>;
/** Versioned envelope for [`HostContactsPickResponse`]. */
export type VersionedHostContactsPickResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostContactsPickResponse;
};
export declare const VersionedHostContactsPickResponse: S.Codec<VersionedHostContactsPickResponse>;
/** Versioned envelope for [`HostContactsPlaceLabelsError`]. */
export type VersionedHostContactsPlaceLabelsError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostContactsPlaceLabelsError;
};
export declare const VersionedHostContactsPlaceLabelsError: S.Codec<VersionedHostContactsPlaceLabelsError>;
/** Versioned envelope for [`HostContactsPlaceLabelsRequest`]. */
export type VersionedHostContactsPlaceLabelsRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostContactsPlaceLabelsRequest;
};
export declare const VersionedHostContactsPlaceLabelsRequest: S.Codec<VersionedHostContactsPlaceLabelsRequest>;
/** Versioned envelope for [`HostContactsPlaceLabelsResponse`]. */
export type VersionedHostContactsPlaceLabelsResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostContactsPlaceLabelsResponse;
};
export declare const VersionedHostContactsPlaceLabelsResponse: S.Codec<VersionedHostContactsPlaceLabelsResponse>;
/** Versioned envelope for [`HostContactsUsernamesError`]. */
export type VersionedHostContactsUsernamesError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostContactsUsernamesError: S.Codec<VersionedHostContactsUsernamesError>;
/** Versioned envelope for [`HostContactsUsernamesRequest`]. */
export type VersionedHostContactsUsernamesRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostContactsUsernamesRequest;
};
export declare const VersionedHostContactsUsernamesRequest: S.Codec<VersionedHostContactsUsernamesRequest>;
/** Versioned envelope for [`HostContactsUsernamesResponse`]. */
export type VersionedHostContactsUsernamesResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostContactsUsernamesResponse;
};
export declare const VersionedHostContactsUsernamesResponse: S.Codec<VersionedHostContactsUsernamesResponse>;
/** Versioned envelope for [`HostCreateTransactionError`]. */
export type VersionedHostCreateTransactionError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostCreateTransactionError;
};
export declare const VersionedHostCreateTransactionError: S.Codec<VersionedHostCreateTransactionError>;
/** Versioned envelope for [`HostCreateTransactionResponse`]. */
export type VersionedHostCreateTransactionResponse = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostCreateTransactionResponse;
};
export declare const VersionedHostCreateTransactionResponse: S.Codec<VersionedHostCreateTransactionResponse>;
/** Versioned envelope for [`HostCreateTransactionWithLegacyAccountError`]. */
export type VersionedHostCreateTransactionWithLegacyAccountError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: V01HostCreateTransactionError;
};
export declare const VersionedHostCreateTransactionWithLegacyAccountError: S.Codec<VersionedHostCreateTransactionWithLegacyAccountError>;
/** Versioned envelope for [`HostCreateTransactionWithLegacyAccountResponse`]. */
export type VersionedHostCreateTransactionWithLegacyAccountResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostCreateTransactionWithLegacyAccountResponse;
};
export declare const VersionedHostCreateTransactionWithLegacyAccountResponse: S.Codec<VersionedHostCreateTransactionWithLegacyAccountResponse>;
/** Versioned envelope for [`HostDeriveEntropyError`]. */
export type VersionedHostDeriveEntropyError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostDeriveEntropyError;
};
export declare const VersionedHostDeriveEntropyError: S.Codec<VersionedHostDeriveEntropyError>;
/** Versioned envelope for [`HostDeriveEntropyRequest`]. */
export type VersionedHostDeriveEntropyRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostDeriveEntropyRequest;
};
export declare const VersionedHostDeriveEntropyRequest: S.Codec<VersionedHostDeriveEntropyRequest>;
/** Versioned envelope for [`HostDeriveEntropyResponse`]. */
export type VersionedHostDeriveEntropyResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostDeriveEntropyResponse;
};
export declare const VersionedHostDeriveEntropyResponse: S.Codec<VersionedHostDeriveEntropyResponse>;
/** Versioned envelope for [`HostDevicePermissionError`]. */
export type VersionedHostDevicePermissionError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostDevicePermissionError: S.Codec<VersionedHostDevicePermissionError>;
/** Versioned envelope for [`HostDevicePermissionRequest`]. */
export type VersionedHostDevicePermissionRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostDevicePermissionRequest;
};
export declare const VersionedHostDevicePermissionRequest: S.Codec<VersionedHostDevicePermissionRequest>;
/** Versioned envelope for [`HostDevicePermissionResponse`]. */
export type VersionedHostDevicePermissionResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostDevicePermissionResponse;
};
export declare const VersionedHostDevicePermissionResponse: S.Codec<VersionedHostDevicePermissionResponse>;
/** Versioned envelope for [`HostExpandedCardSetBackShownError`]. */
export type VersionedHostExpandedCardSetBackShownError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostExpandedCardSetBackShownError;
};
export declare const VersionedHostExpandedCardSetBackShownError: S.Codec<VersionedHostExpandedCardSetBackShownError>;
/** Versioned envelope for [`HostExpandedCardSetBackShownRequest`]. */
export type VersionedHostExpandedCardSetBackShownRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostExpandedCardSetBackShownRequest;
};
export declare const VersionedHostExpandedCardSetBackShownRequest: S.Codec<VersionedHostExpandedCardSetBackShownRequest>;
/** Versioned envelope for [`HostExpandedCardSetBackShownResponse`]. */
export type VersionedHostExpandedCardSetBackShownResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostExpandedCardSetBackShownResponse: S.Codec<VersionedHostExpandedCardSetBackShownResponse>;
/** Versioned envelope for [`HostExpandedCardSetFaceShownError`]. */
export type VersionedHostExpandedCardSetFaceShownError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostExpandedCardSetFaceShownError;
};
export declare const VersionedHostExpandedCardSetFaceShownError: S.Codec<VersionedHostExpandedCardSetFaceShownError>;
/** Versioned envelope for [`HostExpandedCardSetFaceShownRequest`]. */
export type VersionedHostExpandedCardSetFaceShownRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostExpandedCardSetFaceShownRequest;
};
export declare const VersionedHostExpandedCardSetFaceShownRequest: S.Codec<VersionedHostExpandedCardSetFaceShownRequest>;
/** Versioned envelope for [`HostExpandedCardSetFaceShownResponse`]. */
export type VersionedHostExpandedCardSetFaceShownResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostExpandedCardSetFaceShownResponse: S.Codec<VersionedHostExpandedCardSetFaceShownResponse>;
/** Versioned envelope for [`HostFeatureSupportedError`]. */
export type VersionedHostFeatureSupportedError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostFeatureSupportedError: S.Codec<VersionedHostFeatureSupportedError>;
/** Versioned envelope for [`HostFeatureSupportedRequest`]. */
export type VersionedHostFeatureSupportedRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFeatureSupportedRequest;
};
export declare const VersionedHostFeatureSupportedRequest: S.Codec<VersionedHostFeatureSupportedRequest>;
/** Versioned envelope for [`HostFeatureSupportedResponse`]. */
export type VersionedHostFeatureSupportedResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFeatureSupportedResponse;
};
export declare const VersionedHostFeatureSupportedResponse: S.Codec<VersionedHostFeatureSupportedResponse>;
/** Versioned envelope for [`HostFundingCloseFrameError`]. */
export type VersionedHostFundingCloseFrameError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFundingCloseFrameError;
};
export declare const VersionedHostFundingCloseFrameError: S.Codec<VersionedHostFundingCloseFrameError>;
/** Versioned envelope for [`HostFundingCloseFrameRequest`]. */
export type VersionedHostFundingCloseFrameRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFundingCloseFrameRequest;
};
export declare const VersionedHostFundingCloseFrameRequest: S.Codec<VersionedHostFundingCloseFrameRequest>;
/** Versioned envelope for [`HostFundingCloseFrameResponse`]. */
export type VersionedHostFundingCloseFrameResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostFundingCloseFrameResponse: S.Codec<VersionedHostFundingCloseFrameResponse>;
/** Versioned envelope for [`HostFundingError`]. */
export type VersionedHostFundingError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFundingError;
};
export declare const VersionedHostFundingError: S.Codec<VersionedHostFundingError>;
/** Versioned envelope for [`HostFundingPresentFrameError`]. */
export type VersionedHostFundingPresentFrameError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFundingPresentFrameError;
};
export declare const VersionedHostFundingPresentFrameError: S.Codec<VersionedHostFundingPresentFrameError>;
/** Versioned envelope for [`HostFundingPresentFrameRequest`]. */
export type VersionedHostFundingPresentFrameRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFundingPresentFrameRequest;
};
export declare const VersionedHostFundingPresentFrameRequest: S.Codec<VersionedHostFundingPresentFrameRequest>;
/** Versioned envelope for [`HostFundingPresentFrameResponse`]. */
export type VersionedHostFundingPresentFrameResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFundingPresentFrameResponse;
};
export declare const VersionedHostFundingPresentFrameResponse: S.Codec<VersionedHostFundingPresentFrameResponse>;
/** Versioned envelope for [`HostFundingReportError`]. */
export type VersionedHostFundingReportError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFundingReportError;
};
export declare const VersionedHostFundingReportError: S.Codec<VersionedHostFundingReportError>;
/** Versioned envelope for [`HostFundingReportRequest`]. */
export type VersionedHostFundingReportRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFundingReportRequest;
};
export declare const VersionedHostFundingReportRequest: S.Codec<VersionedHostFundingReportRequest>;
/** Versioned envelope for [`HostFundingReportResponse`]. */
export type VersionedHostFundingReportResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostFundingReportResponse: S.Codec<VersionedHostFundingReportResponse>;
/** Versioned envelope for [`HostFundingRequest`]. */
export type VersionedHostFundingRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFundingRequest;
};
export declare const VersionedHostFundingRequest: S.Codec<VersionedHostFundingRequest>;
/** Versioned envelope for [`HostFundingResponse`]. */
export type VersionedHostFundingResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFundingResponse;
};
export declare const VersionedHostFundingResponse: S.Codec<VersionedHostFundingResponse>;
/** Versioned envelope for [`HostFundingStatusSubscribeError`]. */
export type VersionedHostFundingStatusSubscribeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFundingStatusSubscribeError;
};
export declare const VersionedHostFundingStatusSubscribeError: S.Codec<VersionedHostFundingStatusSubscribeError>;
/** Versioned envelope for [`HostFundingStatusSubscribeItem`]. */
export type VersionedHostFundingStatusSubscribeItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFundingStatusSubscribeItem;
};
export declare const VersionedHostFundingStatusSubscribeItem: S.Codec<VersionedHostFundingStatusSubscribeItem>;
/** Versioned envelope for [`HostFundingStatusSubscribeRequest`]. */
export type VersionedHostFundingStatusSubscribeRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostFundingStatusSubscribeRequest;
};
export declare const VersionedHostFundingStatusSubscribeRequest: S.Codec<VersionedHostFundingStatusSubscribeRequest>;
/** Versioned envelope for [`HostGetLegacyAccountsError`]. */
export type VersionedHostGetLegacyAccountsError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostAccountGetError;
};
export declare const VersionedHostGetLegacyAccountsError: S.Codec<VersionedHostGetLegacyAccountsError>;
/** Versioned envelope for [`HostGetLegacyAccountsRequest`]. */
export type VersionedHostGetLegacyAccountsRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostGetLegacyAccountsRequest: S.Codec<VersionedHostGetLegacyAccountsRequest>;
/** Versioned envelope for [`HostGetLegacyAccountsResponse`]. */
export type VersionedHostGetLegacyAccountsResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostGetLegacyAccountsResponse;
};
export declare const VersionedHostGetLegacyAccountsResponse: S.Codec<VersionedHostGetLegacyAccountsResponse>;
/** Versioned envelope for [`HostGetProductContextError`]. */
export type VersionedHostGetProductContextError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostGetProductContextError: S.Codec<VersionedHostGetProductContextError>;
/** Versioned envelope for [`HostGetProductContextRequest`]. */
export type VersionedHostGetProductContextRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostGetProductContextRequest: S.Codec<VersionedHostGetProductContextRequest>;
/** Versioned envelope for [`HostGetProductContextResponse`]. */
export type VersionedHostGetProductContextResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostGetProductContextResponse;
};
export declare const VersionedHostGetProductContextResponse: S.Codec<VersionedHostGetProductContextResponse>;
/** Versioned envelope for [`HostGetUserIdError`]. */
export type VersionedHostGetUserIdError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostGetUserIdError;
};
export declare const VersionedHostGetUserIdError: S.Codec<VersionedHostGetUserIdError>;
/** Versioned envelope for [`HostGetUserIdRequest`]. */
export type VersionedHostGetUserIdRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostGetUserIdRequest: S.Codec<VersionedHostGetUserIdRequest>;
/** Versioned envelope for [`HostGetUserIdResponse`]. */
export type VersionedHostGetUserIdResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostGetUserIdResponse;
};
export declare const VersionedHostGetUserIdResponse: S.Codec<VersionedHostGetUserIdResponse>;
/** Versioned envelope for [`HostHandshakeError`]. */
export type VersionedHostHandshakeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostHandshakeError;
};
export declare const VersionedHostHandshakeError: S.Codec<VersionedHostHandshakeError>;
/** Versioned envelope for [`HostHandshakeRequest`]. */
export type VersionedHostHandshakeRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostHandshakeRequest;
};
export declare const VersionedHostHandshakeRequest: S.Codec<VersionedHostHandshakeRequest>;
/** Versioned envelope for [`HostHandshakeResponse`]. */
export type VersionedHostHandshakeResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostHandshakeResponse: S.Codec<VersionedHostHandshakeResponse>;
/**
 * Identity and version of the host currently running the product.
 *
 * Reported by [`crate::api::System::host_info`] so a product knows which host
 * (and which build of it) is running it — for adapting to the host,
 * telemetry, and attributing behaviour to a concrete build in diagnostics and
 * bug reports.
 */
export interface HostInfo {
    /** Platform category the host runs on. */
    platform: HostPlatform;
    /**
     * Human-readable name of the host implementation, e.g. `"Polkadot
     * Desktop"`, `"Polkadot Mobile"`, or `"dotli"`. Hosts should report a
     * stable, non-empty name.
     */
    name: string;
    /**
     * Host-native version string, e.g. a semver such as `"1.2.3"`. Hosts
     * should report a non-empty value; the format is the host's own.
     */
    version: string;
    /**
     * Version of the TrUAPI release whose runtime the host embeds, e.g.
     * `"0.25.0"`.
     *
     * A product built before this field ignores it, since it decodes the
     * first three fields and leaves the trailing bytes unread.
     */
    truapiVersion: string;
}
export declare const HostInfo: S.Codec<HostInfo>;
/** Versioned envelope for [`HostInfoError`]. */
export type VersionedHostInfoError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostInfoError: S.Codec<VersionedHostInfoError>;
/** Versioned envelope for [`HostInfoRequest`]. */
export type VersionedHostInfoRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostInfoRequest: S.Codec<VersionedHostInfoRequest>;
/** Versioned envelope for [`HostInfoResponse`]. */
export type VersionedHostInfoResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostInfo;
};
export declare const VersionedHostInfoResponse: S.Codec<VersionedHostInfoResponse>;
/** Versioned envelope for [`HostJamPeerTransportCloseError`]. */
export type VersionedHostJamPeerTransportCloseError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportCloseError;
};
export declare const VersionedHostJamPeerTransportCloseError: S.Codec<VersionedHostJamPeerTransportCloseError>;
/** Versioned envelope for [`HostJamPeerTransportCloseRequest`]. */
export type VersionedHostJamPeerTransportCloseRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportCloseRequest;
};
export declare const VersionedHostJamPeerTransportCloseRequest: S.Codec<VersionedHostJamPeerTransportCloseRequest>;
/** Versioned envelope for [`HostJamPeerTransportCloseResponse`]. */
export type VersionedHostJamPeerTransportCloseResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostJamPeerTransportCloseResponse: S.Codec<VersionedHostJamPeerTransportCloseResponse>;
/** Versioned envelope for [`HostJamPeerTransportDialError`]. */
export type VersionedHostJamPeerTransportDialError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportDialError;
};
export declare const VersionedHostJamPeerTransportDialError: S.Codec<VersionedHostJamPeerTransportDialError>;
/** Versioned envelope for [`HostJamPeerTransportDialRequest`]. */
export type VersionedHostJamPeerTransportDialRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportDialRequest;
};
export declare const VersionedHostJamPeerTransportDialRequest: S.Codec<VersionedHostJamPeerTransportDialRequest>;
/** Versioned envelope for [`HostJamPeerTransportDialResponse`]. */
export type VersionedHostJamPeerTransportDialResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportDialResponse;
};
export declare const VersionedHostJamPeerTransportDialResponse: S.Codec<VersionedHostJamPeerTransportDialResponse>;
/** Versioned envelope for [`HostJamPeerTransportEventsError`]. */
export type VersionedHostJamPeerTransportEventsError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportEventsError;
};
export declare const VersionedHostJamPeerTransportEventsError: S.Codec<VersionedHostJamPeerTransportEventsError>;
/** Versioned envelope for [`HostJamPeerTransportEventsRequest`]. */
export type VersionedHostJamPeerTransportEventsRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostJamPeerTransportEventsRequest: S.Codec<VersionedHostJamPeerTransportEventsRequest>;
/** Versioned envelope for [`HostJamPeerTransportEventsResponse`]. */
export type VersionedHostJamPeerTransportEventsResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportEventsResponse;
};
export declare const VersionedHostJamPeerTransportEventsResponse: S.Codec<VersionedHostJamPeerTransportEventsResponse>;
/** Versioned envelope for [`HostJamPeerTransportListenError`]. */
export type VersionedHostJamPeerTransportListenError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportListenError;
};
export declare const VersionedHostJamPeerTransportListenError: S.Codec<VersionedHostJamPeerTransportListenError>;
/** Versioned envelope for [`HostJamPeerTransportListenRequest`]. */
export type VersionedHostJamPeerTransportListenRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportListenRequest;
};
export declare const VersionedHostJamPeerTransportListenRequest: S.Codec<VersionedHostJamPeerTransportListenRequest>;
/** Versioned envelope for [`HostJamPeerTransportListenResponse`]. */
export type VersionedHostJamPeerTransportListenResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportListenResponse;
};
export declare const VersionedHostJamPeerTransportListenResponse: S.Codec<VersionedHostJamPeerTransportListenResponse>;
/** Versioned envelope for [`HostJamPeerTransportOpenError`]. */
export type VersionedHostJamPeerTransportOpenError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportOpenError;
};
export declare const VersionedHostJamPeerTransportOpenError: S.Codec<VersionedHostJamPeerTransportOpenError>;
/** Versioned envelope for [`HostJamPeerTransportOpenRequest`]. */
export type VersionedHostJamPeerTransportOpenRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportOpenRequest;
};
export declare const VersionedHostJamPeerTransportOpenRequest: S.Codec<VersionedHostJamPeerTransportOpenRequest>;
/** Versioned envelope for [`HostJamPeerTransportOpenResponse`]. */
export type VersionedHostJamPeerTransportOpenResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportOpenResponse;
};
export declare const VersionedHostJamPeerTransportOpenResponse: S.Codec<VersionedHostJamPeerTransportOpenResponse>;
/** Versioned envelope for [`HostJamPeerTransportRecvChunkError`]. */
export type VersionedHostJamPeerTransportRecvChunkError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportRecvChunkError;
};
export declare const VersionedHostJamPeerTransportRecvChunkError: S.Codec<VersionedHostJamPeerTransportRecvChunkError>;
/** Versioned envelope for [`HostJamPeerTransportRecvChunkRequest`]. */
export type VersionedHostJamPeerTransportRecvChunkRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportRecvChunkRequest;
};
export declare const VersionedHostJamPeerTransportRecvChunkRequest: S.Codec<VersionedHostJamPeerTransportRecvChunkRequest>;
/** Versioned envelope for [`HostJamPeerTransportRecvChunkResponse`]. */
export type VersionedHostJamPeerTransportRecvChunkResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportRecvChunkResponse;
};
export declare const VersionedHostJamPeerTransportRecvChunkResponse: S.Codec<VersionedHostJamPeerTransportRecvChunkResponse>;
/** Versioned envelope for [`HostJamPeerTransportRecvError`]. */
export type VersionedHostJamPeerTransportRecvError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportRecvError;
};
export declare const VersionedHostJamPeerTransportRecvError: S.Codec<VersionedHostJamPeerTransportRecvError>;
/** Versioned envelope for [`HostJamPeerTransportRecvRequest`]. */
export type VersionedHostJamPeerTransportRecvRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportRecvRequest;
};
export declare const VersionedHostJamPeerTransportRecvRequest: S.Codec<VersionedHostJamPeerTransportRecvRequest>;
/** Versioned envelope for [`HostJamPeerTransportRecvResponse`]. */
export type VersionedHostJamPeerTransportRecvResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportRecvResponse;
};
export declare const VersionedHostJamPeerTransportRecvResponse: S.Codec<VersionedHostJamPeerTransportRecvResponse>;
/** Versioned envelope for [`HostJamPeerTransportResetError`]. */
export type VersionedHostJamPeerTransportResetError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportResetError;
};
export declare const VersionedHostJamPeerTransportResetError: S.Codec<VersionedHostJamPeerTransportResetError>;
/** Versioned envelope for [`HostJamPeerTransportResetRequest`]. */
export type VersionedHostJamPeerTransportResetRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportResetRequest;
};
export declare const VersionedHostJamPeerTransportResetRequest: S.Codec<VersionedHostJamPeerTransportResetRequest>;
/** Versioned envelope for [`HostJamPeerTransportResetResponse`]. */
export type VersionedHostJamPeerTransportResetResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostJamPeerTransportResetResponse: S.Codec<VersionedHostJamPeerTransportResetResponse>;
/** Versioned envelope for [`HostJamPeerTransportSendChunkError`]. */
export type VersionedHostJamPeerTransportSendChunkError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportSendChunkError;
};
export declare const VersionedHostJamPeerTransportSendChunkError: S.Codec<VersionedHostJamPeerTransportSendChunkError>;
/** Versioned envelope for [`HostJamPeerTransportSendChunkRequest`]. */
export type VersionedHostJamPeerTransportSendChunkRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportSendChunkRequest;
};
export declare const VersionedHostJamPeerTransportSendChunkRequest: S.Codec<VersionedHostJamPeerTransportSendChunkRequest>;
/** Versioned envelope for [`HostJamPeerTransportSendChunkResponse`]. */
export type VersionedHostJamPeerTransportSendChunkResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostJamPeerTransportSendChunkResponse: S.Codec<VersionedHostJamPeerTransportSendChunkResponse>;
/** Versioned envelope for [`HostJamPeerTransportSendError`]. */
export type VersionedHostJamPeerTransportSendError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportSendError;
};
export declare const VersionedHostJamPeerTransportSendError: S.Codec<VersionedHostJamPeerTransportSendError>;
/** Versioned envelope for [`HostJamPeerTransportSendRequest`]. */
export type VersionedHostJamPeerTransportSendRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostJamPeerTransportSendRequest;
};
export declare const VersionedHostJamPeerTransportSendRequest: S.Codec<VersionedHostJamPeerTransportSendRequest>;
/** Versioned envelope for [`HostJamPeerTransportSendResponse`]. */
export type VersionedHostJamPeerTransportSendResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostJamPeerTransportSendResponse: S.Codec<VersionedHostJamPeerTransportSendResponse>;
/** Versioned envelope for [`HostLocalStorageChangeItem`]. */
export type VersionedHostLocalStorageChangeItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostLocalStorageChangeItem;
};
export declare const VersionedHostLocalStorageChangeItem: S.Codec<VersionedHostLocalStorageChangeItem>;
/** Versioned envelope for [`HostLocalStorageClearError`]. */
export type VersionedHostLocalStorageClearError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: V01HostLocalStorageReadError;
};
export declare const VersionedHostLocalStorageClearError: S.Codec<VersionedHostLocalStorageClearError>;
/** Versioned envelope for [`HostLocalStorageClearRequest`]. */
export type VersionedHostLocalStorageClearRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostLocalStorageClearRequest;
};
export declare const VersionedHostLocalStorageClearRequest: S.Codec<VersionedHostLocalStorageClearRequest>;
/** Versioned envelope for [`HostLocalStorageClearResponse`]. */
export type VersionedHostLocalStorageClearResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostLocalStorageClearResponse: S.Codec<VersionedHostLocalStorageClearResponse>;
/** Versioned envelope for [`HostLocalStorageReadError`]. */
export type VersionedHostLocalStorageReadError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostLocalStorageReadError;
};
export declare const VersionedHostLocalStorageReadError: S.Codec<VersionedHostLocalStorageReadError>;
/** Versioned envelope for [`HostLocalStorageReadRequest`]. */
export type VersionedHostLocalStorageReadRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostLocalStorageReadRequest;
};
export declare const VersionedHostLocalStorageReadRequest: S.Codec<VersionedHostLocalStorageReadRequest>;
/** Versioned envelope for [`HostLocalStorageReadResponse`]. */
export type VersionedHostLocalStorageReadResponse = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostLocalStorageReadResponse;
};
export declare const VersionedHostLocalStorageReadResponse: S.Codec<VersionedHostLocalStorageReadResponse>;
/** Versioned envelope for [`HostLocalStorageSubscribeError`]. */
export type VersionedHostLocalStorageSubscribeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostLocalStorageSubscribeError: S.Codec<VersionedHostLocalStorageSubscribeError>;
/** Versioned envelope for [`HostLocalStorageSubscribeRequest`]. */
export type VersionedHostLocalStorageSubscribeRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostLocalStorageSubscribeRequest;
};
export declare const VersionedHostLocalStorageSubscribeRequest: S.Codec<VersionedHostLocalStorageSubscribeRequest>;
/** Versioned envelope for [`HostLocalStorageWriteError`]. */
export type VersionedHostLocalStorageWriteError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: V01HostLocalStorageReadError;
};
export declare const VersionedHostLocalStorageWriteError: S.Codec<VersionedHostLocalStorageWriteError>;
/** Versioned envelope for [`HostLocalStorageWriteRequest`]. */
export type VersionedHostLocalStorageWriteRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostLocalStorageWriteRequest;
};
export declare const VersionedHostLocalStorageWriteRequest: S.Codec<VersionedHostLocalStorageWriteRequest>;
/** Versioned envelope for [`HostLocalStorageWriteResponse`]. */
export type VersionedHostLocalStorageWriteResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostLocalStorageWriteResponse: S.Codec<VersionedHostLocalStorageWriteResponse>;
/** Versioned envelope for [`HostLocaleLocalizeTimestampsError`]. */
export type VersionedHostLocaleLocalizeTimestampsError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostLocaleLocalizeTimestampsError: S.Codec<VersionedHostLocaleLocalizeTimestampsError>;
/** Versioned envelope for [`HostLocaleLocalizeTimestampsRequest`]. */
export type VersionedHostLocaleLocalizeTimestampsRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostLocaleLocalizeTimestampsRequest;
};
export declare const VersionedHostLocaleLocalizeTimestampsRequest: S.Codec<VersionedHostLocaleLocalizeTimestampsRequest>;
/** Versioned envelope for [`HostLocaleLocalizeTimestampsResponse`]. */
export type VersionedHostLocaleLocalizeTimestampsResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostLocaleLocalizeTimestampsResponse;
};
export declare const VersionedHostLocaleLocalizeTimestampsResponse: S.Codec<VersionedHostLocaleLocalizeTimestampsResponse>;
/** One timestamp's calendar identity and presentation in the requested context. */
export interface HostLocaleLocalizedTimestamp {
    /** Gregorian YYYY-MM-DD local date, independent of display language/calendar. */
    localDate: string;
    /** Localized short time, including the host language's hour-cycle convention. */
    time: string;
    /** Localized date label. */
    date: string;
    /** Localized date and time with a time-zone indication for detail views. */
    dateTime: string;
}
export declare const HostLocaleLocalizedTimestamp: S.Codec<HostLocaleLocalizedTimestamp>;
/** Versioned envelope for [`HostLocaleSubscribeError`]. */
export type VersionedHostLocaleSubscribeError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: GenericError;
};
export declare const VersionedHostLocaleSubscribeError: S.Codec<VersionedHostLocaleSubscribeError>;
/** Versioned envelope for [`HostLocaleSubscribeItem`]. */
export type VersionedHostLocaleSubscribeItem = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostLocaleSubscribeItem;
};
export declare const VersionedHostLocaleSubscribeItem: S.Codec<VersionedHostLocaleSubscribeItem>;
/** Versioned envelope for [`HostLocaleSubscribeRequest`]. */
export type VersionedHostLocaleSubscribeRequest = 
/** Version 2 (no payload). */
{
    tag: "V2";
    value?: undefined;
};
export declare const VersionedHostLocaleSubscribeRequest: S.Codec<VersionedHostLocaleSubscribeRequest>;
/** Versioned envelope for [`HostMediaAddParticipantError`]. */
export type VersionedHostMediaAddParticipantError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaError;
};
export declare const VersionedHostMediaAddParticipantError: S.Codec<VersionedHostMediaAddParticipantError>;
/** Versioned envelope for [`HostMediaAddParticipantRequest`]. */
export type VersionedHostMediaAddParticipantRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaAddParticipantRequest;
};
export declare const VersionedHostMediaAddParticipantRequest: S.Codec<VersionedHostMediaAddParticipantRequest>;
/** Versioned envelope for [`HostMediaAddParticipantResponse`]. */
export type VersionedHostMediaAddParticipantResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaAddParticipantResponse;
};
export declare const VersionedHostMediaAddParticipantResponse: S.Codec<VersionedHostMediaAddParticipantResponse>;
/** Versioned envelope for [`HostMediaCancelOperationError`]. */
export type VersionedHostMediaCancelOperationError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaError;
};
export declare const VersionedHostMediaCancelOperationError: S.Codec<VersionedHostMediaCancelOperationError>;
/** Versioned envelope for [`HostMediaCancelOperationRequest`]. */
export type VersionedHostMediaCancelOperationRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaCancelOperationRequest;
};
export declare const VersionedHostMediaCancelOperationRequest: S.Codec<VersionedHostMediaCancelOperationRequest>;
/** Versioned envelope for [`HostMediaCancelOperationResponse`]. */
export type VersionedHostMediaCancelOperationResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: MediaOperationSnapshot;
};
export declare const VersionedHostMediaCancelOperationResponse: S.Codec<VersionedHostMediaCancelOperationResponse>;
/** Versioned envelope for [`HostMediaCreateSessionError`]. */
export type VersionedHostMediaCreateSessionError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaError;
};
export declare const VersionedHostMediaCreateSessionError: S.Codec<VersionedHostMediaCreateSessionError>;
/** Versioned envelope for [`HostMediaCreateSessionRequest`]. */
export type VersionedHostMediaCreateSessionRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaCreateSessionRequest;
};
export declare const VersionedHostMediaCreateSessionRequest: S.Codec<VersionedHostMediaCreateSessionRequest>;
/** Versioned envelope for [`HostMediaCreateSessionResponse`]. */
export type VersionedHostMediaCreateSessionResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaCreateSessionResponse;
};
export declare const VersionedHostMediaCreateSessionResponse: S.Codec<VersionedHostMediaCreateSessionResponse>;
/** Versioned envelope for [`HostMediaEndSessionError`]. */
export type VersionedHostMediaEndSessionError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaError;
};
export declare const VersionedHostMediaEndSessionError: S.Codec<VersionedHostMediaEndSessionError>;
/** Versioned envelope for [`HostMediaEndSessionRequest`]. */
export type VersionedHostMediaEndSessionRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaEndSessionRequest;
};
export declare const VersionedHostMediaEndSessionRequest: S.Codec<VersionedHostMediaEndSessionRequest>;
/** Versioned envelope for [`HostMediaEndSessionResponse`]. */
export type VersionedHostMediaEndSessionResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostMediaEndSessionResponse: S.Codec<VersionedHostMediaEndSessionResponse>;
/** Versioned envelope for [`HostMediaError`]. */
export type VersionedHostMediaError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaError;
};
export declare const VersionedHostMediaError: S.Codec<VersionedHostMediaError>;
/** Versioned envelope for [`HostMediaGetCapabilitiesError`]. */
export type VersionedHostMediaGetCapabilitiesError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaError;
};
export declare const VersionedHostMediaGetCapabilitiesError: S.Codec<VersionedHostMediaGetCapabilitiesError>;
/** Versioned envelope for [`HostMediaGetCapabilitiesRequest`]. */
export type VersionedHostMediaGetCapabilitiesRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostMediaGetCapabilitiesRequest: S.Codec<VersionedHostMediaGetCapabilitiesRequest>;
/** Versioned envelope for [`HostMediaGetCapabilitiesResponse`]. */
export type VersionedHostMediaGetCapabilitiesResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: MediaCapabilities;
};
export declare const VersionedHostMediaGetCapabilitiesResponse: S.Codec<VersionedHostMediaGetCapabilitiesResponse>;
/** Versioned envelope for [`HostMediaGetOperationError`]. */
export type VersionedHostMediaGetOperationError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaError;
};
export declare const VersionedHostMediaGetOperationError: S.Codec<VersionedHostMediaGetOperationError>;
/** Versioned envelope for [`HostMediaGetOperationRequest`]. */
export type VersionedHostMediaGetOperationRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaGetOperationRequest;
};
export declare const VersionedHostMediaGetOperationRequest: S.Codec<VersionedHostMediaGetOperationRequest>;
/** Versioned envelope for [`HostMediaGetOperationResponse`]. */
export type VersionedHostMediaGetOperationResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: MediaOperationSnapshot;
};
export declare const VersionedHostMediaGetOperationResponse: S.Codec<VersionedHostMediaGetOperationResponse>;
/** Versioned envelope for [`HostMediaRemoveParticipantError`]. */
export type VersionedHostMediaRemoveParticipantError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaError;
};
export declare const VersionedHostMediaRemoveParticipantError: S.Codec<VersionedHostMediaRemoveParticipantError>;
/** Versioned envelope for [`HostMediaRemoveParticipantRequest`]. */
export type VersionedHostMediaRemoveParticipantRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaRemoveParticipantRequest;
};
export declare const VersionedHostMediaRemoveParticipantRequest: S.Codec<VersionedHostMediaRemoveParticipantRequest>;
/** Versioned envelope for [`HostMediaRemoveParticipantResponse`]. */
export type VersionedHostMediaRemoveParticipantResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostMediaRemoveParticipantResponse: S.Codec<VersionedHostMediaRemoveParticipantResponse>;
/** Versioned envelope for [`HostMediaRespondIncomingError`]. */
export type VersionedHostMediaRespondIncomingError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaError;
};
export declare const VersionedHostMediaRespondIncomingError: S.Codec<VersionedHostMediaRespondIncomingError>;
/** Versioned envelope for [`HostMediaRespondIncomingRequest`]. */
export type VersionedHostMediaRespondIncomingRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaRespondIncomingRequest;
};
export declare const VersionedHostMediaRespondIncomingRequest: S.Codec<VersionedHostMediaRespondIncomingRequest>;
/** Versioned envelope for [`HostMediaRespondIncomingResponse`]. */
export type VersionedHostMediaRespondIncomingResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: MediaIncomingResponse;
};
export declare const VersionedHostMediaRespondIncomingResponse: S.Codec<VersionedHostMediaRespondIncomingResponse>;
/** Versioned envelope for [`HostMediaSessionSubscribeError`]. */
export type VersionedHostMediaSessionSubscribeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaError;
};
export declare const VersionedHostMediaSessionSubscribeError: S.Codec<VersionedHostMediaSessionSubscribeError>;
/** Versioned envelope for [`HostMediaSessionSubscribeItem`]. */
export type VersionedHostMediaSessionSubscribeItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: MediaEvent;
};
export declare const VersionedHostMediaSessionSubscribeItem: S.Codec<VersionedHostMediaSessionSubscribeItem>;
/** Versioned envelope for [`HostMediaSessionSubscribeRequest`]. */
export type VersionedHostMediaSessionSubscribeRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostMediaSessionSubscribeRequest: S.Codec<VersionedHostMediaSessionSubscribeRequest>;
/** Versioned envelope for [`HostMediaSetLocalTracksError`]. */
export type VersionedHostMediaSetLocalTracksError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaError;
};
export declare const VersionedHostMediaSetLocalTracksError: S.Codec<VersionedHostMediaSetLocalTracksError>;
/** Versioned envelope for [`HostMediaSetLocalTracksRequest`]. */
export type VersionedHostMediaSetLocalTracksRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaSetLocalTracksRequest;
};
export declare const VersionedHostMediaSetLocalTracksRequest: S.Codec<VersionedHostMediaSetLocalTracksRequest>;
/** Versioned envelope for [`HostMediaSetLocalTracksResponse`]. */
export type VersionedHostMediaSetLocalTracksResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaSetLocalTracksResponse;
};
export declare const VersionedHostMediaSetLocalTracksResponse: S.Codec<VersionedHostMediaSetLocalTracksResponse>;
/** Versioned envelope for [`HostMediaSetSurfacesError`]. */
export type VersionedHostMediaSetSurfacesError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaError;
};
export declare const VersionedHostMediaSetSurfacesError: S.Codec<VersionedHostMediaSetSurfacesError>;
/** Versioned envelope for [`HostMediaSetSurfacesRequest`]. */
export type VersionedHostMediaSetSurfacesRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaSetSurfacesRequest;
};
export declare const VersionedHostMediaSetSurfacesRequest: S.Codec<VersionedHostMediaSetSurfacesRequest>;
/** Versioned envelope for [`HostMediaSetSurfacesResponse`]. */
export type VersionedHostMediaSetSurfacesResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostMediaSetSurfacesResponse;
};
export declare const VersionedHostMediaSetSurfacesResponse: S.Codec<VersionedHostMediaSetSurfacesResponse>;
/** A peer's native delivery acknowledgment, not a payment-clearing receipt. */
export interface HostNativeChatAcknowledgment {
    /** Authenticated acknowledging identity. */
    peerIdentity: HexString;
    /** Acknowledged native request identifier. */
    requestId: string;
    /** Native response code; zero denotes successful delivery processing. */
    responseCode: number;
}
export declare const HostNativeChatAcknowledgment: S.Codec<HostNativeChatAcknowledgment>;
/** Public attachment handle; only the Host can resolve its private backing. */
export interface HostNativeChatAttachment {
    /** Opaque handle scoped to the current wallet, network and calling product. */
    attachmentId: HexString;
    /** Non-secret native metadata. */
    metadata: HostNativeChatAttachmentMetadata;
    /** Current durable transfer progress. */
    state: HostNativeChatAttachmentState;
}
export declare const HostNativeChatAttachment: S.Codec<HostNativeChatAttachment>;
/** Public native media metadata; thumbnails are BlurHash text, not executable images. */
export type HostNativeChatAttachmentKind = 
/** A general document or other opaque file. */
{
    tag: "File";
    value?: undefined;
}
/** An image with native dimensions and an optional UTF-8 BlurHash. */
 | {
    tag: "Image";
    value: {
        width: number;
        height: number;
        thumbnail?: HexString;
    };
}
/** A video with native duration and an optional UTF-8 BlurHash. */
 | {
    tag: "Video";
    value: {
        durationSeconds: number;
        thumbnail?: HexString;
    };
};
export declare const HostNativeChatAttachmentKind: S.Codec<HostNativeChatAttachmentKind>;
/** Safe attachment description, independent of private transfer credentials. */
export interface HostNativeChatAttachmentMetadata {
    /** Validated media type; it does not authorize execution or network loading. */
    mimeType: string;
    /** Exact native file size, verified against the downloaded root and chunks. */
    sizeBytes: number;
    /** General file, image or video metadata. */
    kind: HostNativeChatAttachmentKind;
}
export declare const HostNativeChatAttachmentMetadata: S.Codec<HostNativeChatAttachmentMetadata>;
/** Durable transfer progress, distinct from message delivery acknowledgment. */
export type HostNativeChatAttachmentState = 
/** The Host is securing an immutable selected source. */
{
    tag: "Preparing";
    value?: undefined;
}
/** Native HOP entries are being uploaded. */
 | {
    tag: "Uploading";
    value: {
        uploadedBytes: number;
    };
}
/** Verified file bytes are being committed to private local storage. */
 | {
    tag: "Downloading";
    value: {
        downloadedBytes: number;
    };
}
/** Complete verified bytes are available through trusted Host presentation. */
 | {
    tag: "Ready";
    value?: undefined;
}
/** An interrupted transfer retains its exact credentials and progress for retry. */
 | {
    tag: "Recovering";
    value?: undefined;
};
export declare const HostNativeChatAttachmentState: S.Codec<HostNativeChatAttachmentState>;
/** Peer cryptographic identity independently resolved and bound by the Host. */
export interface HostNativeChatBinding {
    /** Authenticated peer root identity. */
    peerIdentity: HexString;
    /** Peer identity-level native Chat encryption key. */
    peerChatPublicKey: HexString;
    /** Identity proof used in the native invitation handshake. */
    identityProof: HexString;
}
export declare const HostNativeChatBinding: S.Codec<HostNativeChatBinding>;
/** The Host-owned device's public identity and statement-signing account. */
export interface HostNativeChatDevice {
    /** Wallet identity on the configured People chain. */
    identityAccountId: HexString;
    /** Wallet identity's public X25519 key. */
    identityChatPublicKey: HexString;
    /** Product account used to obtain a statement-store allowance for this device. */
    productAccount: ProductAccountId;
    /** Public statement signer for the Host-owned device. */
    accountId: HexString;
    /** Public X25519 key; its secret never leaves the Host. */
    chatPublicKey: HexString;
}
export declare const HostNativeChatDevice: S.Codec<HostNativeChatDevice>;
/** An authenticated invitation awaiting the user's Chat decision. */
export interface HostNativeChatInvitation {
    /** Host-generated stable invitation identifier. */
    invitationId: HexString;
    /** Authenticated sender identity. */
    peerIdentity: HexString;
    /** Host-resolved sender username, when available. */
    username?: string;
    /** Authenticated native invitation timestamp in milliseconds. */
    timestamp: bigint;
    /** Ordinary initial text, never an embedded payment or control message. */
    text: string;
}
export declare const HostNativeChatInvitation: S.Codec<HostNativeChatInvitation>;
/** Safe ordinary messages from one authenticated native request. */
export interface HostNativeChatMessages {
    /** Authenticated counterparty identity. */
    peerIdentity: HexString;
    /** Whether the peer sent these messages; false also covers our welcome text. */
    incoming: boolean;
    /** Native request identifier, retained for message-delivery correlation. */
    requestId: string;
    /** Native message encodings after custody-sensitive content is removed. */
    messages: Array<HexString>;
}
export declare const HostNativeChatMessages: S.Codec<HostNativeChatMessages>;
/** Native request identity needed to answer a migrated legacy invitation. */
export interface HostNativeChatMigrationInvitation {
    /** Invitation handle in the accompanying legacy public view. */
    invitationId: HexString;
    /** Original native request identity to acknowledge when answering. */
    requestId: string;
}
export declare const HostNativeChatMigrationInvitation: S.Codec<HostNativeChatMigrationInvitation>;
/** Continuation metadata for a bounded page of authenticated incoming plaintext. */
export interface HostNativeChatOpenPage {
    /** Opaque identifier of the authenticated opening operation. */
    openId: HexString;
    /** Cursor identifying this page. */
    cursor: number;
    /** Cursor to request next; absent when the authenticated batch is complete. */
    nextCursor?: number;
}
export declare const HostNativeChatOpenPage: S.Codec<HostNativeChatOpenPage>;
/** Authenticated incoming native plaintext, potentially containing incoming coin keys. */
export interface HostNativeChatOpened {
    /** Authenticated peer root identity, never the local wallet's own identity. */
    peerIdentity: HexString;
    /** Account that signed the accepted native statement. */
    senderAccountId: HexString;
    /** Authenticated native context of the incoming statement. */
    route: HostNativeChatRoute;
    /** Native invitation or tagged request/response plaintext; never outgoing payment memos. */
    plaintext: HexString;
}
export declare const HostNativeChatOpened: S.Codec<HostNativeChatOpened>;
/** A product-visible payment card; it contains no spendable memo material. */
export interface HostNativeChatPayment {
    /** Durable, product-scoped operation identifier. */
    operationId: HexString;
    /** Caller request id for outgoing payments; native request id for incoming ones. */
    requestId: string;
    /** Native message id used to place the payment in conversation history. */
    messageId: string;
    /** Native message timestamp in milliseconds. */
    timestamp: bigint;
    /** Counterparty identity authenticated by the Host. */
    peerIdentity: HexString;
    /** Incoming or outgoing relative to the current wallet. */
    direction: HostNativeChatPaymentDirection;
    /** Exact requested/received value in cents. */
    amountCents: bigint;
    /** Durable transport/clearing state. */
    state: HostNativeChatPaymentState;
}
export declare const HostNativeChatPayment: S.Codec<HostNativeChatPayment>;
/** Payment direction relative to the current wallet. */
export type HostNativeChatPaymentDirection = "Outgoing" | "Incoming";
export declare const HostNativeChatPaymentDirection: S.Codec<HostNativeChatPaymentDirection>;
/** Public, non-secret payment failure categories. */
export type HostNativeChatPaymentFailure = "Cancelled" | "InsufficientBalance" | "AlreadySpent" | "InvalidMemo" | "ChainRejected";
export declare const HostNativeChatPaymentFailure: S.Codec<HostNativeChatPaymentFailure>;
/** Durable payment state. Delivery and on-chain clearing are deliberately distinct. */
export type HostNativeChatPaymentState = 
/** Approved inputs are reserved; required split/unload work is in progress. */
{
    tag: "Preparing";
    value?: undefined;
}
/** The encrypted memo is durable and transport delivery is being retried. */
 | {
    tag: "Delivering";
    value?: undefined;
}
/** The peer acknowledged the memo; settlement has not yet been established. */
 | {
    tag: "Delivered";
    value?: undefined;
}
/** Received secrets are durably held while their claim is in progress. */
 | {
    tag: "Claiming";
    value?: undefined;
}
/** Some, but not all, of the payment has been observed clearing on chain. */
 | {
    tag: "PartiallyCleared";
    value: {
        clearedCents: bigint;
    };
}
/** The complete payment has been verified at chain finality. */
 | {
    tag: "Cleared";
    value?: undefined;
}
/** An ambiguous effect is retained for reconciliation; inputs remain reserved. */
 | {
    tag: "Recovering";
    value?: undefined;
}
/** A definitive failure; the Host has reconciled any possible prior effects. */
 | {
    tag: "Failed";
    value: {
        reason: HostNativeChatPaymentFailure;
    };
};
export declare const HostNativeChatPaymentState: S.Codec<HostNativeChatPaymentState>;
/** Public conversation state; products cannot write this roster back to the Host. */
export interface HostNativeChatPeer {
    /** Recipient wallet identity. */
    identityAccountId: HexString;
    /** Username resolved by the Host, if currently available. */
    username?: string;
    /** Devices admitted by authenticated native invitation/control messages. */
    devices: Array<HostNativeChatPeerDevice>;
    /** Native session topics for subscriptions, not request/response channel hashes. */
    incomingChannels: Array<HexString>;
    /** Whether establishment and legacy-device revocation have been acknowledged. */
    readyForPayments: boolean;
}
export declare const HostNativeChatPeer: S.Codec<HostNativeChatPeer>;
/** Public metadata for one authenticated remote device. */
export interface HostNativeChatPeerDevice {
    /** Remote device's statement signer. */
    accountId: HexString;
    /** Remote device's authenticated public X25519 key. */
    chatPublicKey: HexString;
}
export declare const HostNativeChatPeerDevice: S.Codec<HostNativeChatPeerDevice>;
/** Signed ciphertext with the native identity required for durable product delivery. */
export interface HostNativeChatPrepared {
    /** Exact signed ciphertext to submit again when retrying delivery. */
    statement: SignedStatement;
    /** Authenticated recipient root identity. */
    peerIdentity: HexString;
    /** Native request identity used to correlate delivery acknowledgments. */
    requestId: string;
    /** Whether delivery remains pending until a native peer acknowledgment arrives. */
    requiresAck: boolean;
    /** Original product intent id for correlating migrated pending UI, when retained. */
    clientRequestId?: string;
}
export declare const HostNativeChatPrepared: S.Codec<HostNativeChatPrepared>;
/** Authenticated rich content after private file capabilities have been removed. */
export interface HostNativeChatRichMessage {
    /** Authenticated conversation identity. */
    peerIdentity: HexString;
    /** Whether the remote peer authored this content. */
    incoming: boolean;
    /** Native request id used for delivery acknowledgment. */
    requestId: string;
    /** Native id of this message or edit event. */
    messageId: string;
    /** Native timestamp in milliseconds. */
    timestamp: bigint;
    /** New message, reply or edit; authorship checks still apply to edits. */
    kind: HostNativeChatRichMessageKind;
    /** Ordinary optional text. */
    text?: string;
    /** Opaque file handles and safe metadata, never native file references. */
    attachments: Array<HostNativeChatAttachment>;
}
export declare const HostNativeChatRichMessage: S.Codec<HostNativeChatRichMessage>;
/** Native rich-content timeline operation. */
export type HostNativeChatRichMessageKind = 
/** A new ordinary rich message. */
{
    tag: "Message";
    value?: undefined;
}
/** A new rich message replying to an earlier message. */
 | {
    tag: "Reply";
    value: {
        messageId: string;
    };
}
/** A replacement of the same author's earlier rich content. */
 | {
    tag: "Edited";
    value: {
        messageId: string;
    };
};
export declare const HostNativeChatRichMessageKind: S.Codec<HostNativeChatRichMessageKind>;
/** The authenticated native encryption and statement-routing context. */
export type HostNativeChatRoute = "Invitation" | "Identity" | "Device";
export declare const HostNativeChatRoute: S.Codec<HostNativeChatRoute>;
/** Continuation metadata for a bounded page of a stable public state snapshot. */
export interface HostNativeChatStatePage {
    /** Opaque identifier of the Host-retained public state snapshot. */
    stateId: HexString;
    /** Cursor identifying this page. */
    cursor: number;
    /** Cursor to request next; absent when the snapshot is complete. */
    nextCursor?: number;
}
export declare const HostNativeChatStatePage: S.Codec<HostNativeChatStatePage>;
/** Versioned envelope for [`HostNavigateToError`]. */
export type VersionedHostNavigateToError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNavigateToError;
};
export declare const VersionedHostNavigateToError: S.Codec<VersionedHostNavigateToError>;
/** Versioned envelope for [`HostNavigateToRequest`]. */
export type VersionedHostNavigateToRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNavigateToRequest;
};
export declare const VersionedHostNavigateToRequest: S.Codec<VersionedHostNavigateToRequest>;
/** Versioned envelope for [`HostNavigateToResponse`]. */
export type VersionedHostNavigateToResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostNavigateToResponse: S.Codec<VersionedHostNavigateToResponse>;
/** Versioned envelope for [`HostNftPurseCreateChequeError`]. */
export type VersionedHostNftPurseCreateChequeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseCreateChequeError;
};
export declare const VersionedHostNftPurseCreateChequeError: S.Codec<VersionedHostNftPurseCreateChequeError>;
/** Versioned envelope for [`HostNftPurseCreateChequeRequest`]. */
export type VersionedHostNftPurseCreateChequeRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseCreateChequeRequest;
};
export declare const VersionedHostNftPurseCreateChequeRequest: S.Codec<VersionedHostNftPurseCreateChequeRequest>;
/** Versioned envelope for [`HostNftPurseCreateChequeResponse`]. */
export type VersionedHostNftPurseCreateChequeResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseCreateChequeResponse;
};
export declare const VersionedHostNftPurseCreateChequeResponse: S.Codec<VersionedHostNftPurseCreateChequeResponse>;
/** Versioned envelope for [`HostNftPurseCreateItemsError`]. */
export type VersionedHostNftPurseCreateItemsError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseCreateItemsError;
};
export declare const VersionedHostNftPurseCreateItemsError: S.Codec<VersionedHostNftPurseCreateItemsError>;
/** Versioned envelope for [`HostNftPurseCreateItemsRequest`]. */
export type VersionedHostNftPurseCreateItemsRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseCreateItemsRequest;
};
export declare const VersionedHostNftPurseCreateItemsRequest: S.Codec<VersionedHostNftPurseCreateItemsRequest>;
/** Versioned envelope for [`HostNftPurseCreateItemsResponse`]. */
export type VersionedHostNftPurseCreateItemsResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseCreateItemsResponse;
};
export declare const VersionedHostNftPurseCreateItemsResponse: S.Codec<VersionedHostNftPurseCreateItemsResponse>;
/** Versioned envelope for [`HostNftPurseCreatePurseError`]. */
export type VersionedHostNftPurseCreatePurseError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostNftPurseCreatePurseError: S.Codec<VersionedHostNftPurseCreatePurseError>;
/** Versioned envelope for [`HostNftPurseCreatePurseRequest`]. */
export type VersionedHostNftPurseCreatePurseRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseCreatePurseRequest;
};
export declare const VersionedHostNftPurseCreatePurseRequest: S.Codec<VersionedHostNftPurseCreatePurseRequest>;
/** Versioned envelope for [`HostNftPurseCreatePurseResponse`]. */
export type VersionedHostNftPurseCreatePurseResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseCreatePurseResponse;
};
export declare const VersionedHostNftPurseCreatePurseResponse: S.Codec<VersionedHostNftPurseCreatePurseResponse>;
/** Versioned envelope for [`HostNftPurseCreateReceiveKeyError`]. */
export type VersionedHostNftPurseCreateReceiveKeyError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseCreateReceiveKeyError;
};
export declare const VersionedHostNftPurseCreateReceiveKeyError: S.Codec<VersionedHostNftPurseCreateReceiveKeyError>;
/** Versioned envelope for [`HostNftPurseCreateReceiveKeyRequest`]. */
export type VersionedHostNftPurseCreateReceiveKeyRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseCreateReceiveKeyRequest;
};
export declare const VersionedHostNftPurseCreateReceiveKeyRequest: S.Codec<VersionedHostNftPurseCreateReceiveKeyRequest>;
/** Versioned envelope for [`HostNftPurseCreateReceiveKeyResponse`]. */
export type VersionedHostNftPurseCreateReceiveKeyResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseCreateReceiveKeyResponse;
};
export declare const VersionedHostNftPurseCreateReceiveKeyResponse: S.Codec<VersionedHostNftPurseCreateReceiveKeyResponse>;
/** Versioned envelope for [`HostNftPurseDepositError`]. */
export type VersionedHostNftPurseDepositError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseDepositError;
};
export declare const VersionedHostNftPurseDepositError: S.Codec<VersionedHostNftPurseDepositError>;
/** Versioned envelope for [`HostNftPurseDepositRequest`]. */
export type VersionedHostNftPurseDepositRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseDepositRequest;
};
export declare const VersionedHostNftPurseDepositRequest: S.Codec<VersionedHostNftPurseDepositRequest>;
/** Versioned envelope for [`HostNftPurseDepositResponse`]. */
export type VersionedHostNftPurseDepositResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostNftPurseDepositResponse: S.Codec<VersionedHostNftPurseDepositResponse>;
/** Versioned envelope for [`HostNftPurseListChequesError`]. */
export type VersionedHostNftPurseListChequesError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseListChequesError;
};
export declare const VersionedHostNftPurseListChequesError: S.Codec<VersionedHostNftPurseListChequesError>;
/** Versioned envelope for [`HostNftPurseListChequesRequest`]. */
export type VersionedHostNftPurseListChequesRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseListChequesRequest;
};
export declare const VersionedHostNftPurseListChequesRequest: S.Codec<VersionedHostNftPurseListChequesRequest>;
/** Versioned envelope for [`HostNftPurseListChequesResponse`]. */
export type VersionedHostNftPurseListChequesResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseListChequesResponse;
};
export declare const VersionedHostNftPurseListChequesResponse: S.Codec<VersionedHostNftPurseListChequesResponse>;
/** Versioned envelope for [`HostNftPurseListPursesError`]. */
export type VersionedHostNftPurseListPursesError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseListPursesError;
};
export declare const VersionedHostNftPurseListPursesError: S.Codec<VersionedHostNftPurseListPursesError>;
/** Versioned envelope for [`HostNftPurseListPursesRequest`]. */
export type VersionedHostNftPurseListPursesRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseListPursesRequest;
};
export declare const VersionedHostNftPurseListPursesRequest: S.Codec<VersionedHostNftPurseListPursesRequest>;
/** Versioned envelope for [`HostNftPurseListPursesResponse`]. */
export type VersionedHostNftPurseListPursesResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseListPursesResponse;
};
export declare const VersionedHostNftPurseListPursesResponse: S.Codec<VersionedHostNftPurseListPursesResponse>;
/** Versioned envelope for [`HostNftPurseListenOneTimePaymentError`]. */
export type VersionedHostNftPurseListenOneTimePaymentError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseListenOneTimePaymentError;
};
export declare const VersionedHostNftPurseListenOneTimePaymentError: S.Codec<VersionedHostNftPurseListenOneTimePaymentError>;
/** Versioned envelope for [`HostNftPurseListenOneTimePaymentItem`]. */
export type VersionedHostNftPurseListenOneTimePaymentItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseListenOneTimePaymentItem;
};
export declare const VersionedHostNftPurseListenOneTimePaymentItem: S.Codec<VersionedHostNftPurseListenOneTimePaymentItem>;
/** Versioned envelope for [`HostNftPurseListenOneTimePaymentRequest`]. */
export type VersionedHostNftPurseListenOneTimePaymentRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseListenOneTimePaymentRequest;
};
export declare const VersionedHostNftPurseListenOneTimePaymentRequest: S.Codec<VersionedHostNftPurseListenOneTimePaymentRequest>;
/** Versioned envelope for [`HostNftPurseListenPaymentInboxError`]. */
export type VersionedHostNftPurseListenPaymentInboxError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseListenPaymentInboxError;
};
export declare const VersionedHostNftPurseListenPaymentInboxError: S.Codec<VersionedHostNftPurseListenPaymentInboxError>;
/** Versioned envelope for [`HostNftPurseListenPaymentInboxItem`]. */
export type VersionedHostNftPurseListenPaymentInboxItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseListenPaymentInboxItem;
};
export declare const VersionedHostNftPurseListenPaymentInboxItem: S.Codec<VersionedHostNftPurseListenPaymentInboxItem>;
/** Versioned envelope for [`HostNftPurseListenPaymentInboxRequest`]. */
export type VersionedHostNftPurseListenPaymentInboxRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseListenPaymentInboxRequest;
};
export declare const VersionedHostNftPurseListenPaymentInboxRequest: S.Codec<VersionedHostNftPurseListenPaymentInboxRequest>;
/** Versioned envelope for [`HostNftPurseObserveOperationStatusError`]. */
export type VersionedHostNftPurseObserveOperationStatusError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseObserveOperationStatusError;
};
export declare const VersionedHostNftPurseObserveOperationStatusError: S.Codec<VersionedHostNftPurseObserveOperationStatusError>;
/** Versioned envelope for [`HostNftPurseObserveOperationStatusItem`]. */
export type VersionedHostNftPurseObserveOperationStatusItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseStatus;
};
export declare const VersionedHostNftPurseObserveOperationStatusItem: S.Codec<VersionedHostNftPurseObserveOperationStatusItem>;
/** Versioned envelope for [`HostNftPurseObserveOperationStatusRequest`]. */
export type VersionedHostNftPurseObserveOperationStatusRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseObserveOperationStatusRequest;
};
export declare const VersionedHostNftPurseObserveOperationStatusRequest: S.Codec<VersionedHostNftPurseObserveOperationStatusRequest>;
/** Versioned envelope for [`HostNftPurseQueryPurseError`]. */
export type VersionedHostNftPurseQueryPurseError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseQueryPurseError;
};
export declare const VersionedHostNftPurseQueryPurseError: S.Codec<VersionedHostNftPurseQueryPurseError>;
/** Versioned envelope for [`HostNftPurseQueryPurseRequest`]. */
export type VersionedHostNftPurseQueryPurseRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseQueryPurseRequest;
};
export declare const VersionedHostNftPurseQueryPurseRequest: S.Codec<VersionedHostNftPurseQueryPurseRequest>;
/** Versioned envelope for [`HostNftPurseQueryPurseResponse`]. */
export type VersionedHostNftPurseQueryPurseResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseQueryPurseResponse;
};
export declare const VersionedHostNftPurseQueryPurseResponse: S.Codec<VersionedHostNftPurseQueryPurseResponse>;
/** Versioned envelope for [`HostNftPurseRebalancePurseError`]. */
export type VersionedHostNftPurseRebalancePurseError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseRebalancePurseError;
};
export declare const VersionedHostNftPurseRebalancePurseError: S.Codec<VersionedHostNftPurseRebalancePurseError>;
/** Versioned envelope for [`HostNftPurseRebalancePurseRequest`]. */
export type VersionedHostNftPurseRebalancePurseRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseRebalancePurseRequest;
};
export declare const VersionedHostNftPurseRebalancePurseRequest: S.Codec<VersionedHostNftPurseRebalancePurseRequest>;
/** Versioned envelope for [`HostNftPurseRebalancePurseResponse`]. */
export type VersionedHostNftPurseRebalancePurseResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostNftPurseRebalancePurseResponse: S.Codec<VersionedHostNftPurseRebalancePurseResponse>;
/** Versioned envelope for [`HostNftPurseRefundError`]. */
export type VersionedHostNftPurseRefundError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseRefundError;
};
export declare const VersionedHostNftPurseRefundError: S.Codec<VersionedHostNftPurseRefundError>;
/** Versioned envelope for [`HostNftPurseRefundRequest`]. */
export type VersionedHostNftPurseRefundRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseRefundRequest;
};
export declare const VersionedHostNftPurseRefundRequest: S.Codec<VersionedHostNftPurseRefundRequest>;
/** Versioned envelope for [`HostNftPurseRefundResponse`]. */
export type VersionedHostNftPurseRefundResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseRefundResponse;
};
export declare const VersionedHostNftPurseRefundResponse: S.Codec<VersionedHostNftPurseRefundResponse>;
/** Versioned envelope for [`HostNftPurseRevokeChequeError`]. */
export type VersionedHostNftPurseRevokeChequeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseRevokeChequeError;
};
export declare const VersionedHostNftPurseRevokeChequeError: S.Codec<VersionedHostNftPurseRevokeChequeError>;
/** Versioned envelope for [`HostNftPurseRevokeChequeRequest`]. */
export type VersionedHostNftPurseRevokeChequeRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseRevokeChequeRequest;
};
export declare const VersionedHostNftPurseRevokeChequeRequest: S.Codec<VersionedHostNftPurseRevokeChequeRequest>;
/** Versioned envelope for [`HostNftPurseRevokeChequeResponse`]. */
export type VersionedHostNftPurseRevokeChequeResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostNftPurseRevokeChequeResponse: S.Codec<VersionedHostNftPurseRevokeChequeResponse>;
/** Versioned envelope for [`HostNftPurseStaticReceiveKeyError`]. */
export type VersionedHostNftPurseStaticReceiveKeyError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseStaticReceiveKeyError;
};
export declare const VersionedHostNftPurseStaticReceiveKeyError: S.Codec<VersionedHostNftPurseStaticReceiveKeyError>;
/** Versioned envelope for [`HostNftPurseStaticReceiveKeyRequest`]. */
export type VersionedHostNftPurseStaticReceiveKeyRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseStaticReceiveKeyRequest;
};
export declare const VersionedHostNftPurseStaticReceiveKeyRequest: S.Codec<VersionedHostNftPurseStaticReceiveKeyRequest>;
/** Versioned envelope for [`HostNftPurseStaticReceiveKeyResponse`]. */
export type VersionedHostNftPurseStaticReceiveKeyResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseStaticReceiveKeyResponse;
};
export declare const VersionedHostNftPurseStaticReceiveKeyResponse: S.Codec<VersionedHostNftPurseStaticReceiveKeyResponse>;
/** Versioned envelope for [`HostNftPurseTransferItemError`]. */
export type VersionedHostNftPurseTransferItemError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NftPurseTransferItemError;
};
export declare const VersionedHostNftPurseTransferItemError: S.Codec<VersionedHostNftPurseTransferItemError>;
/** Versioned envelope for [`HostNftPurseTransferItemRequest`]. */
export type VersionedHostNftPurseTransferItemRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNftPurseTransferItemRequest;
};
export declare const VersionedHostNftPurseTransferItemRequest: S.Codec<VersionedHostNftPurseTransferItemRequest>;
/** Versioned envelope for [`HostNftPurseTransferItemResponse`]. */
export type VersionedHostNftPurseTransferItemResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostNftPurseTransferItemResponse: S.Codec<VersionedHostNftPurseTransferItemResponse>;
/** Versioned envelope for [`HostNotificationAcknowledgeReceiverEventRequest`]. */
export type VersionedHostNotificationAcknowledgeReceiverEventRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNotificationAcknowledgeReceiverEventRequest;
};
export declare const VersionedHostNotificationAcknowledgeReceiverEventRequest: S.Codec<VersionedHostNotificationAcknowledgeReceiverEventRequest>;
/** Versioned envelope for [`HostNotificationAcknowledgeReceiverEventResponse`]. */
export type VersionedHostNotificationAcknowledgeReceiverEventResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostNotificationAcknowledgeReceiverEventResponse: S.Codec<VersionedHostNotificationAcknowledgeReceiverEventResponse>;
/** Versioned envelope for [`HostNotificationDisableReceiverRequest`]. */
export type VersionedHostNotificationDisableReceiverRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNotificationDisableReceiverRequest;
};
export declare const VersionedHostNotificationDisableReceiverRequest: S.Codec<VersionedHostNotificationDisableReceiverRequest>;
/** Versioned envelope for [`HostNotificationDisableReceiverResponse`]. */
export type VersionedHostNotificationDisableReceiverResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNotificationReceiverStatus;
};
export declare const VersionedHostNotificationDisableReceiverResponse: S.Codec<VersionedHostNotificationDisableReceiverResponse>;
/** Actual display outcome after recording a receipt, distinct from enrollment ACKs. */
export interface HostNotificationReceiptResult {
    /** An OS display was positively confirmed by the host or product. */
    displayed: boolean;
    /**
     * A display is reserved but unconfirmed; do not start a competing fallback.
     * Explicit failure cancels the reservation; unknown outcomes remain pending until expiry.
     */
    displayPending: boolean;
}
export declare const HostNotificationReceiptResult: S.Codec<HostNotificationReceiptResult>;
/** Versioned envelope for [`HostNotificationReceiverEventsRequest`]. */
export type VersionedHostNotificationReceiverEventsRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNotificationReceiverEventsRequest;
};
export declare const VersionedHostNotificationReceiverEventsRequest: S.Codec<VersionedHostNotificationReceiverEventsRequest>;
/** Versioned envelope for [`HostNotificationReceiverEventsResponse`]. */
export type VersionedHostNotificationReceiverEventsResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: Array<ReceivingEvent>;
};
export declare const VersionedHostNotificationReceiverEventsResponse: S.Codec<VersionedHostNotificationReceiverEventsResponse>;
/** Receiving support, consent and durable synchronization state. */
export interface HostNotificationReceiverStatus {
    /** Whether this host supplies trusted receiving authority. */
    supported: boolean;
    /** Current OS permission for visible notifications. */
    osPermission: boolean;
    /** Whether current authority and watches have receiving consent. */
    consent: boolean;
    /** Whether receiving is locally enabled. */
    enabled: boolean;
    /** Compare-and-swap token for the durable registration. */
    revision: bigint;
    /** Whether the transport still needs to synchronize this revision. */
    syncPending: boolean;
    /** Whether the selected platform transport is ready. */
    transportReady: boolean;
}
export declare const HostNotificationReceiverStatus: S.Codec<HostNotificationReceiverStatus>;
/** Versioned envelope for [`HostNotificationReceiverStatusRequest`]. */
export type VersionedHostNotificationReceiverStatusRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostNotificationReceiverStatusRequest: S.Codec<VersionedHostNotificationReceiverStatusRequest>;
/** Versioned envelope for [`HostNotificationReceiverStatusResponse`]. */
export type VersionedHostNotificationReceiverStatusResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNotificationReceiverStatus;
};
export declare const VersionedHostNotificationReceiverStatusResponse: S.Codec<VersionedHostNotificationReceiverStatusResponse>;
/** Versioned envelope for [`HostNotificationReceivingError`]. */
export type VersionedHostNotificationReceivingError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNotificationReceivingError;
};
export declare const VersionedHostNotificationReceivingError: S.Codec<VersionedHostNotificationReceivingError>;
/** Versioned envelope for [`HostNotificationRecordReceiptRequest`]. */
export type VersionedHostNotificationRecordReceiptRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNotificationRecordReceiptRequest;
};
export declare const VersionedHostNotificationRecordReceiptRequest: S.Codec<VersionedHostNotificationRecordReceiptRequest>;
/** Versioned envelope for [`HostNotificationRecordReceiptResponse`]. */
export type VersionedHostNotificationRecordReceiptResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNotificationReceiptResult;
};
export declare const VersionedHostNotificationRecordReceiptResponse: S.Codec<VersionedHostNotificationRecordReceiptResponse>;
/** Versioned envelope for [`HostNotificationReplaceReceiverRequest`]. */
export type VersionedHostNotificationReplaceReceiverRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNotificationReplaceReceiverRequest;
};
export declare const VersionedHostNotificationReplaceReceiverRequest: S.Codec<VersionedHostNotificationReplaceReceiverRequest>;
/** Versioned envelope for [`HostNotificationReplaceReceiverResponse`]. */
export type VersionedHostNotificationReplaceReceiverResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostNotificationReceiverStatus;
};
export declare const VersionedHostNotificationReplaceReceiverResponse: S.Codec<VersionedHostNotificationReplaceReceiverResponse>;
/** Versioned envelope for [`HostPaymentBalanceSubscribeError`]. */
export type VersionedHostPaymentBalanceSubscribeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPaymentBalanceSubscribeError;
};
export declare const VersionedHostPaymentBalanceSubscribeError: S.Codec<VersionedHostPaymentBalanceSubscribeError>;
/** Versioned envelope for [`HostPaymentBalanceSubscribeItem`]. */
export type VersionedHostPaymentBalanceSubscribeItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPaymentBalanceSubscribeItem;
};
export declare const VersionedHostPaymentBalanceSubscribeItem: S.Codec<VersionedHostPaymentBalanceSubscribeItem>;
/** Versioned envelope for [`HostPaymentBalanceSubscribeRequest`]. */
export type VersionedHostPaymentBalanceSubscribeRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPaymentBalanceSubscribeRequest;
};
export declare const VersionedHostPaymentBalanceSubscribeRequest: S.Codec<VersionedHostPaymentBalanceSubscribeRequest>;
/** Versioned envelope for [`HostPaymentError`]. */
export type VersionedHostPaymentError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostPaymentError;
};
export declare const VersionedHostPaymentError: S.Codec<VersionedHostPaymentError>;
/** Versioned envelope for [`HostPaymentRequest`]. */
export type VersionedHostPaymentRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostPaymentRequest;
};
export declare const VersionedHostPaymentRequest: S.Codec<VersionedHostPaymentRequest>;
/** Versioned envelope for [`HostPaymentResponse`]. */
export type VersionedHostPaymentResponse = 
/** Version 2 (no payload). */
{
    tag: "V2";
    value?: undefined;
};
export declare const VersionedHostPaymentResponse: S.Codec<VersionedHostPaymentResponse>;
/** Versioned envelope for [`HostPaymentStatusSubscribeError`]. */
export type VersionedHostPaymentStatusSubscribeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPaymentStatusSubscribeError;
};
export declare const VersionedHostPaymentStatusSubscribeError: S.Codec<VersionedHostPaymentStatusSubscribeError>;
/** Versioned envelope for [`HostPaymentStatusSubscribeItem`]. */
export type VersionedHostPaymentStatusSubscribeItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPaymentStatusSubscribeItem;
};
export declare const VersionedHostPaymentStatusSubscribeItem: S.Codec<VersionedHostPaymentStatusSubscribeItem>;
/** Versioned envelope for [`HostPaymentStatusSubscribeRequest`]. */
export type VersionedHostPaymentStatusSubscribeRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPaymentStatusSubscribeRequest;
};
export declare const VersionedHostPaymentStatusSubscribeRequest: S.Codec<VersionedHostPaymentStatusSubscribeRequest>;
/** Versioned envelope for [`HostPaymentTopUpError`]. */
export type VersionedHostPaymentTopUpError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostPaymentTopUpError;
};
export declare const VersionedHostPaymentTopUpError: S.Codec<VersionedHostPaymentTopUpError>;
/** Versioned envelope for [`HostPaymentTopUpRequest`]. */
export type VersionedHostPaymentTopUpRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostPaymentTopUpRequest;
};
export declare const VersionedHostPaymentTopUpRequest: S.Codec<VersionedHostPaymentTopUpRequest>;
/** Versioned envelope for [`HostPaymentTopUpResponse`]. */
export type VersionedHostPaymentTopUpResponse = 
/** Version 2 (no payload). */
{
    tag: "V2";
    value?: undefined;
};
export declare const VersionedHostPaymentTopUpResponse: S.Codec<VersionedHostPaymentTopUpResponse>;
/** Versioned envelope for [`HostPaymentTopUpStatusSubscribeError`]. */
export type VersionedHostPaymentTopUpStatusSubscribeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPaymentTopUpStatusSubscribeError;
};
export declare const VersionedHostPaymentTopUpStatusSubscribeError: S.Codec<VersionedHostPaymentTopUpStatusSubscribeError>;
/** Versioned envelope for [`HostPaymentTopUpStatusSubscribeItem`]. */
export type VersionedHostPaymentTopUpStatusSubscribeItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPaymentTopUpStatusSubscribeItem;
};
export declare const VersionedHostPaymentTopUpStatusSubscribeItem: S.Codec<VersionedHostPaymentTopUpStatusSubscribeItem>;
/** Versioned envelope for [`HostPaymentTopUpStatusSubscribeRequest`]. */
export type VersionedHostPaymentTopUpStatusSubscribeRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPaymentTopUpStatusSubscribeRequest;
};
export declare const VersionedHostPaymentTopUpStatusSubscribeRequest: S.Codec<VersionedHostPaymentTopUpStatusSubscribeRequest>;
/** Platform category a host runs on. */
export type HostPlatform = "Web" | "Android" | "Ios" | "Desktop" | "Cli" | "Unknown";
export declare const HostPlatform: S.Codec<HostPlatform>;
/** Versioned envelope for [`HostPocketListSubscribeError`]. */
export type VersionedHostPocketListSubscribeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostPocketListSubscribeError: S.Codec<VersionedHostPocketListSubscribeError>;
/** Versioned envelope for [`HostPocketListSubscribeItem`]. */
export type VersionedHostPocketListSubscribeItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPocketListSubscribeItem;
};
export declare const VersionedHostPocketListSubscribeItem: S.Codec<VersionedHostPocketListSubscribeItem>;
/** Versioned envelope for [`HostPocketListSubscribeRequest`]. */
export type VersionedHostPocketListSubscribeRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostPocketListSubscribeRequest: S.Codec<VersionedHostPocketListSubscribeRequest>;
/** Versioned envelope for [`HostPocketRemoveCardError`]. */
export type VersionedHostPocketRemoveCardError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPocketRemoveCardError;
};
export declare const VersionedHostPocketRemoveCardError: S.Codec<VersionedHostPocketRemoveCardError>;
/** Versioned envelope for [`HostPocketRemoveCardRequest`]. */
export type VersionedHostPocketRemoveCardRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPocketRemoveCardRequest;
};
export declare const VersionedHostPocketRemoveCardRequest: S.Codec<VersionedHostPocketRemoveCardRequest>;
/** Versioned envelope for [`HostPocketRemoveCardResponse`]. */
export type VersionedHostPocketRemoveCardResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostPocketRemoveCardResponse: S.Codec<VersionedHostPocketRemoveCardResponse>;
/** Versioned envelope for [`HostProductDeviceChatError`]. */
export type VersionedHostProductDeviceChatError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostProductDeviceChatError;
};
export declare const VersionedHostProductDeviceChatError: S.Codec<VersionedHostProductDeviceChatError>;
/** Versioned envelope for [`HostProductDeviceChatRequest`]. */
export type VersionedHostProductDeviceChatRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostProductDeviceChatRequest;
};
export declare const VersionedHostProductDeviceChatRequest: S.Codec<VersionedHostProductDeviceChatRequest>;
/** Versioned envelope for [`HostProductDeviceChatResponse`]. */
export type VersionedHostProductDeviceChatResponse = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostProductDeviceChatResponse;
};
export declare const VersionedHostProductDeviceChatResponse: S.Codec<VersionedHostProductDeviceChatResponse>;
/** Versioned envelope for [`HostProfileDiscloseError`]. */
export type VersionedHostProfileDiscloseError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostProfileDiscloseError;
};
export declare const VersionedHostProfileDiscloseError: S.Codec<VersionedHostProfileDiscloseError>;
/** Versioned envelope for [`HostProfileDiscloseRequest`]. */
export type VersionedHostProfileDiscloseRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostProfileDiscloseRequest;
};
export declare const VersionedHostProfileDiscloseRequest: S.Codec<VersionedHostProfileDiscloseRequest>;
/** Versioned envelope for [`HostProfileDiscloseResponse`]. */
export type VersionedHostProfileDiscloseResponse = 
/** Version 2 (no payload). */
{
    tag: "V2";
    value?: undefined;
};
export declare const VersionedHostProfileDiscloseResponse: S.Codec<VersionedHostProfileDiscloseResponse>;
/** Versioned envelope for [`HostProfileOwnStatusError`]. */
export type VersionedHostProfileOwnStatusError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostProfileOwnStatusError;
};
export declare const VersionedHostProfileOwnStatusError: S.Codec<VersionedHostProfileOwnStatusError>;
/** Versioned envelope for [`HostProfileOwnStatusRequest`]. */
export type VersionedHostProfileOwnStatusRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostProfileOwnStatusRequest: S.Codec<VersionedHostProfileOwnStatusRequest>;
/** Versioned envelope for [`HostProfileOwnStatusResponse`]. */
export type VersionedHostProfileOwnStatusResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostProfileOwnStatusResponse;
};
export declare const VersionedHostProfileOwnStatusResponse: S.Codec<VersionedHostProfileOwnStatusResponse>;
/** Versioned envelope for [`HostProfilePlaceContactAvatarsError`]. */
export type VersionedHostProfilePlaceContactAvatarsError = 
/** Version 3 payload. */
{
    tag: "V3";
    value: HostProfilePlaceContactAvatarsError;
};
export declare const VersionedHostProfilePlaceContactAvatarsError: S.Codec<VersionedHostProfilePlaceContactAvatarsError>;
/** Versioned envelope for [`HostProfilePlaceContactAvatarsRequest`]. */
export type VersionedHostProfilePlaceContactAvatarsRequest = 
/** Version 3 payload. */
{
    tag: "V3";
    value: HostProfilePlaceContactAvatarsRequest;
};
export declare const VersionedHostProfilePlaceContactAvatarsRequest: S.Codec<VersionedHostProfilePlaceContactAvatarsRequest>;
/** Versioned envelope for [`HostProfilePlaceContactAvatarsResponse`]. */
export type VersionedHostProfilePlaceContactAvatarsResponse = 
/** Version 3 (no payload). */
{
    tag: "V3";
    value?: undefined;
};
export declare const VersionedHostProfilePlaceContactAvatarsResponse: S.Codec<VersionedHostProfilePlaceContactAvatarsResponse>;
/** Versioned envelope for [`HostProfilePresentContactError`]. */
export type VersionedHostProfilePresentContactError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostProfilePresentContactError;
};
export declare const VersionedHostProfilePresentContactError: S.Codec<VersionedHostProfilePresentContactError>;
/** Versioned envelope for [`HostProfilePresentContactRequest`]. */
export type VersionedHostProfilePresentContactRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostProfilePresentContactRequest;
};
export declare const VersionedHostProfilePresentContactRequest: S.Codec<VersionedHostProfilePresentContactRequest>;
/** Versioned envelope for [`HostProfilePresentContactResponse`]. */
export type VersionedHostProfilePresentContactResponse = 
/** Version 2 (no payload). */
{
    tag: "V2";
    value?: undefined;
};
export declare const VersionedHostProfilePresentContactResponse: S.Codec<VersionedHostProfilePresentContactResponse>;
/** Versioned envelope for [`HostProfilePresentError`]. */
export type VersionedHostProfilePresentError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostProfilePresentError;
};
export declare const VersionedHostProfilePresentError: S.Codec<VersionedHostProfilePresentError>;
/** Versioned envelope for [`HostProfilePresentOwnError`]. */
export type VersionedHostProfilePresentOwnError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostProfilePresentOwnError;
};
export declare const VersionedHostProfilePresentOwnError: S.Codec<VersionedHostProfilePresentOwnError>;
/** Versioned envelope for [`HostProfilePresentOwnRequest`]. */
export type VersionedHostProfilePresentOwnRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostProfilePresentOwnRequest: S.Codec<VersionedHostProfilePresentOwnRequest>;
/** Versioned envelope for [`HostProfilePresentOwnResponse`]. */
export type VersionedHostProfilePresentOwnResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostProfilePresentOwnResponse: S.Codec<VersionedHostProfilePresentOwnResponse>;
/** Versioned envelope for [`HostProfilePresentRequest`]. */
export type VersionedHostProfilePresentRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostProfilePresentRequest;
};
export declare const VersionedHostProfilePresentRequest: S.Codec<VersionedHostProfilePresentRequest>;
/** Versioned envelope for [`HostProfilePresentResponse`]. */
export type VersionedHostProfilePresentResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostProfilePresentResponse: S.Codec<VersionedHostProfilePresentResponse>;
/** Versioned envelope for [`HostProfileRetractError`]. */
export type VersionedHostProfileRetractError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostProfileRetractError;
};
export declare const VersionedHostProfileRetractError: S.Codec<VersionedHostProfileRetractError>;
/** Versioned envelope for [`HostProfileRetractRequest`]. */
export type VersionedHostProfileRetractRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostProfileRetractRequest: S.Codec<VersionedHostProfileRetractRequest>;
/** Versioned envelope for [`HostProfileRetractResponse`]. */
export type VersionedHostProfileRetractResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostProfileRetractResponse: S.Codec<VersionedHostProfileRetractResponse>;
/** Versioned envelope for [`HostPushNotificationCancelError`]. */
export type VersionedHostPushNotificationCancelError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostPushNotificationCancelError: S.Codec<VersionedHostPushNotificationCancelError>;
/** Versioned envelope for [`HostPushNotificationCancelRequest`]. */
export type VersionedHostPushNotificationCancelRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPushNotificationCancelRequest;
};
export declare const VersionedHostPushNotificationCancelRequest: S.Codec<VersionedHostPushNotificationCancelRequest>;
/** Versioned envelope for [`HostPushNotificationCancelResponse`]. */
export type VersionedHostPushNotificationCancelResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostPushNotificationCancelResponse: S.Codec<VersionedHostPushNotificationCancelResponse>;
/** Versioned envelope for [`HostPushNotificationError`]. */
export type VersionedHostPushNotificationError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPushNotificationError;
}
/** Version 2 payload. */
 | {
    tag: "V2";
    value: HostPushNotificationError;
};
export declare const VersionedHostPushNotificationError: S.Codec<VersionedHostPushNotificationError>;
/** Versioned envelope for [`HostPushNotificationRequest`]. */
export type VersionedHostPushNotificationRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: V01HostPushNotificationRequest;
}
/** Version 2 payload. */
 | {
    tag: "V2";
    value: HostPushNotificationRequest;
};
export declare const VersionedHostPushNotificationRequest: S.Codec<VersionedHostPushNotificationRequest>;
/** Versioned envelope for [`HostPushNotificationResponse`]. */
export type VersionedHostPushNotificationResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostPushNotificationResponse;
}
/** Version 2 payload. */
 | {
    tag: "V2";
    value: HostPushNotificationResponse;
};
export declare const VersionedHostPushNotificationResponse: S.Codec<VersionedHostPushNotificationResponse>;
/** Versioned envelope for [`HostRemindNextGameError`]. */
export type VersionedHostRemindNextGameError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostRemindNextGameError;
};
export declare const VersionedHostRemindNextGameError: S.Codec<VersionedHostRemindNextGameError>;
/** Versioned envelope for [`HostRemindNextGameRequest`]. */
export type VersionedHostRemindNextGameRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostRemindNextGameRequest;
};
export declare const VersionedHostRemindNextGameRequest: S.Codec<VersionedHostRemindNextGameRequest>;
/** Versioned envelope for [`HostRemindNextGameResponse`]. */
export type VersionedHostRemindNextGameResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostRemindNextGameResponse: S.Codec<VersionedHostRemindNextGameResponse>;
/** Versioned envelope for [`HostRendererActionSubscribeError`]. */
export type VersionedHostRendererActionSubscribeError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: GenericError;
};
export declare const VersionedHostRendererActionSubscribeError: S.Codec<VersionedHostRendererActionSubscribeError>;
/** Versioned envelope for [`HostRendererActionSubscribeItem`]. */
export type VersionedHostRendererActionSubscribeItem = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostRendererActionSubscribeItem;
};
export declare const VersionedHostRendererActionSubscribeItem: S.Codec<VersionedHostRendererActionSubscribeItem>;
/** Versioned envelope for [`HostRendererActionSubscribeRequest`]. */
export type VersionedHostRendererActionSubscribeRequest = 
/** Version 2 (no payload). */
{
    tag: "V2";
    value?: undefined;
};
export declare const VersionedHostRendererActionSubscribeRequest: S.Codec<VersionedHostRendererActionSubscribeRequest>;
/** Versioned envelope for [`HostRendererFailureSubscribeError`]. */
export type VersionedHostRendererFailureSubscribeError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: GenericError;
};
export declare const VersionedHostRendererFailureSubscribeError: S.Codec<VersionedHostRendererFailureSubscribeError>;
/** Versioned envelope for [`HostRendererFailureSubscribeItem`]. */
export type VersionedHostRendererFailureSubscribeItem = 
/** Version 2 payload. */
{
    tag: "V2";
    value: HostRendererFailureSubscribeItem;
};
export declare const VersionedHostRendererFailureSubscribeItem: S.Codec<VersionedHostRendererFailureSubscribeItem>;
/** Versioned envelope for [`HostRendererFailureSubscribeRequest`]. */
export type VersionedHostRendererFailureSubscribeRequest = 
/** Version 2 (no payload). */
{
    tag: "V2";
    value?: undefined;
};
export declare const VersionedHostRendererFailureSubscribeRequest: S.Codec<VersionedHostRendererFailureSubscribeRequest>;
/** Versioned envelope for [`HostRequestLoginError`]. */
export type VersionedHostRequestLoginError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostRequestLoginError;
};
export declare const VersionedHostRequestLoginError: S.Codec<VersionedHostRequestLoginError>;
/** Versioned envelope for [`HostRequestLoginRequest`]. */
export type VersionedHostRequestLoginRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostRequestLoginRequest;
};
export declare const VersionedHostRequestLoginRequest: S.Codec<VersionedHostRequestLoginRequest>;
/** Versioned envelope for [`HostRequestLoginResponse`]. */
export type VersionedHostRequestLoginResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostRequestLoginResponse;
};
export declare const VersionedHostRequestLoginResponse: S.Codec<VersionedHostRequestLoginResponse>;
/** Versioned envelope for [`HostRequestResourceAllocationError`]. */
export type VersionedHostRequestResourceAllocationError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: ResourceAllocationError;
};
export declare const VersionedHostRequestResourceAllocationError: S.Codec<VersionedHostRequestResourceAllocationError>;
/** Versioned envelope for [`HostRequestResourceAllocationRequest`]. */
export type VersionedHostRequestResourceAllocationRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostRequestResourceAllocationRequest;
};
export declare const VersionedHostRequestResourceAllocationRequest: S.Codec<VersionedHostRequestResourceAllocationRequest>;
/** Versioned envelope for [`HostRequestResourceAllocationResponse`]. */
export type VersionedHostRequestResourceAllocationResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostRequestResourceAllocationResponse;
};
export declare const VersionedHostRequestResourceAllocationResponse: S.Codec<VersionedHostRequestResourceAllocationResponse>;
/** Versioned envelope for [`HostScannerScanError`]. */
export type VersionedHostScannerScanError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostScannerScanError;
};
export declare const VersionedHostScannerScanError: S.Codec<VersionedHostScannerScanError>;
/** Versioned envelope for [`HostScannerScanRequest`]. */
export type VersionedHostScannerScanRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostScannerScanRequest;
};
export declare const VersionedHostScannerScanRequest: S.Codec<VersionedHostScannerScanRequest>;
/** Versioned envelope for [`HostScannerScanResponse`]. */
export type VersionedHostScannerScanResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostScannerScanResponse;
};
export declare const VersionedHostScannerScanResponse: S.Codec<VersionedHostScannerScanResponse>;
/**
 * Full Substrate extrinsic signing payload with all fields needed for signature
 * generation.
 */
export interface HostSignPayloadData {
    /** Reference block hash. */
    blockHash: HexString;
    /** Reference block number. */
    blockNumber: HexString;
    /** Mortality era encoding. */
    era: HexString;
    /** Chain genesis hash. */
    genesisHash: HexString;
    /** SCALE-encoded call data. */
    method: HexString;
    /** Account nonce. */
    nonce: HexString;
    /** Runtime spec version. */
    specVersion: HexString;
    /** Transaction tip. */
    tip: HexString;
    /** Transaction format version. */
    transactionVersion: HexString;
    /** Extension identifiers. */
    signedExtensions: Array<string>;
    /** Extrinsic version. */
    version: number;
    /** For multi-asset tips. */
    assetId?: HexString;
    /** CheckMetadataHash extension. */
    metadataHash?: HexString;
    /** Metadata mode. */
    mode?: number;
    /** Request signed transaction back, encoded as one byte: absent, true, or false. */
    withSignedTransaction?: boolean;
}
export declare const HostSignPayloadData: S.Codec<HostSignPayloadData>;
/** Versioned envelope for [`HostSignPayloadError`]. */
export type VersionedHostSignPayloadError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostSignPayloadError;
};
export declare const VersionedHostSignPayloadError: S.Codec<VersionedHostSignPayloadError>;
/** Versioned envelope for [`HostSignPayloadRequest`]. */
export type VersionedHostSignPayloadRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostSignPayloadRequest;
};
export declare const VersionedHostSignPayloadRequest: S.Codec<VersionedHostSignPayloadRequest>;
/** Versioned envelope for [`HostSignPayloadResponse`]. */
export type VersionedHostSignPayloadResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostSignPayloadResponse;
};
export declare const VersionedHostSignPayloadResponse: S.Codec<VersionedHostSignPayloadResponse>;
/** Versioned envelope for [`HostSignPayloadWithLegacyAccountError`]. */
export type VersionedHostSignPayloadWithLegacyAccountError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostSignPayloadError;
};
export declare const VersionedHostSignPayloadWithLegacyAccountError: S.Codec<VersionedHostSignPayloadWithLegacyAccountError>;
/** Versioned envelope for [`HostSignPayloadWithLegacyAccountRequest`]. */
export type VersionedHostSignPayloadWithLegacyAccountRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostSignPayloadWithLegacyAccountRequest;
};
export declare const VersionedHostSignPayloadWithLegacyAccountRequest: S.Codec<VersionedHostSignPayloadWithLegacyAccountRequest>;
/** Versioned envelope for [`HostSignPayloadWithLegacyAccountResponse`]. */
export type VersionedHostSignPayloadWithLegacyAccountResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostSignPayloadResponse;
};
export declare const VersionedHostSignPayloadWithLegacyAccountResponse: S.Codec<VersionedHostSignPayloadWithLegacyAccountResponse>;
/** Versioned envelope for [`HostSignRawError`]. */
export type VersionedHostSignRawError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostSignPayloadError;
};
export declare const VersionedHostSignRawError: S.Codec<VersionedHostSignRawError>;
/** Versioned envelope for [`HostSignRawRequest`]. */
export type VersionedHostSignRawRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostSignRawRequest;
};
export declare const VersionedHostSignRawRequest: S.Codec<VersionedHostSignRawRequest>;
/** Versioned envelope for [`HostSignRawResponse`]. */
export type VersionedHostSignRawResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostSignPayloadResponse;
};
export declare const VersionedHostSignRawResponse: S.Codec<VersionedHostSignRawResponse>;
/** Versioned envelope for [`HostSignRawWithLegacyAccountError`]. */
export type VersionedHostSignRawWithLegacyAccountError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostSignPayloadError;
};
export declare const VersionedHostSignRawWithLegacyAccountError: S.Codec<VersionedHostSignRawWithLegacyAccountError>;
/** Versioned envelope for [`HostSignRawWithLegacyAccountRequest`]. */
export type VersionedHostSignRawWithLegacyAccountRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostSignRawWithLegacyAccountRequest;
};
export declare const VersionedHostSignRawWithLegacyAccountRequest: S.Codec<VersionedHostSignRawWithLegacyAccountRequest>;
/** Versioned envelope for [`HostSignRawWithLegacyAccountResponse`]. */
export type VersionedHostSignRawWithLegacyAccountResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostSignPayloadResponse;
};
export declare const VersionedHostSignRawWithLegacyAccountResponse: S.Codec<VersionedHostSignRawWithLegacyAccountResponse>;
/** Versioned envelope for [`HostThemeSubscribeError`]. */
export type VersionedHostThemeSubscribeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedHostThemeSubscribeError: S.Codec<VersionedHostThemeSubscribeError>;
/** Versioned envelope for [`HostThemeSubscribeItem`]. */
export type VersionedHostThemeSubscribeItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostThemeSubscribeItem;
};
export declare const VersionedHostThemeSubscribeItem: S.Codec<VersionedHostThemeSubscribeItem>;
/** Versioned envelope for [`HostThemeSubscribeRequest`]. */
export type VersionedHostThemeSubscribeRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostThemeSubscribeRequest: S.Codec<VersionedHostThemeSubscribeRequest>;
/** Versioned envelope for [`HostValidatorAuditProveError`]. */
export type VersionedHostValidatorAuditProveError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorError;
};
export declare const VersionedHostValidatorAuditProveError: S.Codec<VersionedHostValidatorAuditProveError>;
/** Versioned envelope for [`HostValidatorAuditProveRequest`]. */
export type VersionedHostValidatorAuditProveRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorAuditProveRequest;
};
export declare const VersionedHostValidatorAuditProveRequest: S.Codec<VersionedHostValidatorAuditProveRequest>;
/** Versioned envelope for [`HostValidatorAuditProveResponse`]. */
export type VersionedHostValidatorAuditProveResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorAuditProveResponse;
};
export declare const VersionedHostValidatorAuditProveResponse: S.Codec<VersionedHostValidatorAuditProveResponse>;
/** Versioned envelope for [`HostValidatorCloseError`]. */
export type VersionedHostValidatorCloseError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorError;
};
export declare const VersionedHostValidatorCloseError: S.Codec<VersionedHostValidatorCloseError>;
/** Versioned envelope for [`HostValidatorCloseRequest`]. */
export type VersionedHostValidatorCloseRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorCloseRequest;
};
export declare const VersionedHostValidatorCloseRequest: S.Codec<VersionedHostValidatorCloseRequest>;
/** Versioned envelope for [`HostValidatorCloseResponse`]. */
export type VersionedHostValidatorCloseResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostValidatorCloseResponse: S.Codec<VersionedHostValidatorCloseResponse>;
/** Versioned envelope for [`HostValidatorCommitError`]. */
export type VersionedHostValidatorCommitError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorError;
};
export declare const VersionedHostValidatorCommitError: S.Codec<VersionedHostValidatorCommitError>;
/** Versioned envelope for [`HostValidatorCommitRequest`]. */
export type VersionedHostValidatorCommitRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorCommitRequest;
};
export declare const VersionedHostValidatorCommitRequest: S.Codec<VersionedHostValidatorCommitRequest>;
/** Versioned envelope for [`HostValidatorCommitResponse`]. */
export type VersionedHostValidatorCommitResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorCommitResponse;
};
export declare const VersionedHostValidatorCommitResponse: S.Codec<VersionedHostValidatorCommitResponse>;
/** Versioned envelope for [`HostValidatorEntropySourceError`]. */
export type VersionedHostValidatorEntropySourceError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorError;
};
export declare const VersionedHostValidatorEntropySourceError: S.Codec<VersionedHostValidatorEntropySourceError>;
/** Versioned envelope for [`HostValidatorEntropySourceRequest`]. */
export type VersionedHostValidatorEntropySourceRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorEntropySourceRequest;
};
export declare const VersionedHostValidatorEntropySourceRequest: S.Codec<VersionedHostValidatorEntropySourceRequest>;
/** Versioned envelope for [`HostValidatorEntropySourceResponse`]. */
export type VersionedHostValidatorEntropySourceResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorEntropySourceResponse;
};
export declare const VersionedHostValidatorEntropySourceResponse: S.Codec<VersionedHostValidatorEntropySourceResponse>;
/** Fail-closed custody errors. The runtime sanitizes private callback failures. */
export type HostValidatorError = 
/** The host has no protected validator backend. */
{
    tag: "Unsupported";
    value?: undefined;
}
/** This execution/account/artifact has no signing grant. */
 | {
    tag: "NotGranted";
    value?: undefined;
}
/** The execution-local handle is no longer owned. */
 | {
    tag: "Closed";
    value?: undefined;
}
/** Another owner holds this identity. */
 | {
    tag: "Busy";
    value?: undefined;
}
/** A transfer, storage, journal, or admission bound was exceeded. */
 | {
    tag: "Limit";
    value?: undefined;
}
/** Malformed fields, noncanonical decimal u64, or invalid transfer order. */
 | {
    tag: "Invalid";
    value?: undefined;
}
/** Expected revision or head does not match durable custody state. */
 | {
    tag: "Stale";
    value?: undefined;
}
/** The duty conflicts with a retained signing intent. */
 | {
    tag: "Conflict";
    value?: undefined;
}
/** Complete recovery material or replay acknowledgement is missing. */
 | {
    tag: "RecoveryRequired";
    value?: undefined;
}
/** Missing/corrupt/ambiguous durable state; no signing is allowed. */
 | {
    tag: "Poisoned";
    value?: undefined;
}
/** A trusted host persistence or keyring operation failed. */
 | {
    tag: "Unavailable";
    value?: undefined;
}
/** Private platform bridge failure; runtime converts this to Poisoned and revokes. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostValidatorError: S.Codec<HostValidatorError>;
/** Versioned envelope for [`HostValidatorFullSignError`]. */
export type VersionedHostValidatorFullSignError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorError;
};
export declare const VersionedHostValidatorFullSignError: S.Codec<VersionedHostValidatorFullSignError>;
/** Versioned envelope for [`HostValidatorFullSignRequest`]. */
export type VersionedHostValidatorFullSignRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorFullSignRequest;
};
export declare const VersionedHostValidatorFullSignRequest: S.Codec<VersionedHostValidatorFullSignRequest>;
/** Versioned envelope for [`HostValidatorFullSignResponse`]. */
export type VersionedHostValidatorFullSignResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorFullSignResponse;
};
export declare const VersionedHostValidatorFullSignResponse: S.Codec<VersionedHostValidatorFullSignResponse>;
/** Versioned envelope for [`HostValidatorOpenError`]. */
export type VersionedHostValidatorOpenError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorError;
};
export declare const VersionedHostValidatorOpenError: S.Codec<VersionedHostValidatorOpenError>;
/** Versioned envelope for [`HostValidatorOpenRequest`]. */
export type VersionedHostValidatorOpenRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorOpenRequest;
};
export declare const VersionedHostValidatorOpenRequest: S.Codec<VersionedHostValidatorOpenRequest>;
/** Versioned envelope for [`HostValidatorOpenResponse`]. */
export type VersionedHostValidatorOpenResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorOpenResponse;
};
export declare const VersionedHostValidatorOpenResponse: S.Codec<VersionedHostValidatorOpenResponse>;
/** Versioned envelope for [`HostValidatorSealError`]. */
export type VersionedHostValidatorSealError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorError;
};
export declare const VersionedHostValidatorSealError: S.Codec<VersionedHostValidatorSealError>;
/** Versioned envelope for [`HostValidatorSealRequest`]. */
export type VersionedHostValidatorSealRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorSealRequest;
};
export declare const VersionedHostValidatorSealRequest: S.Codec<VersionedHostValidatorSealRequest>;
/** Versioned envelope for [`HostValidatorSealResponse`]. */
export type VersionedHostValidatorSealResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorSealResponse;
};
export declare const VersionedHostValidatorSealResponse: S.Codec<VersionedHostValidatorSealResponse>;
/** Versioned envelope for [`HostValidatorSignError`]. */
export type VersionedHostValidatorSignError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorError;
};
export declare const VersionedHostValidatorSignError: S.Codec<VersionedHostValidatorSignError>;
/** Versioned envelope for [`HostValidatorSignRequest`]. */
export type VersionedHostValidatorSignRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorSignRequest;
};
export declare const VersionedHostValidatorSignRequest: S.Codec<VersionedHostValidatorSignRequest>;
/** Versioned envelope for [`HostValidatorSignResponse`]. */
export type VersionedHostValidatorSignResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorSignResponse;
};
export declare const VersionedHostValidatorSignResponse: S.Codec<VersionedHostValidatorSignResponse>;
/** Versioned envelope for [`HostValidatorTicketProveError`]. */
export type VersionedHostValidatorTicketProveError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorError;
};
export declare const VersionedHostValidatorTicketProveError: S.Codec<VersionedHostValidatorTicketProveError>;
/** Versioned envelope for [`HostValidatorTicketProveRequest`]. */
export type VersionedHostValidatorTicketProveRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorTicketProveRequest;
};
export declare const VersionedHostValidatorTicketProveRequest: S.Codec<VersionedHostValidatorTicketProveRequest>;
/** Versioned envelope for [`HostValidatorTicketProveResponse`]. */
export type VersionedHostValidatorTicketProveResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorTicketProveResponse;
};
export declare const VersionedHostValidatorTicketProveResponse: S.Codec<VersionedHostValidatorTicketProveResponse>;
/** Versioned envelope for [`HostValidatorVrfOutputError`]. */
export type VersionedHostValidatorVrfOutputError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorError;
};
export declare const VersionedHostValidatorVrfOutputError: S.Codec<VersionedHostValidatorVrfOutputError>;
/** Versioned envelope for [`HostValidatorVrfOutputRequest`]. */
export type VersionedHostValidatorVrfOutputRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorVrfOutputRequest;
};
export declare const VersionedHostValidatorVrfOutputRequest: S.Codec<VersionedHostValidatorVrfOutputRequest>;
/** Versioned envelope for [`HostValidatorVrfOutputResponse`]. */
export type VersionedHostValidatorVrfOutputResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostValidatorVrfOutputResponse;
};
export declare const VersionedHostValidatorVrfOutputResponse: S.Codec<VersionedHostValidatorVrfOutputResponse>;
/** Versioned envelope for [`HostWorkerBeginOperationError`]. */
export type VersionedHostWorkerBeginOperationError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostWorkerOperationError;
};
export declare const VersionedHostWorkerBeginOperationError: S.Codec<VersionedHostWorkerBeginOperationError>;
/** Versioned envelope for [`HostWorkerBeginOperationRequest`]. */
export type VersionedHostWorkerBeginOperationRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostWorkerBeginOperationRequest;
};
export declare const VersionedHostWorkerBeginOperationRequest: S.Codec<VersionedHostWorkerBeginOperationRequest>;
/** Versioned envelope for [`HostWorkerBeginOperationResponse`]. */
export type VersionedHostWorkerBeginOperationResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostWorkerBeginOperationResponse;
};
export declare const VersionedHostWorkerBeginOperationResponse: S.Codec<VersionedHostWorkerBeginOperationResponse>;
/** Versioned envelope for [`HostWorkerEndOperationError`]. */
export type VersionedHostWorkerEndOperationError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostWorkerOperationError;
};
export declare const VersionedHostWorkerEndOperationError: S.Codec<VersionedHostWorkerEndOperationError>;
/** Versioned envelope for [`HostWorkerEndOperationRequest`]. */
export type VersionedHostWorkerEndOperationRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HostWorkerEndOperationRequest;
};
export declare const VersionedHostWorkerEndOperationRequest: S.Codec<VersionedHostWorkerEndOperationRequest>;
/** Versioned envelope for [`HostWorkerEndOperationResponse`]. */
export type VersionedHostWorkerEndOperationResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedHostWorkerEndOperationResponse: S.Codec<VersionedHostWorkerEndOperationResponse>;
/** Pending-operation error. */
export type HostWorkerOperationError = 
/**
 * The product is already at the host's per-product limit of open
 * operations.
 */
{
    tag: "TooManyOpen";
    value?: undefined;
}
/** Catch-all host failure. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostWorkerOperationError: S.Codec<HostWorkerOperationError>;
/** How an image meets the box its modifiers size. */
export type ImageFit = "None" | "Fill" | "Cover" | "Contain" | "ScaleDown";
export declare const ImageFit: S.Codec<ImageFit>;
/** Properties of an `Image`. */
export interface ImageProps {
    /** Where the image bytes come from. */
    source: ImageSource;
    /** Defaults to `Fill`. */
    fit?: ImageFit;
}
export declare const ImageProps: S.Codec<ImageProps>;
/** Where an image argument comes from. */
export type ImageRef = 
/** A PNG, JPEG or WebP image, loaded like an `Image` node's source. */
{
    tag: "Source";
    value: ImageSource;
}
/** The host's noise image for this body, the same as `r_noise`. */
 | {
    tag: "Noise";
    value?: undefined;
};
export declare const ImageRef: S.Codec<ImageRef>;
/**
 * Where image bytes come from: a place the host fetches them from, or the
 * tree itself. The tree carries no URL. Fetched bytes are PNG, JPEG, WebP or
 * SVG; inline bytes leave out SVG.
 */
export type ImageSource = 
/** A Bulletin chain blob, addressed by its CID. */
{
    tag: "Bulletin";
    value: string;
}
/**
 * A file inside the product's executable archive, as a path relative to
 * the archive root.
 */
 | {
    tag: "Archive";
    value: string;
}
/** An image carried in the tree itself: PNG, JPEG or WebP, at most 64 KiB. */
 | {
    tag: "Inline";
    value: HexString;
};
export declare const ImageSource: S.Codec<ImageSource>;
/** Asynchronous transport notification. */
export type JamPeerTransportEvent = 
/** The connection was closed by the peer or the host. */
{
    tag: "ConnClosed";
    value: {
        conn: number;
    };
}
/** The peer finished its send side of a stream. */
 | {
    tag: "StreamFin";
    value: {
        stream: number;
    };
}
/** The peer opened a stream on an outgoing or accepted connection. */
 | {
    tag: "Accepted";
    value: {
        conn: number;
        stream: number;
        kind: number;
    };
}
/**
 * A mutually authenticated peer connected to the execution's listener.
 * This precedes every stream event for the connection.
 */
 | {
    tag: "PeerAccepted";
    value: {
        conn: number;
        ed25519: HexString;
        ip: HexString;
        port: number;
    };
};
export declare const JamPeerTransportEvent: S.Codec<JamPeerTransportEvent>;
/**
 * A user-imported (legacy) account: public key plus an optional user-chosen
 * display name.
 *
 * Returned by [`HostGetLegacyAccountsResponse`]. Distinct from
 * [`ProductAccount`], which is protocol-derived and never carries a label.
 */
export interface LegacyAccount {
    /** The account public key (variable-length bytes). */
    publicKey: HexString;
    /** Optional user-chosen display name. */
    name?: string;
}
export declare const LegacyAccount: S.Codec<LegacyAccount>;
/** Versioned envelope for [`LegacyAccountTxPayload`]. */
export type VersionedLegacyAccountTxPayload = 
/** Version 1 payload. */
{
    tag: "V1";
    value: LegacyAccountTxPayload;
};
export declare const VersionedLegacyAccountTxPayload: S.Codec<VersionedLegacyAccountTxPayload>;
/** Why a `Materials` node fell back. */
export type MaterialFailure = "NotFound" | "Integrity" | "InvalidMaterial" | "InvalidStack" | "LimitExceeded" | "Unsupported";
export declare const MaterialFailure: S.Codec<MaterialFailure>;
/** One material applied with its arguments. */
export interface MaterialInstance {
    /** Material ID: the BLAKE2b-256 hash of its canonical text. */
    material: HexString;
    /** One argument per declared parameter, in declaration order. */
    args: Array<Parameter>;
}
export declare const MaterialInstance: S.Codec<MaterialInstance>;
/** Properties of a `Materials` node. */
export interface MaterialsProps {
    /** Layers in drawing order. */
    layers: Array<MaterialInstance>;
}
export declare const MaterialsProps: S.Codec<MaterialsProps>;
/** Explicit algorithm and public key for a product-scoped remote account. */
export type MediaAccount = 
/** Product-derived sr25519 account; not a legacy wallet or transport address. */
{
    tag: "Sr25519";
    value: HexString;
};
export declare const MediaAccount: S.Codec<MediaAccount>;
/** Sanitized audio route class, never a device identifier or inventory. */
export type MediaAudioRoute = "Earpiece" | "Speaker" | "Headset" | "Other";
export declare const MediaAudioRoute: S.Codec<MediaAudioRoute>;
/** Bounded terminal business outcome; never a raw backend error string. */
export type MediaCallOutcome = "LocalEnded" | "RemoteEnded" | "Refused" | "Busy" | "Unanswered" | "PermissionRevoked" | "IdentityLost" | "RuntimeClosed" | "ConnectivityLost" | "HostFailed";
export declare const MediaCallOutcome: S.Codec<MediaCallOutcome>;
/** Sanitized camera class, never a device identifier or model. */
export type MediaCameraKind = "Front" | "Rear" | "Other";
export declare const MediaCameraKind: S.Codec<MediaCameraKind>;
/**
 * Complete service discovery, with no permission prompt or capture side effect.
 * Missing any mandatory capture, connectivity, picker, indicator, or unreadable
 * compositor facility makes the entire service unsupported, not partially ready.
 */
export interface MediaCapabilities {
    /** Sorted unique supported contract versions, including 1 for this contract. */
    contractVersions: Array<number>;
    /** Immutable host-configured network namespace for this runtime. */
    network: MediaNetwork;
    /** Live remote endpoint limit, at least five; excludes the local endpoint. */
    maxRemoteParticipants: number;
    /** Live session limit, at least one. */
    maxSessions: number;
    /** At least twice the endpoint limit including the local endpoint. */
    maxSurfacesPerSession: number;
    /** Incoming offer lifetime, 60,000 milliseconds in V1. */
    incomingLifetimeMs: number;
    /** Non-consent operation deadline, 5,000 milliseconds in V1. */
    operationTimeoutMs: number;
    /** Host consent/picker deadline, 60,000 milliseconds in V1. */
    consentTimeoutMs: number;
    /** Connection/reconnection deadline, 30,000 milliseconds in V1. */
    reconnectTimeoutMs: number;
    /** Actual finite budgets enforced by this runtime. */
    limits: MediaRuntimeLimits;
}
export declare const MediaCapabilities: S.Codec<MediaCapabilities>;
/**
 * Runtime-wide events. Each listener starts with an atomic current snapshot;
 * subsequent sequence values strictly increase. Resubscription does not replay
 * old ringing events. Overflow terminates the stream with EventOverflow.
 */
export type MediaEvent = 
/** Atomic initial state, including before any session exists. */
{
    tag: "Snapshot";
    value: {
        sequence: bigint;
        sessions: Array<MediaSessionSnapshot>;
        incoming: Array<MediaIncomingOffer>;
        viewport?: MediaViewport;
    };
}
/** Authoritative session revision, including terminal teardown exactly once. */
 | {
    tag: "SessionChanged";
    value: {
        sequence: bigint;
        session: MediaSessionSnapshot;
    };
}
/** Passive authenticated incoming offer; no consent or capture yet. */
 | {
    tag: "IncomingOffered";
    value: {
        sequence: bigint;
        offer: MediaIncomingOffer;
    };
}
/** An offer can no longer be accepted. */
 | {
    tag: "IncomingResolved";
    value: {
        sequence: bigint;
        incomingId: MediaIncomingId;
        result: MediaIncomingResolution;
    };
}
/** Transform changes hide stale pictures; detach/replace clears all layouts. */
 | {
    tag: "ViewportChanged";
    value: {
        sequence: bigint;
        viewport?: MediaViewport;
    };
};
export declare const MediaEvent: S.Codec<MediaEvent>;
/** Picture scaling inside its clipped, rounded rectangle. */
export type MediaFit = "Contain" | "Cover";
export declare const MediaFit: S.Codec<MediaFit>;
/** Incoming decisions atomically claim an offer once acceptance begins. */
export type MediaIncomingDecision = 
/** Cleanup requiring no permission, subscription, or new operation quota. */
{
    tag: "Refuse";
    value?: undefined;
}
/** Atomically create a session and accept after required consent. */
 | {
    tag: "AcceptNew";
    value: {
        operationId: MediaOperationId;
        tracks: MediaLocalTracks;
    };
}
/** Join only the offer's matching existing session; never merge calls. */
 | {
    tag: "AcceptExisting";
    value: {
        operationId: MediaOperationId;
        sessionId: MediaSessionId;
    };
};
export declare const MediaIncomingDecision: S.Codec<MediaIncomingDecision>;
/** Host-minted, single-use authenticated incoming-offer capability. */
export type MediaIncomingId = HexString;
export declare const MediaIncomingId: S.Codec<MediaIncomingId>;
/** Authenticated, expiring offer; passive delivery does not create a session. */
export interface MediaIncomingOffer {
    /** Single-use capability bound to sender, nonce, destination, and authority. */
    incomingId: MediaIncomingId;
    /** Authenticated remote product account. */
    peer: MediaPeer;
    /** Declared caller intent: only Off or Starting, not proof of live capture. */
    requestedRemoteTracks: MediaRemoteState;
    /** Remaining host-monotonic lifetime measured at emission. */
    remainingMs: number;
    /** Existing local session only for an authenticated offer from its group. */
    existingSession?: MediaSessionId;
}
export declare const MediaIncomingOffer: S.Codec<MediaIncomingOffer>;
/** Bounded reason an incoming offer no longer rings. */
export type MediaIncomingResolution = "Accepted" | "Refused" | "Expired" | "Cancelled" | "AnsweredElsewhere";
export declare const MediaIncomingResolution: S.Codec<MediaIncomingResolution>;
/** Result of a successful incoming decision. */
export type MediaIncomingResponse = 
/** Offer refused without capture or signaling a new call. */
{
    tag: "Refused";
    value?: undefined;
}
/** Offer accepted, returning both authoritative owned resources. */
 | {
    tag: "Accepted";
    value: {
        session: MediaSessionSnapshot;
        participant: MediaParticipantSnapshot;
    };
};
export declare const MediaIncomingResponse: S.Codec<MediaIncomingResponse>;
/** Host-observed local media and sanitized selected device classes. */
export interface MediaLocalState {
    /** Actual microphone state. */
    microphone: MediaTrackState;
    /** Actual camera state. */
    camera: MediaTrackState;
    /** Actual screen-sharing state. */
    screen: MediaTrackState;
    /** Actual camera class, if selected. */
    cameraKind?: MediaCameraKind;
    /** Actual audio route class, if selected. */
    audioRoute?: MediaAudioRoute;
}
export declare const MediaLocalState: S.Codec<MediaLocalState>;
/**
 * Complete replacement capture intent. All false means receive-only.
 * Preferences are advisory; screen capture always uses the trusted host picker.
 */
export interface MediaLocalTracks {
    /** Request microphone capture. */
    microphone: boolean;
    /** Request camera capture. */
    camera: boolean;
    /** Request screen capture without selecting a source on the product side. */
    screen: boolean;
    /** Advisory camera class preference. */
    cameraPreference?: MediaCameraKind;
    /** Advisory audio route preference. */
    audioPreference?: MediaAudioRoute;
}
export declare const MediaLocalTracks: S.Codec<MediaLocalTracks>;
/** Host-configured network namespace; never inferred from a display label or URL. */
export interface MediaNetwork {
    /** Genesis hash identifying the authenticated signaling namespace. */
    genesisHash: HexString;
}
export declare const MediaNetwork: S.Codec<MediaNetwork>;
/** Retained sanitized failure; diagnostics never enter the operation history. */
export type MediaOperationFailure = 
/** User or authority denied the operation. */
{
    tag: "Denied";
    value?: undefined;
}
/** Bounded Media domain failure. */
 | {
    tag: "Domain";
    value: {
        error: HostMediaError;
    };
}
/** Host failure without a diagnostic string. */
 | {
    tag: "HostFailure";
    value?: undefined;
};
export declare const MediaOperationFailure: S.Codec<MediaOperationFailure>;
/**
 * Client-random operation correlation key, shared across runtime listeners.
 * Reusing a key with a different request is an operation conflict.
 */
export type MediaOperationId = HexString;
export declare const MediaOperationId: S.Codec<MediaOperationId>;
/** Mutation category retained with a correlation key. */
export type MediaOperationKind = "CreateSession" | "AddParticipant" | "AcceptIncoming" | "SetLocalTracks";
export declare const MediaOperationKind: S.Codec<MediaOperationKind>;
/** Exact committed resources, without guessing from concurrent session snapshots. */
export type MediaOperationResult = 
/** Created a session. */
{
    tag: "Session";
    value: {
        sessionId: MediaSessionId;
    };
}
/** Admitted an outbound participant. */
 | {
    tag: "Participant";
    value: {
        sessionId: MediaSessionId;
        participantId: MediaParticipantId;
    };
}
/** Accepted a specific incoming offer. */
 | {
    tag: "Incoming";
    value: {
        incomingId: MediaIncomingId;
        sessionId: MediaSessionId;
        participantId: MediaParticipantId;
    };
}
/** Committed local intent for a session. */
 | {
    tag: "Tracks";
    value: {
        sessionId: MediaSessionId;
    };
};
export declare const MediaOperationResult: S.Codec<MediaOperationResult>;
/** Authoritative runtime-wide correlation record, shared across all listeners. */
export interface MediaOperationSnapshot {
    /** Client-random key identifying the original request. */
    operationId: MediaOperationId;
    /** None only for cancellation-before-admission tombstones. */
    kind?: MediaOperationKind;
    /** Authoritative current or terminal outcome. */
    state: MediaOperationState;
}
export declare const MediaOperationSnapshot: S.Codec<MediaOperationSnapshot>;
/**
 * Cancellation linearizes against commit; a committed result is never undone
 * or misreported as cancelled. Terminal records last for the owning runtime.
 */
export type MediaOperationState = 
/** Admitted and not yet settled. */
{
    tag: "Pending";
    value?: undefined;
}
/** Effects committed before any cancellation won. */
 | {
    tag: "Committed";
    value: {
        result: MediaOperationResult;
    };
}
/** Settled without committing the mutation. */
 | {
    tag: "Failed";
    value: {
        failure: MediaOperationFailure;
    };
}
/** Cancellation won; delayed original requests and callbacks cannot act. */
 | {
    tag: "Cancelled";
    value?: undefined;
};
export declare const MediaOperationState: S.Codec<MediaOperationState>;
/** Host-minted remote endpoint capability within one owned session. */
export type MediaParticipantId = HexString;
export declare const MediaParticipantId: S.Codec<MediaParticipantId>;
/** Current state of one remote endpoint; the local endpoint has no participant ID. */
export interface MediaParticipantSnapshot {
    /** Runtime-scoped participant capability. */
    participantId: MediaParticipantId;
    /** Authenticated remote product account. */
    peer: MediaPeer;
    /** Authoritative endpoint state. */
    state: MediaParticipantState;
    /** Host-observed remote media state. */
    media: MediaRemoteState;
    /** Terminal outcome, if any. */
    outcome?: MediaCallOutcome;
}
export declare const MediaParticipantSnapshot: S.Codec<MediaParticipantSnapshot>;
/** Authoritative state of one remote endpoint. */
export type MediaParticipantState = "Inviting" | "Connecting" | "Connected" | "Reconnecting" | "Left";
export declare const MediaParticipantState: S.Codec<MediaParticipantState>;
/** Authenticated destination. V1 permits only the caller's network and product. */
export interface MediaPeer {
    /** Network namespace returned by discovery. */
    network: MediaNetwork;
    /** Full canonical authenticated product identifier, including subdomains. */
    productId: string;
    /** Product account resolved and authenticated by the host. */
    account: MediaAccount;
}
export declare const MediaPeer: S.Codec<MediaPeer>;
/** Host-owned picture kind, without a readable frame or stream handle. */
export type MediaPictureKind = "Camera" | "Screen";
export declare const MediaPictureKind: S.Codec<MediaPictureKind>;
/** Selects an unreadable host-composited local preview or remote picture. */
export type MediaPictureSource = 
/** Self-preview uses the same isolated compositor as remote pictures. */
{
    tag: "Local";
    value: {
        picture: MediaPictureKind;
    };
}
/** Picture belonging to an owned participant in this session. */
 | {
    tag: "Remote";
    value: {
        participantId: MediaParticipantId;
        picture: MediaPictureKind;
    };
};
export declare const MediaPictureSource: S.Codec<MediaPictureSource>;
/** Placement relative to the complete product plane, always below trusted UI. */
export type MediaPlacement = "BelowProduct" | "AboveProduct";
export declare const MediaPlacement: S.Codec<MediaPlacement>;
/**
 * Axis-aligned logical viewport rectangle. Negative positions permit clipping;
 * arithmetic overflow is rejected, and zero size draws nothing.
 */
export interface MediaRect {
    /** Left edge relative to viewport origin. */
    x: number;
    /** Top edge relative to viewport origin. */
    y: number;
    /** Logical width. */
    width: number;
    /** Logical height. */
    height: number;
}
export declare const MediaRect: S.Codec<MediaRect>;
/** Remote track states, without quality metrics or device metadata. */
export interface MediaRemoteState {
    /** Remote microphone state. */
    microphone: MediaTrackState;
    /** Remote camera state. */
    camera: MediaTrackState;
    /** Remote screen-sharing state. */
    screen: MediaTrackState;
}
export declare const MediaRemoteState: S.Codec<MediaRemoteState>;
/** Exhausted finite resource class, without exposing another runtime's state. */
export type MediaResource = "Sessions" | "Participants" | "Incoming" | "Operations" | "Subscriptions";
export declare const MediaResource: S.Codec<MediaResource>;
/**
 * Finite runtime-lifetime retention and delivery budgets, reserved before effects.
 * Known cleanup never allocates quota; terminal and operation tombstones are not
 * silently evicted. Lower host budgets must still support the six-endpoint floor.
 */
export interface MediaRuntimeLimits {
    /** Total session IDs that may be issued in this runtime (core default 256). */
    maxIssuedSessions: number;
    /** Total participant IDs that may be issued (core default 2048). */
    maxIssuedParticipants: number;
    /** Total incoming IDs that may be issued (core default 4096). */
    maxIssuedIncoming: number;
    /** Retained operation keys, including cancellation tombstones (default 8192). */
    maxOperations: number;
    /** Simultaneously pending incoming offers (core default 32). */
    maxPendingIncoming: number;
    /** Simultaneous runtime listeners (core default 8). */
    maxSubscriptions: number;
    /** Queued events per listener (core default 128); overflow terminates it. */
    eventQueueCapacity: number;
}
export declare const MediaRuntimeLimits: S.Codec<MediaRuntimeLimits>;
/** Host-minted, unguessable session capability, bound to one product runtime. */
export type MediaSessionId = HexString;
export declare const MediaSessionId: S.Codec<MediaSessionId>;
/** Authoritative session state. Remote departure does not implicitly end it. */
export interface MediaSessionSnapshot {
    /** Runtime-scoped session capability. */
    sessionId: MediaSessionId;
    /** Strictly increasing per-session revision. */
    revision: bigint;
    /** Aggregate endpoint state. */
    state: MediaSessionState;
    /** Last committed complete local intent. */
    requested: MediaLocalTracks;
    /** Host-observed actual capture and routing state. */
    actual: MediaLocalState;
    /** Remote endpoints, including their terminal outcomes. */
    participants: Array<MediaParticipantSnapshot>;
    /** Terminal session outcome, if any. */
    outcome?: MediaCallOutcome;
}
export declare const MediaSessionSnapshot: S.Codec<MediaSessionSnapshot>;
/** Authoritative aggregate session state, independent of track interruption. */
export type MediaSessionState = "Ready" | "Negotiating" | "Connecting" | "Connected" | "Reconnecting" | "Ended";
export declare const MediaSessionState: S.Codec<MediaSessionState>;
/**
 * One unreadable sibling compositor layer. Layers do not receive product input
 * and are excluded from product renderer/screenshot APIs. Off or interrupted
 * sources never retain stale captured frames. Hiding pictures does not stop audio.
 */
export interface MediaSurface {
    /** Product-chosen layout key, unique within the session's submitted set. */
    surfaceId: number;
    /** Local or owned remote picture. */
    source: MediaPictureSource;
    /** Target logical viewport rectangle. */
    rect: MediaRect;
    /** Additional clipping rectangle, intersected with viewport and host region. */
    clip: MediaRect;
    /** Clamped to half the smaller target dimension. */
    cornerRadius: number;
    /** Placement plane relative to all product content. */
    placement: MediaPlacement;
    /** Lower is behind higher; ties sort by session bytes then surface ID. */
    depth: number;
    /** Aspect-ratio treatment within the clip. */
    fit: MediaFit;
    /** Presentation only; does not change what peers receive. */
    mirrored: boolean;
    /** False draws no picture, without changing capture or audio playback. */
    visible: boolean;
}
export declare const MediaSurface: S.Codec<MediaSurface>;
/** Actual track state, without exposing underlying capture or stream objects. */
export type MediaTrackState = "Off" | "Starting" | "Live" | "Interrupted";
export declare const MediaTrackState: S.Codec<MediaTrackState>;
/**
 * One authorized rendering attachment shared by every session in a runtime.
 * Revision never restarts after detach/replace. Product coordinates are logical
 * viewport units (CSS pixels on web), not document or physical screen coordinates.
 */
export interface MediaViewport {
    /** Runtime-monotonic transform/attachment revision. */
    revision: bigint;
    /** Logical viewport width. */
    width: number;
    /** Logical viewport height. */
    height: number;
    /** Effective uniform physical-pixels/logical-unit ratio numerator. */
    deviceScaleNumerator: number;
    /** Positive scale denominator; products must not pre-scale rectangles. */
    deviceScaleDenominator: number;
}
export declare const MediaViewport: S.Codec<MediaViewport>;
/** Layout and styling applied to one node. */
export type Modifier = 
/** Outer spacing. */
{
    tag: "Margin";
    value: Dimensions;
}
/** Inner spacing, around the content: a fixed or minimum size is the content's. */
 | {
    tag: "Padding";
    value: Dimensions;
}
/** Background fill. */
 | {
    tag: "Background";
    value: Background;
}
/** Border. */
 | {
    tag: "Border";
    value: BorderStyle;
}
/** Fixed height. */
 | {
    tag: "Height";
    value: Size;
}
/** Fixed width. */
 | {
    tag: "Width";
    value: Size;
}
/** Minimum width. */
 | {
    tag: "MinWidth";
    value: Size;
}
/** Minimum height. */
 | {
    tag: "MinHeight";
    value: Size;
}
/** Fill the available width. */
 | {
    tag: "FillWidth";
    value: boolean;
}
/**
 * Fill the available height. In a `Row` with no height of its own, that is its tallest
 * child's.
 */
 | {
    tag: "FillHeight";
    value: boolean;
}
/** 0 is transparent, 255 is opaque. */
 | {
    tag: "Opacity";
    value: number;
}
/** Compositing mode against what is behind the node. */
 | {
    tag: "BlendingMode";
    value: BlendingMode;
};
export declare const Modifier: S.Codec<Modifier>;
/** Items handed off to a recipient. */
export interface NftPurseCheque {
    /** Cheque format version, `0`. */
    version: number;
    /** Cheque id. */
    id: NftPurseChequeId;
    /** Who can decrypt it. */
    recipient: NftPurseChequeRecipient;
    /** Keys of the handed-off items. */
    items: Array<NftPurseItemKey>;
    /** Item secrets, encrypted to the recipient. */
    encryptedSecrets: HexString;
}
export declare const NftPurseCheque: S.Codec<NftPurseCheque>;
/** Where a cheque's items go. */
export type NftPurseChequeDestination = 
/**
 * A one-time receive key from `create_receive_key`. It identifies the
 * transfer, and the host derives the cheque id from it.
 */
{
    tag: "Ephemeral";
    value: NftPurseReceiveKey;
}
/** A long-lived receiver that expects cheques encrypted to `encryption_key`. */
 | {
    tag: "Static";
    value: {
        encryptionKey: X25519PublicKey;
        chequeId: NftPurseChequeId;
    };
};
export declare const NftPurseChequeDestination: S.Codec<NftPurseChequeDestination>;
/** Id of a cheque, and the idempotency key of its deposit. */
export type NftPurseChequeId = HexString;
export declare const NftPurseChequeId: S.Codec<NftPurseChequeId>;
/** The part of a destination the recipient needs to find its decryption key. */
export type NftPurseChequeRecipient = 
/** The receive key the cheque was made for. */
{
    tag: "Ephemeral";
    value: NftPurseReceiveKey;
}
/** The recipient's long-lived key. */
 | {
    tag: "Static";
    value?: undefined;
};
export declare const NftPurseChequeRecipient: S.Codec<NftPurseChequeRecipient>;
/**
 * A cheque the calling product created, as `create_cheque` returned it, with
 * what it was created from.
 */
export interface NftPurseChequeRecord {
    /** The cheque, byte for byte as `create_cheque` returned it. */
    cheque: NftPurseCheque;
    /** The purse its items left. */
    from: NftPurseId;
    /** The destination `create_cheque` was called with. */
    destination: NftPurseChequeDestination;
    /**
     * The host's wall clock when the cheque was created, in Unix
     * milliseconds. Informational only.
     */
    createdAt: bigint;
}
export declare const NftPurseChequeRecord: S.Codec<NftPurseChequeRecord>;
/** One item an operation moved. */
export interface NftPurseClearedItem {
    /** Source key, from the origin purse or from the cheque. */
    consumed: NftPurseItemKey;
    /** Destination key, in the destination purse. */
    minted: NftPurseItemKey;
    /** Whether the moving transaction is finalized. */
    finalized: boolean;
}
export declare const NftPurseClearedItem: S.Codec<NftPurseClearedItem>;
/** Product-visible clearing reference. */
export interface NftPurseClearingReference {
    /**
     * Binary Merkle root of the SCALE-encoded `leaves`, as
     * `binary_merkle_tree::merkle_root` computes it with Blake2-256. A
     * verifier must check the leaf count.
     */
    root: HexString;
    /**
     * Source item key and the hash of the transaction that moved it,
     * sorted by item key.
     */
    leaves: Array<[NftPurseItemKey, HexString]>;
}
export declare const NftPurseClearingReference: S.Codec<NftPurseClearingReference>;
/** Why a cheque was not created. */
export type NftPurseCreateChequeError = 
/** The user did not confirm draining the source purse. */
{
    tag: "Denied";
    value?: undefined;
}
/** `from` does not exist. */
 | {
    tag: "PurseNotFound";
    value?: undefined;
}
/** Some item is not in `from`. */
 | {
    tag: "ItemNotFound";
    value?: undefined;
}
/** Some item is in use. */
 | {
    tag: "ItemUnavailable";
    value?: undefined;
}
/** `items` is empty. */
 | {
    tag: "NoItems";
    value?: undefined;
}
/** This product already created a cheque with the same id. */
 | {
    tag: "OperationExists";
    value?: undefined;
}
/** Any other failure. */
 | {
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseCreateChequeError: S.Codec<NftPurseCreateChequeError>;
/** Why item keys were not created. */
export type NftPurseCreateItemsError = 
/** The user did not grant access to the purse's owner. */
{
    tag: "Denied";
    value?: undefined;
}
/** `count` is outside `1..=1000`. */
 | {
    tag: "CountOutOfRange";
    value?: undefined;
}
/** Any other failure. */
 | {
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseCreateItemsError: S.Codec<NftPurseCreateItemsError>;
/** Why a receive key was not created. */
export type NftPurseCreateReceiveKeyError = 
/** `into` does not exist. */
{
    tag: "PurseNotFound";
    value?: undefined;
}
/** Any other failure. */
 | {
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseCreateReceiveKeyError: S.Codec<NftPurseCreateReceiveKeyError>;
/** Why a cheque could not be deposited. */
export type NftPurseDepositError = 
/** `to` does not exist. */
{
    tag: "PurseNotFound";
    value?: undefined;
}
/** `to` is not the purse the cheque's receive key was created into. */
 | {
    tag: "PurseMismatch";
    value?: undefined;
}
/** The cheque is already deposited. */
 | {
    tag: "OperationExists";
    value?: undefined;
}
/** The cheque holds no items. */
 | {
    tag: "EmptyCheque";
    value?: undefined;
}
/** The secrets do not decode, or do not match the items. */
 | {
    tag: "CorruptedCheque";
    value?: undefined;
}
/**
 * Some of the cheque's items are already being moved, such as by a
 * deposit of the same cheque by another product or under another id.
 */
 | {
    tag: "ItemsInUse";
    value?: undefined;
}
/** Any other failure. */
 | {
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseDepositError: S.Codec<NftPurseDepositError>;
/**
 * Id of an NFT purse. Ids are allocated in order from 0. The main purse,
 * which every user has and Root owns, is `u32::MAX`.
 */
export type NftPurseId = number;
export declare const NftPurseId: S.Codec<NftPurseId>;
/**
 * Key a product chooses for one chain operation. It is scoped to that
 * product, which follows the operation with `observe_operation_status`.
 */
export type NftPurseIdempotencyKey = HexString;
export declare const NftPurseIdempotencyKey: S.Codec<NftPurseIdempotencyKey>;
/** One page of the spendable items of a purse. */
export interface NftPurseInfoPage {
    /** Whether a later page holds more items. */
    hasNext: boolean;
    /** Keys of items present on chain and not in use. */
    items: Array<NftPurseItemKey>;
}
export declare const NftPurseInfoPage: S.Codec<NftPurseInfoPage>;
/** Public key of one item in a purse. The host holds its secret. */
export type NftPurseItemKey = HexString;
export declare const NftPurseItemKey: S.Codec<NftPurseItemKey>;
/** Why cheques could not be listed. */
export type NftPurseListChequesError = 
/** Any other failure. */
{
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseListChequesError: S.Codec<NftPurseListChequesError>;
/** Why purses could not be listed. */
export type NftPurseListPursesError = 
/** The user did not grant access to the owner's purses. */
{
    tag: "Denied";
    value?: undefined;
}
/** Any other failure. */
 | {
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseListPursesError: S.Codec<NftPurseListPursesError>;
/** Why the host could not listen for a payment. */
export type NftPurseListenOneTimePaymentError = 
/** The receive key is unknown, or another product made it. */
{
    tag: "ReceiveKeyNotFound";
    value?: undefined;
}
/** Any other failure. */
 | {
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseListenOneTimePaymentError: S.Codec<NftPurseListenOneTimePaymentError>;
/** Why the host could not listen to a payment inbox. */
export type NftPurseListenPaymentInboxError = 
/** Any failure. */
{
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseListenPaymentInboxError: S.Codec<NftPurseListenPaymentInboxError>;
/** Why an operation's status cannot be observed. */
export type NftPurseObserveOperationStatusError = 
/** The calling product registered no operation under the key. */
{
    tag: "OperationNotFound";
    value?: undefined;
}
/** Any other failure. */
 | {
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseObserveOperationStatusError: S.Codec<NftPurseObserveOperationStatusError>;
/** Who owns an NFT purse. */
export type NftPurseOwner = 
/** The product with this id created the purse. */
{
    tag: "Product";
    value: ProductId;
}
/**
 * No product owns the purse: the main purse, and purses recovered
 * without metadata.
 */
 | {
    tag: "Root";
    value?: undefined;
};
export declare const NftPurseOwner: S.Codec<NftPurseOwner>;
/** Channel a receiver listens on for a cheque. */
export type NftPursePaymentTransmissionChannel = 
/** The statement-store topic the cheque is published under. */
{
    tag: "Standard";
    value: {
        sssTopic: StatementTopic;
    };
};
export declare const NftPursePaymentTransmissionChannel: S.Codec<NftPursePaymentTransmissionChannel>;
/** A purse as `list_purses` reports it. */
export interface NftPursePurse {
    /** Purse id. */
    id: NftPurseId;
    /**
     * Name given at creation, or chosen by the host after a recovery that
     * lost it.
     */
    name: string;
}
export declare const NftPursePurse: S.Codec<NftPursePurse>;
/** Why a purse could not be read. */
export type NftPurseQueryPurseError = 
/** The user did not grant access to the purse's owner. */
{
    tag: "Denied";
    value?: undefined;
}
/** `page_size` is outside `1..=100`. */
 | {
    tag: "PageSizeOutOfBounds";
    value?: undefined;
}
/** Any other failure. */
 | {
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseQueryPurseError: S.Codec<NftPurseQueryPurseError>;
/** Why items could not be moved between purses. */
export type NftPurseRebalancePurseError = 
/** The user did not confirm draining the source purse. */
{
    tag: "Denied";
    value?: undefined;
}
/** `from` or `to` does not exist. */
 | {
    tag: "PurseNotFound";
    value?: undefined;
}
/** `keys` is empty. */
 | {
    tag: "NoItems";
    value?: undefined;
}
/** Some key is not in `from`. */
 | {
    tag: "ItemNotFound";
    value?: undefined;
}
/** Some key is in use. */
 | {
    tag: "ItemUnavailable";
    value?: undefined;
}
/** An operation is already registered under the idempotency key. */
 | {
    tag: "OperationExists";
    value?: undefined;
}
/** Any other failure. */
 | {
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseRebalancePurseError: S.Codec<NftPurseRebalancePurseError>;
/** One-time key a receiver hands to the sender to start a payment. */
export type NftPurseReceiveKey = HexString;
export declare const NftPurseReceiveKey: S.Codec<NftPurseReceiveKey>;
/** Why a cheque could not be refunded. */
export type NftPurseRefundError = 
/** The user did not confirm draining the purse. */
{
    tag: "Denied";
    value?: undefined;
}
/** This product deposited no cheque with this id. */
 | {
    tag: "ChequeNotFound";
    value?: undefined;
}
/** Some move of the deposit has not finalized or failed yet. */
 | {
    tag: "DepositInProgress";
    value?: undefined;
}
/** The cheque is already refunded. */
 | {
    tag: "OperationExists";
    value?: undefined;
}
/** Every item the deposit brought in was spent since. */
 | {
    tag: "ItemUnavailable";
    value?: undefined;
}
/** Any other failure. */
 | {
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseRefundError: S.Codec<NftPurseRefundError>;
/** Why a cheque was not revoked. */
export type NftPurseRevokeChequeError = 
/** This product created no cheque with this id. */
{
    tag: "ChequeNotFound";
    value?: undefined;
}
/**
 * Some of the cheque's items are already being moved, such as by a
 * deposit of the cheque on this device.
 */
 | {
    tag: "ItemsInUse";
    value?: undefined;
}
/** Any other failure. */
 | {
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseRevokeChequeError: S.Codec<NftPurseRevokeChequeError>;
/** Why the static receive key could not be read. */
export type NftPurseStaticReceiveKeyError = 
/** The user did not consent to disclosing their identity to the product. */
{
    tag: "PermissionDenied";
    value?: undefined;
}
/** Any other failure. */
 | {
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseStaticReceiveKeyError: S.Codec<NftPurseStaticReceiveKeyError>;
/** Progress of an operation that moves items. */
export type NftPurseStatus = 
/** Neither an optimistic success nor a terminal failure is observed yet. */
{
    tag: "InProgress";
    value?: undefined;
}
/** At least one item is not yet cleared in a finalized block. */
 | {
    tag: "Clearing";
    value: {
        cleared: Array<NftPurseClearedItem>;
    };
}
/** Terminal: every item is cleared in a finalized block. */
 | {
    tag: "Cleared";
    value: {
        cleared: Array<NftPurseClearedItem>;
        reference: NftPurseClearingReference;
    };
}
/** Terminal: every transaction settled and some of them failed. */
 | {
    tag: "Incomplete";
    value: {
        cleared: Array<NftPurseClearedItem>;
        failed: Array<NftPurseItemKey>;
        reference: NftPurseClearingReference;
    };
};
export declare const NftPurseStatus: S.Codec<NftPurseStatus>;
/** Why an item could not be transferred. */
export type NftPurseTransferItemError = 
/** The user did not confirm draining the item's purse. */
{
    tag: "Denied";
    value?: undefined;
}
/** The item is in no known purse. */
 | {
    tag: "ItemNotFound";
    value?: undefined;
}
/** The item is in use. */
 | {
    tag: "ItemUnavailable";
    value?: undefined;
}
/** An operation is already registered under the idempotency key. */
 | {
    tag: "OperationExists";
    value?: undefined;
}
/** Any other failure. */
 | {
    tag: "Other";
    value: GenericError;
};
export declare const NftPurseTransferItemError: S.Codec<NftPurseTransferItemError>;
/**
 * A host-admitted notification activation for the authenticated product,
 * account and environment bound to this runtime.
 */
export interface NotificationActivation {
    /** Host-assigned sequence, unique within the bound activation queue. */
    sequence: bigint;
    /** Identifier of the activated notification. */
    notificationId: number;
    /** Validated product-relative route beginning with exactly one slash. */
    route: string;
}
export declare const NotificationActivation: S.Codec<NotificationActivation>;
/** Versioned envelope for [`NotificationActivationAcknowledgeError`]. */
export type VersionedNotificationActivationAcknowledgeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedNotificationActivationAcknowledgeError: S.Codec<VersionedNotificationActivationAcknowledgeError>;
/** Versioned envelope for [`NotificationActivationAcknowledgeRequest`]. */
export type VersionedNotificationActivationAcknowledgeRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NotificationActivationAcknowledgeRequest;
};
export declare const VersionedNotificationActivationAcknowledgeRequest: S.Codec<VersionedNotificationActivationAcknowledgeRequest>;
/** Versioned envelope for [`NotificationActivationAcknowledgeResponse`]. */
export type VersionedNotificationActivationAcknowledgeResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedNotificationActivationAcknowledgeResponse: S.Codec<VersionedNotificationActivationAcknowledgeResponse>;
/** Versioned envelope for [`NotificationActivationEventsError`]. */
export type VersionedNotificationActivationEventsError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedNotificationActivationEventsError: S.Codec<VersionedNotificationActivationEventsError>;
/** Versioned envelope for [`NotificationActivationEventsRequest`]. */
export type VersionedNotificationActivationEventsRequest = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedNotificationActivationEventsRequest: S.Codec<VersionedNotificationActivationEventsRequest>;
/** Versioned envelope for [`NotificationActivationEventsResponse`]. */
export type VersionedNotificationActivationEventsResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: NotificationActivations;
};
export declare const VersionedNotificationActivationEventsResponse: S.Codec<VersionedNotificationActivationEventsResponse>;
/**
 * Pending activations, retained until individually acknowledged. Hosts return
 * at most 32 events in sequence order, without consuming them on retrieval.
 */
export interface NotificationActivations {
    /** Pending events in ascending sequence order. */
    events: Array<NotificationActivation>;
}
export declare const NotificationActivations: S.Codec<NotificationActivations>;
/** Outcome of starting a chain-head operation. */
export type OperationStartedResult = 
/** The operation was accepted; results arrive as follow events. */
{
    tag: "Started";
    value: {
        operationId: string;
    };
}
/** Too many operations are in progress; retry after some complete. */
 | {
    tag: "LimitReached";
    value?: undefined;
};
export declare const OperationStartedResult: S.Codec<OperationStartedResult>;
/** Where the product draws the signed-in user's own avatar. */
export interface OwnAvatarSlot {
    /** Product-chosen id, unique within this placement. */
    slot: number;
    /** Bounding box of the avatar circle: square, 1 to 1024 units a side. */
    rect: AvatarRect;
    /** Visible region the avatar is cut to. */
    clip: AvatarRect;
}
export declare const OwnAvatarSlot: S.Codec<OwnAvatarSlot>;
/** One argument. Numbers are IEEE 754 single-precision bit patterns. */
export type Parameter = 
/** A `float` parameter. */
{
    tag: "Float";
    value: number;
}
/** A `vec2` parameter. */
 | {
    tag: "Vec2";
    value: Array<number>;
}
/** A `vec3` parameter. */
 | {
    tag: "Vec3";
    value: Array<number>;
}
/** A `vec4` parameter. */
 | {
    tag: "Vec4";
    value: Array<number>;
}
/** A `samplerFloat` parameter, reading the image's first channel. */
 | {
    tag: "SamplerFloat";
    value: ImageRef;
}
/** A `samplerVec2` parameter, reading the image's first two channels. */
 | {
    tag: "SamplerVec2";
    value: ImageRef;
}
/** A `samplerVec3` parameter, reading the image's first three channels. */
 | {
    tag: "SamplerVec3";
    value: ImageRef;
}
/** A `samplerVec4` parameter, reading all four channels. */
 | {
    tag: "SamplerVec4";
    value: ImageRef;
};
export declare const Parameter: S.Codec<Parameter>;
/**
 * Source for a payment top-up operation.
 *
 * See [RFC 0006].
 *
 * [RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94
 */
export type PaymentTopUpSource = 
/** Fund from one of the calling product's scoped accounts. */
{
    tag: "ProductAccount";
    value: {
        derivationIndex: DerivationIndex;
    };
}
/**
 * Fund from a one-time account represented by its private key. This is a
 * standard account holding public funds, not a coin key.
 */
 | {
    tag: "PrivateKey";
    value: {
        sr25519SecretKey: HexString;
    };
}
/**
 * Fund directly from coin secret keys. Each key is an sr25519 secret
 * controlling a single coin.
 */
 | {
    tag: "Coins";
    value: {
        sr25519SecretKeys: Array<HexString>;
    };
};
export declare const PaymentTopUpSource: S.Codec<PaymentTopUpSource>;
/** One of the calling product's Pocket cards. */
export interface PocketCard {
    /** Card label declared by the product, unique within the product. */
    cardId: string;
    /** Placed by the host itself; removable by neither the user nor the product. */
    privileged: boolean;
}
export declare const PocketCard: S.Codec<PocketCard>;
/** Versioned envelope for [`PreimageSubmitError`]. */
export type VersionedPreimageSubmitError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: PreimageSubmitError;
};
export declare const VersionedPreimageSubmitError: S.Codec<VersionedPreimageSubmitError>;
/** A product account: public key only, no display name. */
export interface ProductAccount {
    /** The account public key (variable-length bytes). */
    publicKey: HexString;
}
export declare const ProductAccount: S.Codec<ProductAccount>;
/**
 * Identifies a product-specific account by combining a dotNS domain name with a
 * derivation index.
 */
export interface ProductAccountId {
    /** A dotNS domain name identifier (e.g., `"my-product.dot"`). */
    dotNsIdentifier: ProductId;
    /** Account selector within the product subtree. */
    derivationIndex: DerivationIndex;
}
export declare const ProductAccountId: S.Codec<ProductAccountId>;
/** Versioned envelope for [`ProductAccountTxPayload`]. */
export type VersionedProductAccountTxPayload = 
/** Version 2 payload. */
{
    tag: "V2";
    value: ProductAccountTxPayload;
};
export declare const VersionedProductAccountTxPayload: S.Codec<VersionedProductAccountTxPayload>;
/** Versioned envelope for [`ProductChatMessagesQueryRequest`]. */
export type VersionedProductChatMessagesQueryRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: ProductChatMessagesQueryRequest;
};
export declare const VersionedProductChatMessagesQueryRequest: S.Codec<VersionedProductChatMessagesQueryRequest>;
/** Versioned envelope for [`ProductChatMessagesQueryResponse`]. */
export type VersionedProductChatMessagesQueryResponse = 
/** Version 2 payload. */
{
    tag: "V2";
    value: ProductChatMessagesQueryResponse;
};
export declare const VersionedProductChatMessagesQueryResponse: S.Codec<VersionedProductChatMessagesQueryResponse>;
/** Versioned envelope for [`ProductChatQueryError`]. */
export type VersionedProductChatQueryError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: ProductChatQueryError;
};
export declare const VersionedProductChatQueryError: S.Codec<VersionedProductChatQueryError>;
/** Versioned envelope for [`ProductChatReactionsQueryRequest`]. */
export type VersionedProductChatReactionsQueryRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: ProductChatReactionsQueryRequest;
};
export declare const VersionedProductChatReactionsQueryRequest: S.Codec<VersionedProductChatReactionsQueryRequest>;
/** Versioned envelope for [`ProductChatReactionsQueryResponse`]. */
export type VersionedProductChatReactionsQueryResponse = 
/** Version 2 payload. */
{
    tag: "V2";
    value: ProductChatReactionsQueryResponse;
};
export declare const VersionedProductChatReactionsQueryResponse: S.Codec<VersionedProductChatReactionsQueryResponse>;
/** Versioned envelope for [`ProductChatUserActionError`]. */
export type VersionedProductChatUserActionError = 
/** Version 2 payload. */
{
    tag: "V2";
    value: ProductChatUserActionError;
};
export declare const VersionedProductChatUserActionError: S.Codec<VersionedProductChatUserActionError>;
/** Versioned envelope for [`ProductChatUserActionRequest`]. */
export type VersionedProductChatUserActionRequest = 
/** Version 2 payload. */
{
    tag: "V2";
    value: ProductChatUserActionRequest;
};
export declare const VersionedProductChatUserActionRequest: S.Codec<VersionedProductChatUserActionRequest>;
/** Versioned envelope for [`ProductChatUserActionResponse`]. */
export type VersionedProductChatUserActionResponse = 
/** Version 2 payload. */
{
    tag: "V2";
    value: ProductChatUserActionResponse;
};
export declare const VersionedProductChatUserActionResponse: S.Codec<VersionedProductChatUserActionResponse>;
/** Versioned envelope for [`ProductFundingAssignError`]. */
export type VersionedProductFundingAssignError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedProductFundingAssignError: S.Codec<VersionedProductFundingAssignError>;
/** Versioned envelope for [`ProductFundingAssignRequest`]. */
export type VersionedProductFundingAssignRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: ProductFundingAssignRequest;
};
export declare const VersionedProductFundingAssignRequest: S.Codec<VersionedProductFundingAssignRequest>;
/** Versioned envelope for [`ProductFundingAssignResponse`]. */
export type VersionedProductFundingAssignResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedProductFundingAssignResponse: S.Codec<VersionedProductFundingAssignResponse>;
/** Versioned envelope for [`ProductFundingCancelError`]. */
export type VersionedProductFundingCancelError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedProductFundingCancelError: S.Codec<VersionedProductFundingCancelError>;
/** Versioned envelope for [`ProductFundingCancelRequest`]. */
export type VersionedProductFundingCancelRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: ProductFundingCancelRequest;
};
export declare const VersionedProductFundingCancelRequest: S.Codec<VersionedProductFundingCancelRequest>;
/** Versioned envelope for [`ProductFundingCancelResponse`]. */
export type VersionedProductFundingCancelResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: FundingCancelAnswer;
};
export declare const VersionedProductFundingCancelResponse: S.Codec<VersionedProductFundingCancelResponse>;
/** Versioned envelope for [`ProductFundingQuoteError`]. */
export type VersionedProductFundingQuoteError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedProductFundingQuoteError: S.Codec<VersionedProductFundingQuoteError>;
/** Versioned envelope for [`ProductFundingQuoteRequest`]. */
export type VersionedProductFundingQuoteRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: ProductFundingQuoteRequest;
};
export declare const VersionedProductFundingQuoteRequest: S.Codec<VersionedProductFundingQuoteRequest>;
/** Versioned envelope for [`ProductFundingQuoteResponse`]. */
export type VersionedProductFundingQuoteResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: FundingQuoteAnswer;
};
export declare const VersionedProductFundingQuoteResponse: S.Codec<VersionedProductFundingQuoteResponse>;
/** Versioned envelope for [`ProductFundingSettleCancelError`]. */
export type VersionedProductFundingSettleCancelError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedProductFundingSettleCancelError: S.Codec<VersionedProductFundingSettleCancelError>;
/** Versioned envelope for [`ProductFundingSettleCancelRequest`]. */
export type VersionedProductFundingSettleCancelRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: ProductFundingSettleCancelRequest;
};
export declare const VersionedProductFundingSettleCancelRequest: S.Codec<VersionedProductFundingSettleCancelRequest>;
/** Versioned envelope for [`ProductFundingSettleCancelResponse`]. */
export type VersionedProductFundingSettleCancelResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedProductFundingSettleCancelResponse: S.Codec<VersionedProductFundingSettleCancelResponse>;
declare const productIdBrand: unique symbol;
/** A product identifier. Rust validates identifiers received by the host. */
export type ProductId = string & {
    readonly [productIdBrand]: true;
};
/** Designate a product identifier without changing or validating its value. */
export declare function asProductId(value: string): ProductId;
export declare const ProductId: S.Codec<ProductId>;
/**
 * A product-scoped proof context: a product and a context within it.
 *
 * Hashed (with a `product/<product_id>/` prefix) into the 32-byte context bound
 * to a ring VRF proof, so contexts cannot collide across products and the same
 * member key under different contexts yields unlinkable aliases.
 */
export interface ProductProofContext {
    /** dotNS product identifier (e.g. `"my-product.dot"`) scoping the context. */
    productId: ProductId;
    /**
     * Selector distinguishing contexts within the product; expands to the
     * same 32-byte derivation index as [`ProductAccountId::derivation_index`].
     */
    suffix: DerivationIndex;
}
export declare const ProductProofContext: S.Codec<ProductProofContext>;
/** Versioned envelope for [`ProductRendererRenderError`]. */
export type VersionedProductRendererRenderError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
}
/** Version 2 payload. */
 | {
    tag: "V2";
    value: GenericError;
};
export declare const VersionedProductRendererRenderError: S.Codec<VersionedProductRendererRenderError>;
/** Versioned envelope for [`ProductRendererRenderItem`]. */
export type VersionedProductRendererRenderItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RendererNode;
}
/** Version 2 payload. */
 | {
    tag: "V2";
    value: RendererNode;
};
export declare const VersionedProductRendererRenderItem: S.Codec<VersionedProductRendererRenderItem>;
/** Versioned envelope for [`ProductRendererRenderRequest`]. */
export type VersionedProductRendererRenderRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: V01ProductRendererRenderRequest;
}
/** Version 2 payload. */
 | {
    tag: "V2";
    value: ProductRendererRenderRequest;
};
export declare const VersionedProductRendererRenderRequest: S.Codec<VersionedProductRendererRenderRequest>;
/** Recipients of one profile reference. Multiple audiences form a union. */
export type ProfileAudience = 
/** Every ready Chat App, with profiles scoped to that App. */
{
    tag: "ChatApps";
    value?: undefined;
}
/** Contacts of this Chat App, with profiles scoped to that App. */
 | {
    tag: "App";
    value: {
        productId: string;
    };
}
/** Selected contacts, with profiles available in any receiving App. */
 | {
    tag: "Contacts";
    value: {
        handles: Array<ContactHandle>;
    };
};
export declare const ProfileAudience: S.Codec<ProfileAudience>;
/** A contact named without exposing a handle's account to the product. */
export type ProfileContact = 
/** An authenticated Chat network identity already known to the product. */
{
    tag: "Peer";
    value: {
        peerIdentity: HexString;
    };
}
/** An opaque host-issued contact selection. */
 | {
    tag: "Handle";
    value: {
        handle: ContactHandle;
    };
};
export declare const ProfileContact: S.Codec<ProfileContact>;
/** Raw data to sign -- either binary bytes or a string message. */
export type RawPayload = 
/** Raw binary data to sign. */
{
    tag: "Bytes";
    value: {
        bytes: HexString;
    };
}
/** String message to sign. */
 | {
    tag: "Payload";
    value: {
        payload: string;
    };
};
export declare const RawPayload: S.Codec<RawPayload>;
/** A bounded durable event containing opaque identifiers, never plaintext. */
export interface ReceivingEvent {
    /** Durable sequence used for polling and acknowledgement. */
    sequence: bigint;
    /** Registration revision that accepted the event. */
    revision: bigint;
    /** Product-local watch identifier. */
    watchId: string;
    /** Authenticated event identifier. */
    eventId: string;
    /** Delivery or user activation. */
    kind: ReceivingEventKind;
    /** Locally enrolled product-relative route. */
    route: string;
    /** Expiration in Unix milliseconds. */
    expiresAt: bigint;
}
export declare const ReceivingEvent: S.Codec<ReceivingEvent>;
/** Why an authenticated receiving event was queued. */
export type ReceivingEventKind = "Delivery" | "Activation";
export declare const ReceivingEventKind: S.Codec<ReceivingEventKind>;
/** Confirmed application handling, independent of transport acknowledgement. */
export type ReceivingReceiptKind = "Foreground" | "Read" | "Displayed";
export declare const ReceivingReceiptKind: S.Codec<ReceivingReceiptKind>;
/** An authenticated source filter enrolled under host-owned receiving consent. */
export interface ReceivingWatch {
    /** Product-local opaque watch identifier. */
    id: string;
    /** Canonical lowercase 32-byte chain genesis hash. */
    genesis: string;
    /** Exact source channel, encoded as a canonical lowercase 32-byte hash. */
    channel: string;
    /** One to four selected topics; every topic must occur in the signed header. */
    topics: Array<string>;
    /** Approved Ed25519 public keys in canonical lowercase hex. */
    senders: Array<string>;
    /** Expiration in Unix milliseconds, bounded to a JavaScript safe integer. */
    expiresAt: bigint;
    /** Unix milliseconds before which delivery is muted; `u64::MAX` means forever. */
    mutedUntil: bigint;
    /** Product-relative activation route, retained locally and never relayed. */
    route: string;
}
export declare const ReceivingWatch: S.Codec<ReceivingWatch>;
/** A registered ring-VRF key entry. */
export interface RegisteredRingVrfKey {
    /** Stable public name of the key. */
    handle: ProductAccountId;
    /** Rings the owning product declared this key for. */
    rings: Array<RingLocation>;
    /** Present when the caller owns the key or requested/granted disclosure. */
    publicKey?: HexString;
}
export declare const RegisteredRingVrfKey: S.Codec<RegisteredRingVrfKey>;
/** Versioned envelope for [`RemoteChainHeadBodyError`]. */
export type VersionedRemoteChainHeadBodyError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteChainHeadBodyError: S.Codec<VersionedRemoteChainHeadBodyError>;
/** Versioned envelope for [`RemoteChainHeadBodyRequest`]. */
export type VersionedRemoteChainHeadBodyRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainHeadBodyRequest;
};
export declare const VersionedRemoteChainHeadBodyRequest: S.Codec<VersionedRemoteChainHeadBodyRequest>;
/** Versioned envelope for [`RemoteChainHeadBodyResponse`]. */
export type VersionedRemoteChainHeadBodyResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainHeadBodyResponse;
};
export declare const VersionedRemoteChainHeadBodyResponse: S.Codec<VersionedRemoteChainHeadBodyResponse>;
/** Versioned envelope for [`RemoteChainHeadCallError`]. */
export type VersionedRemoteChainHeadCallError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteChainHeadCallError: S.Codec<VersionedRemoteChainHeadCallError>;
/** Versioned envelope for [`RemoteChainHeadCallRequest`]. */
export type VersionedRemoteChainHeadCallRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainHeadCallRequest;
};
export declare const VersionedRemoteChainHeadCallRequest: S.Codec<VersionedRemoteChainHeadCallRequest>;
/** Versioned envelope for [`RemoteChainHeadCallResponse`]. */
export type VersionedRemoteChainHeadCallResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainHeadCallResponse;
};
export declare const VersionedRemoteChainHeadCallResponse: S.Codec<VersionedRemoteChainHeadCallResponse>;
/** Versioned envelope for [`RemoteChainHeadContinueError`]. */
export type VersionedRemoteChainHeadContinueError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteChainHeadContinueError: S.Codec<VersionedRemoteChainHeadContinueError>;
/** Versioned envelope for [`RemoteChainHeadContinueRequest`]. */
export type VersionedRemoteChainHeadContinueRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainHeadContinueRequest;
};
export declare const VersionedRemoteChainHeadContinueRequest: S.Codec<VersionedRemoteChainHeadContinueRequest>;
/** Versioned envelope for [`RemoteChainHeadContinueResponse`]. */
export type VersionedRemoteChainHeadContinueResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedRemoteChainHeadContinueResponse: S.Codec<VersionedRemoteChainHeadContinueResponse>;
/** Versioned envelope for [`RemoteChainHeadFollowError`]. */
export type VersionedRemoteChainHeadFollowError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteChainHeadFollowError: S.Codec<VersionedRemoteChainHeadFollowError>;
/** Versioned envelope for [`RemoteChainHeadFollowItem`]. */
export type VersionedRemoteChainHeadFollowItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainHeadFollowItem;
};
export declare const VersionedRemoteChainHeadFollowItem: S.Codec<VersionedRemoteChainHeadFollowItem>;
/** Versioned envelope for [`RemoteChainHeadFollowRequest`]. */
export type VersionedRemoteChainHeadFollowRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainHeadFollowRequest;
};
export declare const VersionedRemoteChainHeadFollowRequest: S.Codec<VersionedRemoteChainHeadFollowRequest>;
/** Versioned envelope for [`RemoteChainHeadHeaderError`]. */
export type VersionedRemoteChainHeadHeaderError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteChainHeadHeaderError: S.Codec<VersionedRemoteChainHeadHeaderError>;
/** Versioned envelope for [`RemoteChainHeadHeaderRequest`]. */
export type VersionedRemoteChainHeadHeaderRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainHeadHeaderRequest;
};
export declare const VersionedRemoteChainHeadHeaderRequest: S.Codec<VersionedRemoteChainHeadHeaderRequest>;
/** Versioned envelope for [`RemoteChainHeadHeaderResponse`]. */
export type VersionedRemoteChainHeadHeaderResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainHeadHeaderResponse;
};
export declare const VersionedRemoteChainHeadHeaderResponse: S.Codec<VersionedRemoteChainHeadHeaderResponse>;
/** Versioned envelope for [`RemoteChainHeadStopOperationError`]. */
export type VersionedRemoteChainHeadStopOperationError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteChainHeadStopOperationError: S.Codec<VersionedRemoteChainHeadStopOperationError>;
/** Versioned envelope for [`RemoteChainHeadStopOperationRequest`]. */
export type VersionedRemoteChainHeadStopOperationRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainHeadStopOperationRequest;
};
export declare const VersionedRemoteChainHeadStopOperationRequest: S.Codec<VersionedRemoteChainHeadStopOperationRequest>;
/** Versioned envelope for [`RemoteChainHeadStopOperationResponse`]. */
export type VersionedRemoteChainHeadStopOperationResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedRemoteChainHeadStopOperationResponse: S.Codec<VersionedRemoteChainHeadStopOperationResponse>;
/** Versioned envelope for [`RemoteChainHeadStorageError`]. */
export type VersionedRemoteChainHeadStorageError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteChainHeadStorageError: S.Codec<VersionedRemoteChainHeadStorageError>;
/** Versioned envelope for [`RemoteChainHeadStorageRequest`]. */
export type VersionedRemoteChainHeadStorageRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainHeadStorageRequest;
};
export declare const VersionedRemoteChainHeadStorageRequest: S.Codec<VersionedRemoteChainHeadStorageRequest>;
/** Versioned envelope for [`RemoteChainHeadStorageResponse`]. */
export type VersionedRemoteChainHeadStorageResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainHeadStorageResponse;
};
export declare const VersionedRemoteChainHeadStorageResponse: S.Codec<VersionedRemoteChainHeadStorageResponse>;
/** Versioned envelope for [`RemoteChainHeadUnpinError`]. */
export type VersionedRemoteChainHeadUnpinError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteChainHeadUnpinError: S.Codec<VersionedRemoteChainHeadUnpinError>;
/** Versioned envelope for [`RemoteChainHeadUnpinRequest`]. */
export type VersionedRemoteChainHeadUnpinRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainHeadUnpinRequest;
};
export declare const VersionedRemoteChainHeadUnpinRequest: S.Codec<VersionedRemoteChainHeadUnpinRequest>;
/** Versioned envelope for [`RemoteChainHeadUnpinResponse`]. */
export type VersionedRemoteChainHeadUnpinResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedRemoteChainHeadUnpinResponse: S.Codec<VersionedRemoteChainHeadUnpinResponse>;
/** Versioned envelope for [`RemoteChainInfoError`]. */
export type VersionedRemoteChainInfoError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainInfoError;
};
export declare const VersionedRemoteChainInfoError: S.Codec<VersionedRemoteChainInfoError>;
/** Versioned envelope for [`RemoteChainInfoRequest`]. */
export type VersionedRemoteChainInfoRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainInfoRequest;
};
export declare const VersionedRemoteChainInfoRequest: S.Codec<VersionedRemoteChainInfoRequest>;
/** Versioned envelope for [`RemoteChainInfoResponse`]. */
export type VersionedRemoteChainInfoResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainInfoResponse;
};
export declare const VersionedRemoteChainInfoResponse: S.Codec<VersionedRemoteChainInfoResponse>;
/** Versioned envelope for [`RemoteChainSpecChainNameError`]. */
export type VersionedRemoteChainSpecChainNameError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteChainSpecChainNameError: S.Codec<VersionedRemoteChainSpecChainNameError>;
/** Versioned envelope for [`RemoteChainSpecChainNameRequest`]. */
export type VersionedRemoteChainSpecChainNameRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainSpecChainNameRequest;
};
export declare const VersionedRemoteChainSpecChainNameRequest: S.Codec<VersionedRemoteChainSpecChainNameRequest>;
/** Versioned envelope for [`RemoteChainSpecChainNameResponse`]. */
export type VersionedRemoteChainSpecChainNameResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainSpecChainNameResponse;
};
export declare const VersionedRemoteChainSpecChainNameResponse: S.Codec<VersionedRemoteChainSpecChainNameResponse>;
/** Versioned envelope for [`RemoteChainSpecGenesisHashError`]. */
export type VersionedRemoteChainSpecGenesisHashError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteChainSpecGenesisHashError: S.Codec<VersionedRemoteChainSpecGenesisHashError>;
/** Versioned envelope for [`RemoteChainSpecGenesisHashRequest`]. */
export type VersionedRemoteChainSpecGenesisHashRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainSpecGenesisHashRequest;
};
export declare const VersionedRemoteChainSpecGenesisHashRequest: S.Codec<VersionedRemoteChainSpecGenesisHashRequest>;
/** Versioned envelope for [`RemoteChainSpecGenesisHashResponse`]. */
export type VersionedRemoteChainSpecGenesisHashResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainSpecGenesisHashResponse;
};
export declare const VersionedRemoteChainSpecGenesisHashResponse: S.Codec<VersionedRemoteChainSpecGenesisHashResponse>;
/** Versioned envelope for [`RemoteChainSpecPropertiesError`]. */
export type VersionedRemoteChainSpecPropertiesError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteChainSpecPropertiesError: S.Codec<VersionedRemoteChainSpecPropertiesError>;
/** Versioned envelope for [`RemoteChainSpecPropertiesRequest`]. */
export type VersionedRemoteChainSpecPropertiesRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainSpecPropertiesRequest;
};
export declare const VersionedRemoteChainSpecPropertiesRequest: S.Codec<VersionedRemoteChainSpecPropertiesRequest>;
/** Versioned envelope for [`RemoteChainSpecPropertiesResponse`]. */
export type VersionedRemoteChainSpecPropertiesResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainSpecPropertiesResponse;
};
export declare const VersionedRemoteChainSpecPropertiesResponse: S.Codec<VersionedRemoteChainSpecPropertiesResponse>;
/** Versioned envelope for [`RemoteChainTransactionBroadcastError`]. */
export type VersionedRemoteChainTransactionBroadcastError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteChainTransactionBroadcastError: S.Codec<VersionedRemoteChainTransactionBroadcastError>;
/** Versioned envelope for [`RemoteChainTransactionBroadcastRequest`]. */
export type VersionedRemoteChainTransactionBroadcastRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainTransactionBroadcastRequest;
};
export declare const VersionedRemoteChainTransactionBroadcastRequest: S.Codec<VersionedRemoteChainTransactionBroadcastRequest>;
/** Versioned envelope for [`RemoteChainTransactionBroadcastResponse`]. */
export type VersionedRemoteChainTransactionBroadcastResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainTransactionBroadcastResponse;
};
export declare const VersionedRemoteChainTransactionBroadcastResponse: S.Codec<VersionedRemoteChainTransactionBroadcastResponse>;
/** Versioned envelope for [`RemoteChainTransactionStopError`]. */
export type VersionedRemoteChainTransactionStopError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteChainTransactionStopError: S.Codec<VersionedRemoteChainTransactionStopError>;
/** Versioned envelope for [`RemoteChainTransactionStopRequest`]. */
export type VersionedRemoteChainTransactionStopRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteChainTransactionStopRequest;
};
export declare const VersionedRemoteChainTransactionStopRequest: S.Codec<VersionedRemoteChainTransactionStopRequest>;
/** Versioned envelope for [`RemoteChainTransactionStopResponse`]. */
export type VersionedRemoteChainTransactionStopResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedRemoteChainTransactionStopResponse: S.Codec<VersionedRemoteChainTransactionStopResponse>;
/**
 * One remote-operation permission requested by the product (RFC 0002).
 *
 * `ChainSubmit`, `PreimageSubmit`, `StatementSubmit` and `BalanceAccess`
 * are also triggered implicitly by the corresponding business calls when not
 * yet granted.
 * `JamPeers` is triggered by `JamPeerTransport::dial` when not yet granted.
 */
export type RemotePermission = 
/**
 * Outbound HTTP/WebSocket access to a set of domains. External navigation
 * uses [`HostDevicePermissionRequest::OpenUrl`] instead.
 */
{
    tag: "Remote";
    value: {
        domains: Array<string>;
    };
}
/**
 * WebRTC access.
 *
 * The container authorizes each peer connection through Rust before its
 * first network method. Later methods on that connection share the same
 * decision, so a one-use grant permits one connection. New connections
 * check current permissions without requiring a page reload.
 *
 * Camera and microphone capture is gated by the OS permission prompts and
 * [`HostDevicePermissionRequest`], not by this permission.
 */
 | {
    tag: "WebRtc";
    value?: undefined;
}
/** Submitting transactions on behalf of the user via `remote_chain_transaction_broadcast`. */
 | {
    tag: "ChainSubmit";
    value?: undefined;
}
/** Submitting preimages on behalf of the user via `remote_preimage_submit`. */
 | {
    tag: "PreimageSubmit";
    value?: undefined;
}
/** Submitting statements on behalf of the user via `remote_statement_store_submit`. */
 | {
    tag: "StatementSubmit";
    value?: undefined;
}
/**
 * Seeing the user's payment balance through `payment.balanceSubscribe`,
 * and learning that a payment request was refused for the balance rather
 * than by the user.
 */
 | {
    tag: "BalanceAccess";
    value?: undefined;
}
/**
 * Reading the NFT purses of an owner other than the caller: listing them,
 * querying their items and creating item keys in them. A grant covers
 * that owner only.
 */
 | {
    tag: "NftPurseRead";
    value: {
        owner: NftPurseOwner;
    };
}
/**
 * Peer access over JAMNP-S QUIC/WebTransport, authorized for the full
 * genesis hash through the `JamPeerTransport` service.
 *
 * The app names endpoints and pinned keys. Native QUIC negotiates the
 * genesis-derived ALPN; WebTransport negotiates HTTP/3. Neither proves
 * chain membership. The guest must verify chain data itself. The grant
 * carries no host account, signing or submission authority and does not
 * restrict which framed protocol messages the guest sends.
 */
 | {
    tag: "JamPeers";
    value: {
        genesis: HexString;
    };
}
/**
 * Host-owned Media calling, scoped to the authenticated network and account.
 *
 * Receive-only sessions also require Calling. Camera and microphone need
 * separate capture grants, and only the trusted screen picker can select a screen.
 */
 | {
    tag: "Calling";
    value?: undefined;
}
/**
 * Experimental host-custodied validator signing.
 * Scope is one trusted account and execution; artifacts need host consent.
 */
 | {
    tag: "Validator";
    value: {
        genesis: HexString;
        account: HexString;
        execution: string;
    };
};
export declare const RemotePermission: S.Codec<RemotePermission>;
/** Versioned envelope for [`RemotePermissionError`]. */
export type VersionedRemotePermissionError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemotePermissionError: S.Codec<VersionedRemotePermissionError>;
/** Versioned envelope for [`RemotePermissionRequest`]. */
export type VersionedRemotePermissionRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemotePermissionRequest;
};
export declare const VersionedRemotePermissionRequest: S.Codec<VersionedRemotePermissionRequest>;
/** Versioned envelope for [`RemotePermissionResponse`]. */
export type VersionedRemotePermissionResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemotePermissionResponse;
};
export declare const VersionedRemotePermissionResponse: S.Codec<VersionedRemotePermissionResponse>;
/** Versioned envelope for [`RemotePreimageLookupSubscribeError`]. */
export type VersionedRemotePreimageLookupSubscribeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemotePreimageLookupSubscribeError: S.Codec<VersionedRemotePreimageLookupSubscribeError>;
/** Versioned envelope for [`RemotePreimageLookupSubscribeItem`]. */
export type VersionedRemotePreimageLookupSubscribeItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemotePreimageLookupSubscribeItem;
};
export declare const VersionedRemotePreimageLookupSubscribeItem: S.Codec<VersionedRemotePreimageLookupSubscribeItem>;
/** Versioned envelope for [`RemotePreimageLookupSubscribeRequest`]. */
export type VersionedRemotePreimageLookupSubscribeRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemotePreimageLookupSubscribeRequest;
};
export declare const VersionedRemotePreimageLookupSubscribeRequest: S.Codec<VersionedRemotePreimageLookupSubscribeRequest>;
/** Versioned envelope for [`RemotePreimageSubmitRequest`]. */
export type VersionedRemotePreimageSubmitRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HexString;
};
export declare const VersionedRemotePreimageSubmitRequest: S.Codec<VersionedRemotePreimageSubmitRequest>;
/** Versioned envelope for [`RemotePreimageSubmitResponse`]. */
export type VersionedRemotePreimageSubmitResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: HexString;
};
export declare const VersionedRemotePreimageSubmitResponse: S.Codec<VersionedRemotePreimageSubmitResponse>;
/** Versioned envelope for [`RemoteStatementStoreCreateProofAuthorizedError`]. */
export type VersionedRemoteStatementStoreCreateProofAuthorizedError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteStatementStoreCreateProofError;
};
export declare const VersionedRemoteStatementStoreCreateProofAuthorizedError: S.Codec<VersionedRemoteStatementStoreCreateProofAuthorizedError>;
/** Versioned envelope for [`RemoteStatementStoreCreateProofAuthorizedRequest`]. */
export type VersionedRemoteStatementStoreCreateProofAuthorizedRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: Statement;
};
export declare const VersionedRemoteStatementStoreCreateProofAuthorizedRequest: S.Codec<VersionedRemoteStatementStoreCreateProofAuthorizedRequest>;
/** Versioned envelope for [`RemoteStatementStoreCreateProofAuthorizedResponse`]. */
export type VersionedRemoteStatementStoreCreateProofAuthorizedResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteStatementStoreCreateProofResponse;
};
export declare const VersionedRemoteStatementStoreCreateProofAuthorizedResponse: S.Codec<VersionedRemoteStatementStoreCreateProofAuthorizedResponse>;
/** Versioned envelope for [`RemoteStatementStoreCreateProofError`]. */
export type VersionedRemoteStatementStoreCreateProofError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteStatementStoreCreateProofError;
};
export declare const VersionedRemoteStatementStoreCreateProofError: S.Codec<VersionedRemoteStatementStoreCreateProofError>;
/** Versioned envelope for [`RemoteStatementStoreCreateProofRequest`]. */
export type VersionedRemoteStatementStoreCreateProofRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteStatementStoreCreateProofRequest;
};
export declare const VersionedRemoteStatementStoreCreateProofRequest: S.Codec<VersionedRemoteStatementStoreCreateProofRequest>;
/** Versioned envelope for [`RemoteStatementStoreCreateProofResponse`]. */
export type VersionedRemoteStatementStoreCreateProofResponse = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteStatementStoreCreateProofResponse;
};
export declare const VersionedRemoteStatementStoreCreateProofResponse: S.Codec<VersionedRemoteStatementStoreCreateProofResponse>;
/** Versioned envelope for [`RemoteStatementStoreSubmitError`]. */
export type VersionedRemoteStatementStoreSubmitError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteStatementStoreSubmitError: S.Codec<VersionedRemoteStatementStoreSubmitError>;
/** Versioned envelope for [`RemoteStatementStoreSubmitRequest`]. */
export type VersionedRemoteStatementStoreSubmitRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: SignedStatement;
};
export declare const VersionedRemoteStatementStoreSubmitRequest: S.Codec<VersionedRemoteStatementStoreSubmitRequest>;
/** Versioned envelope for [`RemoteStatementStoreSubmitResponse`]. */
export type VersionedRemoteStatementStoreSubmitResponse = 
/** Version 1 (no payload). */
{
    tag: "V1";
    value?: undefined;
};
export declare const VersionedRemoteStatementStoreSubmitResponse: S.Codec<VersionedRemoteStatementStoreSubmitResponse>;
/** Versioned envelope for [`RemoteStatementStoreSubscribeError`]. */
export type VersionedRemoteStatementStoreSubscribeError = 
/** Version 1 payload. */
{
    tag: "V1";
    value: GenericError;
};
export declare const VersionedRemoteStatementStoreSubscribeError: S.Codec<VersionedRemoteStatementStoreSubscribeError>;
/** Versioned envelope for [`RemoteStatementStoreSubscribeItem`]. */
export type VersionedRemoteStatementStoreSubscribeItem = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteStatementStoreSubscribeItem;
};
export declare const VersionedRemoteStatementStoreSubscribeItem: S.Codec<VersionedRemoteStatementStoreSubscribeItem>;
/** Versioned envelope for [`RemoteStatementStoreSubscribeRequest`]. */
export type VersionedRemoteStatementStoreSubscribeRequest = 
/** Version 1 payload. */
{
    tag: "V1";
    value: RemoteStatementStoreSubscribeRequest;
};
export declare const VersionedRemoteStatementStoreSubscribeRequest: S.Codec<VersionedRemoteStatementStoreSubscribeRequest>;
/**
 * A node in a product-rendered tree. Container variants recurse through
 * `children`.
 */
export type RendererNode = 
/** Draws nothing. */
{
    tag: "Nil";
    value?: undefined;
}
/** A text run. */
 | {
    tag: "String";
    value: {
        text: string;
    };
}
/** Generic container. */
 | {
    tag: "Box";
    value: {
        modifiers: Array<Modifier>;
        props: BoxProps;
        children: Array<RendererNode>;
    };
}
/** Vertical layout. */
 | {
    tag: "Column";
    value: {
        modifiers: Array<Modifier>;
        props: ColumnProps;
        children: Array<RendererNode>;
    };
}
/** Horizontal layout. */
 | {
    tag: "Row";
    value: {
        modifiers: Array<Modifier>;
        props: RowProps;
        children: Array<RendererNode>;
    };
}
/**
 * Flexible space: shares out what its stack has left, unless sized along
 * the stack's axis.
 */
 | {
    tag: "Spacer";
    value: {
        modifiers: Array<Modifier>;
    };
}
/** Styled text. */
 | {
    tag: "Text";
    value: {
        modifiers: Array<Modifier>;
        props: TextProps;
        children: Array<RendererNode>;
    };
}
/** Interactive button, as wide as the space it is given unless sized. */
 | {
    tag: "Button";
    value: {
        modifiers: Array<Modifier>;
        props: ButtonProps;
        children: Array<RendererNode>;
    };
}
/** Single-line text input. */
 | {
    tag: "TextField";
    value: {
        modifiers: Array<Modifier>;
        props: TextFieldProps;
    };
}
/**
 * Image, sized by modifiers. Without any it takes its natural size, one
 * image pixel to a point.
 */
 | {
    tag: "Image";
    value: {
        modifiers: Array<Modifier>;
        props: ImageProps;
    };
}
/**
 * Draws its children, then runs its layers over them, as the materials
 * RFC defines. As large as its children, which it places at the top start
 * like a `Box`.
 */
 | {
    tag: "Materials";
    value: {
        props: MaterialsProps;
        children: Array<RendererNode>;
    };
};
export declare const RendererNode: S.Codec<RendererNode>;
/** Error from [`crate::api::ResourceAllocation::request`]. */
export type ResourceAllocationError = 
/** Catch-all. */
{
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const ResourceAllocationError: S.Codec<ResourceAllocationError>;
/**
 * Locates a ring for ring VRF operations using only identifiers that are
 * stable across membership changes.
 */
export interface RingLocation {
    /** Genesis hash of the chain hosting the ring. */
    chainId: HexString;
    /** Path addressing the ring within the chain. */
    junctions: Array<RingLocationJunction>;
}
export declare const RingLocation: S.Codec<RingLocation>;
/** A single step in a [`RingLocation`] path, addressing a ring within a chain. */
export type RingLocationJunction = 
/** Pallet instance hosting the ring collection. */
{
    tag: "PalletInstance";
    value: number;
}
/** Ring collection identifier within the pallet. */
 | {
    tag: "CollectionId";
    value: HexString;
};
export declare const RingLocationJunction: S.Codec<RingLocationJunction>;
/** How much of a registry entry the caller asks for. */
export type RingVrfKeyDisclosure = "Anonymized" | "PublicKey";
export declare const RingVrfKeyDisclosure: S.Codec<RingVrfKeyDisclosure>;
/** Properties of a `Row`. */
export interface RowProps {
    /** Cross-axis alignment of children. */
    verticalAlignment?: VerticalAlignment;
    /**
     * Main-axis distribution of the width the row was given. Children have no
     * gap between them, and a row with no width of its own hugs them.
     */
    horizontalArrangement?: Arrangement;
}
export declare const RowProps: S.Codec<RowProps>;
/** One entry of a runtime's supported API list. */
export interface RuntimeApi {
    /** Runtime API name. */
    name: string;
    /** Runtime API version. */
    version: number;
}
export declare const RuntimeApi: S.Codec<RuntimeApi>;
/** Runtime version information for a block's runtime. */
export interface RuntimeSpec {
    /** Specification name. */
    specName: string;
    /** Implementation name. */
    implName: string;
    /** Spec version number. */
    specVersion: number;
    /** Implementation version. */
    implVersion: number;
    /** Transaction format version. */
    transactionVersion?: number;
    /** Supported runtime APIs. */
    apis: Array<RuntimeApi>;
}
export declare const RuntimeSpec: S.Codec<RuntimeSpec>;
/** Runtime attached to follow events, either a decoded spec or a decode error. */
export type RuntimeType = 
/** Runtime spec decoded successfully. */
{
    tag: "Valid";
    value: RuntimeSpec;
}
/** The runtime could not be decoded. */
 | {
    tag: "Invalid";
    value: {
        error: string;
    };
};
export declare const RuntimeType: S.Codec<RuntimeType>;
/**
 * How a scan ended.
 *
 * A dismissal is an outcome rather than an error, because it is worth
 * offering again.
 */
export type ScanOutcome = 
/** The user scanned a code the request accepts. */
{
    tag: "Scanned";
    value: {
        text: string;
        format: CodeFormat;
    };
}
/** The user closed the viewfinder without scanning. */
 | {
    tag: "Dismissed";
    value?: undefined;
};
export declare const ScanOutcome: S.Codec<ScanOutcome>;
/** Outline of a background or border. */
export type Shape = 
/** Rounded corners with the given radius. */
{
    tag: "Rounded";
    value: Size;
}
/** Circular shape. */
 | {
    tag: "Circle";
    value?: undefined;
}
/** Square corners. */
 | {
    tag: "Square";
    value?: undefined;
};
export declare const Shape: S.Codec<Shape>;
/** A statement with a required (not optional) proof. */
export interface SignedStatement {
    /** Required cryptographic proof. */
    proof: StatementProof;
    /** Optional decryption key. */
    decryptionKey?: HexString;
    /** Optional Unix timestamp expiry. */
    expiry?: bigint;
    /** Optional channel. */
    channel?: HexString;
    /** [u8; 32] tags. */
    topics: Array<HexString>;
    /** Optional data payload. */
    data?: HexString;
}
export declare const SignedStatement: S.Codec<SignedStatement>;
/** A size in logical pixels, SCALE-encoded as `Compact<u64>`. */
export type Size = number | bigint;
export declare const Size: S.Codec<Size>;
/** A statement with optional proof and metadata. */
export interface Statement {
    /** Optional cryptographic proof. */
    proof?: StatementProof;
    /** Optional decryption key. */
    decryptionKey?: HexString;
    /** Optional Unix timestamp expiry. */
    expiry?: bigint;
    /** Optional channel. */
    channel?: HexString;
    /** [u8; 32] tags. */
    topics: Array<HexString>;
    /** Optional data payload. */
    data?: HexString;
}
export declare const Statement: S.Codec<Statement>;
/** Cryptographic proof for a statement. */
export type StatementProof = 
/** Sr25519 signature proof. */
{
    tag: "Sr25519";
    value: {
        signature: HexString;
        signer: HexString;
    };
}
/** Ed25519 signature proof. */
 | {
    tag: "Ed25519";
    value: {
        signature: HexString;
        signer: HexString;
    };
}
/** ECDSA signature proof. */
 | {
    tag: "Ecdsa";
    value: {
        signature: HexString;
        signer: HexString;
    };
}
/** On-chain event proof. */
 | {
    tag: "OnChain";
    value: {
        who: HexString;
        blockHash: HexString;
        event: bigint;
    };
};
export declare const StatementProof: S.Codec<StatementProof>;
/** Topic a statement-store statement is published under. */
export type StatementTopic = HexString;
export declare const StatementTopic: S.Codec<StatementTopic>;
/** A single key query within a chain-head storage request. */
export interface StorageQueryItem {
    /** Storage key to query. */
    key: HexString;
    /** What to return. */
    queryType: StorageQueryType;
}
export declare const StorageQueryItem: S.Codec<StorageQueryItem>;
/** What a chain-head storage query returns for a key. */
export type StorageQueryType = "Value" | "Hash" | "ClosestDescendantMerkleValue" | "DescendantsValues" | "DescendantsHashes";
export declare const StorageQueryType: S.Codec<StorageQueryType>;
/** Result for one queried storage key. */
export interface StorageResultItem {
    /** The queried key. */
    key: HexString;
    /** Value, if requested. */
    value?: HexString;
    /** Hash, if requested. */
    hash?: HexString;
    /** Merkle value, if requested. */
    closestDescendantMerkleValue?: HexString;
}
export declare const StorageResultItem: S.Codec<StorageResultItem>;
/** Properties of a `TextField`. */
export interface TextFieldProps {
    /** Current value. */
    text: string;
    /** Shown when the value is empty. */
    placeholder?: string;
    /** Field label. */
    label?: string;
    /** Whether the field accepts input. Absent leaves the default to the host. */
    enabled?: boolean;
    /**
     * Action triggered on every value change. The action carries the new
     * value as UTF-8 bytes, with no length prefix.
     */
    valueChangeAction?: string;
}
export declare const TextFieldProps: S.Codec<TextFieldProps>;
/** Properties of a `Text`. */
export interface TextProps {
    /** Typography preset. */
    style?: TypographyStyle;
    /** Text color. */
    color?: ColorToken;
}
export declare const TextProps: S.Codec<TextProps>;
/** Identifies a named theme. */
export type ThemeName = 
/** A custom named theme. */
{
    tag: "Custom";
    value: string;
}
/** The host's default theme. */
 | {
    tag: "Default";
    value?: undefined;
};
export declare const ThemeName: S.Codec<ThemeName>;
/** Light or dark variant. */
export type ThemeVariant = "Light" | "Dark";
export declare const ThemeVariant: S.Codec<ThemeVariant>;
/** A signed extension for a transaction payload. */
export interface TxPayloadExtension {
    /** Extension name (e.g., `"CheckSpecVersion"`). */
    id: string;
    /** SCALE-encoded extra data (in extrinsic body). */
    extra: HexString;
    /** SCALE-encoded implicit data (signed, not in body). */
    additionalSigned: HexString;
}
export declare const TxPayloadExtension: S.Codec<TxPayloadExtension>;
/** Typography presets, resolved by the host's design system. */
export type TypographyStyle = "HeadlineLarge" | "TitleMediumRegular" | "BodyLargeRegular" | "BodyMediumRegular" | "BodySmallRegular";
export declare const TypographyStyle: S.Codec<TypographyStyle>;
/** User's authentication state. */
export type HostAccountConnectionStatusSubscribeItem = "Disconnected" | "Connected";
export declare const HostAccountConnectionStatusSubscribeItem: S.Codec<HostAccountConnectionStatusSubscribeItem>;
/** Error returned when ring VRF proof creation fails. */
export type HostAccountCreateProofError = 
/** Ring not available at the specified location. */
{
    tag: "RingNotFound";
    value?: undefined;
}
/** The registered member key is not a member of the requested ring. */
 | {
    tag: "NotMember";
    value?: undefined;
}
/** The key handle is not registered. */
 | {
    tag: "KeyNotRegistered";
    value?: undefined;
}
/** The key handle is not registered for the requested ring. */
 | {
    tag: "KeyNotInRing";
    value?: undefined;
}
/** The foreign key owner has not allowlisted the caller. */
 | {
    tag: "NotAllowlisted";
    value?: undefined;
}
/** User or host rejected. */
 | {
    tag: "Rejected";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostAccountCreateProofError: S.Codec<HostAccountCreateProofError>;
/** Request to create a ring VRF proof. */
export interface HostAccountCreateProofRequest {
    /** Ring-VRF key handle naming the member key to use. */
    keyHandle: ProductAccountId;
    /** Product-scoped context the derived alias is bound to. */
    context: ProductProofContext;
    /** Ring to generate the proof against. */
    ringLocation: RingLocation;
    /** Opaque message bound into the proof. */
    message: HexString;
}
export declare const HostAccountCreateProofRequest: S.Codec<HostAccountCreateProofRequest>;
/**
 * Response containing a ring VRF proof and the values needed to verify it
 * against a downstream precompile.
 */
export interface HostAccountCreateProofResponse {
    /** Variable-length ring VRF proof bytes. */
    proof: HexString;
    /** Alias derived for the request's context. */
    contextualAlias: ContextualAlias;
    /** Index of the selected member key within the ring. */
    ringIndex: number;
    /** Ring revision the proof was generated against. */
    ringRevision: number;
}
export declare const HostAccountCreateProofResponse: S.Codec<HostAccountCreateProofResponse>;
/** Error returned when contextual alias derivation fails. */
export type HostAccountGetAliasError = 
/** Ring not available at the specified location. */
{
    tag: "RingNotFound";
    value?: undefined;
}
/** The registered member key is not a member of the requested ring. */
 | {
    tag: "NotMember";
    value?: undefined;
}
/** The key handle is not registered. */
 | {
    tag: "KeyNotRegistered";
    value?: undefined;
}
/** The key handle is not registered for the requested ring. */
 | {
    tag: "KeyNotInRing";
    value?: undefined;
}
/** User or host rejected. */
 | {
    tag: "Rejected";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostAccountGetAliasError: S.Codec<HostAccountGetAliasError>;
/** Request to retrieve the contextual alias for a context and ring. */
export interface HostAccountGetAliasRequest {
    /** Ring-VRF key handle naming the member key to use. */
    keyHandle: ProductAccountId;
    /** Product-scoped context to derive the alias for. */
    context: ProductProofContext;
    /** Ring whose member key the host should use; matches `create_proof`. */
    ringLocation: RingLocation;
}
export declare const HostAccountGetAliasRequest: S.Codec<HostAccountGetAliasRequest>;
/** Error returned when credential/account requests fail. */
export type HostAccountGetError = 
/** User is not logged in. */
{
    tag: "NotConnected";
    value?: undefined;
}
/** User or host rejected the request. */
 | {
    tag: "Rejected";
    value?: undefined;
}
/** Domain identifier is invalid. */
 | {
    tag: "DomainNotValid";
    value?: undefined;
}
/** Catch-all error with reason. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostAccountGetError: S.Codec<HostAccountGetError>;
/** Request to retrieve a product-scoped account. */
export interface HostAccountGetRequest {
    /** Product account to retrieve. */
    productAccountId: ProductAccountId;
}
export declare const HostAccountGetRequest: S.Codec<HostAccountGetRequest>;
/** Response containing a product-scoped account. */
export interface HostAccountGetResponse {
    /** Retrieved product account. */
    account: ProductAccount;
}
export declare const HostAccountGetResponse: S.Codec<HostAccountGetResponse>;
/** Error returned when listing ring-VRF keys fails. */
export type HostAccountListRingVrfKeysError = 
/** User is not logged in. */
{
    tag: "NotConnected";
    value?: undefined;
}
/** User or host rejected. */
 | {
    tag: "Rejected";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostAccountListRingVrfKeysError: S.Codec<HostAccountListRingVrfKeysError>;
/** Request to list registered ring-VRF keys for an owner product. */
export interface HostAccountListRingVrfKeysRequest {
    /** Product whose registry entries should be listed. */
    owner: ProductId;
    /** Disclosure level requested by the caller. */
    disclosure: RingVrfKeyDisclosure;
}
export declare const HostAccountListRingVrfKeysRequest: S.Codec<HostAccountListRingVrfKeysRequest>;
/** Error returned when ring-VRF key registration fails. */
export type HostAccountRegisterRingVrfKeyError = 
/** User is not logged in. */
{
    tag: "NotConnected";
    value?: undefined;
}
/** Ring not available at the specified location. */
 | {
    tag: "RingNotFound";
    value?: undefined;
}
/** User or host rejected. */
 | {
    tag: "Rejected";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostAccountRegisterRingVrfKeyError: S.Codec<HostAccountRegisterRingVrfKeyError>;
/** Request to register a ring-VRF key owned by the calling product. */
export interface HostAccountRegisterRingVrfKeyRequest {
    /** Key derivation index within the caller's ring-VRF domain. */
    index: DerivationIndex;
    /** Ring this key is declared for. */
    ring: RingLocation;
}
export declare const HostAccountRegisterRingVrfKeyRequest: S.Codec<HostAccountRegisterRingVrfKeyRequest>;
/** Error returned when direct ring-VRF key signing fails. */
export type HostAccountRingVrfSignError = 
/** User is not logged in. */
{
    tag: "NotConnected";
    value?: undefined;
}
/** The key handle is not registered. */
 | {
    tag: "KeyNotRegistered";
    value?: undefined;
}
/** The foreign key owner has not allowlisted the caller. */
 | {
    tag: "NotAllowlisted";
    value?: undefined;
}
/** User or host rejected. */
 | {
    tag: "Rejected";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostAccountRingVrfSignError: S.Codec<HostAccountRingVrfSignError>;
/** Request to sign bytes with a registered ring-VRF key. */
export interface HostAccountRingVrfSignRequest {
    /** Registered key handle. */
    keyHandle: ProductAccountId;
    /** Opaque message to sign. */
    message: HexString;
}
export declare const HostAccountRingVrfSignRequest: S.Codec<HostAccountRingVrfSignRequest>;
/** Error returned when VRF signing fails. */
export type HostAccountSignVrfError = 
/** User is not logged in. */
{
    tag: "NotConnected";
    value?: undefined;
}
/** User or host rejected the signing confirmation. */
 | {
    tag: "Rejected";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostAccountSignVrfError: S.Codec<HostAccountSignVrfError>;
/**
 * Request to produce an sr25519 VRF signature from a product account over a
 * caller-supplied Merlin transcript.
 */
export interface HostAccountSignVrfRequest {
    /** Account whose key signs the VRF. */
    account: ProductAccountId;
    /** Root domain-separation label: `Transcript::new(transcript_label)`. */
    transcriptLabel: HexString;
    /** Transcript items replayed in order as `append_message(label, value)`. */
    items: Array<VrfTranscriptItem>;
}
export declare const HostAccountSignVrfRequest: S.Codec<HostAccountSignVrfRequest>;
/** Request to drop this product's reminder. */
export interface HostCancelNextGameRequest {
}
export declare const HostCancelNextGameRequest: S.Codec<HostCancelNextGameRequest>;
/** A chat action received from the host. */
export interface HostChatActionSubscribeItem {
    /** Room where the action occurred. */
    roomId: string;
    /** Peer who initiated the action. */
    peer: string;
    /** The action payload. */
    payload: ChatActionPayload;
}
export declare const HostChatActionSubscribeItem: S.Codec<HostChatActionSubscribeItem>;
/** Item containing the current chat rooms. */
export interface HostChatListSubscribeItem {
    /** Chat rooms the product participates in. */
    rooms: Array<ChatRoom>;
}
export declare const HostChatListSubscribeItem: S.Codec<HostChatListSubscribeItem>;
/** Chat message posting error. */
export type HostChatPostMessageError = 
/** Message exceeded size limit. */
{
    tag: "MessageTooLarge";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostChatPostMessageError: S.Codec<HostChatPostMessageError>;
/** Result of posting a message. */
export interface HostChatPostMessageResponse {
    /**
     * Host-assigned message id, and the correlation key for any action the
     * message carries: a trigger names it in [`ActionTrigger::message_id`].
     */
    messageId: string;
}
export declare const HostChatPostMessageResponse: S.Codec<HostChatPostMessageResponse>;
/** Chat bot registration error. */
export type HostChatRegisterBotError = 
/** Not allowed. */
{
    tag: "PermissionDenied";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostChatRegisterBotError: S.Codec<HostChatRegisterBotError>;
/** Request to register a chat bot. */
export interface HostChatRegisterBotRequest {
    /** Unique bot identifier. */
    botId: string;
    /** Bot display name. */
    name: string;
    /** URL or base64 image. */
    icon: string;
}
export declare const HostChatRegisterBotRequest: S.Codec<HostChatRegisterBotRequest>;
/** Result of a bot registration. */
export interface HostChatRegisterBotResponse {
    /** `New` or `Exists`. */
    status: ChatBotRegistrationStatus;
}
export declare const HostChatRegisterBotResponse: S.Codec<HostChatRegisterBotResponse>;
/** Room footer failure. */
export type HostChatSetRoomFooterError = 
/** The calling product created no room with this id. */
{
    tag: "UnknownRoom";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostChatSetRoomFooterError: S.Codec<HostChatSetRoomFooterError>;
/** Request to create a cheque from a local purse to a receivable. */
export interface HostCoinPaymentCreateChequeRequest {
    /** Source purse. */
    from: number;
    /** Destination receivable. */
    to: HexString;
    /** Payment amount. */
    amount: number;
}
export declare const HostCoinPaymentCreateChequeRequest: S.Codec<HostCoinPaymentCreateChequeRequest>;
/** Created cheque response. */
export interface HostCoinPaymentCreateChequeResponse {
    /** Encrypted cheque. */
    cheque: CoinPaymentCheque;
}
export declare const HostCoinPaymentCreateChequeResponse: S.Codec<HostCoinPaymentCreateChequeResponse>;
/** Request to create a new firewalled CoinPayment purse. */
export interface HostCoinPaymentCreatePurseRequest {
    /** Human-readable purse name. */
    name: string;
}
export declare const HostCoinPaymentCreatePurseRequest: S.Codec<HostCoinPaymentCreatePurseRequest>;
/** Created purse identifier. */
export interface HostCoinPaymentCreatePurseResponse {
    /** Assigned purse identifier. */
    purse: number;
}
export declare const HostCoinPaymentCreatePurseResponse: S.Codec<HostCoinPaymentCreatePurseResponse>;
/** Request to create a fresh receivable for a purse. */
export interface HostCoinPaymentCreateReceivableRequest {
    /** Target purse for future deposits. */
    into: number;
}
export declare const HostCoinPaymentCreateReceivableRequest: S.Codec<HostCoinPaymentCreateReceivableRequest>;
/** Created receivable response. */
export interface HostCoinPaymentCreateReceivableResponse {
    /** Receivable public key. */
    receivable: HexString;
}
export declare const HostCoinPaymentCreateReceivableResponse: S.Codec<HostCoinPaymentCreateReceivableResponse>;
/** Request to delete a purse after draining its balance. */
export interface HostCoinPaymentDeletePurseRequest {
    /** Purse to delete. */
    target: number;
    /** Purse that receives drained funds. */
    drainInto: number;
}
export declare const HostCoinPaymentDeletePurseRequest: S.Codec<HostCoinPaymentDeletePurseRequest>;
/** Request to deposit a cheque into the purse associated with its receivable. */
export interface HostCoinPaymentDepositRequest {
    /** Cheque to deposit. */
    cheque: CoinPaymentCheque;
}
export declare const HostCoinPaymentDepositRequest: S.Codec<HostCoinPaymentDepositRequest>;
/** Stream item for `host_coin_payment_listen_for`. */
export type HostCoinPaymentListenForItem = 
/** Handoff channel suitable for inclusion in an invoice. */
{
    tag: "Channel";
    value: CoinPaymentTransmissionChannel;
}
/** Cheque received through the handoff channel. */
 | {
    tag: "Cheque";
    value: CoinPaymentCheque;
};
export declare const HostCoinPaymentListenForItem: S.Codec<HostCoinPaymentListenForItem>;
/** Request to listen for a cheque delivered to a receivable. */
export interface HostCoinPaymentListenForRequest {
    /** Receivable to listen for. */
    receivable: HexString;
}
export declare const HostCoinPaymentListenForRequest: S.Codec<HostCoinPaymentListenForRequest>;
/** Request to query product-visible purse metadata. */
export interface HostCoinPaymentQueryPurseRequest {
    /** Purse to query. */
    purse: number;
}
export declare const HostCoinPaymentQueryPurseRequest: S.Codec<HostCoinPaymentQueryPurseRequest>;
/** Product-visible purse metadata response. */
export interface HostCoinPaymentQueryPurseResponse {
    /** Purse information. */
    info: CoinPaymentPurseInfo;
}
export declare const HostCoinPaymentQueryPurseResponse: S.Codec<HostCoinPaymentQueryPurseResponse>;
/** Request to transfer balance between local purses. */
export interface HostCoinPaymentRebalancePurseRequest {
    /** Source purse. */
    from: number;
    /** Destination purse. */
    to: number;
    /** Amount to move. */
    amount: number;
}
export declare const HostCoinPaymentRebalancePurseRequest: S.Codec<HostCoinPaymentRebalancePurseRequest>;
/** Request to refund coins associated with a receivable. */
export interface HostCoinPaymentRefundRequest {
    /** Receivable to refund. */
    receivable: HexString;
}
export declare const HostCoinPaymentRefundRequest: S.Codec<HostCoinPaymentRefundRequest>;
/**
 * Error returned by the contact picker.
 *
 * Neither a dismissal nor an empty contact list is an error; both are outcomes.
 * A host that serves no picker at all answers `Unsupported` at the framework
 * level rather than through this enum.
 */
export type HostContactsPickError = 
/** No active session. */
{
    tag: "NotConnected";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostContactsPickError: S.Codec<HostContactsPickError>;
/** Failure before a complete selection can be confirmed. */
export type HostContactsPickManyError = 
/** No active session, or the session changed while choosing. */
{
    tag: "NotConnected";
    value?: undefined;
}
/** The selection exceeds the bound or contains an unresolved handle. */
 | {
    tag: "InvalidSelection";
    value?: undefined;
}
/** The host could not complete the picker. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostContactsPickManyError: S.Codec<HostContactsPickManyError>;
/** Open the host's picker with the product's current selection. */
export interface HostContactsPickManyRequest {
    /**
     * At most 256 handles. Duplicates are ignored; an unresolved handle
     * rejects the entire request rather than changing the selected audience.
     */
    selected: Array<ContactHandle>;
}
export declare const HostContactsPickManyRequest: S.Codec<HostContactsPickManyRequest>;
/** The user's confirmed selection or reason no selection was made. */
export interface HostContactsPickManyResponse {
    /** How the picker ended. */
    outcome: ContactPickManyOutcome;
}
export declare const HostContactsPickManyResponse: S.Codec<HostContactsPickManyResponse>;
/**
 * Request to open the host's contact picker.
 *
 * Carries no arguments: the host owns the overlay, draws it from its own chat
 * contacts, and nothing the product supplies appears in it.
 */
export interface HostContactsPickRequest {
}
export declare const HostContactsPickRequest: S.Codec<HostContactsPickRequest>;
/** Outcome of a pick. */
export interface HostContactsPickResponse {
    /** How the pick ended. */
    outcome: ContactPickOutcome;
}
export declare const HostContactsPickResponse: S.Codec<HostContactsPickResponse>;
/** Placement failure, never the availability of any individual contact. */
export type HostContactsPlaceLabelsError = 
/** The host cannot draw labels over the product surface. */
{
    tag: "Unsupported";
    value?: undefined;
}
/** No active session, or it changed while placing labels. */
 | {
    tag: "NotConnected";
    value?: undefined;
}
/** The surface, slot count, slot ids or rectangles are invalid. */
 | {
    tag: "InvalidPlacement";
    value?: undefined;
}
/** The host could not place the labels. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostContactsPlaceLabelsError: S.Codec<HostContactsPlaceLabelsError>;
/** Replace the contact names drawn over a product's surface. */
export interface HostContactsPlaceLabelsRequest {
    /** Surface width in framebuffer pixels or web viewport CSS pixels, 1 to 16384. */
    surfaceWidth: number;
    /** Surface height in the same units, 1 to 16384. */
    surfaceHeight: number;
    /** At most 256 slots. Empty clears the previous placement. */
    slots: Array<ContactLabelSlot>;
}
export declare const HostContactsPlaceLabelsRequest: S.Codec<HostContactsPlaceLabelsRequest>;
/** Acknowledges placement without revealing any contact's name or availability. */
export interface HostContactsPlaceLabelsResponse {
}
export declare const HostContactsPlaceLabelsResponse: S.Codec<HostContactsPlaceLabelsResponse>;
/**
 * Request for the usernames of the chat contacts of the user.
 *
 * Carries no arguments: the host answers from the contacts it already holds,
 * with no prompt.
 */
export interface HostContactsUsernamesRequest {
}
export declare const HostContactsUsernamesRequest: S.Codec<HostContactsUsernamesRequest>;
/** The dotNS usernames of the unblocked chat contacts of the user. */
export interface HostContactsUsernamesResponse {
    /**
     * One username per contact, in host order, and empty when the user has no
     * contacts. A contact without a username is left out, and so is any name
     * the host holds that is not a bare dotNS label.
     *
     * Each entry is a bare dotNS label with no top-level domain, as the host
     * last stored it: a personhood name (`alice`) or a device name with its
     * two-digit index (`alice.07`).
     */
    usernames: Array<string>;
}
export declare const HostContactsUsernamesResponse: S.Codec<HostContactsUsernamesResponse>;
/** Transaction creation error. */
export type V01HostCreateTransactionError = 
/** Payload could not be deserialized. */
{
    tag: "FailedToDecode";
    value?: undefined;
}
/** User rejected. */
 | {
    tag: "Rejected";
    value?: undefined;
}
/** Unsupported payload version or extension. */
 | {
    tag: "NotSupported";
    value: {
        reason: string;
    };
}
/** Not authenticated. */
 | {
    tag: "PermissionDenied";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
}
/**
 * A contact handle is unknown, missing from the call, or used without
 * being declared. One error for all three, so it does not reveal whether
 * a handle is current.
 */
 | {
    tag: "UnknownContact";
    value?: undefined;
};
export declare const V01HostCreateTransactionError: S.Codec<V01HostCreateTransactionError>;
/** Response containing a created transaction. */
export interface HostCreateTransactionResponse {
    /**
     * SCALE-encoded transaction, signed unless the request supplied its own
     * V5 `VerifyMultiSignature` extension.
     */
    transaction: HexString;
}
export declare const HostCreateTransactionResponse: S.Codec<HostCreateTransactionResponse>;
/** Response containing a transaction created with a non-product account. */
export interface HostCreateTransactionWithLegacyAccountResponse {
    /**
     * SCALE-encoded transaction, signed unless the request supplied its own
     * V5 `VerifyMultiSignature` extension.
     */
    transaction: HexString;
}
export declare const HostCreateTransactionWithLegacyAccountResponse: S.Codec<HostCreateTransactionWithLegacyAccountResponse>;
/** Error from [`crate::api::Entropy::derive`] (RFC 0007). */
export type HostDeriveEntropyError = 
/** Catch-all. */
{
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostDeriveEntropyError: S.Codec<HostDeriveEntropyError>;
/**
 * Request to derive deterministic per-product entropy (RFC 0007).
 *
 * The host derives 32 bytes from product-scoped seed material and `context`.
 * Repeated calls with the same `context` for the same product yield the same
 * entropy.
 */
export interface HostDeriveEntropyRequest {
    /** Domain-separated derivation context. */
    context: HexString;
}
export declare const HostDeriveEntropyRequest: S.Codec<HostDeriveEntropyRequest>;
/** Response carrying 32 bytes of deterministically derived entropy. */
export interface HostDeriveEntropyResponse {
    /** 32 bytes of derived entropy. */
    entropy: HexString;
}
export declare const HostDeriveEntropyResponse: S.Codec<HostDeriveEntropyResponse>;
/**
 * Device-capability permission requested from the host (RFC 0002).
 *
 * Lasting grants and denials survive app restarts. A host may also offer a
 * one-use grant, held in memory until a permission-gated operation consumes it.
 *
 * That decision is about this product. The OS grant behind it belongs to the
 * host application and can move independently, so a host that can read OS
 * state has the capability resolve only while both allow it: a stored grant
 * whose OS grant was revoked answers `granted: false` without a prompt. An OS
 * grant that is merely undetermined does not change the answer, because the OS
 * resolves its own gate when the capability is used.
 */
export type HostDevicePermissionRequest = "Notifications" | "Camera" | "Microphone" | "Bluetooth" | "NFC" | "Location" | "Clipboard" | "OpenUrl" | "Biometrics" | "Motion";
export declare const HostDevicePermissionRequest: S.Codec<HostDevicePermissionRequest>;
/** Outcome of a device-permission request. */
export interface HostDevicePermissionResponse {
    /** Whether the permission was granted. */
    granted: boolean;
}
export declare const HostDevicePermissionResponse: S.Codec<HostDevicePermissionResponse>;
/** Card turn failure. */
export type HostExpandedCardSetBackShownError = 
/**
 * The Widget is not shown under its card right now, such as one the host
 * keeps loaded after the card closed.
 */
{
    tag: "NotPresented";
    value?: undefined;
}
/** The user is moving or turning the card; the request had no effect. */
 | {
    tag: "UserMoving";
    value?: undefined;
}
/** The card has no back to show right now. */
 | {
    tag: "NoBack";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostExpandedCardSetBackShownError: S.Codec<HostExpandedCardSetBackShownError>;
/** Request to turn the card under the calling Widget to one side. */
export interface HostExpandedCardSetBackShownRequest {
    /** `true` turns the back up, `false` turns the front up. */
    shown: boolean;
}
export declare const HostExpandedCardSetBackShownRequest: S.Codec<HostExpandedCardSetBackShownRequest>;
/** Face cover change failure. */
export type HostExpandedCardSetFaceShownError = 
/** The Widget is not shown under its card right now. */
{
    tag: "NotPresented";
    value?: undefined;
}
/** The user is moving or turning the card; the request had no effect. */
 | {
    tag: "UserMoving";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostExpandedCardSetFaceShownError: S.Codec<HostExpandedCardSetFaceShownError>;
/** Request to cover or uncover the face under the calling Widget. */
export interface HostExpandedCardSetFaceShownRequest {
    /**
     * `false` covers the face so its touches go to the Widget, `true` gives
     * them back to the face.
     */
    shown: boolean;
}
export declare const HostExpandedCardSetFaceShownRequest: S.Codec<HostExpandedCardSetFaceShownRequest>;
/** Request to query whether a feature is supported by the host. */
export type HostFeatureSupportedRequest = 
/** Ask whether the host can interact with the chain identified by genesis hash. */
{
    tag: "Chain";
    value: {
        genesisHash: HexString;
    };
}
/**
 * Ask whether the host draws materials of one format version, requiring
 * these features.
 */
 | {
    tag: "Materials";
    value: {
        formatVersion: number;
        features: Array<string>;
    };
};
export declare const HostFeatureSupportedRequest: S.Codec<HostFeatureSupportedRequest>;
/** Response to a feature-support query. */
export interface HostFeatureSupportedResponse {
    /** Whether the feature is supported. */
    supported: boolean;
}
export declare const HostFeatureSupportedResponse: S.Codec<HostFeatureSupportedResponse>;
/** Error from [`crate::api::FundingProvider::close_frame`]. */
export type HostFundingCloseFrameError = 
/** No open session with this id is assigned to the caller. */
{
    tag: "NotFound";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostFundingCloseFrameError: S.Codec<HostFundingCloseFrameError>;
/** Request to close the provider screen open for a session. */
export interface HostFundingCloseFrameRequest {
    /** Session the screen belongs to. */
    intent: string;
}
export declare const HostFundingCloseFrameRequest: S.Codec<HostFundingCloseFrameRequest>;
/** Error from [`crate::api::Funding::request`]. */
export type HostFundingError = 
/** User is not logged in. */
{
    tag: "NotConnected";
    value?: undefined;
}
/** The amount sought is zero. */
 | {
    tag: "InvalidAmount";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostFundingError: S.Codec<HostFundingError>;
/** Error from [`crate::api::FundingProvider::present_frame`]. */
export type HostFundingPresentFrameError = 
/** No open session with this id is assigned to the caller. */
{
    tag: "NotFound";
    value?: undefined;
}
/**
 * An App route that leaves the provider's App, or a page or return URL
 * that is not an https URL with a host, or that carries credentials.
 */
 | {
    tag: "InvalidUrl";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
}
/**
 * An App route from a provider that ships no App; such a provider shows
 * external pages instead.
 */
 | {
    tag: "NoApp";
    value?: undefined;
};
export declare const HostFundingPresentFrameError: S.Codec<HostFundingPresentFrameError>;
/** Request to show one of the provider's screens for a session. */
export interface HostFundingPresentFrameRequest {
    /** Session the screen belongs to. */
    intent: string;
    /** What the frame shows. */
    target: FundingFrameTarget;
}
export declare const HostFundingPresentFrameRequest: S.Codec<HostFundingPresentFrameRequest>;
/** Response of [`crate::api::FundingProvider::present_frame`]. */
export interface HostFundingPresentFrameResponse {
    /** How the screen closed. */
    outcome: FundingFrameOutcome;
}
export declare const HostFundingPresentFrameResponse: S.Codec<HostFundingPresentFrameResponse>;
/** Error from [`crate::api::FundingProvider::report`]. */
export type HostFundingReportError = 
/** No open session with this id is assigned to the caller. */
{
    tag: "NotFound";
    value?: undefined;
}
/**
 * The update does not follow the session's last one, or does not fit
 * its direction.
 */
 | {
    tag: "OutOfOrder";
    value?: undefined;
}
/**
 * The top-up or payment request it names was not started by the
 * caller with `payment.topUp` or `payment.request` for this session since
 * it was assigned, asks a different amount, or was already named.
 */
 | {
    tag: "NotStarted";
    value?: undefined;
}
/**
 * An update that breaks its limits: a `Progress` fact that does not fit
 * the session, such as a count past its total or a fact for another
 * rail; a text too long, on several lines or with control or invisible
 * characters; deposit instructions that name nothing to pay, have
 * expired or do not match the quote the user chose; or more `Details`
 * or `Deposit` updates than a session keeps.
 */
 | {
    tag: "InvalidDetail";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostFundingReportError: S.Codec<HostFundingReportError>;
/** Request to report progress on a session. */
export interface HostFundingReportRequest {
    /** Session the update is about. */
    intent: string;
    /** The update. */
    update: FundingUpdate;
}
export declare const HostFundingReportRequest: S.Codec<HostFundingReportRequest>;
/** Request to open the funding modality. */
export interface HostFundingRequest {
    /** Which way value moves; the host opens on the matching screen. */
    direction: FundingDirection;
    /**
     * Amount sought, in the user's payment balance units. `None` lets the
     * user choose.
     */
    amount?: bigint;
}
export declare const HostFundingRequest: S.Codec<HostFundingRequest>;
/** Response of [`crate::api::Funding::request`]. */
export interface HostFundingResponse {
    /** The session's id, to watch it by. */
    intent: string;
}
export declare const HostFundingResponse: S.Codec<HostFundingResponse>;
/** Error from [`crate::api::Funding::status_subscribe`]. */
export type HostFundingStatusSubscribeError = 
/**
 * The caller has no session with this id, or the user closed the
 * funding screen without starting it. An ended session stays watchable
 * for good, compacted once newer ones push it out, and watching it
 * yields its terminal item.
 */
{
    tag: "NotFound";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostFundingStatusSubscribeError: S.Codec<HostFundingStatusSubscribeError>;
/**
 * Progress of a funding session, ending in exactly one terminal item.
 *
 * `Delivered` means the funds reached the user's balance. `Released` means
 * they left it under the user's authorization, and says nothing about the
 * off-chain leg: no host can verify that cash reached a bank.
 */
export type HostFundingStatusSubscribeItem = 
/** In flight. The host draws its steps; a product only waits for the end. */
{
    tag: "InProgress";
    value: {
        expiresAt?: bigint;
    };
}
/** Inbound terminal success. Funds credited to the user's balance. */
 | {
    tag: "Delivered";
    value: {
        credited: bigint;
    };
}
/**
 * Outbound terminal success. Funds left the user's balance under the
 * user's authorization.
 */
 | {
    tag: "Released";
    value: {
        debited: bigint;
    };
}
/** Terminal failure. */
 | {
    tag: "Failed";
    value: {
        reason: FundingFailure;
    };
};
export declare const HostFundingStatusSubscribeItem: S.Codec<HostFundingStatusSubscribeItem>;
/** Request to watch a funding session. */
export interface HostFundingStatusSubscribeRequest {
    /** The id [`crate::api::Funding::request`] answered. */
    intent: string;
}
export declare const HostFundingStatusSubscribeRequest: S.Codec<HostFundingStatusSubscribeRequest>;
/** Response containing all legacy (user-imported) accounts owned by the user. */
export interface HostGetLegacyAccountsResponse {
    /** Legacy accounts. */
    accounts: Array<LegacyAccount>;
}
export declare const HostGetLegacyAccountsResponse: S.Codec<HostGetLegacyAccountsResponse>;
/** Response containing the product context bound to the current host runtime. */
export interface HostGetProductContextResponse {
    /** Full canonical identifier used for authorization and account derivation. */
    productId: ProductId;
}
export declare const HostGetProductContextResponse: S.Codec<HostGetProductContextResponse>;
/** Error from [`crate::api::Account::get_user_id`]. */
export type HostGetUserIdError = 
/** User denied the identity disclosure request. */
{
    tag: "PermissionDenied";
    value?: undefined;
}
/** User is not logged in. */
 | {
    tag: "NotConnected";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostGetUserIdError: S.Codec<HostGetUserIdError>;
/** The user's primary DotNS account identity. */
export interface HostGetUserIdResponse {
    /** The user's primary DotNS username. */
    primaryUsername: string;
}
export declare const HostGetUserIdResponse: S.Codec<HostGetUserIdResponse>;
/**
 * Error from [`crate::api::System::handshake`] (RFC 0009).
 *
 * The handshake is the first call on a fresh connection; it does not require
 * user authentication and is used to negotiate the wire codec version.
 */
export type HostHandshakeError = 
/** Host did not complete the handshake in time. */
{
    tag: "Timeout";
    value?: undefined;
}
/** Host does not speak the codec version requested by the product. */
 | {
    tag: "UnsupportedProtocolVersion";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: GenericError;
};
export declare const HostHandshakeError: S.Codec<HostHandshakeError>;
/** Wire-codec negotiation payload sent by the product (RFC 0009). */
export interface HostHandshakeRequest {
    /** Wire codec version requested by the product. */
    codecVersion: number;
}
export declare const HostHandshakeRequest: S.Codec<HostHandshakeRequest>;
/** Failure to close a connection. */
export type HostJamPeerTransportCloseError = "Closed";
export declare const HostJamPeerTransportCloseError: S.Codec<HostJamPeerTransportCloseError>;
/** Close a connection and every stream on it. */
export interface HostJamPeerTransportCloseRequest {
    /** Connection to close. */
    conn: number;
}
export declare const HostJamPeerTransportCloseRequest: S.Codec<HostJamPeerTransportCloseRequest>;
/** Failure to dial a JAM peer. */
export type HostJamPeerTransportDialError = "NotGranted" | "Refused" | "Limit" | "Unreachable";
export declare const HostJamPeerTransportDialError: S.Codec<HostJamPeerTransportDialError>;
/** Dial one JAM peer over JAMNP-S (QUIC) or WebTransport. */
export interface HostJamPeerTransportDialRequest {
    /**
     * Genesis header hash authorizing this dial. Native QUIC derives its
     * ALPN from the first four bytes; WebTransport negotiates HTTP/3.
     * Neither transport authenticates the peer's chain membership.
     */
    genesis: HexString;
    /** Peer IP address, IPv6 or v4-mapped IPv6. */
    ip: HexString;
    /** Peer UDP port. */
    port: number;
    /** Ed25519 key the peer's TLS certificate must carry. */
    ed25519: HexString;
    /** Compressed P-256 peer key for WebTransport certificate hashes. */
    p256?: HexString;
}
export declare const HostJamPeerTransportDialRequest: S.Codec<HostJamPeerTransportDialRequest>;
/** An open connection handle. */
export interface HostJamPeerTransportDialResponse {
    /** Execution-local connection id. */
    conn: number;
}
export declare const HostJamPeerTransportDialResponse: S.Codec<HostJamPeerTransportDialResponse>;
/** Failure to drain events. */
export type HostJamPeerTransportEventsError = "NotGranted";
export declare const HostJamPeerTransportEventsError: S.Codec<HostJamPeerTransportEventsError>;
/** Events in arrival order. */
export interface HostJamPeerTransportEventsResponse {
    /** Pending events; empty when nothing happened. */
    events: Array<JamPeerTransportEvent>;
}
export declare const HostJamPeerTransportEventsResponse: S.Codec<HostJamPeerTransportEventsResponse>;
/** Failure to establish an execution-scoped JAM peer listener. */
export type HostJamPeerTransportListenError = "NotGranted" | "Refused" | "Limit" | "Unreachable";
export declare const HostJamPeerTransportListenError: S.Codec<HostJamPeerTransportListenError>;
/** Establish one immutable listener before this execution opens any connection. */
export interface HostJamPeerTransportListenRequest {
    /** Genesis covered by `RemotePermission::JamPeers` and the listener consent. */
    genesis: HexString;
    /** Loopback bind address, IPv6 or IPv4-mapped IPv6. */
    ip: HexString;
    /** Requested local UDP port. */
    port: number;
    /** Only these mutually authenticated TLS Ed25519 identities may connect. */
    allowedPeers: Array<HexString>;
}
export declare const HostJamPeerTransportListenRequest: S.Codec<HostJamPeerTransportListenRequest>;
/** The bound execution-scoped listener endpoint. */
export interface HostJamPeerTransportListenResponse {
    /** Bound address, IPv6 or IPv4-mapped IPv6. */
    ip: HexString;
    /** Bound local UDP port. */
    port: number;
}
export declare const HostJamPeerTransportListenResponse: S.Codec<HostJamPeerTransportListenResponse>;
/** Failure to open a stream. */
export type HostJamPeerTransportOpenError = "NotGranted" | "Closed" | "Limit";
export declare const HostJamPeerTransportOpenError: S.Codec<HostJamPeerTransportOpenError>;
/** Open a bidirectional stream and send its kind byte. */
export interface HostJamPeerTransportOpenRequest {
    /** Connection returned by `dial` or reported by `PeerAccepted`. */
    conn: number;
    /** JAMNP-S stream kind (UP 0, CE 128, ...). */
    kind: number;
}
export declare const HostJamPeerTransportOpenRequest: S.Codec<HostJamPeerTransportOpenRequest>;
/** An open stream handle. */
export interface HostJamPeerTransportOpenResponse {
    /** Execution-local stream id. */
    stream: number;
}
export declare const HostJamPeerTransportOpenResponse: S.Codec<HostJamPeerTransportOpenResponse>;
/** Failure to poll a bounded fragment. */
export type HostJamPeerTransportRecvChunkError = "Closed" | "InvalidMaxBytes";
export declare const HostJamPeerTransportRecvChunkError: S.Codec<HostJamPeerTransportRecvChunkError>;
/** Poll a fragment without allocating the complete logical message. */
export interface HostJamPeerTransportRecvChunkRequest {
    /** Execution-owned stream. */
    stream: number;
    /** Maximum fragment bytes, between one and 256 KiB inclusive. */
    maxBytes: number;
}
export declare const HostJamPeerTransportRecvChunkRequest: S.Codec<HostJamPeerTransportRecvChunkRequest>;
/** A bounded message fragment, or no arrival yet. */
export interface HostJamPeerTransportRecvChunkResponse {
    /**
     * Declared length, checked before allocation; `None` means no fragment.
     * `Some(0)` with `complete` represents an actual framed empty message.
     */
    total?: number;
    /** Offset within this logical message (zero when there is no fragment). */
    offset: number;
    /** At most the requested maximum; never includes the JAMNP-S length prefix. */
    bytes: HexString;
    /** This fragment ends the logical message; false when none is available. */
    complete: boolean;
    /** Clean peer FIN, reported only after all complete messages are drained. */
    fin: boolean;
    /** Peer reset or malformed/truncated framing; discard an incomplete message. */
    reset: boolean;
}
export declare const HostJamPeerTransportRecvChunkResponse: S.Codec<HostJamPeerTransportRecvChunkResponse>;
/** Failure to receive from a stream. */
export type HostJamPeerTransportRecvError = "Closed";
export declare const HostJamPeerTransportRecvError: S.Codec<HostJamPeerTransportRecvError>;
/** Poll one complete framed message without blocking. */
export interface HostJamPeerTransportRecvRequest {
    /** Stream to read from. */
    stream: number;
    /** Largest message the caller accepts. */
    max: number;
}
export declare const HostJamPeerTransportRecvRequest: S.Codec<HostJamPeerTransportRecvRequest>;
/** One unframed message, or none available yet. */
export interface HostJamPeerTransportRecvResponse {
    /**
     * Complete message bytes without length prefix, or `None` when nothing
     * has arrived yet.
     */
    message?: HexString;
    /** The peer finished its send side; no further messages will arrive. */
    fin: boolean;
    /** The peer reset the stream; buffered data may be incomplete. */
    reset: boolean;
}
export declare const HostJamPeerTransportRecvResponse: S.Codec<HostJamPeerTransportRecvResponse>;
/** Failure to reset a stream. */
export type HostJamPeerTransportResetError = "Closed";
export declare const HostJamPeerTransportResetError: S.Codec<HostJamPeerTransportResetError>;
/** Abort both directions of a stream. */
export interface HostJamPeerTransportResetRequest {
    /** Stream to reset. */
    stream: number;
}
export declare const HostJamPeerTransportResetRequest: S.Codec<HostJamPeerTransportResetRequest>;
/** Failure to queue a fragment of a single JAMNP-S message. */
export type HostJamPeerTransportSendChunkError = "Closed" | "TooLarge" | "Limit" | "InvalidChunk";
export declare const HostJamPeerTransportSendChunkError: S.Codec<HostJamPeerTransportSendChunkError>;
/** Queue one bounded fragment. Only offset zero emits a length prefix. */
export interface HostJamPeerTransportSendChunkRequest {
    /** Execution-owned stream. */
    stream: number;
    /** Exact logical message length, at most 64 MiB. */
    total: number;
    /** Exact next byte offset, beginning at zero. */
    offset: number;
    /** At most 256 KiB. Empty is allowed only for a zero-length message. */
    bytes: HexString;
    /** Finish only after the final fragment. A zero-length message still frames. */
    fin: boolean;
}
export declare const HostJamPeerTransportSendChunkRequest: S.Codec<HostJamPeerTransportSendChunkRequest>;
/** Failure to send a message. */
export type HostJamPeerTransportSendError = "Closed" | "TooLarge" | "Limit";
export declare const HostJamPeerTransportSendError: S.Codec<HostJamPeerTransportSendError>;
/** Send one framed message; the host adds the `u32` little-endian length. */
export interface HostJamPeerTransportSendRequest {
    /** Stream returned by `open` or reported by an `Accepted` event. */
    stream: number;
    /** Message bytes without length prefix. */
    message: HexString;
    /**
     * Finish the send side after this message. With an empty message, send
     * only FIN; empty nonterminal messages retain their zero-length prefix.
     */
    fin: boolean;
}
export declare const HostJamPeerTransportSendRequest: S.Codec<HostJamPeerTransportSendRequest>;
/** A change to a subscribed storage key, pushed to the subscriber. */
export interface HostLocalStorageChangeItem {
    /** Value after the change. `Some` on write, `None` after clear. */
    value?: HexString;
}
export declare const HostLocalStorageChangeItem: S.Codec<HostLocalStorageChangeItem>;
/** Request to clear a local storage key. */
export interface HostLocalStorageClearRequest {
    /** Storage key to clear. */
    key: string;
}
export declare const HostLocalStorageClearRequest: S.Codec<HostLocalStorageClearRequest>;
/** Local storage operation error. */
export type V01HostLocalStorageReadError = 
/** Storage quota exceeded. */
{
    tag: "Full";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const V01HostLocalStorageReadError: S.Codec<V01HostLocalStorageReadError>;
/** Response containing an optional local storage value. */
export interface HostLocalStorageReadResponse {
    /** Stored value, if present. */
    value?: HexString;
}
export declare const HostLocalStorageReadResponse: S.Codec<HostLocalStorageReadResponse>;
/** Request to subscribe to changes of one local storage key. */
export interface HostLocalStorageSubscribeRequest {
    /** Storage key to observe. */
    key: string;
}
export declare const HostLocalStorageSubscribeRequest: S.Codec<HostLocalStorageSubscribeRequest>;
/** Request to write a value into local storage. */
export interface HostLocalStorageWriteRequest {
    /** Storage key to write. */
    key: string;
    /** Value to store at the key. */
    value: HexString;
}
export declare const HostLocalStorageWriteRequest: S.Codec<HostLocalStorageWriteRequest>;
/** Admit an outgoing invitation, not a wait for the remote person's answer. */
export interface HostMediaAddParticipantRequest {
    /** Idempotent runtime-wide mutation key. */
    operationId: MediaOperationId;
    /** Owned live session capability. */
    sessionId: MediaSessionId;
    /** Authenticated peer in the same product and network. */
    peer: MediaPeer;
}
export declare const HostMediaAddParticipantRequest: S.Codec<HostMediaAddParticipantRequest>;
/** Admitted participant, or the current nonterminal participant for a duplicate peer. */
export interface HostMediaAddParticipantResponse {
    /** Authoritative participant, initially inviting for a new outbound offer. */
    participant: MediaParticipantSnapshot;
}
export declare const HostMediaAddParticipantResponse: S.Codec<HostMediaAddParticipantResponse>;
/** Cancel before commit, or recover the committed outcome if commit won. */
export interface HostMediaCancelOperationRequest {
    /** Original key; unknown keys reserve a cancellation tombstone before reply. */
    operationId: MediaOperationId;
}
export declare const HostMediaCancelOperationRequest: S.Codec<HostMediaCancelOperationRequest>;
/** Create an owned session without connecting to any peer. */
export interface HostMediaCreateSessionRequest {
    /** Idempotent runtime-wide mutation key. */
    operationId: MediaOperationId;
    /** Complete initial capture intent, subject to calling and device consent. */
    tracks: MediaLocalTracks;
}
export declare const HostMediaCreateSessionRequest: S.Codec<HostMediaCreateSessionRequest>;
/** Successful session creation. */
export interface HostMediaCreateSessionResponse {
    /** Authoritative ready session. */
    session: MediaSessionSnapshot;
}
export declare const HostMediaCreateSessionResponse: S.Codec<HostMediaCreateSessionResponse>;
/** Idempotent owned-session teardown, never gated on permission or subscriptions. */
export interface HostMediaEndSessionRequest {
    /** Previously owned live or terminal session capability. */
    sessionId: MediaSessionId;
}
export declare const HostMediaEndSessionRequest: S.Codec<HostMediaEndSessionRequest>;
/**
 * Bounded public domain errors. Permission denial and unsupported service use
 * framework CallError variants. Never attach backend/device/transport strings.
 */
export type HostMediaError = 
/** Calling connectivity is unavailable. */
{
    tag: "NotConnected";
    value?: undefined;
}
/** Peer identity is malformed or unauthenticated. */
 | {
    tag: "InvalidPeer";
    value?: undefined;
}
/** Peer belongs to another network namespace. */
 | {
    tag: "NetworkMismatch";
    value?: undefined;
}
/** Peer belongs to another canonical product. */
 | {
    tag: "ProductMismatch";
    value?: undefined;
}
/** Random and unowned handles are indistinguishable. */
 | {
    tag: "InvalidHandle";
    value?: undefined;
}
/** Owned session is terminal. */
 | {
    tag: "SessionEnded";
    value?: undefined;
}
/** Incoming offer expired or was cancelled. */
 | {
    tag: "IncomingExpired";
    value?: undefined;
}
/** Incoming offer was already claimed. */
 | {
    tag: "IncomingConsumed";
    value?: undefined;
}
/** No runtime listener has an initial snapshot enqueued. */
 | {
    tag: "SubscriptionRequired";
    value?: undefined;
}
/** Live endpoint capacity would be exceeded before any signaling. */
 | {
    tag: "CapacityExceeded";
    value: {
        limit: number;
    };
}
/** Mutation is invalid or superseded by a newer admitted intent. */
 | {
    tag: "InvalidState";
    value?: undefined;
}
/** Invalid surface set, including conflicting reuse of a layout revision. */
 | {
    tag: "InvalidSurface";
    value?: undefined;
}
/** Submitted viewport transform is no longer current. */
 | {
    tag: "StaleViewport";
    value: {
        currentRevision: bigint;
    };
}
/** Submitted layout revision predates the committed or queued layout. */
 | {
    tag: "StaleLayout";
    value: {
        currentRevision: bigint;
    };
}
/** No authorized rendering attachment is available. */
 | {
    tag: "SurfaceUnavailable";
    value?: undefined;
}
/** A required capture device is currently unavailable. */
 | {
    tag: "DeviceUnavailable";
    value?: undefined;
}
/** User cancelled the trusted screen picker. */
 | {
    tag: "CaptureCancelled";
    value?: undefined;
}
/** Host operation or consent deadline elapsed; late work cannot commit. */
 | {
    tag: "TimedOut";
    value?: undefined;
}
/** Listener queue overflowed; resubscribe for an atomic fresh snapshot. */
 | {
    tag: "EventOverflow";
    value?: undefined;
}
/** No operation exists for the queried key in this runtime. */
 | {
    tag: "InvalidOperation";
    value?: undefined;
}
/** Same key was previously bound to a different request. */
 | {
    tag: "OperationConflict";
    value?: undefined;
}
/** Cancellation tombstone prevents the mutation from acting. */
 | {
    tag: "OperationCancelled";
    value?: undefined;
}
/** A finite runtime budget would be exceeded before effects begin. */
 | {
    tag: "ResourceExhausted";
    value: {
        resource: MediaResource;
    };
};
export declare const HostMediaError: S.Codec<HostMediaError>;
/** Recover the exact outcome of a potentially lost mutation response. */
export interface HostMediaGetOperationRequest {
    /** Original mutation key; unknown keys return InvalidOperation. */
    operationId: MediaOperationId;
}
export declare const HostMediaGetOperationRequest: S.Codec<HostMediaGetOperationRequest>;
/** Idempotently remove a known participant, even after subscription or grant loss. */
export interface HostMediaRemoveParticipantRequest {
    /** Owning session capability. */
    sessionId: MediaSessionId;
    /** Previously owned participant capability, live or terminal. */
    participantId: MediaParticipantId;
}
export declare const HostMediaRemoveParticipantRequest: S.Codec<HostMediaRemoveParticipantRequest>;
/** Decide a single-use offer; a peer address cannot substitute for its capability. */
export interface HostMediaRespondIncomingRequest {
    /** Owned, authenticated incoming capability. */
    incomingId: MediaIncomingId;
    /** Refusal or operation-correlated acceptance. */
    decision: MediaIncomingDecision;
}
export declare const HostMediaRespondIncomingRequest: S.Codec<HostMediaRespondIncomingRequest>;
/**
 * Replace capture intent. Admission orders changes before asynchronous consent;
 * newer intent cancels older uncommitted work, whose late capture is released.
 */
export interface HostMediaSetLocalTracksRequest {
    /** Idempotent runtime-wide mutation key. */
    operationId: MediaOperationId;
    /** Owned live session capability. */
    sessionId: MediaSessionId;
    /** Complete replacement intent; all-off remains allowed without a listener. */
    tracks: MediaLocalTracks;
}
export declare const HostMediaSetLocalTracksRequest: S.Codec<HostMediaSetLocalTracksRequest>;
/** Successful capture intent update; actual tracks may still be starting. */
export interface HostMediaSetLocalTracksResponse {
    /** Authoritative session with the newly committed intent. */
    session: MediaSessionSnapshot;
}
export declare const HostMediaSetLocalTracksResponse: S.Codec<HostMediaSetLocalTracksResponse>;
/**
 * Atomically replace the complete session layout at one compositor frame.
 * Validate every entry before queueing. A viewport change discards the entire
 * stale queued set, and teardown overrides all pending layouts.
 */
export interface HostMediaSetSurfacesRequest {
    /** Owned live session capability. */
    sessionId: MediaSessionId;
    /** Current authorized attachment/transform revision. */
    viewportRevision: bigint;
    /** Product-monotonic session revision; identical current retries succeed. */
    layoutRevision: bigint;
    /** Complete set with unique surface keys; an empty set clears pictures. */
    surfaces: Array<MediaSurface>;
}
export declare const HostMediaSetSurfacesRequest: S.Codec<HostMediaSetSurfacesRequest>;
/** Acknowledges an atomic queued commit, not immunity from viewport changes. */
export interface HostMediaSetSurfacesResponse {
    /** Accepted product layout revision. */
    layoutRevision: bigint;
}
export declare const HostMediaSetSurfacesResponse: S.Codec<HostMediaSetSurfacesResponse>;
/** Error from [`crate::api::System::navigate_to`]. */
export type HostNavigateToError = 
/**
 * The target host is not authorized for outbound access: the user answered
 * no to the prompt, a stored decision already refused it, or no prompt
 * could be put to the user.
 */
{
    tag: "PermissionDenied";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostNavigateToError: S.Codec<HostNavigateToError>;
/** Request to navigate the host to an external URL. */
export interface HostNavigateToRequest {
    /** URL to open. */
    url: string;
}
export declare const HostNavigateToRequest: S.Codec<HostNavigateToRequest>;
/** Request to hand items off in a cheque. */
export interface HostNftPurseCreateChequeRequest {
    /** Source purse. */
    from: NftPurseId;
    /** Recipient. */
    to: NftPurseChequeDestination;
    /** Items to hand off. */
    items: Array<NftPurseItemKey>;
}
export declare const HostNftPurseCreateChequeRequest: S.Codec<HostNftPurseCreateChequeRequest>;
/** Created cheque. */
export interface HostNftPurseCreateChequeResponse {
    /** The cheque, for the product to deliver. */
    cheque: NftPurseCheque;
}
export declare const HostNftPurseCreateChequeResponse: S.Codec<HostNftPurseCreateChequeResponse>;
/** Request to create new item keys in a purse. */
export interface HostNftPurseCreateItemsRequest {
    /** Purse that receives the keys. */
    purse: NftPurseId;
    /** Number of keys, in `1..=1000`. */
    count: number;
}
export declare const HostNftPurseCreateItemsRequest: S.Codec<HostNftPurseCreateItemsRequest>;
/** Created item keys. */
export interface HostNftPurseCreateItemsResponse {
    /** Exactly `count` new keys. */
    items: Array<NftPurseItemKey>;
}
export declare const HostNftPurseCreateItemsResponse: S.Codec<HostNftPurseCreateItemsResponse>;
/** Request to create a purse owned by the caller. */
export interface HostNftPurseCreatePurseRequest {
    /** Purse name, at most [`NFT_PURSE_MAX_NAME_BYTES`] bytes. */
    name: string;
}
export declare const HostNftPurseCreatePurseRequest: S.Codec<HostNftPurseCreatePurseRequest>;
/** Created purse. */
export interface HostNftPurseCreatePurseResponse {
    /** Id of the new purse. */
    purse: NftPurseId;
}
export declare const HostNftPurseCreatePurseResponse: S.Codec<HostNftPurseCreatePurseResponse>;
/** Request for a one-time receive key. */
export interface HostNftPurseCreateReceiveKeyRequest {
    /** Purse the received items go into. */
    into: NftPurseId;
}
export declare const HostNftPurseCreateReceiveKeyRequest: S.Codec<HostNftPurseCreateReceiveKeyRequest>;
/** Created receive key. */
export interface HostNftPurseCreateReceiveKeyResponse {
    /** The receive key. */
    key: NftPurseReceiveKey;
}
export declare const HostNftPurseCreateReceiveKeyResponse: S.Codec<HostNftPurseCreateReceiveKeyResponse>;
/** Request to deposit a received cheque. */
export interface HostNftPurseDepositRequest {
    /** The received cheque. Its id is the idempotency key. */
    cheque: NftPurseCheque;
    /** Purse the items go into. */
    to: NftPurseId;
}
export declare const HostNftPurseDepositRequest: S.Codec<HostNftPurseDepositRequest>;
/** Request to list the cheques the calling product created. */
export interface HostNftPurseListChequesRequest {
}
export declare const HostNftPurseListChequesRequest: S.Codec<HostNftPurseListChequesRequest>;
/** The cheques the calling product created on this host. */
export interface HostNftPurseListChequesResponse {
    /** The cheques, oldest first, empty when the product created none. */
    cheques: Array<NftPurseChequeRecord>;
}
export declare const HostNftPurseListChequesResponse: S.Codec<HostNftPurseListChequesResponse>;
/** Request to list an owner's purses. */
export interface HostNftPurseListPursesRequest {
    /** Whose purses. */
    owner: NftPurseOwner;
}
export declare const HostNftPurseListPursesRequest: S.Codec<HostNftPurseListPursesRequest>;
/** An owner's purses, by id. */
export interface HostNftPurseListPursesResponse {
    /** The purses, empty when the owner has none. */
    purses: Array<NftPursePurse>;
}
export declare const HostNftPurseListPursesResponse: S.Codec<HostNftPurseListPursesResponse>;
/** Stream item of `listen_one_time_payment`. */
export type HostNftPurseListenOneTimePaymentItem = 
/** The channel the host listens on, emitted first. */
{
    tag: "Channel";
    value: NftPursePaymentTransmissionChannel;
}
/** The cheque, once it arrives. The last item. */
 | {
    tag: "Cheque";
    value: NftPurseCheque;
};
export declare const HostNftPurseListenOneTimePaymentItem: S.Codec<HostNftPurseListenOneTimePaymentItem>;
/** Request to wait for a cheque sent to a receive key. */
export interface HostNftPurseListenOneTimePaymentRequest {
    /** Receive key from `create_receive_key`. */
    key: NftPurseReceiveKey;
}
export declare const HostNftPurseListenOneTimePaymentRequest: S.Codec<HostNftPurseListenOneTimePaymentRequest>;
/** Stream item of `listen_payment_inbox`. */
export type HostNftPurseListenPaymentInboxItem = 
/** The channel the host listens on, emitted first. */
{
    tag: "Channel";
    value: NftPursePaymentTransmissionChannel;
}
/**
 * The cheques already stored, possibly none, the first time; each later
 * batch of new cheques after that.
 */
 | {
    tag: "Cheques";
    value: Array<NftPurseCheque>;
};
export declare const HostNftPurseListenPaymentInboxItem: S.Codec<HostNftPurseListenPaymentInboxItem>;
/** Request to listen to one of the caller's payment inboxes. */
export interface HostNftPurseListenPaymentInboxRequest {
    /**
     * Which of the caller's inboxes to listen to. The product picks it and
     * publishes it with its payment instructions.
     */
    inboxDomain: HexString;
}
export declare const HostNftPurseListenPaymentInboxRequest: S.Codec<HostNftPurseListenPaymentInboxRequest>;
/** Request for the status of an operation the calling product registered. */
export interface HostNftPurseObserveOperationStatusRequest {
    /**
     * The key the operation was registered under: the cheque id of a
     * deposit, or `blake2_256("nft-purse/revoke" ‖ chequeId)` and
     * `blake2_256("nft-purse/refund" ‖ chequeId)` for a revoke and a refund.
     */
    idempotencyKey: NftPurseIdempotencyKey;
}
export declare const HostNftPurseObserveOperationStatusRequest: S.Codec<HostNftPurseObserveOperationStatusRequest>;
/** Request for one page of a purse's spendable items. */
export interface HostNftPurseQueryPurseRequest {
    /** Purse to read. */
    purse: NftPurseId;
    /** Zero-based page index. */
    page: number;
    /** Items per page, in `1..=100`. */
    pageSize: number;
}
export declare const HostNftPurseQueryPurseRequest: S.Codec<HostNftPurseQueryPurseRequest>;
/** One page of a purse. */
export interface HostNftPurseQueryPurseResponse {
    /** The page. */
    page: NftPurseInfoPage;
}
export declare const HostNftPurseQueryPurseResponse: S.Codec<HostNftPurseQueryPurseResponse>;
/** Request to move items between purses. */
export interface HostNftPurseRebalancePurseRequest {
    /** Source purse. */
    from: NftPurseId;
    /** Destination purse. */
    to: NftPurseId;
    /** Items to move. */
    keys: Array<NftPurseItemKey>;
    /** Names the operation for `observe_operation_status`. */
    idempotencyKey: NftPurseIdempotencyKey;
}
export declare const HostNftPurseRebalancePurseRequest: S.Codec<HostNftPurseRebalancePurseRequest>;
/** Request to return a deposited cheque's items to their original keys. */
export interface HostNftPurseRefundRequest {
    /** The deposited cheque. */
    chequeId: NftPurseChequeId;
}
export declare const HostNftPurseRefundRequest: S.Codec<HostNftPurseRefundRequest>;
/** The refund's moves, by the depositing purse's item keys. */
export interface HostNftPurseRefundResponse {
    /** Items whose move back to their cheque key started. */
    started: Array<NftPurseItemKey>;
    /** Items the deposit brought in that were spent since, and stay. */
    unavailable: Array<NftPurseItemKey>;
}
export declare const HostNftPurseRefundResponse: S.Codec<HostNftPurseRefundResponse>;
/** Request to release the items of an undelivered cheque. */
export interface HostNftPurseRevokeChequeRequest {
    /** Cheque to revoke. */
    chequeId: NftPurseChequeId;
}
export declare const HostNftPurseRevokeChequeRequest: S.Codec<HostNftPurseRevokeChequeRequest>;
/** Request for the key a sender seals a `Static` cheque to. */
export interface HostNftPurseStaticReceiveKeyRequest {
}
export declare const HostNftPurseStaticReceiveKeyRequest: S.Codec<HostNftPurseStaticReceiveKeyRequest>;
/** The host's static receive key. */
export interface HostNftPurseStaticReceiveKeyResponse {
    /**
     * The X25519 key `Static` cheques are sealed to. The same for every
     * product.
     */
    key: X25519PublicKey;
}
export declare const HostNftPurseStaticReceiveKeyResponse: S.Codec<HostNftPurseStaticReceiveKeyResponse>;
/** Request to move one item to a key outside the purses. */
export interface HostNftPurseTransferItemRequest {
    /** Item to move. */
    item: NftPurseItemKey;
    /** Key that receives it. */
    destination: NftPurseItemKey;
    /** Names the operation for `observe_operation_status`. */
    idempotencyKey: NftPurseIdempotencyKey;
}
export declare const HostNftPurseTransferItemRequest: S.Codec<HostNftPurseTransferItemRequest>;
/** Acknowledge a durable event after application handling. */
export interface HostNotificationAcknowledgeReceiverEventRequest {
    /** Durable event sequence. */
    sequence: bigint;
}
export declare const HostNotificationAcknowledgeReceiverEventRequest: S.Codec<HostNotificationAcknowledgeReceiverEventRequest>;
/** Disable locally without awaiting transport revocation. */
export interface HostNotificationDisableReceiverRequest {
    /** Revision observed by the caller. */
    expectedRevision: bigint;
}
export declare const HostNotificationDisableReceiverRequest: S.Codec<HostNotificationDisableReceiverRequest>;
/** Poll durable events without creating a UI-lifetime subscription. */
export interface HostNotificationReceiverEventsRequest {
    /** Return only events after this sequence. */
    afterSequence: bigint;
}
export declare const HostNotificationReceiverEventsRequest: S.Codec<HostNotificationReceiverEventsRequest>;
/** Receiving policy, persistence or support failure. */
export type HostNotificationReceivingError = 
/** This host has no receiving adapter. */
{
    tag: "Unsupported";
    value?: undefined;
}
/** Notification permission or scoped receiving consent was denied. */
 | {
    tag: "PermissionDenied";
    value?: undefined;
}
/** The request violates the receiving schema or authenticated policy. */
 | {
    tag: "InvalidRequest";
    value: {
        reason: string;
    };
}
/** The registration revision or trusted authority changed. */
 | {
    tag: "Conflict";
    value?: undefined;
}
/** The bounded receiving store or watch budget is full. */
 | {
    tag: "Capacity";
    value?: undefined;
}
/** Durable persistence failed. */
 | {
    tag: "Storage";
    value: {
        reason: string;
    };
};
export declare const HostNotificationReceivingError: S.Codec<HostNotificationReceivingError>;
/** Record confirmed foreground handling or reading. */
export interface HostNotificationRecordReceiptRequest {
    /** Revision that accepted the event. */
    revision: bigint;
    /** Product-local watch identifier. */
    watchId: string;
    /** Authenticated event identifier. */
    eventId: string;
    /** Confirmed handling kind. */
    kind: ReceivingReceiptKind;
}
export declare const HostNotificationRecordReceiptRequest: S.Codec<HostNotificationRecordReceiptRequest>;
/** Atomically replace the current authority's complete watch set. */
export interface HostNotificationReplaceReceiverRequest {
    /** Revision observed by the caller. */
    expectedRevision: bigint;
    /**
     * Complete replacement, at most 256 watches and 10,000 senders total.
     * Each watch permits at most 1,000 senders.
     */
    watches: Array<ReceivingWatch>;
}
export declare const HostNotificationReplaceReceiverRequest: S.Codec<HostNotificationReplaceReceiverRequest>;
/**
 * Error from [`crate::api::Payment::balance_subscribe`].
 *
 * See [RFC 0006].
 *
 * [RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94
 */
export type HostPaymentBalanceSubscribeError = 
/** User denied the balance disclosure request. */
{
    tag: "PermissionDenied";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostPaymentBalanceSubscribeError: S.Codec<HostPaymentBalanceSubscribeError>;
/**
 * Current payment balance state pushed to subscribers.
 *
 * See [RFC 0006].
 *
 * [RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94
 */
export interface HostPaymentBalanceSubscribeItem {
    /** Balance that can be spent right now. */
    available: bigint;
}
export declare const HostPaymentBalanceSubscribeItem: S.Codec<HostPaymentBalanceSubscribeItem>;
/** Request to subscribe to payment balance updates. */
export interface HostPaymentBalanceSubscribeRequest {
    /** Optional purse selector. `None` means MAIN_PURSE. */
    purse?: number;
}
export declare const HostPaymentBalanceSubscribeRequest: S.Codec<HostPaymentBalanceSubscribeRequest>;
/**
 * Error from [`crate::api::Payment::status_subscribe`].
 *
 * See [RFC 0006].
 *
 * [RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94
 */
export type HostPaymentStatusSubscribeError = 
/** Payment ID was not found or does not belong to the current product. */
{
    tag: "PaymentNotFound";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostPaymentStatusSubscribeError: S.Codec<HostPaymentStatusSubscribeError>;
/**
 * Payment lifecycle status pushed to subscribers.
 *
 * `Completed`, `Failed` and `ClaimedPartially` are terminal, and stay
 * readable after the payment ends.
 *
 * See [RFC 0006].
 *
 * [RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94
 */
export type HostPaymentStatusSubscribeItem = 
/** Payment is being processed. */
{
    tag: "Processing";
    value?: undefined;
}
/** The full amount reached the destination. */
 | {
    tag: "Completed";
    value?: undefined;
}
/** Payment has failed. */
 | {
    tag: "Failed";
    value: {
        reason: string;
    };
}
/** Less than the requested amount reached the destination. */
 | {
    tag: "ClaimedPartially";
    value: {
        actualClaimed: bigint;
    };
};
export declare const HostPaymentStatusSubscribeItem: S.Codec<HostPaymentStatusSubscribeItem>;
/** Request to subscribe to a payment status. */
export interface HostPaymentStatusSubscribeRequest {
    /** Id the payment was requested with. */
    id: HexString;
}
export declare const HostPaymentStatusSubscribeRequest: S.Codec<HostPaymentStatusSubscribeRequest>;
/** Error from [`crate::api::Payment::top_up_status_subscribe`]. */
export type HostPaymentTopUpStatusSubscribeError = 
/** No top-up with this id for the calling product. */
{
    tag: "TopUpNotFound";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostPaymentTopUpStatusSubscribeError: S.Codec<HostPaymentTopUpStatusSubscribeError>;
/**
 * Progress of a top-up. `Claimed { finalized: true }`, `ClaimedPartially` and
 * `NotClaimed` are terminal, and stay readable after the top-up ends.
 */
export type HostPaymentTopUpStatusSubscribeItem = 
/** Waiting for the source's funds to be seen. */
{
    tag: "Detecting";
    value?: undefined;
}
/** Claiming the funds into the balance. */
 | {
    tag: "Claiming";
    value?: undefined;
}
/** The full amount was claimed. */
 | {
    tag: "Claimed";
    value: {
        finalized: boolean;
    };
}
/**
 * Less than the requested amount was claimed, such as when an amount
 * below the smallest coin denomination remains.
 */
 | {
    tag: "ClaimedPartially";
    value: {
        actualClaimed: bigint;
    };
}
/** Nothing was claimed. */
 | {
    tag: "NotClaimed";
    value?: undefined;
};
export declare const HostPaymentTopUpStatusSubscribeItem: S.Codec<HostPaymentTopUpStatusSubscribeItem>;
/** Request to follow one top-up. */
export interface HostPaymentTopUpStatusSubscribeRequest {
    /** Id the top-up was started with. */
    id: HexString;
}
export declare const HostPaymentTopUpStatusSubscribeRequest: S.Codec<HostPaymentTopUpStatusSubscribeRequest>;
/** The calling product's cards: the whole set on subscribe and after every change. */
export interface HostPocketListSubscribeItem {
    /** Cards currently in Pocket for the calling product. */
    cards: Array<PocketCard>;
}
export declare const HostPocketListSubscribeItem: S.Codec<HostPocketListSubscribeItem>;
/** Card removal failure. */
export type HostPocketRemoveCardError = 
/** The card is privileged and stays in Pocket. */
{
    tag: "Privileged";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostPocketRemoveCardError: S.Codec<HostPocketRemoveCardError>;
/** Request to remove one of the calling product's cards. */
export interface HostPocketRemoveCardRequest {
    /** Card to remove. A card that is not present is already removed. */
    cardId: string;
}
export declare const HostPocketRemoveCardRequest: S.Codec<HostPocketRemoveCardRequest>;
/** Profile disclosure failure. */
export type HostProfileDiscloseError = 
/** The reference is empty, too long, or not printable ASCII. */
{
    tag: "InvalidReference";
    value?: undefined;
}
/**
 * The user declined to let this product disclose a profile to their
 * chat contacts.
 */
 | {
    tag: "PermissionDenied";
    value?: undefined;
}
/** No user is signed in, so there are no contacts to disclose to. */
 | {
    tag: "NotConnected";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostProfileDiscloseError: S.Codec<HostProfileDiscloseError>;
/** Failure while querying the signed-in user's profile status. */
export type HostProfileOwnStatusError = 
/** No user is signed in. */
{
    tag: "NotConnected";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostProfileOwnStatusError: S.Codec<HostProfileOwnStatusError>;
/**
 * Whether the signed-in user currently has a profile disclosed through the
 * host. The reference itself never crosses into the product.
 */
export interface HostProfileOwnStatusResponse {
    /** `true` when the host holds a current own-profile reference. */
    configured: boolean;
}
export declare const HostProfileOwnStatusResponse: S.Codec<HostProfileOwnStatusResponse>;
/** Contact avatar placement failure. Says nothing about any one slot. */
export type HostProfilePlaceContactAvatarsError = 
/** This host cannot draw over the product's surface. */
{
    tag: "Unsupported";
    value?: undefined;
}
/** No user is signed in. */
 | {
    tag: "NotConnected";
    value?: undefined;
}
/** Catch-all, including a malformed placement. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostProfilePlaceContactAvatarsError: S.Codec<HostProfilePlaceContactAvatarsError>;
/** Contact profile presentation failure. */
export type HostProfilePresentContactError = 
/** This contact has not shared a profile with the user. */
{
    tag: "NotShared";
    value?: undefined;
}
/** The host holds a reference it cannot parse. */
 | {
    tag: "InvalidReference";
    value?: undefined;
}
/** No user is signed in. */
 | {
    tag: "NotConnected";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostProfilePresentContactError: S.Codec<HostProfilePresentContactError>;
/** Profile presentation failure. */
export type HostProfilePresentError = 
/** The reference is malformed or names a format this host cannot open. */
{
    tag: "InvalidReference";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostProfilePresentError: S.Codec<HostProfilePresentError>;
/** Failure while presenting the signed-in user's profile. */
export type HostProfilePresentOwnError = 
/** The signed-in user has not configured a profile. */
{
    tag: "NotConfigured";
    value?: undefined;
}
/** The host holds a reference it cannot parse. */
 | {
    tag: "InvalidReference";
    value?: undefined;
}
/** No user is signed in. */
 | {
    tag: "NotConnected";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostProfilePresentOwnError: S.Codec<HostProfilePresentOwnError>;
/**
 * Request to show a profile the calling product references in host-owned UI.
 *
 * The reference is a bearer capability: whoever holds it can read the profile
 * it names. The host resolves and renders it itself, so profile bytes, the
 * avatar image included, never reach the product.
 */
export interface HostProfilePresentRequest {
    /** Opaque profile reference, e.g. a Seity `<cid>#<key>` blob reference. */
    reference: string;
}
export declare const HostProfilePresentRequest: S.Codec<HostProfilePresentRequest>;
/** Profile retraction failure. */
export type HostProfileRetractError = 
/** Another product disclosed the reference the host holds. */
{
    tag: "NotDiscloser";
    value?: undefined;
}
/** No user is signed in. */
 | {
    tag: "NotConnected";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostProfileRetractError: S.Codec<HostProfileRetractError>;
/** Request to cancel a previously scheduled notification. */
export interface HostPushNotificationCancelRequest {
    /** The notification identifier returned by [`HostPushNotificationResponse`]. */
    id: number;
}
export declare const HostPushNotificationCancelRequest: S.Codec<HostPushNotificationCancelRequest>;
/** Push notification error. */
export type HostPushNotificationError = 
/** The host-wide queue of pending scheduled notifications is full. */
{
    tag: "ScheduleLimitReached";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostPushNotificationError: S.Codec<HostPushNotificationError>;
/**
 * Push notification payload.
 *
 * When `scheduled_at` is `Some`, the notification is deferred to the given
 * wall-clock instant (Unix milliseconds UTC). `None` fires immediately,
 * preserving prior behaviour. See [RFC 0019].
 *
 * [RFC 0019]: https://github.com/paritytech/trinity-user-agents/blob/main/docs/rfcs/0019-scheduled-notifications.md
 */
export interface V01HostPushNotificationRequest {
    /** Notification text. */
    text: string;
    /** Optional URL to open on tap. */
    deeplink?: string;
    /**
     * Optional Unix timestamp in milliseconds (UTC) at which the notification
     * should fire. `None` fires immediately.
     */
    scheduledAt?: bigint;
}
export declare const V01HostPushNotificationRequest: S.Codec<V01HostPushNotificationRequest>;
/** Successful push notification response carrying the assigned id. */
export interface HostPushNotificationResponse {
    /** Host-assigned notification identifier. */
    id: number;
}
export declare const HostPushNotificationResponse: S.Codec<HostPushNotificationResponse>;
/** Why a reminder was not taken. */
export type HostRemindNextGameError = "StartsInPast";
export declare const HostRemindNextGameError: S.Codec<HostRemindNextGameError>;
/** Request to remind the user when this product's next game starts. */
export interface HostRemindNextGameRequest {
    /** Milliseconds since the Unix epoch, UTC, at which the game starts. */
    startsAt: bigint;
}
export declare const HostRemindNextGameRequest: S.Codec<HostRemindNextGameRequest>;
/** Login request error. */
export type HostRequestLoginError = 
/** Catch-all. */
{
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostRequestLoginError: S.Codec<HostRequestLoginError>;
/** Request to present the host login flow. */
export interface HostRequestLoginRequest {
    /** Optional human-readable reason shown in the login UI. */
    reason?: string;
}
export declare const HostRequestLoginRequest: S.Codec<HostRequestLoginRequest>;
/** Result of a login request. */
export type HostRequestLoginResponse = "Success" | "AlreadyConnected" | "Rejected";
export declare const HostRequestLoginResponse: S.Codec<HostRequestLoginResponse>;
/** Batched resource pre-allocation request (RFC 0010). */
export interface HostRequestResourceAllocationRequest {
    /** Resources to allocate. */
    resources: Array<AllocatableResource>;
}
export declare const HostRequestResourceAllocationRequest: S.Codec<HostRequestResourceAllocationRequest>;
/** Per-resource outcomes for a batched allocation request (RFC 0010). */
export interface HostRequestResourceAllocationResponse {
    /** Per-resource allocation outcomes, in the same order as the request. */
    outcomes: Array<AllocationOutcome>;
}
export declare const HostRequestResourceAllocationResponse: S.Codec<HostRequestResourceAllocationResponse>;
/**
 * Error returned by the scanner.
 *
 * A host with no scanner answers `Unsupported` at the framework level rather
 * than through this enum.
 */
export type HostScannerScanError = 
/** The device has no camera, or the user refused the host application one. */
{
    tag: "CameraUnavailable";
    value?: undefined;
}
/** Another scan is open. */
 | {
    tag: "Busy";
    value?: undefined;
}
/**
 * The calling execution is not on screen, and is not a Worker handling a
 * tap from the user, or the user has left the host application, so no
 * viewfinder was opened.
 */
 | {
    tag: "NotVisible";
    value?: undefined;
}
/** The request breaks a limit, so no viewfinder was shown. */
 | {
    tag: "InvalidRequest";
    value: {
        reason: string;
    };
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostScannerScanError: S.Codec<HostScannerScanError>;
/**
 * Request to open the host's scanner.
 *
 * The host draws the viewfinder and writes its title, naming the product.
 * Only `hint` is product text, shown as one plain line under the title.
 */
export interface HostScannerScanRequest {
    /** Formats the product accepts. At least one, each named once. */
    formats: Array<CodeFormat>;
    /**
     * Start the text must have, compared ignoring ASCII letter case, since QR
     * codes often carry URLs in capitals. At most 256 bytes of UTF-8.
     */
    prefix?: string;
    /**
     * What to point the camera at, shown as the product's words. At most 80
     * Unicode scalar values (`[...hint].length` in TypeScript). No control
     * characters, line or paragraph separators, invisible characters, or
     * bidirectional formatting characters.
     */
    hint?: string;
}
export declare const HostScannerScanRequest: S.Codec<HostScannerScanRequest>;
/** Outcome of a scan. */
export interface HostScannerScanResponse {
    /** How the scan ended. */
    outcome: ScanOutcome;
}
export declare const HostScannerScanResponse: S.Codec<HostScannerScanResponse>;
/** Signing operation error. */
export type HostSignPayloadError = 
/** Payload could not be deserialized. */
{
    tag: "FailedToDecode";
    value?: undefined;
}
/** User rejected signing. */
 | {
    tag: "Rejected";
    value?: undefined;
}
/** Not authenticated. */
 | {
    tag: "PermissionDenied";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostSignPayloadError: S.Codec<HostSignPayloadError>;
/** Request to sign an extrinsic payload with a product account. */
export interface HostSignPayloadRequest {
    /** Product account that will sign this payload. */
    account: ProductAccountId;
    /** The extrinsic payload to sign. */
    payload: HostSignPayloadData;
}
export declare const HostSignPayloadRequest: S.Codec<HostSignPayloadRequest>;
/** Result of a signing operation. */
export interface HostSignPayloadResponse {
    /** The cryptographic signature. */
    signature: HexString;
    /** Full signed transaction, if requested. */
    signedTransaction?: HexString;
}
export declare const HostSignPayloadResponse: S.Codec<HostSignPayloadResponse>;
/**
 * Sign a Substrate extrinsic payload with a non-product (legacy) account.
 * Contains the same fields as [`HostSignPayloadRequest`] minus `address`
 * (replaced by `signer`).
 */
export interface HostSignPayloadWithLegacyAccountRequest {
    /** Signer address (SS58 or hex) of the legacy account. */
    signer: string;
    /** The extrinsic payload to sign. */
    payload: HostSignPayloadData;
}
export declare const HostSignPayloadWithLegacyAccountRequest: S.Codec<HostSignPayloadWithLegacyAccountRequest>;
/** A raw signing request pairing an account with the payload to sign. */
export interface HostSignRawRequest {
    /** Product account that will sign this payload. */
    account: ProductAccountId;
    /** The payload to sign. */
    payload: RawPayload;
}
export declare const HostSignRawRequest: S.Codec<HostSignRawRequest>;
/**
 * Sign raw bytes with a non-product (legacy) account. The signer field
 * identifies which legacy account to use.
 */
export interface HostSignRawWithLegacyAccountRequest {
    /** Signer address (SS58 or hex) of the legacy account. */
    signer: string;
    /** The data to sign. */
    payload: RawPayload;
}
export declare const HostSignRawWithLegacyAccountRequest: S.Codec<HostSignRawWithLegacyAccountRequest>;
/** Current theme state pushed to subscribers. */
export interface HostThemeSubscribeItem {
    /** Theme name. */
    name: ThemeName;
    /** Light or dark variant. */
    variant: ThemeVariant;
}
export declare const HostThemeSubscribeItem: S.Codec<HostThemeSubscribeItem>;
/** Typed audit selection proof, never arbitrary-message signing. */
export interface HostValidatorAuditProveRequest {
    /** Owned execution-local handle. */
    handle: string;
    /** Canonical parameters matching the enrolled digest. */
    parameters: HexString;
    /** Exact audit selection domain. */
    input: ValidatorAuditInput;
}
export declare const HostValidatorAuditProveRequest: S.Codec<HostValidatorAuditProveRequest>;
/** Bandersnatch audit selection proof. */
export interface HostValidatorAuditProveResponse {
    /** Canonical Bandersnatch signature. */
    signature: HexString;
}
export declare const HostValidatorAuditProveResponse: S.Codec<HostValidatorAuditProveResponse>;
/** Stop admission, drain persistence/signing/transport, reap and release ownership. */
export interface HostValidatorCloseRequest {
    /** Opaque execution-local handle. */
    handle: string;
}
export declare const HostValidatorCloseRequest: S.Codec<HostValidatorCloseRequest>;
/** Sequential bounded upload or a durable compare-and-append checkpoint. */
export type HostValidatorCommitRequest = 
/** Start the sole in-progress upload; does not create a signing intent. */
{
    tag: "Begin";
    value: {
        handle: string;
        recovery: ValidatorRecoveryRef;
    };
}
/** Append the next sequential chunk. */
 | {
    tag: "Chunk";
    value: {
        handle: string;
        offset: number;
        bytes: HexString;
    };
}
/** Verify hash/size and fsync complete immutable blob and its directory. */
 | {
    tag: "Finish";
    value: {
        handle: string;
    };
}
/** Commit a checkpoint referencing an already complete verified blob. */
 | {
    tag: "Checkpoint";
    value: {
        handle: string;
        revision: string;
        head: HexString;
        recovery: ValidatorRecoveryRef;
    };
}
/**
 * Replace all retained recovery witnesses with one complete checkpoint.
 *
 * The ready execution asserts authenticated recovery coverage of every
 * retained vote target; consumed-slot guards remain in the host journal.
 * The host binds this assertion to the exact expected head and durably
 * rebinds witness references before reclaiming their former blobs. It
 * never removes signing choices or verifies opaque consensus state itself.
 * May reference the existing latest blob, requiring no upload capacity.
 */
 | {
    tag: "Supersede";
    value: {
        handle: string;
        revision: string;
        head: HexString;
        recovery: ValidatorRecoveryRef;
    };
}
/** Begin a separately quota-accounted immutable archive object. */
 | {
    tag: "ArchiveBegin";
    value: {
        handle: string;
        recovery: ValidatorRecoveryRef;
    };
}
/** Append a bounded sequential archive chunk. */
 | {
    tag: "ArchiveChunk";
    value: {
        handle: string;
        offset: number;
        bytes: HexString;
    };
}
/** Verify and durably store the lossless archive object. */
 | {
    tag: "ArchiveFinish";
    value: {
        handle: string;
    };
};
export declare const HostValidatorCommitRequest: S.Codec<HostValidatorCommitRequest>;
/** Upload progress or durably committed checkpoint. */
export type HostValidatorCommitResponse = 
/** Next upload offset expected by the host. */
{
    tag: "Upload";
    value: {
        offset: number;
    };
}
/** Immutable complete blob is now referenceable. */
 | {
    tag: "Stored";
    value: {
        recovery: ValidatorRecoveryRef;
    };
}
/** Durable checkpoint head. */
 | {
    tag: "Committed";
    value: {
        revision: string;
        head: HexString;
    };
};
export declare const HostValidatorCommitResponse: S.Codec<HostValidatorCommitResponse>;
/** Typed `jam_entropy` signature over a ticket id. */
export interface HostValidatorEntropySourceRequest {
    /** Owned execution-local handle. */
    handle: string;
    /** Canonical parameters matching the enrolled digest. */
    parameters: HexString;
    /** Entropy-source ticket id. */
    ticketId: HexString;
}
export declare const HostValidatorEntropySourceRequest: S.Codec<HostValidatorEntropySourceRequest>;
/** Entropy-source VRF signature. */
export interface HostValidatorEntropySourceResponse {
    /** Canonical Bandersnatch signature. */
    signature: HexString;
}
export declare const HostValidatorEntropySourceResponse: S.Codec<HostValidatorEntropySourceResponse>;
/** Persist a typed full-duty intent before releasing its Ed25519 signature. */
export interface HostValidatorFullSignRequest {
    /** Owned execution-local handle. */
    handle: string;
    /** Canonical parameters matching the enrolled digest. */
    parameters: HexString;
    /** Expected canonical decimal durable revision. */
    revision: string;
    /** Expected custody digest. */
    head: HexString;
    /** Exact typed signing domain. */
    duty: ValidatorFullDuty;
    /** Complete recovery material bound to this intent. */
    recovery: ValidatorRecoveryRef;
}
export declare const HostValidatorFullSignRequest: S.Codec<HostValidatorFullSignRequest>;
/** Signature released only after the durable full-duty guard is recorded. */
export interface HostValidatorFullSignResponse {
    /** Canonical Ed25519 signature. */
    signature: HexString;
    /** Canonical decimal durable revision. */
    revision: string;
    /** Durable custody digest. */
    head: HexString;
}
export declare const HostValidatorFullSignResponse: S.Codec<HostValidatorFullSignResponse>;
/** Acquire custody, read recovery material, or acknowledge completed guest replay. */
export type HostValidatorOpenRequest = 
/** Acquire an existing host-enrolled identity, never enroll/import a key. */
{
    tag: "Acquire";
    value: {
        genesis: HexString;
    };
}
/** Read a bounded range of a retained recovery blob. */
 | {
    tag: "Read";
    value: {
        handle: string;
        recovery: ValidatorRecoveryRef;
        offset: number;
        maxBytes: number;
    };
}
/** Guest has replayed/revalidated the acquired head; not proof of consensus. */
 | {
    tag: "Ready";
    value: {
        handle: string;
        revision: string;
        head: HexString;
    };
}
/** Read one exact-head page; no full-history array is acquired. */
 | {
    tag: "Retained";
    value: {
        handle: string;
        revision: string;
        head: HexString;
        offset: number;
    };
}
/** Look up every historical conflict for one GRANDPA duty key. */
 | {
    tag: "LookupIntent";
    value: {
        handle: string;
        revision: string;
        head: HexString;
        stage: number;
        set: number;
        round: string;
    };
}
/** Look up a consumed authoring slot, including archived history. */
 | {
    tag: "LookupSeal";
    value: {
        handle: string;
        revision: string;
        head: HexString;
        slot: number;
    };
}
/** Read an immutable lossless archive object, not a live recovery witness. */
 | {
    tag: "ArchiveRead";
    value: {
        handle: string;
        recovery: ValidatorRecoveryRef;
        offset: number;
        maxBytes: number;
    };
}
/** Authenticate an immutable archive object's hash and complete length. */
 | {
    tag: "ArchiveInfo";
    value: {
        handle: string;
        hash: HexString;
    };
}
/** Look up a full-duty conflict key, including archived history. */
 | {
    tag: "LookupFull";
    value: {
        handle: string;
        revision: string;
        head: HexString;
        duty: ValidatorFullDuty;
    };
};
export declare const HostValidatorOpenRequest: S.Codec<HostValidatorOpenRequest>;
/** Custody acquisition or bounded recovery result. */
export type HostValidatorOpenResponse = 
/** Locked, intact custody state, not yet replay-ready. */
{
    tag: "Acquired";
    value: {
        handle: string;
        ed25519: HexString;
        bandersnatch: HexString;
        p256: HexString;
        genesis: HexString;
        parameters: HexString;
        generation: string;
        revision: string;
        head: HexString;
        recovery?: ValidatorRecoveryRef;
        intentCount: number;
        sealCount: number;
        fullDutyCount: number;
        fullDuties: boolean;
        latestSealSlot?: number;
        historyRoot: HexString;
        authoring: boolean;
        unixMs: string;
        protection: ValidatorProtection;
        stages: HexString;
        maxRecoveryBytes: number;
        maxChunkBytes: number;
        maxStorageBytes: string;
        maxHistoryBytes: string;
        maxArchiveBytes: string;
    };
}
/** Bounded bytes starting at the requested offset. */
 | {
    tag: "Read";
    value: {
        bytes: HexString;
    };
}
/** The exact head was acknowledged for replay. */
 | {
    tag: "Ready";
    value?: undefined;
}
/** Exact-head bounded retained-history page. */
 | {
    tag: "Retained";
    value: {
        revision: string;
        head: HexString;
        offset: number;
        intents: Array<ValidatorIntent>;
        seals: Array<ValidatorSealIntent>;
        next?: number;
    };
}
/** Authenticated historical GRANDPA lookup; absence is not a storage error. */
 | {
    tag: "Intent";
    value: {
        revision: string;
        head: HexString;
        intent?: ValidatorIntent;
    };
}
/** Authenticated historical consumed-slot lookup. */
 | {
    tag: "Seal";
    value: {
        revision: string;
        head: HexString;
        seal?: ValidatorSealIntent;
    };
}
/** Verified immutable archive metadata. */
 | {
    tag: "ArchiveInfo";
    value: {
        recovery: ValidatorRecoveryRef;
    };
}
/** Exact-head retained full-duty lookup. */
 | {
    tag: "Full";
    value: {
        revision: string;
        head: HexString;
        intent?: ValidatorFullIntent;
    };
};
export declare const HostValidatorOpenResponse: S.Codec<HostValidatorOpenResponse>;
/** Compare-and-append one durable slot seal before releasing its signature. */
export interface HostValidatorSealRequest {
    /** Owned execution-local handle. */
    handle: string;
    /** Canonical parameters matching the enrolled digest. */
    parameters: HexString;
    /** Expected canonical decimal durable revision. */
    revision: string;
    /** Expected durable journal digest. */
    head: HexString;
    /** Exact seal VRF domain. */
    input: ValidatorSealInput;
    /** Complete recovery material uploaded before seal admission. */
    recovery: ValidatorRecoveryRef;
    /** Canonical encoded SealPayload, at most 256 KiB; decoded by the helper. */
    payload: HexString;
}
export declare const HostValidatorSealRequest: S.Codec<HostValidatorSealRequest>;
/** Released only after intent fsync and durable-head barriers. */
export interface HostValidatorSealResponse {
    /** Canonical Bandersnatch block seal. */
    signature: HexString;
    /** Canonical decimal durable revision. */
    revision: string;
    /** Durable journal digest. */
    head: HexString;
}
export declare const HostValidatorSealResponse: S.Codec<HostValidatorSealResponse>;
/** Compare, persist a typed GRANDPA intent, then sign its exact JAM domain. */
export interface HostValidatorSignRequest {
    /** Opaque execution-local handle. */
    handle: string;
    /** Expected canonical decimal u64 revision. */
    revision: string;
    /** Expected previous journal digest. */
    head: HexString;
    /** Supported typed signing domain. */
    duty: ValidatorGrandpaDuty;
    /** Complete recovery material bound to the intent. */
    recovery: ValidatorRecoveryRef;
}
export declare const HostValidatorSignRequest: S.Codec<HostValidatorSignRequest>;
/** Signature released only after every required durability barrier succeeds. */
export interface HostValidatorSignResponse {
    /** Deterministic Ed25519 signature over the exact 65-byte JAM domain. */
    signature: HexString;
    /** Canonical decimal u64 durable revision. */
    revision: string;
    /** Durable journal digest. */
    head: HexString;
}
export declare const HostValidatorSignResponse: S.Codec<HostValidatorSignResponse>;
/** Ring ticket proof over the guest's consensus-selected waiting set. */
export interface HostValidatorTicketProveRequest {
    /** Owned execution-local handle. */
    handle: string;
    /** Canonical parameters matching the enrolled digest. */
    parameters: HexString;
    /** Ordered waiting-set public keys, at most 1023. */
    ring: Array<HexString>;
    /** Enrolled key's position in the ring. */
    index: number;
    /** Epoch entropy. */
    entropy: HexString;
    /** Bounded ticket attempt under the enrolled parameters. */
    attempt: number;
}
export declare const HostValidatorTicketProveRequest: S.Codec<HostValidatorTicketProveRequest>;
/** Anonymous ring-VRF proof. */
export interface HostValidatorTicketProveResponse {
    /** Canonical ring signature. */
    proof: HexString;
}
export declare const HostValidatorTicketProveResponse: S.Codec<HostValidatorTicketProveResponse>;
/** Deterministic eligibility output, not a signature. */
export interface HostValidatorVrfOutputRequest {
    /** Owned execution-local handle. */
    handle: string;
    /** Canonical encoded parameters matching the enrolled digest, at most 1024 bytes. */
    parameters: HexString;
    /** Exact eligibility domain. */
    input: ValidatorSealInput;
}
export declare const HostValidatorVrfOutputRequest: S.Codec<HostValidatorVrfOutputRequest>;
/** Bandersnatch eligibility result. */
export interface HostValidatorVrfOutputResponse {
    /** Deterministic VRF output. */
    output: HexString;
}
export declare const HostValidatorVrfOutputResponse: S.Codec<HostValidatorVrfOutputResponse>;
/** Request to begin a pending operation. */
export interface HostWorkerBeginOperationRequest {
    /** Optional label for host logs and UI. */
    label?: string;
}
export declare const HostWorkerBeginOperationRequest: S.Codec<HostWorkerBeginOperationRequest>;
/** Response carrying the id of a newly begun operation. */
export interface HostWorkerBeginOperationResponse {
    /** Id to pass to `end_operation`. */
    id: number;
}
export declare const HostWorkerBeginOperationResponse: S.Codec<HostWorkerBeginOperationResponse>;
/** Request to end a pending operation. */
export interface HostWorkerEndOperationRequest {
    /** Id returned by `begin_operation`. */
    id: number;
}
export declare const HostWorkerEndOperationRequest: S.Codec<HostWorkerEndOperationRequest>;
/**
 * Transaction payload for a legacy (non-product) account.
 *
 * Identical to [`ProductAccountTxPayload`] except the signer is a raw
 * 32-byte account identifier.
 */
export interface LegacyAccountTxPayload {
    /** Raw 32-byte public key of the legacy account. */
    signer: HexString;
    /** Chain where the transaction will execute. */
    genesisHash: HexString;
    /** SCALE-encoded Call data. */
    callData: HexString;
    /** Transaction extensions supplied by the caller. */
    extensions: Array<TxPayloadExtension>;
    /**
     * Version of the transaction extensions in `extensions`, as the runtime
     * numbers them.
     */
    txExtVersion: number;
}
export declare const LegacyAccountTxPayload: S.Codec<LegacyAccountTxPayload>;
/** Acknowledge one handled activation in the runtime's bound queue. */
export interface NotificationActivationAcknowledgeRequest {
    /** Exact sequence to acknowledge; never a cumulative watermark. */
    sequence: bigint;
}
export declare const NotificationActivationAcknowledgeRequest: S.Codec<NotificationActivationAcknowledgeRequest>;
/** Preimage submission error. */
export type PreimageSubmitError = 
/** Catch-all. */
{
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const PreimageSubmitError: S.Codec<PreimageSubmitError>;
/**
 * Transaction payload for a product account.
 *
 * Contains everything the host needs to construct a signed extrinsic.
 * The signer is a [`ProductAccountId`]; the host resolves the
 * corresponding key pair through its account management layer.
 */
export interface ProductAccountTxPayload {
    /** Product account that will sign the transaction. */
    signer: ProductAccountId;
    /** Chain where the transaction will execute. */
    genesisHash: HexString;
    /** SCALE-encoded Call data. */
    callData: HexString;
    /** Transaction extensions supplied by the caller. */
    extensions: Array<TxPayloadExtension>;
    /**
     * Version of the transaction extensions in `extensions`, as the runtime
     * numbers them.
     */
    txExtVersion: number;
    /**
     * Contact handles `call_data` names, which the host replaces with the
     * accounts they resolve to before anything is signed or shown.
     *
     * A product declares them rather than passing offsets: an offset is a
     * number it computes about its own encoding and gets wrong silently,
     * while a declared handle is either in the call or it is not, and a host
     * that cannot find one refuses rather than signing a call that names
     * somebody else. A call naming nobody leaves this empty.
     */
    contacts: Array<ContactHandle>;
}
export declare const ProductAccountTxPayload: S.Codec<ProductAccountTxPayload>;
/** A session the core hands to the provider the user chose. */
export interface ProductFundingAssignRequest {
    /** The session, with the provider's last update when it resumes one. */
    session: FundingAssignment;
}
export declare const ProductFundingAssignRequest: S.Codec<ProductFundingAssignRequest>;
/** A session the user wants to cancel. */
export interface ProductFundingCancelRequest {
    /** The session to stop. */
    intent: string;
}
export declare const ProductFundingCancelRequest: S.Codec<ProductFundingCancelRequest>;
/** An ask for the provider to price. */
export interface ProductFundingQuoteRequest {
    /** What the user wants to move, by which rail, in which country. */
    ask: FundingQuoteAsk;
}
export declare const ProductFundingQuoteRequest: S.Codec<ProductFundingQuoteRequest>;
/** The user's answer to a provider's cancel offer. */
export interface ProductFundingSettleCancelRequest {
    /** The session the offer was made for. */
    intent: string;
    /** What the user decided. */
    decision: FundingCancelDecision;
}
export declare const ProductFundingSettleCancelRequest: S.Codec<ProductFundingSettleCancelRequest>;
/** A body the host needs drawn. */
export interface V01ProductRendererRenderRequest {
    /** Where the body lives. */
    context: V01RenderContext;
    /** Product-defined payload, opaque to the host. */
    payload: HexString;
}
export declare const V01ProductRendererRenderRequest: S.Codec<V01ProductRendererRenderRequest>;
/** Request to fetch the body of a pinned block. */
export interface RemoteChainHeadBodyRequest {
    /** Chain genesis hash. */
    genesisHash: HexString;
    /** Follow subscription identifier. */
    followSubscriptionId: string;
    /** Block hash. */
    hash: HexString;
}
export declare const RemoteChainHeadBodyRequest: S.Codec<RemoteChainHeadBodyRequest>;
/** Response to a body request; results arrive as follow events. */
export interface RemoteChainHeadBodyResponse {
    /** Started operation result. */
    operation: OperationStartedResult;
}
export declare const RemoteChainHeadBodyResponse: S.Codec<RemoteChainHeadBodyResponse>;
/** Request to invoke a runtime call at a pinned block. */
export interface RemoteChainHeadCallRequest {
    /** Chain genesis hash. */
    genesisHash: HexString;
    /** Follow subscription identifier. */
    followSubscriptionId: string;
    /** Block hash. */
    hash: HexString;
    /** Runtime API function name. */
    function: string;
    /** SCALE-encoded call parameters. */
    callParameters: HexString;
}
export declare const RemoteChainHeadCallRequest: S.Codec<RemoteChainHeadCallRequest>;
/** Response to a runtime call request; the output arrives as a follow event. */
export interface RemoteChainHeadCallResponse {
    /** Started operation result. */
    operation: OperationStartedResult;
}
export declare const RemoteChainHeadCallResponse: S.Codec<RemoteChainHeadCallResponse>;
/** Request to continue a paused chain-head operation. */
export interface RemoteChainHeadContinueRequest {
    /** Chain genesis hash. */
    genesisHash: HexString;
    /** Follow subscription identifier. */
    followSubscriptionId: string;
    /** Operation identifier. */
    operationId: string;
}
export declare const RemoteChainHeadContinueRequest: S.Codec<RemoteChainHeadContinueRequest>;
/** Event emitted on a chain-head follow subscription. */
export type RemoteChainHeadFollowItem = 
/** First event of the subscription, describing the current finalized blocks. */
{
    tag: "Initialized";
    value: {
        finalizedBlockHashes: Array<HexString>;
        finalizedBlockRuntime?: RuntimeType;
    };
}
/** A new non-finalized block was announced. */
 | {
    tag: "NewBlock";
    value: {
        blockHash: HexString;
        parentBlockHash: HexString;
        newRuntime?: RuntimeType;
    };
}
/** The best block has changed. */
 | {
    tag: "BestBlockChanged";
    value: {
        bestBlockHash: HexString;
    };
}
/** One or more blocks were finalized. */
 | {
    tag: "Finalized";
    value: {
        finalizedBlockHashes: Array<HexString>;
        prunedBlockHashes: Array<HexString>;
    };
}
/** A body operation completed. */
 | {
    tag: "OperationBodyDone";
    value: {
        operationId: string;
        value: Array<HexString>;
    };
}
/** A runtime call operation completed. */
 | {
    tag: "OperationCallDone";
    value: {
        operationId: string;
        output: HexString;
    };
}
/** A storage operation produced a batch of results. */
 | {
    tag: "OperationStorageItems";
    value: {
        operationId: string;
        items: Array<StorageResultItem>;
    };
}
/** A storage operation finished emitting results. */
 | {
    tag: "OperationStorageDone";
    value: {
        operationId: string;
    };
}
/** A storage operation is paused until the product requests continuation. */
 | {
    tag: "OperationWaitingForContinue";
    value: {
        operationId: string;
    };
}
/** The operation failed because the required data was not accessible; it can be retried. */
 | {
    tag: "OperationInaccessible";
    value: {
        operationId: string;
    };
}
/** The operation failed with an error. */
 | {
    tag: "OperationError";
    value: {
        operationId: string;
        error: string;
    };
}
/** The subscription was stopped by the host and is no longer valid. */
 | {
    tag: "Stop";
    value?: undefined;
};
export declare const RemoteChainHeadFollowItem: S.Codec<RemoteChainHeadFollowItem>;
/** Request to start a chain-head follow subscription. */
export interface RemoteChainHeadFollowRequest {
    /** Chain genesis hash. */
    genesisHash: HexString;
    /** Whether to include runtime information in events. */
    withRuntime: boolean;
}
export declare const RemoteChainHeadFollowRequest: S.Codec<RemoteChainHeadFollowRequest>;
/** Request to fetch the header of a pinned block. */
export interface RemoteChainHeadHeaderRequest {
    /** Chain genesis hash. */
    genesisHash: HexString;
    /** Follow subscription identifier. */
    followSubscriptionId: string;
    /** Block hash. */
    hash: HexString;
}
export declare const RemoteChainHeadHeaderRequest: S.Codec<RemoteChainHeadHeaderRequest>;
/** Response containing the requested block header. */
export interface RemoteChainHeadHeaderResponse {
    /** SCALE-encoded block header. */
    header?: HexString;
}
export declare const RemoteChainHeadHeaderResponse: S.Codec<RemoteChainHeadHeaderResponse>;
/** Request to stop an in-progress chain-head operation. */
export interface RemoteChainHeadStopOperationRequest {
    /** Chain genesis hash. */
    genesisHash: HexString;
    /** Follow subscription identifier. */
    followSubscriptionId: string;
    /** Operation identifier. */
    operationId: string;
}
export declare const RemoteChainHeadStopOperationRequest: S.Codec<RemoteChainHeadStopOperationRequest>;
/** Request to query storage at a pinned block. */
export interface RemoteChainHeadStorageRequest {
    /** Chain genesis hash. */
    genesisHash: HexString;
    /** Follow subscription identifier. */
    followSubscriptionId: string;
    /** Block hash. */
    hash: HexString;
    /** Storage items to query. */
    items: Array<StorageQueryItem>;
    /** Optional child trie. */
    childTrie?: HexString;
}
export declare const RemoteChainHeadStorageRequest: S.Codec<RemoteChainHeadStorageRequest>;
/** Response to a storage request; results arrive as follow events. */
export interface RemoteChainHeadStorageResponse {
    /** Started operation result. */
    operation: OperationStartedResult;
}
export declare const RemoteChainHeadStorageResponse: S.Codec<RemoteChainHeadStorageResponse>;
/** Request to release pinned blocks. */
export interface RemoteChainHeadUnpinRequest {
    /** Chain genesis hash. */
    genesisHash: HexString;
    /** Follow subscription identifier. */
    followSubscriptionId: string;
    /** Block hashes to unpin. */
    hashes: Array<HexString>;
}
export declare const RemoteChainHeadUnpinRequest: S.Codec<RemoteChainHeadUnpinRequest>;
/** Error from [`crate::api::Chain::get_chain_info`]. */
export type RemoteChainInfoError = 
/** The host does not serve the requested chain. */
{
    tag: "NotSupported";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: GenericError;
};
export declare const RemoteChainInfoError: S.Codec<RemoteChainInfoError>;
/** Request to resolve one chain identifier against the host's environment. */
export interface RemoteChainInfoRequest {
    /** Chain to resolve. */
    chain: ChainIdentifier;
}
export declare const RemoteChainInfoRequest: S.Codec<RemoteChainInfoRequest>;
/** Response carrying the resolved chain data. */
export interface RemoteChainInfoResponse {
    /** Ecosystem the host is configured for, e.g. "polkadot", "kusama", "paseo". */
    network: string;
    /** Chain this response resolves, echoed from the request. */
    chain: ChainIdentifier;
    /** Genesis hash identifying the chain in all chain-scoped calls. */
    genesisHash: HexString;
}
export declare const RemoteChainInfoResponse: S.Codec<RemoteChainInfoResponse>;
/** Request for the display name of a chain. */
export interface RemoteChainSpecChainNameRequest {
    /** Chain genesis hash. */
    genesisHash: HexString;
}
export declare const RemoteChainSpecChainNameRequest: S.Codec<RemoteChainSpecChainNameRequest>;
/** Response containing the chain display name. */
export interface RemoteChainSpecChainNameResponse {
    /** Chain display name. */
    chainName: string;
}
export declare const RemoteChainSpecChainNameResponse: S.Codec<RemoteChainSpecChainNameResponse>;
/** Request for the canonical genesis hash of a chain. */
export interface RemoteChainSpecGenesisHashRequest {
    /** Chain genesis hash requested by the product. */
    genesisHash: HexString;
}
export declare const RemoteChainSpecGenesisHashRequest: S.Codec<RemoteChainSpecGenesisHashRequest>;
/** Response containing the canonical genesis hash. */
export interface RemoteChainSpecGenesisHashResponse {
    /** Chain genesis hash. */
    genesisHash: HexString;
}
export declare const RemoteChainSpecGenesisHashResponse: S.Codec<RemoteChainSpecGenesisHashResponse>;
/** Request for the JSON-encoded properties of a chain. */
export interface RemoteChainSpecPropertiesRequest {
    /** Chain genesis hash. */
    genesisHash: HexString;
}
export declare const RemoteChainSpecPropertiesRequest: S.Codec<RemoteChainSpecPropertiesRequest>;
/** Response containing the chain properties. */
export interface RemoteChainSpecPropertiesResponse {
    /** JSON-encoded properties. */
    properties: string;
}
export declare const RemoteChainSpecPropertiesResponse: S.Codec<RemoteChainSpecPropertiesResponse>;
/** Request to broadcast a signed transaction. */
export interface RemoteChainTransactionBroadcastRequest {
    /** Chain genesis hash. */
    genesisHash: HexString;
    /** Signed transaction bytes. */
    transaction: HexString;
}
export declare const RemoteChainTransactionBroadcastRequest: S.Codec<RemoteChainTransactionBroadcastRequest>;
/** Response to a transaction broadcast request. */
export interface RemoteChainTransactionBroadcastResponse {
    /** Broadcast operation identifier, if available. */
    operationId?: string;
}
export declare const RemoteChainTransactionBroadcastResponse: S.Codec<RemoteChainTransactionBroadcastResponse>;
/** Request to stop broadcasting a transaction. */
export interface RemoteChainTransactionStopRequest {
    /** Chain genesis hash. */
    genesisHash: HexString;
    /** Operation identifier of the broadcast to stop. */
    operationId: string;
}
export declare const RemoteChainTransactionStopRequest: S.Codec<RemoteChainTransactionStopRequest>;
/** remote-permission request (RFC 0002). */
export interface RemotePermissionRequest {
    /** Permission requested by the product. */
    permission: RemotePermission;
}
export declare const RemotePermissionRequest: S.Codec<RemotePermissionRequest>;
/** Outcome of a remote-permission request. */
export interface RemotePermissionResponse {
    /** Whether the permission was granted. */
    granted: boolean;
}
export declare const RemotePermissionResponse: S.Codec<RemotePermissionResponse>;
/** Item containing an optional preimage lookup result. */
export interface RemotePreimageLookupSubscribeItem {
    /** Preimage data, if found. */
    value?: HexString;
}
export declare const RemotePreimageLookupSubscribeItem: S.Codec<RemotePreimageLookupSubscribeItem>;
/** Request to subscribe to preimage lookup results. */
export interface RemotePreimageLookupSubscribeRequest {
    /** Hash of the preimage. */
    key: HexString;
}
export declare const RemotePreimageLookupSubscribeRequest: S.Codec<RemotePreimageLookupSubscribeRequest>;
/** Statement proof creation error. */
export type RemoteStatementStoreCreateProofError = 
/** Signing operation failed. */
{
    tag: "UnableToSign";
    value?: undefined;
}
/** Account not recognized. */
 | {
    tag: "UnknownAccount";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const RemoteStatementStoreCreateProofError: S.Codec<RemoteStatementStoreCreateProofError>;
/** Request to create a cryptographic proof for a statement. */
export interface RemoteStatementStoreCreateProofRequest {
    /** Product account that should create the proof. */
    productAccountId: ProductAccountId;
    /** Statement to prove. */
    statement: Statement;
}
export declare const RemoteStatementStoreCreateProofRequest: S.Codec<RemoteStatementStoreCreateProofRequest>;
/** Response containing a statement proof. */
export interface RemoteStatementStoreCreateProofResponse {
    /** Created statement proof. */
    proof: StatementProof;
}
export declare const RemoteStatementStoreCreateProofResponse: S.Codec<RemoteStatementStoreCreateProofResponse>;
/**
 * Page of signed statements delivered by the statement store subscription
 * (RFC 0008). The `is_complete` flag distinguishes the historical-dump phase
 * (`false`) from the live-update phase (`true`).
 */
export interface RemoteStatementStoreSubscribeItem {
    /** Signed statements matching the subscription. */
    statements: Array<SignedStatement>;
    /**
     * `false` while the host is still streaming the historical dump (more
     * pages to follow). `true` once the dump is complete; all subsequent
     * pages are also `true` and carry only newly-arrived statements.
     */
    isComplete: boolean;
}
export declare const RemoteStatementStoreSubscribeItem: S.Codec<RemoteStatementStoreSubscribeItem>;
/** Request to subscribe to statements via a topic filter (RFC 0008). */
export type RemoteStatementStoreSubscribeRequest = 
/** AND: statement must contain every listed topic. */
{
    tag: "MatchAll";
    value: Array<HexString>;
}
/** OR: statement must contain at least one listed topic. */
 | {
    tag: "MatchAny";
    value: Array<HexString>;
};
export declare const RemoteStatementStoreSubscribeRequest: S.Codec<RemoteStatementStoreSubscribeRequest>;
/** Where a product-rendered body lives, and the id that names it there. */
export type V01RenderContext = 
/** A message in a chat room. */
{
    tag: "ChatMessage";
    value: {
        roomId: string;
        messageId: string;
        messageType: string;
    };
}
/** A candidate answered to an input query. */
 | {
    tag: "InputWidget";
    value: {
        candidateId: string;
    };
}
/** A card face in the host's Pocket collection. */
 | {
    tag: "PocketCard";
    value: {
        cardId: string;
    };
}
/**
 * The back of a card in the host's Pocket collection, for a card whose
 * definition declares `back`.
 */
 | {
    tag: "PocketCardBack";
    value: {
        cardId: string;
    };
};
export declare const V01RenderContext: S.Codec<V01RenderContext>;
/**
 * What a room shows below its messages.
 *
 * `Card` pins a product-drawn body under the feed, rendered with
 * `RenderContext::ChatRoomFooter` and never shown as a message.
 */
export type ChatRoomFooter = 
/** The text field the user types messages into. */
{
    tag: "TextInput";
    value?: undefined;
}
/** Nothing, for a room the product drives through actions alone. */
 | {
    tag: "Empty";
    value?: undefined;
}
/** One of the product's own cards, drawn by its renderer. */
 | {
    tag: "Card";
    value: ChatCustomMessage;
} | "TextInput" | "Empty";
export declare const ChatRoomFooter: S.Codec<ChatRoomFooter>;
/** Whether the room was newly created or already existed. */
export type ChatRoomRegistrationStatus = "New" | "Exists";
export declare const ChatRoomRegistrationStatus: S.Codec<ChatRoomRegistrationStatus>;
/** Chat room registration error. */
export type HostChatCreateRoomError = 
/** Not allowed. */
{
    tag: "PermissionDenied";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostChatCreateRoomError: S.Codec<HostChatCreateRoomError>;
/**
 * Request to create a chat room.
 *
 * The host makes the room id. The product names the room with its own
 * source, and the host derives the id from the product and that source.
 * It also declares the parts of the room that the product serves.
 */
export interface HostChatCreateRoomRequest {
    /**
     * The product's own name for the room. The same source resolves the same
     * room again.
     */
    roomIdSource: string;
    /** Room display name. */
    name: string;
    /** URL or base64 image. */
    icon: string;
    /**
     * The parts of the room that the product serves. It replaces the
     * configuration that the host keeps for the room, also when the room
     * exists. The host keeps it across restarts.
     */
    config: ChatRoomConfig;
}
export declare const HostChatCreateRoomRequest: S.Codec<HostChatCreateRoomRequest>;
/**
 * Result of a room registration.
 *
 * Every later call names the room with `room_id`.
 */
export interface HostChatCreateRoomResponse {
    /** `New` or `Exists`. */
    status: ChatRoomRegistrationStatus;
    /** The id the host derived for the room. */
    roomId: string;
}
export declare const HostChatCreateRoomResponse: S.Codec<HostChatCreateRoomResponse>;
/** Failure to delete a room. A delete of a room that does not exist succeeds. */
export type HostChatDeleteRoomError = "NotRoomHost";
export declare const HostChatDeleteRoomError: S.Codec<HostChatDeleteRoomError>;
/** Request to delete a room and all the host keeps for it. */
export interface HostChatDeleteRoomRequest {
    /** A room that this product created. */
    roomId: string;
}
export declare const HostChatDeleteRoomRequest: S.Codec<HostChatDeleteRoomRequest>;
/**
 * Request to post a message to a chat room.
 *
 * v0.2 adds `alt`, the text a host shows wherever it lists a custom message
 * without drawing it, such as a chat list preview.
 */
export interface HostChatPostMessageRequest {
    /** Room to post to. */
    roomId: string;
    /** Message content. */
    payload: ChatMessageContent;
    /**
     * One line describing a custom message. `None` leaves the host its own
     * placeholder. Every other kind previews from its own content, so its
     * `alt` is dropped.
     */
    alt?: string;
}
export declare const HostChatPostMessageRequest: S.Codec<HostChatPostMessageRequest>;
/** Request to set what a room shows below its messages. */
export interface HostChatSetRoomFooterRequest {
    /** A room the calling product created. */
    roomId: string;
    /** What the room shows below its messages. */
    footer: ChatRoomFooter;
}
export declare const HostChatSetRoomFooterRequest: S.Codec<HostChatSetRoomFooterRequest>;
/** Failure to replace the metadata of a room. */
export type HostChatSetRoomMetadataError = "UnknownRoom" | "NotRoomHost";
export declare const HostChatSetRoomMetadataError: S.Codec<HostChatSetRoomMetadataError>;
/**
 * Request to replace the name, description, icon and empty-room text of a
 * room.
 */
export interface HostChatSetRoomMetadataRequest {
    /** A room that this product created. */
    roomId: string;
    /** The new metadata. */
    metadata: ChatRoomMetadata;
}
export declare const HostChatSetRoomMetadataRequest: S.Codec<HostChatSetRoomMetadataRequest>;
/** Failure to replace how a room shows in the chat list. */
export type HostChatSetRoomPreviewError = "UnknownRoom" | "NotRoomHost" | "NotOwner" | "RateLimited";
export declare const HostChatSetRoomPreviewError: S.Codec<HostChatSetRoomPreviewError>;
/** Request to replace how a room shows in the chat list. */
export interface HostChatSetRoomPreviewRequest {
    /** A room that this product created. */
    roomId: string;
    /** The new preview. */
    preview: ChatRoomPreview;
}
export declare const HostChatSetRoomPreviewRequest: S.Codec<HostChatSetRoomPreviewRequest>;
/** Failure to push a change to the messages of a room. */
export type HostChatUpdateFeedError = "UnknownRoom" | "NotRoomHost" | "UnknownMessage" | "DuplicateMessage" | "MessageTooLarge" | "NotOwner" | "RateLimited";
export declare const HostChatUpdateFeedError: S.Codec<HostChatUpdateFeedError>;
/** Request to push one change to the messages of a room. */
export interface HostChatUpdateFeedRequest {
    /** A room that this product created. */
    roomId: string;
    /** The change. */
    update: ChatFeedUpdate;
}
export declare const HostChatUpdateFeedRequest: S.Codec<HostChatUpdateFeedRequest>;
/** Transaction creation error. v0.2 adds `ChainUnavailable`. */
export type HostCreateTransactionError = 
/** Payload could not be deserialized. */
{
    tag: "FailedToDecode";
    value?: undefined;
}
/** User rejected. */
 | {
    tag: "Rejected";
    value?: undefined;
}
/** Unsupported payload version or extension. */
 | {
    tag: "NotSupported";
    value: {
        reason: string;
    };
}
/** Not authenticated. */
 | {
    tag: "PermissionDenied";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
}
/**
 * A contact handle is unknown, missing from the call, or used without
 * being declared. One error for all three, so it does not reveal whether
 * a handle is current.
 */
 | {
    tag: "UnknownContact";
    value?: undefined;
}
/**
 * The chain stayed unreachable, such as during a halt, so nothing was
 * signed. Safe to retry, with a bound on the attempts.
 */
 | {
    tag: "ChainUnavailable";
    value: {
        reason: string;
    };
};
export declare const HostCreateTransactionError: S.Codec<HostCreateTransactionError>;
/** Local storage read failure. */
export type HostLocalStorageReadError = 
/** Storage quota exceeded. */
{
    tag: "Full";
    value?: undefined;
}
/**
 * The addressed storage belongs to another product that has not granted
 * this caller the `storage` scope.
 *
 * One variant answers every reason: the product does not resolve, it
 * published no manifest, or its manifest grants this caller nothing.
 * Distinguishing them would make the call a probe for which products exist
 * and which hold data.
 */
 | {
    tag: "AccessNotGranted";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
};
export declare const HostLocalStorageReadError: S.Codec<HostLocalStorageReadError>;
/**
 * Request to read a local storage value.
 *
 * Storage is private by default: `product: None` addresses the caller's own
 * storage, which is what every v0.1 read resolved to. Naming another product
 * reads that product's storage instead, and succeeds only if that product's
 * manifest grants this caller the `storage` scope.
 */
export interface HostLocalStorageReadRequest {
    /**
     * Product whose storage is read. `None`, or the caller's own id, means the
     * caller, and consults no grant.
     */
    product?: ProductId;
    /** Storage key to read. */
    key: string;
}
export declare const HostLocalStorageReadRequest: S.Codec<HostLocalStorageReadRequest>;
/** Convert UTC instants using a snapshot of the host's locale subscription. */
export interface HostLocaleLocalizeTimestampsRequest {
    /** At most 128 Unix millisecond instants, no later than year 9999. */
    timestampsMs: Array<bigint>;
    /** Language tag from the locale subscription, not a guessed language. */
    languageTag: string;
    /** Time zone from the locale subscription; evaluated separately at each instant. */
    timeZone: string;
}
export declare const HostLocaleLocalizeTimestampsRequest: S.Codec<HostLocaleLocalizeTimestampsRequest>;
/** Local timestamps in exactly the request's order. */
export interface HostLocaleLocalizeTimestampsResponse {
    /** One result per requested timestamp; partial success is not returned. */
    timestamps: Array<HostLocaleLocalizedTimestamp>;
}
export declare const HostLocaleLocalizeTimestampsResponse: S.Codec<HostLocaleLocalizeTimestampsResponse>;
/** Host language and local time zone, replaced together when either changes. */
export interface HostLocaleSubscribeItem {
    /** BCP 47 language tag selected by the host. */
    languageTag: string;
    /** IANA time zone, or absent when the host cannot supply local time. */
    timeZone?: string;
}
export declare const HostLocaleSubscribeItem: S.Codec<HostLocaleSubscribeItem>;
/**
 * Error from [`crate::api::Payment::request`].
 *
 * See [RFC 0006].
 *
 * [RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94
 */
export type HostPaymentError = 
/** User rejected the payment request. */
{
    tag: "Rejected";
    value?: undefined;
}
/** User's available balance is not sufficient for the requested amount. */
 | {
    tag: "InsufficientBalance";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
}
/** The amount is zero. */
 | {
    tag: "InvalidAmount";
    value?: undefined;
}
/** A payment with this id already exists. */
 | {
    tag: "AlreadyExists";
    value?: undefined;
}
/**
 * The funding session named is not open and served by this worker for
 * outbound funds, or holds as many payments as it may.
 */
 | {
    tag: "FundingNotServed";
    value?: undefined;
};
export declare const HostPaymentError: S.Codec<HostPaymentError>;
/** Request to initiate a payment to another account. */
export interface HostPaymentRequest {
    /** Optional purse selector. `None` means MAIN_PURSE. */
    from?: number;
    /** Amount to pay. */
    amount: bigint;
    /** Destination account. */
    destination: HexString;
    /**
     * Caller-chosen id the payment's status is followed by. Reusing one is
     * refused with `AlreadyExists`, which makes a retried call safe.
     */
    id: HexString;
    /**
     * The funding session this payment collects for, when a funding
     * provider's worker requests it for one it serves. Only such a payment
     * can be named in that session's reports. A repeat under the same id must
     * ask the same.
     */
    funding?: string;
}
export declare const HostPaymentRequest: S.Codec<HostPaymentRequest>;
/**
 * Error from [`crate::api::Payment::top_up`].
 *
 * See [RFC 0006].
 *
 * [RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94
 */
export type HostPaymentTopUpError = 
/** The source key is malformed, or the source was not found. */
{
    tag: "InvalidSource";
    value?: undefined;
}
/** Another top-up from the same source is still running. */
 | {
    tag: "SourceBusy";
    value?: undefined;
}
/** The amount is zero. */
 | {
    tag: "InvalidAmount";
    value?: undefined;
}
/** Catch-all. */
 | {
    tag: "Unknown";
    value: {
        reason: string;
    };
}
/** A top-up with this id already exists. */
 | {
    tag: "AlreadyExists";
    value?: undefined;
}
/**
 * The funding session named is not open and served by this worker for
 * inbound funds, or holds as many top-ups as it may.
 */
 | {
    tag: "FundingNotServed";
    value?: undefined;
};
export declare const HostPaymentTopUpError: S.Codec<HostPaymentTopUpError>;
/** Request to top up the product payment balance. */
export interface HostPaymentTopUpRequest {
    /** Optional purse selector. `None` means MAIN_PURSE. */
    into?: number;
    /** Amount to top up. */
    amount: bigint;
    /** Funding source for the top-up. */
    source: PaymentTopUpSource;
    /**
     * Caller-chosen id the top-up's status is followed by. Reusing one is
     * refused with `AlreadyExists`, which makes a retried call safe.
     */
    id: HexString;
    /**
     * The funding session this top-up credits, when a funding provider's
     * worker starts it for one it serves. Only such a top-up can be named in
     * that session's reports. A repeat under the same id must ask the same.
     */
    funding?: string;
}
export declare const HostPaymentTopUpRequest: S.Codec<HostPaymentTopUpRequest>;
/** Failure of a Host-owned Chat operation before a public update is available. */
export type HostProductDeviceChatError = "NotConnected" | "AccessNotGranted" | "UserRejected" | "AllowanceRequired" | "PeerNotReady" | "OperationConflict" | "InvalidRequest" | "InvalidStatement" | "RecipientNotFound" | "InsufficientBalance" | "StorageUnavailable" | "NetworkUnavailable" | "OperationNotFound" | "AttachmentsUnavailable";
export declare const HostProductDeviceChatError: S.Codec<HostProductDeviceChatError>;
/** Public updates from a Host-owned Chat operation. */
export interface V02HostProductDeviceChatResponse {
    /** Public local device metadata, including its allowance account. */
    device: HostNativeChatDevice;
    /** Current authenticated peers and subscription channels. */
    peers: Array<HostNativeChatPeer>;
    /** Invitations still awaiting a user decision. */
    invitations: Array<HostNativeChatInvitation>;
    /** Newly processed safe ordinary messages. */
    messages: Array<HostNativeChatMessages>;
    /** Newly processed native delivery acknowledgments. */
    acknowledgments: Array<HostNativeChatAcknowledgment>;
    /** Current public payment statuses belonging to the calling product. */
    payments: Array<HostNativeChatPayment>;
    /** Safe rich-content views and their current private-transfer progress. */
    richMessages: Array<HostNativeChatRichMessage>;
}
export declare const V02HostProductDeviceChatResponse: S.Codec<V02HostProductDeviceChatResponse>;
/**
 * Replace the user's disclosed reference and its complete set of audiences.
 *
 * An empty audience retains the user's own profile but withdraws all delivery
 * grants. A contact handle that no longer resolves rejects the whole request.
 */
export interface HostProfileDiscloseRequest {
    /** Opaque bearer reference, retained and relayed only by the host. */
    reference: string;
    /** Independent grants for this reference, at most 64. */
    audiences: Array<ProfileAudience>;
}
export declare const HostProfileDiscloseRequest: S.Codec<HostProfileDiscloseRequest>;
/**
 * Ask the host to present a contact's available profile.
 *
 * Unknown handles, absent profiles and presentation failures return success,
 * without disclosing whether the contact shares a profile.
 */
export interface HostProfilePresentContactRequest {
    /** The contact whose profile the host may present. */
    contact: ProfileContact;
}
export declare const HostProfilePresentContactRequest: S.Codec<HostProfilePresentContactRequest>;
/**
 * Push notification payload.
 *
 * When `scheduled_at` is `Some`, the notification is deferred to the given
 * wall-clock instant (Unix milliseconds UTC). `None` fires immediately.
 *
 * `title` replaces the product id the host shows as the notification's
 * title. Only a trusted product may set one: the core clears it for every
 * other caller before the host sees the request, so no product can present
 * a notification as coming from someone else. The core trims whitespace and
 * zero width characters from the title it keeps, and clears one that nothing
 * is left of, so a host never shows a blank one.
 */
export interface HostPushNotificationRequest {
    /** Notification text. */
    text: string;
    /** Optional URL to open on tap. */
    deeplink?: string;
    /**
     * Optional Unix timestamp in milliseconds (UTC) at which the notification
     * should fire. `None` fires immediately.
     */
    scheduledAt?: bigint;
    /** Notification title. `None` shows the product id. */
    title?: string;
}
export declare const HostPushNotificationRequest: S.Codec<HostPushNotificationRequest>;
/** An action triggered inside a product-rendered body. */
export interface HostRendererActionSubscribeItem {
    /** Where the body lives. */
    context: RenderContext;
    /** Which action was triggered, as named in the renderer tree. */
    actionId: string;
    /**
     * Data the node attached to the action. A `Button` press carries an
     * empty payload, and a `TextField` value change carries the UTF-8 bytes
     * of the new value, with no length prefix.
     */
    payload: HexString;
}
export declare const HostRendererActionSubscribeItem: S.Codec<HostRendererActionSubscribeItem>;
/** A `Materials` node that fell back. */
export interface HostRendererFailureSubscribeItem {
    /** Where the body lives. */
    context: RenderContext;
    /**
     * The node's position among the tree's `Materials` nodes, depth first,
     * starting at 0.
     */
    node: number;
    /** The material that failed, when the failure belongs to one. */
    material?: HexString;
    /** Why the node fell back. */
    reason: MaterialFailure;
}
export declare const HostRendererFailureSubscribeItem: S.Codec<HostRendererFailureSubscribeItem>;
/** Host question for one page of messages of a room the product keeps. */
export interface ProductChatMessagesQueryRequest {
    /** The room. */
    roomId: string;
    /** Where the page starts. */
    anchor: ChatPageAnchor;
    /** Largest number of messages the host wants. */
    pageSize: number;
}
export declare const ProductChatMessagesQueryRequest: S.Codec<ProductChatMessagesQueryRequest>;
/** One page of messages. */
export interface ProductChatMessagesQueryResponse {
    /** The messages, oldest first. */
    messages: Array<ChatMessage>;
    /**
     * Cursor for the next page in the same direction. `None` ends the
     * direction.
     */
    next?: string;
}
export declare const ProductChatMessagesQueryResponse: S.Codec<ProductChatMessagesQueryResponse>;
/** Failure of a query the host sends to the product. */
export type ProductChatQueryError = "UnknownRoom" | "NotAvailable";
export declare const ProductChatQueryError: S.Codec<ProductChatQueryError>;
/** Host question about who reacted to one message. */
export interface ProductChatReactionsQueryRequest {
    /** The room. */
    roomId: string;
    /** The message. */
    messageId: string;
}
export declare const ProductChatReactionsQueryRequest: S.Codec<ProductChatReactionsQueryRequest>;
/** Who reacted to one message. */
export interface ProductChatReactionsQueryResponse {
    /** One entry for each participant and emoji. */
    reactions: Array<ChatReactionDetail>;
}
export declare const ProductChatReactionsQueryResponse: S.Codec<ProductChatReactionsQueryResponse>;
/** Failure of a user action. */
export type ProductChatUserActionError = 
/** The product has no room with this id. */
{
    tag: "UnknownRoom";
    value?: undefined;
}
/** The room has no message with this id. */
 | {
    tag: "UnknownMessage";
    value?: undefined;
}
/** The product refuses the action. The host shows the reason to the user. */
 | {
    tag: "Rejected";
    value: {
        reason: string;
    };
}
/**
 * The room does not keep its messages in the product, so the product
 * takes no user action for it.
 */
 | {
    tag: "NotAvailable";
    value?: undefined;
};
export declare const ProductChatUserActionError: S.Codec<ProductChatUserActionError>;
/** Host request that tells the product what the user did. */
export interface ProductChatUserActionRequest {
    /** The room. */
    roomId: string;
    /** What the user did. */
    action: ChatUserAction;
}
export declare const ProductChatUserActionRequest: S.Codec<ProductChatUserActionRequest>;
/** The answer of the product to a user action. */
export type ProductChatUserActionResponse = 
/** For `NewMessage`: the message as the product stored it. */
{
    tag: "MessageCreated";
    value: ChatMessage;
}
/** The product applied the action. */
 | {
    tag: "Acknowledged";
    value?: undefined;
};
export declare const ProductChatUserActionResponse: S.Codec<ProductChatUserActionResponse>;
/** A body the host needs drawn. */
export interface ProductRendererRenderRequest {
    /** Where the body lives. */
    context: RenderContext;
    /** Product-defined payload, opaque to the host. */
    payload: HexString;
}
export declare const ProductRendererRenderRequest: S.Codec<ProductRendererRenderRequest>;
/**
 * Where a product-rendered body lives, and the id that names it there.
 *
 * v0.2 adds the room footer. The v0.1 contexts come first, so they keep
 * their wire indexes.
 */
export type RenderContext = 
/** A message in a chat room. */
{
    tag: "ChatMessage";
    value: {
        roomId: string;
        messageId: string;
        messageType: string;
    };
}
/** A candidate answered to an input query. */
 | {
    tag: "InputWidget";
    value: {
        candidateId: string;
    };
}
/** A card face in the host's Pocket collection. */
 | {
    tag: "PocketCard";
    value: {
        cardId: string;
    };
}
/**
 * The back of a card in the host's Pocket collection, for a card whose
 * definition declares `back`.
 */
 | {
    tag: "PocketCardBack";
    value: {
        cardId: string;
    };
}
/** The card a product docked under the messages of a room it created. */
 | {
    tag: "ChatRoomFooter";
    value: {
        roomId: string;
        messageType: string;
    };
};
export declare const RenderContext: S.Codec<RenderContext>;
/** Geometry and opaque contact selection for one host-rendered avatar. */
export interface ContactAvatarSlot {
    /** Product-chosen id, unique across contact and own slots. */
    slot: number;
    /** A peer identity or host-issued handle. Unresolved handles remain blank. */
    contact: ProfileContact;
    /** Square avatar bounds, from 1 to 1024 units per side. */
    rect: AvatarRect;
    /** Visible region to which the avatar is clipped. */
    clip: AvatarRect;
}
export declare const ContactAvatarSlot: S.Codec<ContactAvatarSlot>;
/** An operation using the calling product's non-exportable Host Chat device. */
export type HostProductDeviceChatRequest = 
/** Restore public metadata, pending ciphertext, and private file-transfer progress. */
{
    tag: "Initialize";
    value?: undefined;
}
/** Independently resolve and bind a peer on the trusted network. */
 | {
    tag: "Bind";
    value: {
        username: string;
    };
}
/** Validate native plaintext and return signed ciphertext for product delivery. */
 | {
    tag: "Prepare";
    value: {
        peerIdentity: HexString;
        route: HostNativeChatRoute;
        plaintext: HexString;
    };
}
/** Authenticate and decrypt a complete external native statement, never own output. */
 | {
    tag: "Open";
    value: {
        statement: SignedStatement;
    };
}
/** Propose one main-purse payment; this operation requires trusted Host review. */
 | {
    tag: "SendPayment";
    value: {
        peerIdentity: HexString;
        requestId: string;
        amountCents: bigint;
    };
}
/** Read durable payment status without authorizing another spend. */
 | {
    tag: "PaymentStatus";
    value: {
        operationId: HexString;
    };
}
/** Reconcile payment custody and return opaque statements for product delivery. */
 | {
    tag: "ReconcilePayments";
    value?: undefined;
}
/** Select files in trusted Host UI and prepare native rich content without delivery. */
 | {
    tag: "PrepareAttachments";
    value: {
        peerIdentity: HexString;
        requestId: string;
        text?: string;
    };
}
/** Resume a private download and present or export through trusted Host UI. */
 | {
    tag: "OpenAttachment";
    value: {
        attachmentId: HexString;
    };
}
/** Acknowledge durable product storage of the legacy view and ordinary ciphertext. */
 | {
    tag: "CommitMigration";
    value: {
        migrationId: HexString;
    };
}
/** Continue a Host-authenticated incoming batch without supplying new ciphertext. */
 | {
    tag: "ContinueOpen";
    value: {
        openId: HexString;
        cursor: number;
    };
}
/** Continue a bounded snapshot of custody metadata and pending prepared statements. */
 | {
    tag: "ContinueState";
    value: {
        stateId: HexString;
        cursor: number;
    };
}
/** Read configured raw chain units per native Coinage cent, without spending. */
 | {
    tag: "PaymentDenomination";
    value?: undefined;
};
export declare const HostProductDeviceChatRequest: S.Codec<HostProductDeviceChatRequest>;
/** Cryptographic results and custody metadata; products drive delivery and import. */
export interface HostProductDeviceChatResponse {
    /** Public local device metadata, including its allowance account. */
    device: HostNativeChatDevice;
    /** Host-authenticated peer and device metadata. */
    peers: Array<HostNativeChatPeer>;
    /** Newly resolved peer binding, when requested. */
    binding?: HostNativeChatBinding;
    /** Authenticated incoming plaintext; incoming payment import is product-owned. */
    opened: Array<HostNativeChatOpened>;
    /** Signed ciphertext for product submission and exact-identity retries. */
    prepared: Array<HostNativeChatPrepared>;
    /** Durable public payment status, never outgoing bearer secrets. */
    payments: Array<HostNativeChatPayment>;
    /** Rich-content metadata and trusted private-transfer progress. */
    richMessages: Array<HostNativeChatRichMessage>;
    /** Legacy public view retained until the product durably commits migration. */
    migration?: V02HostProductDeviceChatResponse;
    /** Snapshot identifier to acknowledge only after persisting its view and ciphertext. */
    migrationId?: HexString;
    /** Continuation of an authenticated incoming batch, when opening is paginated. */
    openPage?: HostNativeChatOpenPage;
    /** Native request identities for invitations in the legacy migration view. */
    migrationInvitations: Array<HostNativeChatMigrationInvitation>;
    /** Continuation of a bounded public state snapshot, when metadata is paginated. */
    statePage?: HostNativeChatStatePage;
    /**
     * Configured raw chain units per native Coinage cent, only when requested.
     * This is positive denomination metadata, never a balance or fiat price.
     */
    coinageCentsUnit?: bigint;
}
export declare const HostProductDeviceChatResponse: S.Codec<HostProductDeviceChatResponse>;
/** A host-rendered avatar placement using peer identities or opaque handles. */
export interface HostProfilePlaceContactAvatarsRequest {
    /** Width of the drawing surface, from 1 to 16384 units. */
    surfaceWidth: number;
    /** Height of the drawing surface, from 1 to 16384 units. */
    surfaceHeight: number;
    /** Optional slot for the signed-in user's own disclosed profile. */
    own?: OwnAvatarSlot;
    /** Complete replacement of the contact slots, at most 64. */
    slots: Array<ContactAvatarSlot>;
}
export declare const HostProfilePlaceContactAvatarsRequest: S.Codec<HostProfilePlaceContactAvatarsRequest>;
/** Exact Bandersnatch audit selection domain. */
export type ValidatorAuditInput = 
/** Initial audit selection. */
{
    tag: "Initial";
    value: {
        entropy: HexString;
    };
}
/** Subsequent audit selection. */
 | {
    tag: "Subsequent";
    value: {
        entropy: HexString;
        report: HexString;
        tranche: number;
    };
};
export declare const ValidatorAuditInput: S.Codec<ValidatorAuditInput>;
/** One canonical audit announcement report. */
export interface ValidatorAuditReport {
    /** Core index under the enrolled parameters. */
    core: number;
    /** Work-report hash. */
    report: HexString;
}
export declare const ValidatorAuditReport: S.Codec<ValidatorAuditReport>;
/** Runtime-owned authority, passed only to trusted platform callbacks. */
export interface ValidatorAuthority {
    /** Verified product namespace from the host connection. */
    productId: string;
    /** Current root account from runtime authority, not the guest. */
    account: HexString;
    /** Canonical unsigned decimal runtime instance id. */
    executionId: string;
}
export declare const ValidatorAuthority: S.Codec<ValidatorAuthority>;
/** Full-validator signing domains, requiring explicit role-4 consent. */
export type ValidatorFullDuty = 
/** Availability assurance, guarded by anchor. */
{
    tag: "Assurance";
    value: {
        anchor: HexString;
        statementHash: HexString;
    };
}
/** Work-report guarantee, guarded by report. */
 | {
    tag: "Guarantee";
    value: {
        report: HexString;
    };
}
/** Audit announcement, guarded by its exact canonical message hash. */
 | {
    tag: "Announcement";
    value: {
        anchor: HexString;
        tranche: number;
        reports: Array<ValidatorAuditReport>;
    };
}
/** Validity judgement; opposite validity for one report conflicts. */
 | {
    tag: "Judgement";
    value: {
        report: HexString;
        valid: boolean;
    };
};
export declare const ValidatorFullDuty: S.Codec<ValidatorFullDuty>;
/** Durable full-duty guard; never enumerated in retained-history pages. */
export interface ValidatorFullIntent {
    /** Canonical decimal durable revision. */
    revision: string;
    /** Exact typed domain that was signed. */
    duty: ValidatorFullDuty;
    /** Complete recovery material bound before signing. */
    recovery: ValidatorRecoveryRef;
}
export declare const ValidatorFullIntent: S.Codec<ValidatorFullIntent>;
/** One supported GRANDPA signing domain. No arbitrary-byte signing exists. */
export interface ValidatorGrandpaDuty {
    /** 0 prevote, 1 precommit, 2 proposal; all other values refuse. */
    stage: number;
    /** Authority set identifier. */
    set: number;
    /** Canonical unsigned decimal u64, never a JSON number. */
    round: string;
    /** Target header hash. */
    target: HexString;
    /** Target posterior state root, independently computed by execution. */
    stateRoot: HexString;
    /** Target slot. */
    slot: number;
}
export declare const ValidatorGrandpaDuty: S.Codec<ValidatorGrandpaDuty>;
/** Retained durable signing intent needed by guest recovery. */
export interface ValidatorIntent {
    /** Canonical unsigned decimal u64 journal revision. */
    revision: string;
    /** Exact domain that was durably accepted. */
    duty: ValidatorGrandpaDuty;
    /** Complete recovery material bound before signing. */
    recovery: ValidatorRecoveryRef;
}
export declare const ValidatorIntent: S.Codec<ValidatorIntent>;
/** Honest protection classes offered by this experiment. */
export type ValidatorProtection = "OsKeyringWrappedSoftware";
export declare const ValidatorProtection: S.Codec<ValidatorProtection>;
/** Content-addressed complete recovery material; hashes are Blake2b-256. */
export interface ValidatorRecoveryRef {
    /** Complete blob hash. */
    hash: HexString;
    /** Complete byte length, at most 64 MiB. */
    length: number;
}
export declare const ValidatorRecoveryRef: S.Codec<ValidatorRecoveryRef>;
/** Canonical decoded seal domain retained by the durable helper. */
export interface ValidatorSealDuty {
    /** Consumed slot; at most one payload can be sealed per slot. */
    slot: number;
    /** Author index decoded from the canonical seal payload. */
    authorIndex: number;
    /** Exact VRF domain. */
    input: ValidatorSealInput;
    /** Blake2b-256 of the canonical encoded seal payload. */
    payloadHash: HexString;
}
export declare const ValidatorSealDuty: S.Codec<ValidatorSealDuty>;
/** Exact Safrole VRF domain selector; no arbitrary signing message. */
export type ValidatorSealInput = 
/** Ticket-based eligibility and seal domain. */
{
    tag: "TicketSeal";
    value: {
        entropy: HexString;
        attempt: number;
    };
}
/** Fallback slot eligibility and seal domain. */
 | {
    tag: "FallbackSeal";
    value: {
        entropy: HexString;
    };
};
export declare const ValidatorSealInput: S.Codec<ValidatorSealInput>;
/** Persisted seal intent exposed for complete guest recovery. */
export interface ValidatorSealIntent {
    /** Canonical decimal durable revision. */
    revision: string;
    /** Consumed slot and exact domain. */
    duty: ValidatorSealDuty;
    /** Complete pre-seal recovery material. */
    recovery: ValidatorRecoveryRef;
}
export declare const ValidatorSealIntent: S.Codec<ValidatorSealIntent>;
/** Cross-axis alignment of `Row` children. */
export type VerticalAlignment = "Top" | "Center" | "Bottom";
export declare const VerticalAlignment: S.Codec<VerticalAlignment>;
/** An sr25519 (schnorrkel) VRF signature: the VRF pre-output and its proof. */
export interface VrfSignature {
    /** schnorrkel `VRFPreOut` — the 32-byte VRF output point. */
    preOutput: HexString;
    /** schnorrkel `VRFProof` — the 64-byte DLEQ proof. */
    proof: HexString;
}
export declare const VrfSignature: S.Codec<VrfSignature>;
/** One `append_message` call replayed against the signing transcript. */
export interface VrfTranscriptItem {
    /** Merlin `append_message` label. */
    label: HexString;
    /** Merlin `append_message` value. */
    value: HexString;
}
export declare const VrfTranscriptItem: S.Codec<VrfTranscriptItem>;
/** X25519 public key for key agreement (RFC 0022). */
export type X25519PublicKey = HexString;
export declare const X25519PublicKey: S.Codec<X25519PublicKey>;
export {};
