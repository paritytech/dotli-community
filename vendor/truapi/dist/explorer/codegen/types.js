export const types = [
    {
        id: "action-trigger",
        name: "ActionTrigger",
        category: "chat",
        definition: "export interface ActionTrigger {\n  messageId: string;\n  actionId: string;\n  payload?: HexString;\n}",
        description: "A press on a button the host draws for a `ChatMessageContent::Actions`\nmessage.",
        fields: [
            {
                name: "message_id",
                type: "string",
                description: "Message containing the action, as returned by `Chat::post_message` in\n[`HostChatPostMessageResponse::message_id`].",
            },
            {
                name: "action_id",
                type: "string",
                description: "Which action was triggered.",
            },
            {
                name: "payload",
                type: "HexString | undefined",
                description: "Optional additional data.",
            },
        ],
    },
    {
        id: "allocatable-resource",
        name: "AllocatableResource",
        category: "resource_allocation",
        definition: 'export type AllocatableResource =\n  | { tag: "StatementStoreAllowance"; value?: undefined }\n  | { tag: "BulletinAllowance"; value?: undefined }\n  | { tag: "SmartContractAllowance"; value: DerivationIndex }\n  | { tag: "AutoSigning"; value?: undefined }\n  | { tag: "ProductStatementStoreAllowance"; value: DerivationIndex }\n;',
        description: "A resource the host can pre-allocate on behalf of the product (RFC 0010).\n\nFor the slot-table allowances (`StatementStoreAllowance`,\n`BulletinAllowance`, `SmartContractAllowance`), pre-allocation is\nopportunistic and the host may also fulfil the allowance implicitly on the\nfirst submission. `AutoSigning` must be requested explicitly through this\ncall.",
        variants: [
            {
                name: "StatementStoreAllowance",
                type: '{ tag: "StatementStoreAllowance"; value?: undefined }',
                description: "Statement Store slot allowance for the product's own allowance account.",
            },
            {
                name: "BulletinAllowance",
                type: '{ tag: "BulletinAllowance"; value?: undefined }',
                description: "Bulletin chain slot allowance for the product's own allowance account.",
            },
            {
                name: "SmartContractAllowance",
                type: '{ tag: "SmartContractAllowance"; value: DerivationIndex }',
                description: "Pre-warmed PGAS balance for the product account selected by this\nderivation index.",
            },
            {
                name: "AutoSigning",
                type: '{ tag: "AutoSigning"; value?: undefined }',
                description: "Permission to sign on the product's behalf without per-call user prompts.",
            },
            {
                name: "ProductStatementStoreAllowance",
                type: '{ tag: "ProductStatementStoreAllowance"; value: DerivationIndex }',
                description: "Current UTC-day Statement Store allowance whose target is the product\naccount selected by this derivation index.",
            },
        ],
    },
    {
        id: "allocation-outcome",
        name: "AllocationOutcome",
        category: "resource_allocation",
        definition: 'export type AllocationOutcome = "Allocated" | "Rejected" | "NotAvailable";',
        description: "Outcome of allocating a single resource (RFC 0010).",
        variants: [
            {
                name: "Allocated",
                type: '{ tag: "Allocated"; value?: undefined }',
                description: "Resource is now available for use.",
            },
            {
                name: "Rejected",
                type: '{ tag: "Rejected"; value?: undefined }',
                description: "User or host refused the allocation.",
            },
            {
                name: "NotAvailable",
                type: '{ tag: "NotAvailable"; value?: undefined }',
                description: "Host cannot provide this resource on the current chain or environment.",
            },
        ],
    },
    {
        id: "arrangement",
        name: "Arrangement",
        category: "renderer",
        definition: 'export type Arrangement = "Start" | "End" | "Center" | "SpaceBetween" | "SpaceAround" | "SpaceEvenly";',
        description: "Main-axis distribution of children.",
        variants: [
            {
                name: "Start",
                type: '{ tag: "Start"; value?: undefined }',
                description: "Pack children at the start.",
            },
            {
                name: "End",
                type: '{ tag: "End"; value?: undefined }',
                description: "Pack children at the end.",
            },
            {
                name: "Center",
                type: '{ tag: "Center"; value?: undefined }',
                description: "Pack children in the center.",
            },
            {
                name: "SpaceBetween",
                type: '{ tag: "SpaceBetween"; value?: undefined }',
                description: "Distribute with space between children.",
            },
            {
                name: "SpaceAround",
                type: '{ tag: "SpaceAround"; value?: undefined }',
                description: "Distribute with space around each child.",
            },
            {
                name: "SpaceEvenly",
                type: '{ tag: "SpaceEvenly"; value?: undefined }',
                description: "Distribute with equal space between and around children.",
            },
        ],
    },
    {
        id: "avatar-rect",
        name: "AvatarRect",
        category: "profile",
        definition: "export interface AvatarRect {\n  x: number;\n  y: number;\n  width: number;\n  height: number;\n}",
        description: "A rectangle in surface units, relative to the surface's top-left corner.",
        fields: [
            {
                name: "x",
                type: "number",
                description: "Left edge.",
            },
            {
                name: "y",
                type: "number",
                description: "Top edge.",
            },
            {
                name: "width",
                type: "number",
                description: "Width.",
            },
            {
                name: "height",
                type: "number",
                description: "Height.",
            },
        ],
    },
    {
        id: "background",
        name: "Background",
        category: "renderer",
        definition: "export interface Background {\n  color: ColorToken;\n  shape?: Shape;\n}",
        description: "Background styling.",
        fields: [
            {
                name: "color",
                type: "ColorToken",
                description: "Background color.",
            },
            {
                name: "shape",
                type: "Shape | undefined",
                description: "Background shape.",
            },
        ],
    },
    {
        id: "blending-mode",
        name: "BlendingMode",
        category: "renderer",
        definition: 'export type BlendingMode = "Normal" | "Multiply" | "Screen" | "Overlay" | "Darken" | "Lighten" | "ColorDodge" | "ColorBurn" | "HardLight" | "SoftLight" | "Difference" | "Exclusion" | "Hue" | "Saturation" | "Color" | "Luminosity";',
        description: "How a node composites with what is behind it. The values are those common\nto CSS `mix-blend-mode`, SwiftUI `BlendMode` and Compose `BlendMode`.",
        variants: [
            {
                name: "Normal",
                type: '{ tag: "Normal"; value?: undefined }',
                description: "Source over destination.",
            },
            {
                name: "Multiply",
                type: '{ tag: "Multiply"; value?: undefined }',
                description: "Multiplies source and destination.",
            },
            {
                name: "Screen",
                type: '{ tag: "Screen"; value?: undefined }',
                description: "Inverse multiply.",
            },
            {
                name: "Overlay",
                type: '{ tag: "Overlay"; value?: undefined }',
                description: "Multiply or screen depending on the destination.",
            },
            {
                name: "Darken",
                type: '{ tag: "Darken"; value?: undefined }',
                description: "Darker of source and destination.",
            },
            {
                name: "Lighten",
                type: '{ tag: "Lighten"; value?: undefined }',
                description: "Lighter of source and destination.",
            },
            {
                name: "ColorDodge",
                type: '{ tag: "ColorDodge"; value?: undefined }',
                description: "Brightens the destination to reflect the source.",
            },
            {
                name: "ColorBurn",
                type: '{ tag: "ColorBurn"; value?: undefined }',
                description: "Darkens the destination to reflect the source.",
            },
            {
                name: "HardLight",
                type: '{ tag: "HardLight"; value?: undefined }',
                description: "Multiply or screen depending on the source.",
            },
            {
                name: "SoftLight",
                type: '{ tag: "SoftLight"; value?: undefined }',
                description: "Darken or lighten depending on the source.",
            },
            {
                name: "Difference",
                type: '{ tag: "Difference"; value?: undefined }',
                description: "Absolute difference.",
            },
            {
                name: "Exclusion",
                type: '{ tag: "Exclusion"; value?: undefined }',
                description: "Difference with lower contrast.",
            },
            {
                name: "Hue",
                type: '{ tag: "Hue"; value?: undefined }',
                description: "Source hue with destination saturation and luminosity.",
            },
            {
                name: "Saturation",
                type: '{ tag: "Saturation"; value?: undefined }',
                description: "Source saturation with destination hue and luminosity.",
            },
            {
                name: "Color",
                type: '{ tag: "Color"; value?: undefined }',
                description: "Source hue and saturation with destination luminosity.",
            },
            {
                name: "Luminosity",
                type: '{ tag: "Luminosity"; value?: undefined }',
                description: "Source luminosity with destination hue and saturation.",
            },
        ],
    },
    {
        id: "border-style",
        name: "BorderStyle",
        category: "renderer",
        definition: "export interface BorderStyle {\n  width: Size;\n  color: ColorToken;\n  shape?: Shape;\n}",
        description: "Border styling.",
        fields: [
            {
                name: "width",
                type: "Size",
                description: "Border width.",
            },
            {
                name: "color",
                type: "ColorToken",
                description: "Border color.",
            },
            {
                name: "shape",
                type: "Shape | undefined",
                description: "Border shape.",
            },
        ],
    },
    {
        id: "box-props",
        name: "BoxProps",
        category: "renderer",
        definition: "export interface BoxProps {\n  contentAlignment?: ContentAlignment;\n}",
        description: "Properties of a `Box`.",
        fields: [
            {
                name: "content_alignment",
                type: "ContentAlignment | undefined",
                description: "Placement of content within the box.",
            },
        ],
    },
    {
        id: "button-props",
        name: "ButtonProps",
        category: "renderer",
        definition: "export interface ButtonProps {\n  text: string;\n  variant?: ButtonVariant;\n  enabled?: boolean;\n  loading?: boolean;\n  clickAction?: string;\n}",
        description: "Properties of a `Button`.",
        fields: [
            {
                name: "text",
                type: "string",
                description: "Button label.",
            },
            {
                name: "variant",
                type: "ButtonVariant | undefined",
                description: "Button emphasis.",
            },
            {
                name: "enabled",
                type: "boolean | undefined",
                description: "Whether the button accepts presses. Absent leaves the default to the host.",
            },
            {
                name: "loading",
                type: "boolean | undefined",
                description: "Whether the button shows a loading state. A loading button accepts no\npresses. Absent leaves the default to the host.",
            },
            {
                name: "click_action",
                type: "string | undefined",
                description: "Action triggered on press. A button without one is inert.",
            },
        ],
    },
    {
        id: "button-variant",
        name: "ButtonVariant",
        category: "renderer",
        definition: 'export type ButtonVariant = "Primary" | "Secondary" | "Text";',
        description: "Button emphasis.",
        variants: [
            {
                name: "Primary",
                type: '{ tag: "Primary"; value?: undefined }',
                description: "Emphasized button for the primary action.",
            },
            {
                name: "Secondary",
                type: '{ tag: "Secondary"; value?: undefined }',
                description: "De-emphasized button for secondary actions.",
            },
            {
                name: "Text",
                type: '{ tag: "Text"; value?: undefined }',
                description: "Text-only button without a background.",
            },
        ],
    },
    {
        id: "bytes-32",
        name: "Bytes32",
        category: "shared",
        definition: "export type Bytes32 = HexString;",
        description: "A 32-byte value, passed as plain bytes on FFI surfaces. Version-neutral:\nthe FFI conversion below applies to `[u8; 32]` fields in every protocol\nversion.",
    },
    {
        id: "chain-identifier",
        name: "ChainIdentifier",
        category: "chain",
        definition: 'export type ChainIdentifier = "Relay" | "AssetHub" | "People" | "Bulletin";',
        description: "Role of a chain within the host's configured environment.",
        variants: [
            {
                name: "Relay",
                type: '{ tag: "Relay"; value?: undefined }',
                description: "The relay chain.",
            },
            {
                name: "AssetHub",
                type: '{ tag: "AssetHub"; value?: undefined }',
                description: "The asset hub system chain.",
            },
            {
                name: "People",
                type: '{ tag: "People"; value?: undefined }',
                description: "The people chain.",
            },
            {
                name: "Bulletin",
                type: '{ tag: "Bulletin"; value?: undefined }',
                description: "The bulletin chain.",
            },
        ],
    },
    {
        id: "chat-action",
        name: "ChatAction",
        category: "chat",
        definition: "export interface ChatAction {\n  actionId: string;\n  title: string;\n}",
        description: "A clickable action button in a chat message.",
        fields: [
            {
                name: "action_id",
                type: "string",
                description: "Action identifier.",
            },
            {
                name: "title",
                type: "string",
                description: "Button label.",
            },
        ],
    },
    {
        id: "chat-action-layout",
        name: "ChatActionLayout",
        category: "chat",
        definition: 'export type ChatActionLayout = "Column" | "Grid";',
        description: "Layout for action buttons.",
        variants: [
            {
                name: "Column",
                type: '{ tag: "Column"; value?: undefined }',
                description: "Buttons stacked vertically.",
            },
            {
                name: "Grid",
                type: '{ tag: "Grid"; value?: undefined }',
                description: "Buttons arranged in a grid.",
            },
        ],
    },
    {
        id: "chat-action-payload",
        name: "ChatActionPayload",
        category: "chat",
        definition: 'export type ChatActionPayload =\n  | { tag: "MessagePosted"; value: ChatMessageContent }\n  | { tag: "ActionTriggered"; value: ActionTrigger }\n  | { tag: "Command"; value: ChatCommand }\n;',
        description: "Payload of a received chat action.",
        variants: [
            {
                name: "MessagePosted",
                type: '{ tag: "MessagePosted"; value: ChatMessageContent }',
                description: "A peer posted a message.",
            },
            {
                name: "ActionTriggered",
                type: '{ tag: "ActionTriggered"; value: ActionTrigger }',
                description: "A user pressed a host-drawn `Actions` button.",
            },
            {
                name: "Command",
                type: '{ tag: "Command"; value: ChatCommand }',
                description: "A user issued a command.",
            },
        ],
    },
    {
        id: "chat-actions",
        name: "ChatActions",
        category: "chat",
        definition: "export interface ChatActions {\n  text?: string;\n  actions: Array<ChatAction>;\n  layout: ChatActionLayout;\n}",
        description: "A set of action buttons with optional text.",
        fields: [
            {
                name: "text",
                type: "string | undefined",
                description: "Optional message text.",
            },
            {
                name: "actions",
                type: "Array<ChatAction>",
                description: "List of action buttons.",
            },
            {
                name: "layout",
                type: "ChatActionLayout",
                description: "`Column` or `Grid` layout.",
            },
        ],
    },
    {
        id: "chat-bot-registration-status",
        name: "ChatBotRegistrationStatus",
        category: "chat",
        definition: 'export type ChatBotRegistrationStatus = "New" | "Exists";',
        description: "Whether the bot was newly registered or already existed.",
        variants: [
            {
                name: "New",
                type: '{ tag: "New"; value?: undefined }',
                description: "The bot was registered.",
            },
            {
                name: "Exists",
                type: '{ tag: "Exists"; value?: undefined }',
                description: "A bot with this ID already existed.",
            },
        ],
    },
    {
        id: "chat-command",
        name: "ChatCommand",
        category: "chat",
        definition: "export interface ChatCommand {\n  command: string;\n  payload: string;\n}",
        description: "A slash command from a chat user.",
        fields: [
            {
                name: "command",
                type: "string",
                description: "Command name.",
            },
            {
                name: "payload",
                type: "string",
                description: "Command arguments.",
            },
        ],
    },
    {
        id: "chat-custom-message",
        name: "ChatCustomMessage",
        category: "chat",
        definition: "export interface ChatCustomMessage {\n  messageType: string;\n  payload: HexString;\n}",
        description: "A custom message with application-defined type and binary payload. The\nhost draws it through `Renderer::render`, with a `ChatMessage` context\ncarrying `message_type` and `payload` as the render payload.",
        fields: [
            {
                name: "message_type",
                type: "string",
                description: "Application-defined type key.",
            },
            {
                name: "payload",
                type: "HexString",
                description: "Binary payload.",
            },
        ],
    },
    {
        id: "chat-file",
        name: "ChatFile",
        category: "chat",
        definition: "export interface ChatFile {\n  url: string;\n  fileName: string;\n  mimeType: string;\n  sizeBytes: bigint;\n  text?: string;\n}",
        description: "A file attachment in a chat message.",
        fields: [
            {
                name: "url",
                type: "string",
                description: "File download URL.",
            },
            {
                name: "file_name",
                type: "string",
                description: "File name.",
            },
            {
                name: "mime_type",
                type: "string",
                description: "MIME type.",
            },
            {
                name: "size_bytes",
                type: "bigint",
                description: "File size in bytes.",
            },
            {
                name: "text",
                type: "string | undefined",
                description: "Optional caption text.",
            },
        ],
    },
    {
        id: "chat-media",
        name: "ChatMedia",
        category: "chat",
        definition: "export interface ChatMedia {\n  url: string;\n}",
        description: "A media attachment.",
        fields: [
            {
                name: "url",
                type: "string",
                description: "Media URL.",
            },
        ],
    },
    {
        id: "chat-message-content",
        name: "ChatMessageContent",
        category: "chat",
        definition: 'export type ChatMessageContent =\n  | { tag: "Text"; value: { text: string } }\n  | { tag: "RichText"; value: ChatRichText }\n  | { tag: "Actions"; value: ChatActions }\n  | { tag: "File"; value: ChatFile }\n  | { tag: "Reaction"; value: ChatReaction }\n  | { tag: "ReactionRemoved"; value: ChatReaction }\n  | { tag: "Custom"; value: ChatCustomMessage }\n;',
        description: "Content of a chat message -- one of several types.",
        variants: [
            {
                name: "Text",
                type: '{ tag: "Text"; value: { text: string } }',
                description: "Plain text message.",
            },
            {
                name: "RichText",
                type: '{ tag: "RichText"; value: ChatRichText }',
                description: "Rich text with media.",
            },
            {
                name: "Actions",
                type: '{ tag: "Actions"; value: ChatActions }',
                description: "Action button set.",
            },
            {
                name: "File",
                type: '{ tag: "File"; value: ChatFile }',
                description: "File attachment.",
            },
            {
                name: "Reaction",
                type: '{ tag: "Reaction"; value: ChatReaction }',
                description: "Emoji reaction.",
            },
            {
                name: "ReactionRemoved",
                type: '{ tag: "ReactionRemoved"; value: ChatReaction }',
                description: "Reaction removal.",
            },
            {
                name: "Custom",
                type: '{ tag: "Custom"; value: ChatCustomMessage }',
                description: "Custom message.",
            },
        ],
    },
    {
        id: "chat-reaction",
        name: "ChatReaction",
        category: "chat",
        definition: "export interface ChatReaction {\n  messageId: string;\n  emoji: string;\n}",
        description: "A reaction to a chat message.",
        fields: [
            {
                name: "message_id",
                type: "string",
                description: "Message being reacted to.",
            },
            {
                name: "emoji",
                type: "string",
                description: "Emoji reaction.",
            },
        ],
    },
    {
        id: "chat-rich-text",
        name: "ChatRichText",
        category: "chat",
        definition: "export interface ChatRichText {\n  text?: string;\n  media: Array<ChatMedia>;\n}",
        description: "Rich text message with optional media.",
        fields: [
            {
                name: "text",
                type: "string | undefined",
                description: "Optional text content.",
            },
            {
                name: "media",
                type: "Array<ChatMedia>",
                description: "Attached media items.",
            },
        ],
    },
    {
        id: "chat-room",
        name: "ChatRoom",
        category: "chat",
        definition: "export interface ChatRoom {\n  roomId: string;\n  participatingAs: ChatRoomParticipation;\n}",
        description: "A chat room the product participates in.",
        fields: [
            {
                name: "room_id",
                type: "string",
                description: "Room identifier.",
            },
            {
                name: "participating_as",
                type: "ChatRoomParticipation",
                description: "`RoomHost` or `Bot`.",
            },
        ],
    },
    {
        id: "chat-room-footer",
        name: "ChatRoomFooter",
        category: "chat",
        definition: 'export type ChatRoomFooter = "TextInput" | "Empty";',
        description: "What a room shows below its messages.",
        variants: [
            {
                name: "TextInput",
                type: '{ tag: "TextInput"; value?: undefined }',
                description: "The text field the user types messages into.",
            },
            {
                name: "Empty",
                type: '{ tag: "Empty"; value?: undefined }',
                description: "Nothing, for a room the product drives through actions alone.",
            },
        ],
    },
    {
        id: "chat-room-participation",
        name: "ChatRoomParticipation",
        category: "chat",
        definition: 'export type ChatRoomParticipation = "RoomHost" | "Bot";',
        description: "How the product participates in a chat room.",
        variants: [
            {
                name: "RoomHost",
                type: '{ tag: "RoomHost"; value?: undefined }',
                description: "The product owns and hosts the room.",
            },
            {
                name: "Bot",
                type: '{ tag: "Bot"; value?: undefined }',
                description: "The product participates as a registered bot.",
            },
        ],
    },
    {
        id: "chat-room-registration-status",
        name: "ChatRoomRegistrationStatus",
        category: "chat",
        definition: 'export type ChatRoomRegistrationStatus = "New" | "Exists";',
        description: "Whether the room was newly created or already existed.",
        variants: [
            {
                name: "New",
                type: '{ tag: "New"; value?: undefined }',
                description: "The room was created.",
            },
            {
                name: "Exists",
                type: '{ tag: "Exists"; value?: undefined }',
                description: "A room with this ID already existed.",
            },
        ],
    },
    {
        id: "code-format",
        name: "CodeFormat",
        category: "scanner",
        definition: 'export type CodeFormat = "Qr" | "Aztec" | "DataMatrix" | "Pdf417" | "Ean13" | "Ean8" | "UpcE" | "Code128" | "Code39" | "Code93" | "Itf" | "Codabar";',
        description: "Code formats the host scanner reads: the set both platform decoders share.",
        variants: [
            {
                name: "Qr",
                type: '{ tag: "Qr"; value?: undefined }',
                description: "QR code.",
            },
            {
                name: "Aztec",
                type: '{ tag: "Aztec"; value?: undefined }',
                description: "Aztec code.",
            },
            {
                name: "DataMatrix",
                type: '{ tag: "DataMatrix"; value?: undefined }',
                description: "Data Matrix code.",
            },
            {
                name: "Pdf417",
                type: '{ tag: "Pdf417"; value?: undefined }',
                description: "PDF417 code.",
            },
            {
                name: "Ean13",
                type: '{ tag: "Ean13"; value?: undefined }',
                description: "EAN-13. Hosts report a UPC-A code as EAN-13 with a leading zero, before\nmatching it against the request.",
            },
            {
                name: "Ean8",
                type: '{ tag: "Ean8"; value?: undefined }',
                description: "EAN-8.",
            },
            {
                name: "UpcE",
                type: '{ tag: "UpcE"; value?: undefined }',
                description: "UPC-E.",
            },
            {
                name: "Code128",
                type: '{ tag: "Code128"; value?: undefined }',
                description: "Code 128.",
            },
            {
                name: "Code39",
                type: '{ tag: "Code39"; value?: undefined }',
                description: "Code 39.",
            },
            {
                name: "Code93",
                type: '{ tag: "Code93"; value?: undefined }',
                description: "Code 93.",
            },
            {
                name: "Itf",
                type: '{ tag: "Itf"; value?: undefined }',
                description: "Interleaved 2 of 5, including ITF-14.",
            },
            {
                name: "Codabar",
                type: '{ tag: "Codabar"; value?: undefined }',
                description: "Codabar.",
            },
        ],
    },
    {
        id: "coin-payment-cheque",
        name: "CoinPaymentCheque",
        category: "coin_payment",
        definition: "export interface CoinPaymentCheque {\n  id: HexString;\n  amount: number;\n  encryptedSecrets: HexString;\n}",
        description: "Standardized encrypted Coinage secret transmission payload.",
        fields: [
            {
                name: "id",
                type: "HexString",
                description: "Receivable public key protecting the cheque contents.",
            },
            {
                name: "amount",
                type: "number",
                description: "Claimed payment amount.",
            },
            {
                name: "encrypted_secrets",
                type: "HexString",
                description: "Concatenated coin secrets encrypted to the receivable.",
            },
        ],
    },
    {
        id: "coin-payment-clearing-reference",
        name: "CoinPaymentClearingReference",
        category: "coin_payment",
        definition: "export interface CoinPaymentClearingReference {\n  root: HexString;\n  leaves: Array<[HexString, HexString]>;\n}",
        description: "Product-visible clearing reference for reconciliation and receipts.",
        fields: [
            {
                name: "root",
                type: "HexString",
                description: "Clearing Merkle root.",
            },
            {
                name: "leaves",
                type: "Array<[HexString, HexString]>",
                description: "Product-visible coin key and transaction hash leaves.",
            },
        ],
    },
    {
        id: "coin-payment-error",
        name: "CoinPaymentError",
        category: "coin_payment",
        definition: 'export type CoinPaymentError = "BalanceLow" | "Denied" | "BadCoins" | "SnipedCoins" | "PurseNotFound" | "ReceivableNotFound" | "UnsupportedChannel" | "UserAgentCapabilityUnavailable" | "Internal";',
        description: "Errors returned by CoinPayment host operations.",
        variants: [
            {
                name: "BalanceLow",
                type: '{ tag: "BalanceLow"; value?: undefined }',
                description: "Source purse has too little balance.",
            },
            {
                name: "Denied",
                type: '{ tag: "Denied"; value?: undefined }',
                description: "User agent denied spend, transfer, or access.",
            },
            {
                name: "BadCoins",
                type: '{ tag: "BadCoins"; value?: undefined }',
                description: "Coin secrets do not control valid coins.",
            },
            {
                name: "SnipedCoins",
                type: '{ tag: "SnipedCoins"; value?: undefined }',
                description: "Coin secrets were claimed elsewhere.",
            },
            {
                name: "PurseNotFound",
                type: '{ tag: "PurseNotFound"; value?: undefined }',
                description: "Purse does not exist or is not visible to the caller.",
            },
            {
                name: "ReceivableNotFound",
                type: '{ tag: "ReceivableNotFound"; value?: undefined }',
                description: "Receivable does not exist or is not visible to the caller.",
            },
            {
                name: "UnsupportedChannel",
                type: '{ tag: "UnsupportedChannel"; value?: undefined }',
                description: "Requested transmission channel is not supported.",
            },
            {
                name: "UserAgentCapabilityUnavailable",
                type: '{ tag: "UserAgentCapabilityUnavailable"; value?: undefined }',
                description: "Required host/user-agent capability is unavailable.",
            },
            {
                name: "Internal",
                type: '{ tag: "Internal"; value?: undefined }',
                description: "Unexpected runtime failure.",
            },
        ],
    },
    {
        id: "coin-payment-purse-info",
        name: "CoinPaymentPurseInfo",
        category: "coin_payment",
        definition: "export interface CoinPaymentPurseInfo {\n  name: string;\n  created: bigint;\n  creator: string;\n  balance: number;\n}",
        description: "Product-visible metadata and balance state for a CoinPayment purse.",
        fields: [
            {
                name: "name",
                type: "string",
                description: "Human-readable purse name supplied by the creating product.",
            },
            {
                name: "created",
                type: "bigint",
                description: "Creation timestamp.",
            },
            {
                name: "creator",
                type: "string",
                description: "Product that created the purse.",
            },
            {
                name: "balance",
                type: "number",
                description: "Current product-visible balance.",
            },
        ],
    },
    {
        id: "coin-payment-status",
        name: "CoinPaymentStatus",
        category: "coin_payment",
        definition: 'export type CoinPaymentStatus =\n  | { tag: "Clearing"; value: { clearing: number; cleared: number } }\n  | { tag: "Failed"; value: { error: CoinPaymentError; cleared: number; reference: CoinPaymentClearingReference } }\n  | { tag: "Done"; value: { cleared: number; reference: CoinPaymentClearingReference } }\n;',
        description: "Clearing status stream item.",
        variants: [
            {
                name: "Clearing",
                type: '{ tag: "Clearing"; value: { clearing: number; cleared: number } }',
                description: "More coins have cleared.",
            },
            {
                name: "Failed",
                type: '{ tag: "Failed"; value: { error: CoinPaymentError; cleared: number; reference: CoinPaymentClearingReference } }',
                description: "Some or all coins failed to transfer.",
            },
            {
                name: "Done",
                type: '{ tag: "Done"; value: { cleared: number; reference: CoinPaymentClearingReference } }',
                description: "All coins cleared.",
            },
        ],
    },
    {
        id: "coin-payment-transmission-channel",
        name: "CoinPaymentTransmissionChannel",
        category: "coin_payment",
        definition: 'export type CoinPaymentTransmissionChannel =\n  | { tag: "Standard"; value: { sssTopic: HexString } }\n;',
        description: "Standardized cheque transmission channel.",
        variants: [
            {
                name: "Standard",
                type: '{ tag: "Standard"; value: { sssTopic: HexString } }',
                description: "Statement-store/HOP handoff identified by an SSS topic.",
            },
        ],
    },
    {
        id: "color-token",
        name: "ColorToken",
        category: "renderer",
        definition: 'export type ColorToken = "FgPrimary" | "FgSecondary" | "FgTertiary" | "BgSurfaceMain" | "BgSurfaceContainer" | "BgSurfaceNested" | "FgSuccess" | "FgError" | "FgWarning";',
        description: "Semantic color tokens, resolved by the host's theme.",
        variants: [
            {
                name: "FgPrimary",
                type: '{ tag: "FgPrimary"; value?: undefined }',
                description: "Primary foreground.",
            },
            {
                name: "FgSecondary",
                type: '{ tag: "FgSecondary"; value?: undefined }',
                description: "Secondary foreground.",
            },
            {
                name: "FgTertiary",
                type: '{ tag: "FgTertiary"; value?: undefined }',
                description: "Tertiary foreground.",
            },
            {
                name: "BgSurfaceMain",
                type: '{ tag: "BgSurfaceMain"; value?: undefined }',
                description: "Main surface background.",
            },
            {
                name: "BgSurfaceContainer",
                type: '{ tag: "BgSurfaceContainer"; value?: undefined }',
                description: "Container surface background.",
            },
            {
                name: "BgSurfaceNested",
                type: '{ tag: "BgSurfaceNested"; value?: undefined }',
                description: "Nested surface background.",
            },
            {
                name: "FgSuccess",
                type: '{ tag: "FgSuccess"; value?: undefined }',
                description: "Foreground for success states.",
            },
            {
                name: "FgError",
                type: '{ tag: "FgError"; value?: undefined }',
                description: "Foreground for error states.",
            },
            {
                name: "FgWarning",
                type: '{ tag: "FgWarning"; value?: undefined }',
                description: "Foreground for warning states.",
            },
        ],
    },
    {
        id: "column-props",
        name: "ColumnProps",
        category: "renderer",
        definition: "export interface ColumnProps {\n  horizontalAlignment?: HorizontalAlignment;\n  verticalArrangement?: Arrangement;\n}",
        description: "Properties of a `Column`.",
        fields: [
            {
                name: "horizontal_alignment",
                type: "HorizontalAlignment | undefined",
                description: "Cross-axis alignment of children.",
            },
            {
                name: "vertical_arrangement",
                type: "Arrangement | undefined",
                description: "Main-axis distribution of children.",
            },
        ],
    },
    {
        id: "contact-avatar-slot",
        name: "ContactAvatarSlot",
        category: "profile",
        definition: "export interface ContactAvatarSlot {\n  slot: number;\n  peerIdentity: HexString;\n  rect: AvatarRect;\n  clip: AvatarRect;\n}",
        description: "One avatar the product draws for a chat contact.",
        fields: [
            {
                name: "slot",
                type: "number",
                description: "Product-chosen id, stable for one on-screen avatar (a list row, a\nheader). The host uses it only to keep what it draws stable across\nupdates.",
            },
            {
                name: "peer_identity",
                type: "HexString",
                description: "The contact's authenticated root identity, as the chat API names it.",
            },
            {
                name: "rect",
                type: "AvatarRect",
                description: "Bounding box of the avatar circle: square, 1 to 1024 units a side.",
            },
            {
                name: "clip",
                type: "AvatarRect",
                description: "Visible region the avatar is cut to, such as the scroll area.",
            },
        ],
    },
    {
        id: "contact-handle",
        name: "ContactHandle",
        category: "contacts",
        definition: "export interface ContactHandle {\n  bytes: Bytes32;\n}",
        description: "A contact as a product knows them: 32 bytes and nothing else.\n\nIts own type rather than a bare [`Bytes32`], because an account id is also\n32 bytes. A product that could pass one where the other is expected would\nbuild a valid-looking transfer to an address nobody controls. A handle is\nnot an address, and the type is where that is said.",
        fields: [
            {
                name: "bytes",
                type: "Bytes32",
                description: "The handle's bytes.",
            },
        ],
    },
    {
        id: "contact-label-slot",
        name: "ContactLabelSlot",
        category: "contacts",
        definition: "export interface ContactLabelSlot {\n  slot: number;\n  handle: ContactHandle;\n  rect: AvatarRect;\n  clip: AvatarRect;\n}",
        description: "Geometry for a host-owned contact name, independent of profile sharing.",
        fields: [
            {
                name: "slot",
                type: "number",
                description: "Product-chosen id, unique within this placement.",
            },
            {
                name: "handle",
                type: "ContactHandle",
                description: "Opaque handle for the contact whose name the host draws.",
            },
            {
                name: "rect",
                type: "AvatarRect",
                description: "Name bounds in surface units, with sides from 1 to 16384.",
            },
            {
                name: "clip",
                type: "AvatarRect",
                description: "Visible region in surface units; a zero side hides the label.",
            },
        ],
    },
    {
        id: "contact-pick-many-outcome",
        name: "ContactPickManyOutcome",
        category: "contacts",
        definition: 'export type ContactPickManyOutcome =\n  | { tag: "Picked"; value: { handles: Array<ContactHandle> } }\n  | { tag: "Dismissed"; value?: undefined }\n  | { tag: "NoContacts"; value?: undefined }\n;',
        description: "Selection confirmed in the host's multi-contact picker.",
        variants: [
            {
                name: "Picked",
                type: '{ tag: "Picked"; value: { handles: Array<ContactHandle> } }',
                description: "The user confirmed this complete selection, including an empty one.",
            },
            {
                name: "Dismissed",
                type: '{ tag: "Dismissed"; value?: undefined }',
                description: "The user closed the picker without confirming a change.",
            },
            {
                name: "NoContacts",
                type: '{ tag: "NoContacts"; value?: undefined }',
                description: "There are no contacts to show.",
            },
        ],
    },
    {
        id: "contact-pick-outcome",
        name: "ContactPickOutcome",
        category: "contacts",
        definition: 'export type ContactPickOutcome =\n  | { tag: "Picked"; value: { handle: ContactHandle } }\n  | { tag: "Dismissed"; value?: undefined }\n  | { tag: "NoContacts"; value?: undefined }\n;',
        description: "How a contact pick ended.\n\nDistinguishing these matters to a product deciding what to do next: a\ndismissal is worth retrying, an empty list is not.",
        variants: [
            {
                name: "Picked",
                type: '{ tag: "Picked"; value: { handle: ContactHandle } }',
                description: "The user chose someone.\n\n`handle` is the same value for this person in every product, and on every\nhost of this user. It is not an address and cannot be turned into one:\nthe core resolves it when it builds a transaction, so a product can name\na recipient it never learns the account of.",
            },
            {
                name: "Dismissed",
                type: '{ tag: "Dismissed"; value?: undefined }',
                description: "The user closed the picker without choosing.",
            },
            {
                name: "NoContacts",
                type: '{ tag: "NoContacts"; value?: undefined }',
                description: "The user has no contacts, so no picker was shown.",
            },
        ],
    },
    {
        id: "content-alignment",
        name: "ContentAlignment",
        category: "renderer",
        definition: 'export type ContentAlignment = "TopStart" | "TopCenter" | "TopEnd" | "CenterStart" | "Center" | "CenterEnd" | "BottomStart" | "BottomCenter" | "BottomEnd";',
        description: "Placement of content within a `Box`.",
        variants: [
            {
                name: "TopStart",
                type: '{ tag: "TopStart"; value?: undefined }',
                description: "Top edge, start side.",
            },
            {
                name: "TopCenter",
                type: '{ tag: "TopCenter"; value?: undefined }',
                description: "Top edge, horizontally centered.",
            },
            {
                name: "TopEnd",
                type: '{ tag: "TopEnd"; value?: undefined }',
                description: "Top edge, end side.",
            },
            {
                name: "CenterStart",
                type: '{ tag: "CenterStart"; value?: undefined }',
                description: "Vertically centered, start side.",
            },
            {
                name: "Center",
                type: '{ tag: "Center"; value?: undefined }',
                description: "Centered on both axes.",
            },
            {
                name: "CenterEnd",
                type: '{ tag: "CenterEnd"; value?: undefined }',
                description: "Vertically centered, end side.",
            },
            {
                name: "BottomStart",
                type: '{ tag: "BottomStart"; value?: undefined }',
                description: "Bottom edge, start side.",
            },
            {
                name: "BottomCenter",
                type: '{ tag: "BottomCenter"; value?: undefined }',
                description: "Bottom edge, horizontally centered.",
            },
            {
                name: "BottomEnd",
                type: '{ tag: "BottomEnd"; value?: undefined }',
                description: "Bottom edge, end side.",
            },
        ],
    },
    {
        id: "contextual-alias",
        name: "ContextualAlias",
        category: "account",
        definition: "export interface ContextualAlias {\n  context: HexString;\n  alias: HexString;\n}",
        description: "A privacy-preserving alias derived via ring VRF, bound to a specific context.",
        fields: [
            {
                name: "context",
                type: "HexString",
                description: "32-byte context identifier the alias is bound to.",
            },
            {
                name: "alias",
                type: "HexString",
                description: "Ring VRF alias (variable length).",
            },
        ],
    },
    {
        id: "derivation-index",
        name: "DerivationIndex",
        category: "account",
        definition: 'export type DerivationIndex =\n  | { tag: "Index"; value: number }\n  | { tag: "Raw"; value: HexString }\n;',
        description: "Account selector within a product subtree. Encodes as\n`Either<u32, [u8; 32]>` on the wire (`Index` = left, `Raw` = right).\n\n`Index` is the primary form — plain indices keep a product's accounts\nenumerable. `Raw` carries a raw 32-byte derivation index for cases where\nbytes are genuinely necessary. Hosts expand `Index(n)` to the internal\n32-byte index (`u32` little-endian plus the index magic).",
        variants: [
            {
                name: "Index",
                type: '{ tag: "Index"; value: number }',
                description: "Plain account index.",
            },
            {
                name: "Raw",
                type: '{ tag: "Raw"; value: HexString }',
                description: "Raw 32-byte derivation index.",
            },
        ],
    },
    {
        id: "dimensions",
        name: "Dimensions",
        category: "renderer",
        definition: "export interface Dimensions {\n  top: Size;\n  end: Size;\n  bottom?: Size;\n  start?: Size;\n}",
        description: "Edge dimensions. `bottom` defaults to `top` and `start` to `end` when absent.",
        fields: [
            {
                name: "top",
                type: "Size",
                description: "Top edge.",
            },
            {
                name: "end",
                type: "Size",
                description: "End edge.",
            },
            {
                name: "bottom",
                type: "Size | undefined",
                description: "Bottom edge; defaults to `top`.",
            },
            {
                name: "start",
                type: "Size | undefined",
                description: "Start edge; defaults to `end`.",
            },
        ],
    },
    {
        id: "effect",
        name: "Effect",
        category: "renderer",
        definition: 'export type Effect = "Rainbow";',
        description: "A visual effect. Each variant names one effect and carries its parameters.",
        variants: [
            {
                name: "Rainbow",
                type: '{ tag: "Rainbow"; value?: undefined }',
                description: "Animated rainbow tint over the children.",
            },
        ],
    },
    {
        id: "effect-props",
        name: "EffectProps",
        category: "renderer",
        definition: "export interface EffectProps {\n  effect: Effect;\n}",
        description: "Properties of an `Effect`.",
        fields: [
            {
                name: "effect",
                type: "Effect",
                description: "The effect applied to the children.",
            },
        ],
    },
    {
        id: "generic-error",
        name: "GenericError",
        category: "common",
        definition: "export interface GenericError {\n  reason: string;\n}",
        description: "Generic error payload carrying a human-readable reason string. Used by many\nmethods as a catch-all error type.",
        fields: [
            {
                name: "reason",
                type: "string",
                description: "Human-readable failure reason.",
            },
        ],
    },
    {
        id: "horizontal-alignment",
        name: "HorizontalAlignment",
        category: "renderer",
        definition: 'export type HorizontalAlignment = "Start" | "Center" | "End";',
        description: "Cross-axis alignment of `Column` children.",
        variants: [
            {
                name: "Start",
                type: '{ tag: "Start"; value?: undefined }',
                description: "Align to the start edge.",
            },
            {
                name: "Center",
                type: '{ tag: "Center"; value?: undefined }',
                description: "Center horizontally.",
            },
            {
                name: "End",
                type: '{ tag: "End"; value?: undefined }',
                description: "Align to the end edge.",
            },
        ],
    },
    {
        id: "host-account-connection-status-subscribe-item",
        name: "HostAccountConnectionStatusSubscribeItem",
        category: "account",
        definition: 'export type HostAccountConnectionStatusSubscribeItem = "Disconnected" | "Connected";',
        description: "User's authentication state.",
        variants: [
            {
                name: "Disconnected",
                type: '{ tag: "Disconnected"; value?: undefined }',
                description: "User is not logged in to the host.",
            },
            {
                name: "Connected",
                type: '{ tag: "Connected"; value?: undefined }',
                description: "User is logged in to the host.",
            },
        ],
    },
    {
        id: "host-account-create-proof-error",
        name: "HostAccountCreateProofError",
        category: "account",
        definition: 'export type HostAccountCreateProofError =\n  | { tag: "RingNotFound"; value?: undefined }\n  | { tag: "NotMember"; value?: undefined }\n  | { tag: "KeyNotRegistered"; value?: undefined }\n  | { tag: "KeyNotInRing"; value?: undefined }\n  | { tag: "NotAllowlisted"; value?: undefined }\n  | { tag: "Rejected"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error returned when ring VRF proof creation fails.",
        variants: [
            {
                name: "RingNotFound",
                type: '{ tag: "RingNotFound"; value?: undefined }',
                description: "Ring not available at the specified location.",
            },
            {
                name: "NotMember",
                type: '{ tag: "NotMember"; value?: undefined }',
                description: "The registered member key is not a member of the requested ring.",
            },
            {
                name: "KeyNotRegistered",
                type: '{ tag: "KeyNotRegistered"; value?: undefined }',
                description: "The key handle is not registered.",
            },
            {
                name: "KeyNotInRing",
                type: '{ tag: "KeyNotInRing"; value?: undefined }',
                description: "The key handle is not registered for the requested ring.",
            },
            {
                name: "NotAllowlisted",
                type: '{ tag: "NotAllowlisted"; value?: undefined }',
                description: "The foreign key owner has not allowlisted the caller.",
            },
            {
                name: "Rejected",
                type: '{ tag: "Rejected"; value?: undefined }',
                description: "User or host rejected.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-account-create-proof-request",
        name: "HostAccountCreateProofRequest",
        category: "account",
        definition: "export interface HostAccountCreateProofRequest {\n  keyHandle: ProductAccountId;\n  context: ProductProofContext;\n  ringLocation: RingLocation;\n  message: HexString;\n}",
        description: "Request to create a ring VRF proof.",
        fields: [
            {
                name: "key_handle",
                type: "ProductAccountId",
                description: "Ring-VRF key handle naming the member key to use.",
            },
            {
                name: "context",
                type: "ProductProofContext",
                description: "Product-scoped context the derived alias is bound to.",
            },
            {
                name: "ring_location",
                type: "RingLocation",
                description: "Ring to generate the proof against.",
            },
            {
                name: "message",
                type: "HexString",
                description: "Opaque message bound into the proof.",
            },
        ],
    },
    {
        id: "host-account-create-proof-response",
        name: "HostAccountCreateProofResponse",
        category: "account",
        definition: "export interface HostAccountCreateProofResponse {\n  proof: HexString;\n  contextualAlias: ContextualAlias;\n  ringIndex: number;\n  ringRevision: number;\n}",
        description: "Response containing a ring VRF proof and the values needed to verify it\nagainst a downstream precompile.",
        fields: [
            {
                name: "proof",
                type: "HexString",
                description: "Variable-length ring VRF proof bytes.",
            },
            {
                name: "contextual_alias",
                type: "ContextualAlias",
                description: "Alias derived for the request's context.",
            },
            {
                name: "ring_index",
                type: "number",
                description: "Index of the selected member key within the ring.",
            },
            {
                name: "ring_revision",
                type: "number",
                description: "Ring revision the proof was generated against.",
            },
        ],
    },
    {
        id: "host-account-get-alias-error",
        name: "HostAccountGetAliasError",
        category: "account",
        definition: 'export type HostAccountGetAliasError =\n  | { tag: "RingNotFound"; value?: undefined }\n  | { tag: "NotMember"; value?: undefined }\n  | { tag: "KeyNotRegistered"; value?: undefined }\n  | { tag: "KeyNotInRing"; value?: undefined }\n  | { tag: "Rejected"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error returned when contextual alias derivation fails.",
        variants: [
            {
                name: "RingNotFound",
                type: '{ tag: "RingNotFound"; value?: undefined }',
                description: "Ring not available at the specified location.",
            },
            {
                name: "NotMember",
                type: '{ tag: "NotMember"; value?: undefined }',
                description: "The registered member key is not a member of the requested ring.",
            },
            {
                name: "KeyNotRegistered",
                type: '{ tag: "KeyNotRegistered"; value?: undefined }',
                description: "The key handle is not registered.",
            },
            {
                name: "KeyNotInRing",
                type: '{ tag: "KeyNotInRing"; value?: undefined }',
                description: "The key handle is not registered for the requested ring.",
            },
            {
                name: "Rejected",
                type: '{ tag: "Rejected"; value?: undefined }',
                description: "User or host rejected.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-account-get-alias-request",
        name: "HostAccountGetAliasRequest",
        category: "account",
        definition: "export interface HostAccountGetAliasRequest {\n  keyHandle: ProductAccountId;\n  context: ProductProofContext;\n  ringLocation: RingLocation;\n}",
        description: "Request to retrieve the contextual alias for a context and ring.",
        fields: [
            {
                name: "key_handle",
                type: "ProductAccountId",
                description: "Ring-VRF key handle naming the member key to use.",
            },
            {
                name: "context",
                type: "ProductProofContext",
                description: "Product-scoped context to derive the alias for.",
            },
            {
                name: "ring_location",
                type: "RingLocation",
                description: "Ring whose member key the host should use; matches `create_proof`.",
            },
        ],
    },
    {
        id: "host-account-get-error",
        name: "HostAccountGetError",
        category: "account",
        definition: 'export type HostAccountGetError =\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "Rejected"; value?: undefined }\n  | { tag: "DomainNotValid"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error returned when credential/account requests fail.",
        variants: [
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "User is not logged in.",
            },
            {
                name: "Rejected",
                type: '{ tag: "Rejected"; value?: undefined }',
                description: "User or host rejected the request.",
            },
            {
                name: "DomainNotValid",
                type: '{ tag: "DomainNotValid"; value?: undefined }',
                description: "Domain identifier is invalid.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all error with reason.",
            },
        ],
    },
    {
        id: "host-account-get-request",
        name: "HostAccountGetRequest",
        category: "account",
        definition: "export interface HostAccountGetRequest {\n  productAccountId: ProductAccountId;\n}",
        description: "Request to retrieve a product-scoped account.",
        fields: [
            {
                name: "product_account_id",
                type: "ProductAccountId",
                description: "Product account to retrieve.",
            },
        ],
    },
    {
        id: "host-account-get-response",
        name: "HostAccountGetResponse",
        category: "account",
        definition: "export interface HostAccountGetResponse {\n  account: ProductAccount;\n}",
        description: "Response containing a product-scoped account.",
        fields: [
            {
                name: "account",
                type: "ProductAccount",
                description: "Retrieved product account.",
            },
        ],
    },
    {
        id: "host-account-list-ring-vrf-keys-error",
        name: "HostAccountListRingVrfKeysError",
        category: "account",
        definition: 'export type HostAccountListRingVrfKeysError =\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "Rejected"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error returned when listing ring-VRF keys fails.",
        variants: [
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "User is not logged in.",
            },
            {
                name: "Rejected",
                type: '{ tag: "Rejected"; value?: undefined }',
                description: "User or host rejected.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-account-list-ring-vrf-keys-request",
        name: "HostAccountListRingVrfKeysRequest",
        category: "account",
        definition: "export interface HostAccountListRingVrfKeysRequest {\n  owner: string;\n  disclosure: RingVrfKeyDisclosure;\n}",
        description: "Request to list registered ring-VRF keys for an owner product.",
        fields: [
            {
                name: "owner",
                type: "string",
                description: "Product whose registry entries should be listed.",
            },
            {
                name: "disclosure",
                type: "RingVrfKeyDisclosure",
                description: "Disclosure level requested by the caller.",
            },
        ],
    },
    {
        id: "host-account-register-ring-vrf-key-error",
        name: "HostAccountRegisterRingVrfKeyError",
        category: "account",
        definition: 'export type HostAccountRegisterRingVrfKeyError =\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "RingNotFound"; value?: undefined }\n  | { tag: "Rejected"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error returned when ring-VRF key registration fails.",
        variants: [
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "User is not logged in.",
            },
            {
                name: "RingNotFound",
                type: '{ tag: "RingNotFound"; value?: undefined }',
                description: "Ring not available at the specified location.",
            },
            {
                name: "Rejected",
                type: '{ tag: "Rejected"; value?: undefined }',
                description: "User or host rejected.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-account-register-ring-vrf-key-request",
        name: "HostAccountRegisterRingVrfKeyRequest",
        category: "account",
        definition: "export interface HostAccountRegisterRingVrfKeyRequest {\n  index: DerivationIndex;\n  ring: RingLocation;\n}",
        description: "Request to register a ring-VRF key owned by the calling product.",
        fields: [
            {
                name: "index",
                type: "DerivationIndex",
                description: "Key derivation index within the caller's ring-VRF domain.",
            },
            {
                name: "ring",
                type: "RingLocation",
                description: "Ring this key is declared for.",
            },
        ],
    },
    {
        id: "host-account-ring-vrf-sign-error",
        name: "HostAccountRingVrfSignError",
        category: "account",
        definition: 'export type HostAccountRingVrfSignError =\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "KeyNotRegistered"; value?: undefined }\n  | { tag: "NotAllowlisted"; value?: undefined }\n  | { tag: "Rejected"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error returned when direct ring-VRF key signing fails.",
        variants: [
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "User is not logged in.",
            },
            {
                name: "KeyNotRegistered",
                type: '{ tag: "KeyNotRegistered"; value?: undefined }',
                description: "The key handle is not registered.",
            },
            {
                name: "NotAllowlisted",
                type: '{ tag: "NotAllowlisted"; value?: undefined }',
                description: "The foreign key owner has not allowlisted the caller.",
            },
            {
                name: "Rejected",
                type: '{ tag: "Rejected"; value?: undefined }',
                description: "User or host rejected.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-account-ring-vrf-sign-request",
        name: "HostAccountRingVrfSignRequest",
        category: "account",
        definition: "export interface HostAccountRingVrfSignRequest {\n  keyHandle: ProductAccountId;\n  message: HexString;\n}",
        description: "Request to sign bytes with a registered ring-VRF key.",
        fields: [
            {
                name: "key_handle",
                type: "ProductAccountId",
                description: "Registered key handle.",
            },
            {
                name: "message",
                type: "HexString",
                description: "Opaque message to sign.",
            },
        ],
    },
    {
        id: "host-account-sign-vrf-error",
        name: "HostAccountSignVrfError",
        category: "account",
        definition: 'export type HostAccountSignVrfError =\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "Rejected"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error returned when VRF signing fails.",
        variants: [
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "User is not logged in.",
            },
            {
                name: "Rejected",
                type: '{ tag: "Rejected"; value?: undefined }',
                description: "User or host rejected the signing confirmation.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-account-sign-vrf-request",
        name: "HostAccountSignVrfRequest",
        category: "account",
        definition: "export interface HostAccountSignVrfRequest {\n  account: ProductAccountId;\n  transcriptLabel: HexString;\n  items: Array<VrfTranscriptItem>;\n}",
        description: "Request to produce an sr25519 VRF signature from a product account over a\ncaller-supplied Merlin transcript.",
        fields: [
            {
                name: "account",
                type: "ProductAccountId",
                description: "Account whose key signs the VRF.",
            },
            {
                name: "transcript_label",
                type: "HexString",
                description: "Root domain-separation label: `Transcript::new(transcript_label)`.",
            },
            {
                name: "items",
                type: "Array<VrfTranscriptItem>",
                description: "Transcript items replayed in order as `append_message(label, value)`.",
            },
        ],
    },
    {
        id: "host-cancel-next-game-request",
        name: "HostCancelNextGameRequest",
        category: "game",
        definition: "export interface HostCancelNextGameRequest {\n}",
        description: "Request to drop this product's reminder.",
        fields: [],
    },
    {
        id: "host-chat-action-subscribe-item",
        name: "HostChatActionSubscribeItem",
        category: "chat",
        definition: "export interface HostChatActionSubscribeItem {\n  roomId: string;\n  peer: string;\n  payload: ChatActionPayload;\n}",
        description: "A chat action received from the host.",
        fields: [
            {
                name: "room_id",
                type: "string",
                description: "Room where the action occurred.",
            },
            {
                name: "peer",
                type: "string",
                description: "Peer who initiated the action.",
            },
            {
                name: "payload",
                type: "ChatActionPayload",
                description: "The action payload.",
            },
        ],
    },
    {
        id: "host-chat-create-room-error",
        name: "HostChatCreateRoomError",
        category: "chat",
        definition: 'export type HostChatCreateRoomError =\n  | { tag: "PermissionDenied"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Chat room registration error.",
        variants: [
            {
                name: "PermissionDenied",
                type: '{ tag: "PermissionDenied"; value?: undefined }',
                description: "Not allowed.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-chat-create-room-request",
        name: "HostChatCreateRoomRequest",
        category: "chat",
        definition: "export interface HostChatCreateRoomRequest {\n  roomId: string;\n  name: string;\n  icon: string;\n}",
        description: "Request to create a chat room.",
        fields: [
            {
                name: "room_id",
                type: "string",
                description: "Unique room identifier.",
            },
            {
                name: "name",
                type: "string",
                description: "Room display name.",
            },
            {
                name: "icon",
                type: "string",
                description: "URL or base64 image.",
            },
        ],
    },
    {
        id: "host-chat-create-room-response",
        name: "HostChatCreateRoomResponse",
        category: "chat",
        definition: "export interface HostChatCreateRoomResponse {\n  status: ChatRoomRegistrationStatus;\n}",
        description: "Result of a room registration.",
        fields: [
            {
                name: "status",
                type: "ChatRoomRegistrationStatus",
                description: "`New` or `Exists`.",
            },
        ],
    },
    {
        id: "host-chat-list-subscribe-item",
        name: "HostChatListSubscribeItem",
        category: "chat",
        definition: "export interface HostChatListSubscribeItem {\n  rooms: Array<ChatRoom>;\n}",
        description: "Item containing the current chat rooms.",
        fields: [
            {
                name: "rooms",
                type: "Array<ChatRoom>",
                description: "Chat rooms the product participates in.",
            },
        ],
    },
    {
        id: "host-chat-post-message-error",
        name: "HostChatPostMessageError",
        category: "chat",
        definition: 'export type HostChatPostMessageError =\n  | { tag: "MessageTooLarge"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Chat message posting error.",
        variants: [
            {
                name: "MessageTooLarge",
                type: '{ tag: "MessageTooLarge"; value?: undefined }',
                description: "Message exceeded size limit.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-chat-post-message-request",
        name: "HostChatPostMessageRequest",
        category: "chat",
        definition: "export interface HostChatPostMessageRequest {\n  roomId: string;\n  payload: ChatMessageContent;\n  alt?: string;\n}",
        description: "Request to post a message to a chat room.\n\nv0.2 adds `alt`, the text a host shows wherever it lists a custom message\nwithout drawing it, such as a chat list preview.",
        fields: [
            {
                name: "room_id",
                type: "string",
                description: "Room to post to.",
            },
            {
                name: "payload",
                type: "ChatMessageContent",
                description: "Message content.",
            },
            {
                name: "alt",
                type: "string | undefined",
                description: "One line describing a custom message. `None` leaves the host its own\nplaceholder. Every other kind previews from its own content, so its\n`alt` is dropped.",
            },
        ],
    },
    {
        id: "host-chat-post-message-response",
        name: "HostChatPostMessageResponse",
        category: "chat",
        definition: "export interface HostChatPostMessageResponse {\n  messageId: string;\n}",
        description: "Result of posting a message.",
        fields: [
            {
                name: "message_id",
                type: "string",
                description: "Host-assigned message id, and the correlation key for any action the\nmessage carries: a trigger names it in [`ActionTrigger::message_id`].",
            },
        ],
    },
    {
        id: "host-chat-register-bot-error",
        name: "HostChatRegisterBotError",
        category: "chat",
        definition: 'export type HostChatRegisterBotError =\n  | { tag: "PermissionDenied"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Chat bot registration error.",
        variants: [
            {
                name: "PermissionDenied",
                type: '{ tag: "PermissionDenied"; value?: undefined }',
                description: "Not allowed.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-chat-register-bot-request",
        name: "HostChatRegisterBotRequest",
        category: "chat",
        definition: "export interface HostChatRegisterBotRequest {\n  botId: string;\n  name: string;\n  icon: string;\n}",
        description: "Request to register a chat bot.",
        fields: [
            {
                name: "bot_id",
                type: "string",
                description: "Unique bot identifier.",
            },
            {
                name: "name",
                type: "string",
                description: "Bot display name.",
            },
            {
                name: "icon",
                type: "string",
                description: "URL or base64 image.",
            },
        ],
    },
    {
        id: "host-chat-register-bot-response",
        name: "HostChatRegisterBotResponse",
        category: "chat",
        definition: "export interface HostChatRegisterBotResponse {\n  status: ChatBotRegistrationStatus;\n}",
        description: "Result of a bot registration.",
        fields: [
            {
                name: "status",
                type: "ChatBotRegistrationStatus",
                description: "`New` or `Exists`.",
            },
        ],
    },
    {
        id: "host-chat-set-room-footer-error",
        name: "HostChatSetRoomFooterError",
        category: "chat",
        definition: 'export type HostChatSetRoomFooterError =\n  | { tag: "UnknownRoom"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Room footer failure.",
        variants: [
            {
                name: "UnknownRoom",
                type: '{ tag: "UnknownRoom"; value?: undefined }',
                description: "The calling product created no room with this id.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-chat-set-room-footer-request",
        name: "HostChatSetRoomFooterRequest",
        category: "chat",
        definition: "export interface HostChatSetRoomFooterRequest {\n  roomId: string;\n  footer: ChatRoomFooter;\n}",
        description: "Request to set what a room shows below its messages.",
        fields: [
            {
                name: "room_id",
                type: "string",
                description: "A room the calling product created.",
            },
            {
                name: "footer",
                type: "ChatRoomFooter",
                description: "What the room shows below its messages.",
            },
        ],
    },
    {
        id: "host-coin-payment-create-cheque-request",
        name: "HostCoinPaymentCreateChequeRequest",
        category: "coin_payment",
        definition: "export interface HostCoinPaymentCreateChequeRequest {\n  from: number;\n  to: HexString;\n  amount: number;\n}",
        description: "Request to create a cheque from a local purse to a receivable.",
        fields: [
            {
                name: "from",
                type: "number",
                description: "Source purse.",
            },
            {
                name: "to",
                type: "HexString",
                description: "Destination receivable.",
            },
            {
                name: "amount",
                type: "number",
                description: "Payment amount.",
            },
        ],
    },
    {
        id: "host-coin-payment-create-cheque-response",
        name: "HostCoinPaymentCreateChequeResponse",
        category: "coin_payment",
        definition: "export interface HostCoinPaymentCreateChequeResponse {\n  cheque: CoinPaymentCheque;\n}",
        description: "Created cheque response.",
        fields: [
            {
                name: "cheque",
                type: "CoinPaymentCheque",
                description: "Encrypted cheque.",
            },
        ],
    },
    {
        id: "host-coin-payment-create-purse-request",
        name: "HostCoinPaymentCreatePurseRequest",
        category: "coin_payment",
        definition: "export interface HostCoinPaymentCreatePurseRequest {\n  name: string;\n}",
        description: "Request to create a new firewalled CoinPayment purse.",
        fields: [
            {
                name: "name",
                type: "string",
                description: "Human-readable purse name.",
            },
        ],
    },
    {
        id: "host-coin-payment-create-purse-response",
        name: "HostCoinPaymentCreatePurseResponse",
        category: "coin_payment",
        definition: "export interface HostCoinPaymentCreatePurseResponse {\n  purse: number;\n}",
        description: "Created purse identifier.",
        fields: [
            {
                name: "purse",
                type: "number",
                description: "Assigned purse identifier.",
            },
        ],
    },
    {
        id: "host-coin-payment-create-receivable-request",
        name: "HostCoinPaymentCreateReceivableRequest",
        category: "coin_payment",
        definition: "export interface HostCoinPaymentCreateReceivableRequest {\n  into: number;\n}",
        description: "Request to create a fresh receivable for a purse.",
        fields: [
            {
                name: "into",
                type: "number",
                description: "Target purse for future deposits.",
            },
        ],
    },
    {
        id: "host-coin-payment-create-receivable-response",
        name: "HostCoinPaymentCreateReceivableResponse",
        category: "coin_payment",
        definition: "export interface HostCoinPaymentCreateReceivableResponse {\n  receivable: HexString;\n}",
        description: "Created receivable response.",
        fields: [
            {
                name: "receivable",
                type: "HexString",
                description: "Receivable public key.",
            },
        ],
    },
    {
        id: "host-coin-payment-delete-purse-request",
        name: "HostCoinPaymentDeletePurseRequest",
        category: "coin_payment",
        definition: "export interface HostCoinPaymentDeletePurseRequest {\n  target: number;\n  drainInto: number;\n}",
        description: "Request to delete a purse after draining its balance.",
        fields: [
            {
                name: "target",
                type: "number",
                description: "Purse to delete.",
            },
            {
                name: "drain_into",
                type: "number",
                description: "Purse that receives drained funds.",
            },
        ],
    },
    {
        id: "host-coin-payment-deposit-request",
        name: "HostCoinPaymentDepositRequest",
        category: "coin_payment",
        definition: "export interface HostCoinPaymentDepositRequest {\n  cheque: CoinPaymentCheque;\n}",
        description: "Request to deposit a cheque into the purse associated with its receivable.",
        fields: [
            {
                name: "cheque",
                type: "CoinPaymentCheque",
                description: "Cheque to deposit.",
            },
        ],
    },
    {
        id: "host-coin-payment-listen-for-item",
        name: "HostCoinPaymentListenForItem",
        category: "coin_payment",
        definition: 'export type HostCoinPaymentListenForItem =\n  | { tag: "Channel"; value: CoinPaymentTransmissionChannel }\n  | { tag: "Cheque"; value: CoinPaymentCheque }\n;',
        description: "Stream item for `host_coin_payment_listen_for`.",
        variants: [
            {
                name: "Channel",
                type: '{ tag: "Channel"; value: CoinPaymentTransmissionChannel }',
                description: "Handoff channel suitable for inclusion in an invoice.",
            },
            {
                name: "Cheque",
                type: '{ tag: "Cheque"; value: CoinPaymentCheque }',
                description: "Cheque received through the handoff channel.",
            },
        ],
    },
    {
        id: "host-coin-payment-listen-for-request",
        name: "HostCoinPaymentListenForRequest",
        category: "coin_payment",
        definition: "export interface HostCoinPaymentListenForRequest {\n  receivable: HexString;\n}",
        description: "Request to listen for a cheque delivered to a receivable.",
        fields: [
            {
                name: "receivable",
                type: "HexString",
                description: "Receivable to listen for.",
            },
        ],
    },
    {
        id: "host-coin-payment-query-purse-request",
        name: "HostCoinPaymentQueryPurseRequest",
        category: "coin_payment",
        definition: "export interface HostCoinPaymentQueryPurseRequest {\n  purse: number;\n}",
        description: "Request to query product-visible purse metadata.",
        fields: [
            {
                name: "purse",
                type: "number",
                description: "Purse to query.",
            },
        ],
    },
    {
        id: "host-coin-payment-query-purse-response",
        name: "HostCoinPaymentQueryPurseResponse",
        category: "coin_payment",
        definition: "export interface HostCoinPaymentQueryPurseResponse {\n  info: CoinPaymentPurseInfo;\n}",
        description: "Product-visible purse metadata response.",
        fields: [
            {
                name: "info",
                type: "CoinPaymentPurseInfo",
                description: "Purse information.",
            },
        ],
    },
    {
        id: "host-coin-payment-rebalance-purse-request",
        name: "HostCoinPaymentRebalancePurseRequest",
        category: "coin_payment",
        definition: "export interface HostCoinPaymentRebalancePurseRequest {\n  from: number;\n  to: number;\n  amount: number;\n}",
        description: "Request to transfer balance between local purses.",
        fields: [
            {
                name: "from",
                type: "number",
                description: "Source purse.",
            },
            {
                name: "to",
                type: "number",
                description: "Destination purse.",
            },
            {
                name: "amount",
                type: "number",
                description: "Amount to move.",
            },
        ],
    },
    {
        id: "host-coin-payment-refund-request",
        name: "HostCoinPaymentRefundRequest",
        category: "coin_payment",
        definition: "export interface HostCoinPaymentRefundRequest {\n  receivable: HexString;\n}",
        description: "Request to refund coins associated with a receivable.",
        fields: [
            {
                name: "receivable",
                type: "HexString",
                description: "Receivable to refund.",
            },
        ],
    },
    {
        id: "host-contacts-pick-error",
        name: "HostContactsPickError",
        category: "contacts",
        definition: 'export type HostContactsPickError =\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error returned by the contact picker.\n\nNeither a dismissal nor an empty contact list is an error; both are outcomes.\nA host that serves no picker at all answers `Unsupported` at the framework\nlevel rather than through this enum.",
        variants: [
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "No active session.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-contacts-pick-many-error",
        name: "HostContactsPickManyError",
        category: "contacts",
        definition: 'export type HostContactsPickManyError =\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "InvalidSelection"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Failure before a complete selection can be confirmed.",
        variants: [
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "No active session, or the session changed while choosing.",
            },
            {
                name: "InvalidSelection",
                type: '{ tag: "InvalidSelection"; value?: undefined }',
                description: "The selection exceeds the bound or contains an unresolved handle.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "The host could not complete the picker.",
            },
        ],
    },
    {
        id: "host-contacts-pick-many-request",
        name: "HostContactsPickManyRequest",
        category: "contacts",
        definition: "export interface HostContactsPickManyRequest {\n  selected: Array<ContactHandle>;\n}",
        description: "Open the host's picker with the product's current selection.",
        fields: [
            {
                name: "selected",
                type: "Array<ContactHandle>",
                description: "At most 256 handles. Duplicates are ignored; an unresolved handle\nrejects the entire request rather than changing the selected audience.",
            },
        ],
    },
    {
        id: "host-contacts-pick-many-response",
        name: "HostContactsPickManyResponse",
        category: "contacts",
        definition: "export interface HostContactsPickManyResponse {\n  outcome: ContactPickManyOutcome;\n}",
        description: "The user's confirmed selection or reason no selection was made.",
        fields: [
            {
                name: "outcome",
                type: "ContactPickManyOutcome",
                description: "How the picker ended.",
            },
        ],
    },
    {
        id: "host-contacts-pick-request",
        name: "HostContactsPickRequest",
        category: "contacts",
        definition: "export interface HostContactsPickRequest {\n}",
        description: "Request to open the host's contact picker.\n\nCarries no arguments: the host owns the overlay, draws it from its own chat\ncontacts, and nothing the product supplies appears in it.",
        fields: [],
    },
    {
        id: "host-contacts-pick-response",
        name: "HostContactsPickResponse",
        category: "contacts",
        definition: "export interface HostContactsPickResponse {\n  outcome: ContactPickOutcome;\n}",
        description: "Outcome of a pick.",
        fields: [
            {
                name: "outcome",
                type: "ContactPickOutcome",
                description: "How the pick ended.",
            },
        ],
    },
    {
        id: "host-contacts-place-labels-error",
        name: "HostContactsPlaceLabelsError",
        category: "contacts",
        definition: 'export type HostContactsPlaceLabelsError =\n  | { tag: "Unsupported"; value?: undefined }\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "InvalidPlacement"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Placement failure, never the availability of any individual contact.",
        variants: [
            {
                name: "Unsupported",
                type: '{ tag: "Unsupported"; value?: undefined }',
                description: "The host cannot draw labels over the product surface.",
            },
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "No active session, or it changed while placing labels.",
            },
            {
                name: "InvalidPlacement",
                type: '{ tag: "InvalidPlacement"; value?: undefined }',
                description: "The surface, slot count, slot ids or rectangles are invalid.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "The host could not place the labels.",
            },
        ],
    },
    {
        id: "host-contacts-place-labels-request",
        name: "HostContactsPlaceLabelsRequest",
        category: "contacts",
        definition: "export interface HostContactsPlaceLabelsRequest {\n  surfaceWidth: number;\n  surfaceHeight: number;\n  slots: Array<ContactLabelSlot>;\n}",
        description: "Replace the contact names drawn over a product's surface.",
        fields: [
            {
                name: "surface_width",
                type: "number",
                description: "Surface width in framebuffer pixels or web viewport CSS pixels, 1 to 16384.",
            },
            {
                name: "surface_height",
                type: "number",
                description: "Surface height in the same units, 1 to 16384.",
            },
            {
                name: "slots",
                type: "Array<ContactLabelSlot>",
                description: "At most 256 slots. Empty clears the previous placement.",
            },
        ],
    },
    {
        id: "host-contacts-place-labels-response",
        name: "HostContactsPlaceLabelsResponse",
        category: "contacts",
        definition: "export interface HostContactsPlaceLabelsResponse {\n}",
        description: "Acknowledges placement without revealing any contact's name or availability.",
        fields: [],
    },
    {
        id: "host-create-transaction-error",
        name: "HostCreateTransactionError",
        category: "transaction",
        definition: 'export type HostCreateTransactionError =\n  | { tag: "FailedToDecode"; value?: undefined }\n  | { tag: "Rejected"; value?: undefined }\n  | { tag: "NotSupported"; value: { reason: string } }\n  | { tag: "PermissionDenied"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n  | { tag: "UnknownContact"; value?: undefined }\n;',
        description: "Transaction creation error.",
        variants: [
            {
                name: "FailedToDecode",
                type: '{ tag: "FailedToDecode"; value?: undefined }',
                description: "Payload could not be deserialized.",
            },
            {
                name: "Rejected",
                type: '{ tag: "Rejected"; value?: undefined }',
                description: "User rejected.",
            },
            {
                name: "NotSupported",
                type: '{ tag: "NotSupported"; value: { reason: string } }',
                description: "Unsupported payload version or extension.",
            },
            {
                name: "PermissionDenied",
                type: '{ tag: "PermissionDenied"; value?: undefined }',
                description: "Not authenticated.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
            {
                name: "UnknownContact",
                type: '{ tag: "UnknownContact"; value?: undefined }',
                description: "A declared contact handle names nobody this host has a contact for, or\ndoes not appear in the call it was declared for, or a handle appears in\nthe call without being declared. One refusal for all three, because\ntelling them apart would say whether a handle is current.",
            },
        ],
    },
    {
        id: "host-create-transaction-response",
        name: "HostCreateTransactionResponse",
        category: "signing",
        definition: "export interface HostCreateTransactionResponse {\n  transaction: HexString;\n}",
        description: "Response containing a created transaction.",
        fields: [
            {
                name: "transaction",
                type: "HexString",
                description: "SCALE-encoded transaction, signed unless the request supplied its own\nV5 `VerifyMultiSignature` extension.",
            },
        ],
    },
    {
        id: "host-create-transaction-with-legacy-account-response",
        name: "HostCreateTransactionWithLegacyAccountResponse",
        category: "signing",
        definition: "export interface HostCreateTransactionWithLegacyAccountResponse {\n  transaction: HexString;\n}",
        description: "Response containing a transaction created with a non-product account.",
        fields: [
            {
                name: "transaction",
                type: "HexString",
                description: "SCALE-encoded transaction, signed unless the request supplied its own\nV5 `VerifyMultiSignature` extension.",
            },
        ],
    },
    {
        id: "host-derive-entropy-error",
        name: "HostDeriveEntropyError",
        category: "entropy",
        definition: 'export type HostDeriveEntropyError =\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error from [`crate::api::Entropy::derive`] (RFC 0007).",
        variants: [
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-derive-entropy-request",
        name: "HostDeriveEntropyRequest",
        category: "entropy",
        definition: "export interface HostDeriveEntropyRequest {\n  context: HexString;\n}",
        description: "Request to derive deterministic per-product entropy (RFC 0007).\n\nThe host derives 32 bytes from product-scoped seed material and `context`.\nRepeated calls with the same `context` for the same product yield the same\nentropy.",
        fields: [
            {
                name: "context",
                type: "HexString",
                description: "Domain-separated derivation context.",
            },
        ],
    },
    {
        id: "host-derive-entropy-response",
        name: "HostDeriveEntropyResponse",
        category: "entropy",
        definition: "export interface HostDeriveEntropyResponse {\n  entropy: HexString;\n}",
        description: "Response carrying 32 bytes of deterministically derived entropy.",
        fields: [
            {
                name: "entropy",
                type: "HexString",
                description: "32 bytes of derived entropy.",
            },
        ],
    },
    {
        id: "host-device-permission-request",
        name: "HostDevicePermissionRequest",
        category: "permissions",
        definition: 'export type HostDevicePermissionRequest = "Notifications" | "Camera" | "Microphone" | "Bluetooth" | "NFC" | "Location" | "Clipboard" | "OpenUrl" | "Biometrics";',
        description: "Device-capability permission requested from the host (RFC 0002).\n\nLasting grants and denials survive app restarts. A host may also offer a\none-use grant, held in memory until a permission-gated operation consumes it.\n\nThat decision is about this product. The OS grant behind it belongs to the\nhost application and can move independently, so a host that can read OS\nstate has the capability resolve only while both allow it: a stored grant\nwhose OS grant was revoked answers `granted: false` without a prompt. An OS\ngrant that is merely undetermined does not change the answer, because the OS\nresolves its own gate when the capability is used.",
        variants: [
            {
                name: "Notifications",
                type: '{ tag: "Notifications"; value?: undefined }',
                description: "Showing system notifications.",
            },
            {
                name: "Camera",
                type: '{ tag: "Camera"; value?: undefined }',
                description: "Camera capture access.",
            },
            {
                name: "Microphone",
                type: '{ tag: "Microphone"; value?: undefined }',
                description: "Microphone capture access.",
            },
            {
                name: "Bluetooth",
                type: '{ tag: "Bluetooth"; value?: undefined }',
                description: "Bluetooth device access.",
            },
            {
                name: "NFC",
                type: '{ tag: "NFC"; value?: undefined }',
                description: "NFC reader access.",
            },
            {
                name: "Location",
                type: '{ tag: "Location"; value?: undefined }',
                description: "Geolocation access.",
            },
            {
                name: "Clipboard",
                type: '{ tag: "Clipboard"; value?: undefined }',
                description: "Clipboard access.",
            },
            {
                name: "OpenUrl",
                type: '{ tag: "OpenUrl"; value?: undefined }',
                description: "Opening an external URL through `navigate_to`. A one-use grant allows\none handoff to the browser or another system application.",
            },
            {
                name: "Biometrics",
                type: '{ tag: "Biometrics"; value?: undefined }',
                description: "Biometric authentication.",
            },
        ],
    },
    {
        id: "host-device-permission-response",
        name: "HostDevicePermissionResponse",
        category: "permissions",
        definition: "export interface HostDevicePermissionResponse {\n  granted: boolean;\n}",
        description: "Outcome of a device-permission request.",
        fields: [
            {
                name: "granted",
                type: "boolean",
                description: "Whether the permission was granted.",
            },
        ],
    },
    {
        id: "host-expanded-card-set-face-shown-error",
        name: "HostExpandedCardSetFaceShownError",
        category: "expanded_card",
        definition: 'export type HostExpandedCardSetFaceShownError =\n  | { tag: "NotPresented"; value?: undefined }\n  | { tag: "UserMoving"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Face visibility change failure.",
        variants: [
            {
                name: "NotPresented",
                type: '{ tag: "NotPresented"; value?: undefined }',
                description: "The Widget is not shown under its card right now.",
            },
            {
                name: "UserMoving",
                type: '{ tag: "UserMoving"; value?: undefined }',
                description: "The user is moving the face; the request had no effect.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-expanded-card-set-face-shown-request",
        name: "HostExpandedCardSetFaceShownRequest",
        category: "expanded_card",
        definition: "export interface HostExpandedCardSetFaceShownRequest {\n  shown: boolean;\n}",
        description: "Request to show or hide the face above the calling Widget.",
        fields: [
            {
                name: "shown",
                type: "boolean",
                description: "`true` brings the face back, `false` moves it out of the way.",
            },
        ],
    },
    {
        id: "host-feature-supported-request",
        name: "HostFeatureSupportedRequest",
        category: "system",
        definition: 'export type HostFeatureSupportedRequest =\n  | { tag: "Chain"; value: { genesisHash: HexString } }\n;',
        description: "Request to query whether a feature is supported by the host.",
        variants: [
            {
                name: "Chain",
                type: '{ tag: "Chain"; value: { genesisHash: HexString } }',
                description: "Ask whether the host can interact with the chain identified by genesis hash.",
            },
        ],
    },
    {
        id: "host-feature-supported-response",
        name: "HostFeatureSupportedResponse",
        category: "system",
        definition: "export interface HostFeatureSupportedResponse {\n  supported: boolean;\n}",
        description: "Response to a feature-support query.",
        fields: [
            {
                name: "supported",
                type: "boolean",
                description: "Whether the feature is supported.",
            },
        ],
    },
    {
        id: "host-get-legacy-accounts-response",
        name: "HostGetLegacyAccountsResponse",
        category: "account",
        definition: "export interface HostGetLegacyAccountsResponse {\n  accounts: Array<LegacyAccount>;\n}",
        description: "Response containing all legacy (user-imported) accounts owned by the user.",
        fields: [
            {
                name: "accounts",
                type: "Array<LegacyAccount>",
                description: "Legacy accounts.",
            },
        ],
    },
    {
        id: "host-get-product-context-response",
        name: "HostGetProductContextResponse",
        category: "system",
        definition: "export interface HostGetProductContextResponse {\n  productId: string;\n}",
        description: "Response containing the product context bound to the current host runtime.",
        fields: [
            {
                name: "product_id",
                type: "string",
                description: "Full canonical identifier used for authorization and account derivation.",
            },
        ],
    },
    {
        id: "host-get-user-id-error",
        name: "HostGetUserIdError",
        category: "account",
        definition: 'export type HostGetUserIdError =\n  | { tag: "PermissionDenied"; value?: undefined }\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error from [`crate::api::Account::get_user_id`].",
        variants: [
            {
                name: "PermissionDenied",
                type: '{ tag: "PermissionDenied"; value?: undefined }',
                description: "User denied the identity disclosure request.",
            },
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "User is not logged in.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-get-user-id-response",
        name: "HostGetUserIdResponse",
        category: "account",
        definition: "export interface HostGetUserIdResponse {\n  primaryUsername: string;\n}",
        description: "The user's primary DotNS account identity.",
        fields: [
            {
                name: "primary_username",
                type: "string",
                description: "The user's primary DotNS username.",
            },
        ],
    },
    {
        id: "host-handshake-error",
        name: "HostHandshakeError",
        category: "system",
        definition: 'export type HostHandshakeError =\n  | { tag: "Timeout"; value?: undefined }\n  | { tag: "UnsupportedProtocolVersion"; value?: undefined }\n  | { tag: "Unknown"; value: GenericError }\n;',
        description: "Error from [`crate::api::System::handshake`] (RFC 0009).\n\nThe handshake is the first call on a fresh connection; it does not require\nuser authentication and is used to negotiate the wire codec version.",
        variants: [
            {
                name: "Timeout",
                type: '{ tag: "Timeout"; value?: undefined }',
                description: "Host did not complete the handshake in time.",
            },
            {
                name: "UnsupportedProtocolVersion",
                type: '{ tag: "UnsupportedProtocolVersion"; value?: undefined }',
                description: "Host does not speak the codec version requested by the product.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: GenericError }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-handshake-request",
        name: "HostHandshakeRequest",
        category: "system",
        definition: "export interface HostHandshakeRequest {\n  codecVersion: number;\n}",
        description: "Wire-codec negotiation payload sent by the product (RFC 0009).",
        fields: [
            {
                name: "codec_version",
                type: "number",
                description: "Wire codec version requested by the product.",
            },
        ],
    },
    {
        id: "host-info",
        name: "HostInfo",
        category: "system",
        definition: "export interface HostInfo {\n  platform: HostPlatform;\n  name: string;\n  version: string;\n}",
        description: "Identity and version of the host currently running the product.\n\nReported by [`crate::api::System::host_info`] so a product knows which host\n(and which build of it) is running it — for adapting to the host,\ntelemetry, and attributing behaviour to a concrete build in diagnostics and\nbug reports.",
        fields: [
            {
                name: "platform",
                type: "HostPlatform",
                description: "Platform category the host runs on.",
            },
            {
                name: "name",
                type: "string",
                description: 'Human-readable name of the host implementation, e.g. `"Polkadot\nDesktop"`, `"Polkadot Mobile"`, or `"dotli"`. Hosts should report a\nstable, non-empty name.',
            },
            {
                name: "version",
                type: "string",
                description: 'Host-native version string, e.g. a semver such as `"1.2.3"`. Hosts\nshould report a non-empty value; the format is the host\'s own.',
            },
        ],
    },
    {
        id: "host-jam-peer-transport-close-error",
        name: "HostJamPeerTransportCloseError",
        category: "jam_peer_transport",
        definition: 'export type HostJamPeerTransportCloseError = "Closed";',
        description: "Failure to close a connection.",
        variants: [
            {
                name: "Closed",
                type: '{ tag: "Closed"; value?: undefined }',
                description: "The connection is unknown or already closed.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-close-request",
        name: "HostJamPeerTransportCloseRequest",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportCloseRequest {\n  conn: number;\n}",
        description: "Close a connection and every stream on it.",
        fields: [
            {
                name: "conn",
                type: "number",
                description: "Connection to close.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-dial-error",
        name: "HostJamPeerTransportDialError",
        category: "jam_peer_transport",
        definition: 'export type HostJamPeerTransportDialError = "NotGranted" | "Refused" | "Limit" | "Unreachable";',
        description: "Failure to dial a JAM peer.",
        variants: [
            {
                name: "NotGranted",
                type: '{ tag: "NotGranted"; value?: undefined }',
                description: "The product holds no `RemotePermission::JamPeers` grant for the\nrequested genesis, or this host offers no peer transport.",
            },
            {
                name: "Refused",
                type: '{ tag: "Refused"; value?: undefined }',
                description: "The peer refused the connection or presented a certificate that does\nnot match the requested identity.",
            },
            {
                name: "Limit",
                type: '{ tag: "Limit"; value?: undefined }',
                description: "The execution's connection budget (including pending dials), or its\neight distinct genesis decisions, is exhausted.",
            },
            {
                name: "Unreachable",
                type: '{ tag: "Unreachable"; value?: undefined }',
                description: "The endpoint could not be reached.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-dial-request",
        name: "HostJamPeerTransportDialRequest",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportDialRequest {\n  genesis: HexString;\n  ip: HexString;\n  port: number;\n  ed25519: HexString;\n  p256?: HexString;\n}",
        description: "Dial one JAM peer over JAMNP-S (QUIC) or WebTransport.",
        fields: [
            {
                name: "genesis",
                type: "HexString",
                description: "Genesis header hash authorizing this dial. Native QUIC derives its\nALPN from the first four bytes; WebTransport negotiates HTTP/3.\nNeither transport authenticates the peer's chain membership.",
            },
            {
                name: "ip",
                type: "HexString",
                description: "Peer IP address, IPv6 or v4-mapped IPv6.",
            },
            {
                name: "port",
                type: "number",
                description: "Peer UDP port.",
            },
            {
                name: "ed25519",
                type: "HexString",
                description: "Ed25519 key the peer's TLS certificate must carry.",
            },
            {
                name: "p256",
                type: "HexString | undefined",
                description: "Compressed P-256 peer key for WebTransport certificate hashes.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-dial-response",
        name: "HostJamPeerTransportDialResponse",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportDialResponse {\n  conn: number;\n}",
        description: "An open connection handle.",
        fields: [
            {
                name: "conn",
                type: "number",
                description: "Execution-local connection id.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-events-error",
        name: "HostJamPeerTransportEventsError",
        category: "jam_peer_transport",
        definition: 'export type HostJamPeerTransportEventsError = "NotGranted";',
        description: "Failure to drain events.",
        variants: [
            {
                name: "NotGranted",
                type: '{ tag: "NotGranted"; value?: undefined }',
                description: "This execution has no peer-transport grant.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-events-response",
        name: "HostJamPeerTransportEventsResponse",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportEventsResponse {\n  events: Array<JamPeerTransportEvent>;\n}",
        description: "Events in arrival order.",
        fields: [
            {
                name: "events",
                type: "Array<JamPeerTransportEvent>",
                description: "Pending events; empty when nothing happened.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-listen-error",
        name: "HostJamPeerTransportListenError",
        category: "jam_peer_transport",
        definition: 'export type HostJamPeerTransportListenError = "NotGranted" | "Refused" | "Limit" | "Unreachable";',
        description: "Failure to establish an execution-scoped JAM peer listener.",
        variants: [
            {
                name: "NotGranted",
                type: '{ tag: "NotGranted"; value?: undefined }',
                description: "The genesis grant or separate trusted execution-only consent is absent.",
            },
            {
                name: "Refused",
                type: '{ tag: "Refused"; value?: undefined }',
                description: "The host does not support listeners, or the immutable policy is refused.",
            },
            {
                name: "Limit",
                type: '{ tag: "Limit"; value?: undefined }',
                description: "The listener or peer admission resource limit is exhausted.",
            },
            {
                name: "Unreachable",
                type: '{ tag: "Unreachable"; value?: undefined }',
                description: "The requested local endpoint could not be bound.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-listen-request",
        name: "HostJamPeerTransportListenRequest",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportListenRequest {\n  genesis: HexString;\n  ip: HexString;\n  port: number;\n  allowedPeers: Array<HexString>;\n}",
        description: "Establish one immutable listener before this execution opens any connection.",
        fields: [
            {
                name: "genesis",
                type: "HexString",
                description: "Genesis covered by `RemotePermission::JamPeers` and the listener consent.",
            },
            {
                name: "ip",
                type: "HexString",
                description: "Loopback bind address, IPv6 or IPv4-mapped IPv6.",
            },
            {
                name: "port",
                type: "number",
                description: "Requested local UDP port.",
            },
            {
                name: "allowed_peers",
                type: "Array<HexString>",
                description: "Only these mutually authenticated TLS Ed25519 identities may connect.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-listen-response",
        name: "HostJamPeerTransportListenResponse",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportListenResponse {\n  ip: HexString;\n  port: number;\n}",
        description: "The bound execution-scoped listener endpoint.",
        fields: [
            {
                name: "ip",
                type: "HexString",
                description: "Bound address, IPv6 or IPv4-mapped IPv6.",
            },
            {
                name: "port",
                type: "number",
                description: "Bound local UDP port.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-open-error",
        name: "HostJamPeerTransportOpenError",
        category: "jam_peer_transport",
        definition: 'export type HostJamPeerTransportOpenError = "NotGranted" | "Closed" | "Limit";',
        description: "Failure to open a stream.",
        variants: [
            {
                name: "NotGranted",
                type: '{ tag: "NotGranted"; value?: undefined }',
                description: "This execution has no peer-transport grant.",
            },
            {
                name: "Closed",
                type: '{ tag: "Closed"; value?: undefined }',
                description: "The connection is closed or unknown.",
            },
            {
                name: "Limit",
                type: '{ tag: "Limit"; value?: undefined }',
                description: "The stream cap for this connection is exhausted.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-open-request",
        name: "HostJamPeerTransportOpenRequest",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportOpenRequest {\n  conn: number;\n  kind: number;\n}",
        description: "Open a bidirectional stream and send its kind byte.",
        fields: [
            {
                name: "conn",
                type: "number",
                description: "Connection returned by `dial` or reported by `PeerAccepted`.",
            },
            {
                name: "kind",
                type: "number",
                description: "JAMNP-S stream kind (UP 0, CE 128, ...).",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-open-response",
        name: "HostJamPeerTransportOpenResponse",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportOpenResponse {\n  stream: number;\n}",
        description: "An open stream handle.",
        fields: [
            {
                name: "stream",
                type: "number",
                description: "Execution-local stream id.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-recv-chunk-error",
        name: "HostJamPeerTransportRecvChunkError",
        category: "jam_peer_transport",
        definition: 'export type HostJamPeerTransportRecvChunkError = "Closed" | "InvalidMaxBytes";',
        description: "Failure to poll a bounded fragment.",
        variants: [
            {
                name: "Closed",
                type: '{ tag: "Closed"; value?: undefined }',
                description: "The stream is unknown or already fully consumed.",
            },
            {
                name: "InvalidMaxBytes",
                type: '{ tag: "InvalidMaxBytes"; value?: undefined }',
                description: "`max_bytes` must be between one and 256 KiB inclusive.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-recv-chunk-request",
        name: "HostJamPeerTransportRecvChunkRequest",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportRecvChunkRequest {\n  stream: number;\n  maxBytes: number;\n}",
        description: "Poll a fragment without allocating the complete logical message.",
        fields: [
            {
                name: "stream",
                type: "number",
                description: "Execution-owned stream.",
            },
            {
                name: "max_bytes",
                type: "number",
                description: "Maximum fragment bytes, between one and 256 KiB inclusive.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-recv-chunk-response",
        name: "HostJamPeerTransportRecvChunkResponse",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportRecvChunkResponse {\n  total?: number;\n  offset: number;\n  bytes: HexString;\n  complete: boolean;\n  fin: boolean;\n  reset: boolean;\n}",
        description: "A bounded message fragment, or no arrival yet.",
        fields: [
            {
                name: "total",
                type: "number | undefined",
                description: "Declared length, checked before allocation; `None` means no fragment.\n`Some(0)` with `complete` represents an actual framed empty message.",
            },
            {
                name: "offset",
                type: "number",
                description: "Offset within this logical message (zero when there is no fragment).",
            },
            {
                name: "bytes",
                type: "HexString",
                description: "At most the requested maximum; never includes the JAMNP-S length prefix.",
            },
            {
                name: "complete",
                type: "boolean",
                description: "This fragment ends the logical message; false when none is available.",
            },
            {
                name: "fin",
                type: "boolean",
                description: "Clean peer FIN, reported only after all complete messages are drained.",
            },
            {
                name: "reset",
                type: "boolean",
                description: "Peer reset or malformed/truncated framing; discard an incomplete message.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-recv-error",
        name: "HostJamPeerTransportRecvError",
        category: "jam_peer_transport",
        definition: 'export type HostJamPeerTransportRecvError = "Closed";',
        description: "Failure to receive from a stream.",
        variants: [
            {
                name: "Closed",
                type: '{ tag: "Closed"; value?: undefined }',
                description: "The stream is unknown or already fully consumed.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-recv-request",
        name: "HostJamPeerTransportRecvRequest",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportRecvRequest {\n  stream: number;\n  max: number;\n}",
        description: "Poll one complete framed message without blocking.",
        fields: [
            {
                name: "stream",
                type: "number",
                description: "Stream to read from.",
            },
            {
                name: "max",
                type: "number",
                description: "Largest message the caller accepts.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-recv-response",
        name: "HostJamPeerTransportRecvResponse",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportRecvResponse {\n  message?: HexString;\n  fin: boolean;\n  reset: boolean;\n}",
        description: "One unframed message, or none available yet.",
        fields: [
            {
                name: "message",
                type: "HexString | undefined",
                description: "Complete message bytes without length prefix, or `None` when nothing\nhas arrived yet.",
            },
            {
                name: "fin",
                type: "boolean",
                description: "The peer finished its send side; no further messages will arrive.",
            },
            {
                name: "reset",
                type: "boolean",
                description: "The peer reset the stream; buffered data may be incomplete.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-reset-error",
        name: "HostJamPeerTransportResetError",
        category: "jam_peer_transport",
        definition: 'export type HostJamPeerTransportResetError = "Closed";',
        description: "Failure to reset a stream.",
        variants: [
            {
                name: "Closed",
                type: '{ tag: "Closed"; value?: undefined }',
                description: "The stream is unknown or already closed.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-reset-request",
        name: "HostJamPeerTransportResetRequest",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportResetRequest {\n  stream: number;\n}",
        description: "Abort both directions of a stream.",
        fields: [
            {
                name: "stream",
                type: "number",
                description: "Stream to reset.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-send-chunk-error",
        name: "HostJamPeerTransportSendChunkError",
        category: "jam_peer_transport",
        definition: 'export type HostJamPeerTransportSendChunkError = "Closed" | "TooLarge" | "Limit" | "InvalidChunk";',
        description: "Failure to queue a fragment of a single JAMNP-S message.",
        variants: [
            {
                name: "Closed",
                type: '{ tag: "Closed"; value?: undefined }',
                description: "The stream is closed, finished or unknown.",
            },
            {
                name: "TooLarge",
                type: '{ tag: "TooLarge"; value?: undefined }',
                description: "The fragment exceeds 256 KiB or the logical message exceeds 64 MiB.",
            },
            {
                name: "Limit",
                type: '{ tag: "Limit"; value?: undefined }',
                description: "Connection credit is exhausted; retry the same fragment unchanged.",
            },
            {
                name: "InvalidChunk",
                type: '{ tag: "InvalidChunk"; value?: undefined }',
                description: "Incorrect offset, changed total, empty nonfinal fragment or premature FIN.\nThe stream is reset and cannot be reused.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-send-chunk-request",
        name: "HostJamPeerTransportSendChunkRequest",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportSendChunkRequest {\n  stream: number;\n  total: number;\n  offset: number;\n  bytes: HexString;\n  fin: boolean;\n}",
        description: "Queue one bounded fragment. Only offset zero emits a length prefix.",
        fields: [
            {
                name: "stream",
                type: "number",
                description: "Execution-owned stream.",
            },
            {
                name: "total",
                type: "number",
                description: "Exact logical message length, at most 64 MiB.",
            },
            {
                name: "offset",
                type: "number",
                description: "Exact next byte offset, beginning at zero.",
            },
            {
                name: "bytes",
                type: "HexString",
                description: "At most 256 KiB. Empty is allowed only for a zero-length message.",
            },
            {
                name: "fin",
                type: "boolean",
                description: "Finish only after the final fragment. A zero-length message still frames.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-send-error",
        name: "HostJamPeerTransportSendError",
        category: "jam_peer_transport",
        definition: 'export type HostJamPeerTransportSendError = "Closed" | "TooLarge" | "Limit";',
        description: "Failure to send a message.",
        variants: [
            {
                name: "Closed",
                type: '{ tag: "Closed"; value?: undefined }',
                description: "The stream is closed, finished or unknown.",
            },
            {
                name: "TooLarge",
                type: '{ tag: "TooLarge"; value?: undefined }',
                description: "The message exceeds the host's message limit.",
            },
            {
                name: "Limit",
                type: '{ tag: "Limit"; value?: undefined }',
                description: "The per-connection buffer is full.",
            },
        ],
    },
    {
        id: "host-jam-peer-transport-send-request",
        name: "HostJamPeerTransportSendRequest",
        category: "jam_peer_transport",
        definition: "export interface HostJamPeerTransportSendRequest {\n  stream: number;\n  message: HexString;\n  fin: boolean;\n}",
        description: "Send one framed message; the host adds the `u32` little-endian length.",
        fields: [
            {
                name: "stream",
                type: "number",
                description: "Stream returned by `open` or reported by an `Accepted` event.",
            },
            {
                name: "message",
                type: "HexString",
                description: "Message bytes without length prefix.",
            },
            {
                name: "fin",
                type: "boolean",
                description: "Finish the send side after this message. With an empty message, send\nonly FIN; empty nonterminal messages retain their zero-length prefix.",
            },
        ],
    },
    {
        id: "host-local-storage-change-item",
        name: "HostLocalStorageChangeItem",
        category: "local_storage",
        definition: "export interface HostLocalStorageChangeItem {\n  value?: HexString;\n}",
        description: "A change to a subscribed storage key, pushed to the subscriber.",
        fields: [
            {
                name: "value",
                type: "HexString | undefined",
                description: "Value after the change. `Some` on write, `None` after clear.",
            },
        ],
    },
    {
        id: "host-local-storage-clear-request",
        name: "HostLocalStorageClearRequest",
        category: "local_storage",
        definition: "export interface HostLocalStorageClearRequest {\n  key: string;\n}",
        description: "Request to clear a local storage key.",
        fields: [
            {
                name: "key",
                type: "string",
                description: "Storage key to clear.",
            },
        ],
    },
    {
        id: "host-local-storage-read-error",
        name: "HostLocalStorageReadError",
        category: "local_storage",
        definition: 'export type HostLocalStorageReadError =\n  | { tag: "Full"; value?: undefined }\n  | { tag: "AccessNotGranted"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Local storage read failure.",
        variants: [
            {
                name: "Full",
                type: '{ tag: "Full"; value?: undefined }',
                description: "Storage quota exceeded.",
            },
            {
                name: "AccessNotGranted",
                type: '{ tag: "AccessNotGranted"; value?: undefined }',
                description: "The addressed storage belongs to another product that has not granted\nthis caller the `storage` scope.\n\nOne variant answers every reason: the product does not resolve, it\npublished no manifest, or its manifest grants this caller nothing.\nDistinguishing them would make the call a probe for which products exist\nand which hold data.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-local-storage-read-request",
        name: "HostLocalStorageReadRequest",
        category: "local_storage",
        definition: "export interface HostLocalStorageReadRequest {\n  product?: string;\n  key: string;\n}",
        description: "Request to read a local storage value.\n\nStorage is private by default: `product: None` addresses the caller's own\nstorage, which is what every v0.1 read resolved to. Naming another product\nreads that product's storage instead, and succeeds only if that product's\nmanifest grants this caller the `storage` scope.",
        fields: [
            {
                name: "product",
                type: "string | undefined",
                description: "Product whose storage is read. `None`, or the caller's own id, means the\ncaller, and consults no grant.",
            },
            {
                name: "key",
                type: "string",
                description: "Storage key to read.",
            },
        ],
    },
    {
        id: "host-local-storage-read-response",
        name: "HostLocalStorageReadResponse",
        category: "local_storage",
        definition: "export interface HostLocalStorageReadResponse {\n  value?: HexString;\n}",
        description: "Response containing an optional local storage value.",
        fields: [
            {
                name: "value",
                type: "HexString | undefined",
                description: "Stored value, if present.",
            },
        ],
    },
    {
        id: "host-local-storage-subscribe-request",
        name: "HostLocalStorageSubscribeRequest",
        category: "local_storage",
        definition: "export interface HostLocalStorageSubscribeRequest {\n  key: string;\n}",
        description: "Request to subscribe to changes of one local storage key.",
        fields: [
            {
                name: "key",
                type: "string",
                description: "Storage key to observe.",
            },
        ],
    },
    {
        id: "host-local-storage-write-request",
        name: "HostLocalStorageWriteRequest",
        category: "local_storage",
        definition: "export interface HostLocalStorageWriteRequest {\n  key: string;\n  value: HexString;\n}",
        description: "Request to write a value into local storage.",
        fields: [
            {
                name: "key",
                type: "string",
                description: "Storage key to write.",
            },
            {
                name: "value",
                type: "HexString",
                description: "Value to store at the key.",
            },
        ],
    },
    {
        id: "host-locale-localize-timestamps-request",
        name: "HostLocaleLocalizeTimestampsRequest",
        category: "locale",
        definition: "export interface HostLocaleLocalizeTimestampsRequest {\n  timestampsMs: Array<bigint>;\n  languageTag: string;\n  timeZone: string;\n}",
        description: "Convert UTC instants using a snapshot of the host's locale subscription.",
        fields: [
            {
                name: "timestamps_ms",
                type: "Array<bigint>",
                description: "At most 128 Unix millisecond instants, no later than year 9999.",
            },
            {
                name: "language_tag",
                type: "string",
                description: "Language tag from the locale subscription, not a guessed language.",
            },
            {
                name: "time_zone",
                type: "string",
                description: "Time zone from the locale subscription; evaluated separately at each instant.",
            },
        ],
    },
    {
        id: "host-locale-localize-timestamps-response",
        name: "HostLocaleLocalizeTimestampsResponse",
        category: "locale",
        definition: "export interface HostLocaleLocalizeTimestampsResponse {\n  timestamps: Array<HostLocaleLocalizedTimestamp>;\n}",
        description: "Local timestamps in exactly the request's order.",
        fields: [
            {
                name: "timestamps",
                type: "Array<HostLocaleLocalizedTimestamp>",
                description: "One result per requested timestamp; partial success is not returned.",
            },
        ],
    },
    {
        id: "host-locale-localized-timestamp",
        name: "HostLocaleLocalizedTimestamp",
        category: "locale",
        definition: "export interface HostLocaleLocalizedTimestamp {\n  localDate: string;\n  time: string;\n  date: string;\n  dateTime: string;\n}",
        description: "One timestamp's calendar identity and presentation in the requested context.",
        fields: [
            {
                name: "local_date",
                type: "string",
                description: "Gregorian YYYY-MM-DD local date, independent of display language/calendar.",
            },
            {
                name: "time",
                type: "string",
                description: "Localized short time, including the host language's hour-cycle convention.",
            },
            {
                name: "date",
                type: "string",
                description: "Localized date label.",
            },
            {
                name: "date_time",
                type: "string",
                description: "Localized date and time with a time-zone indication for detail views.",
            },
        ],
    },
    {
        id: "host-locale-subscribe-item",
        name: "HostLocaleSubscribeItem",
        category: "locale",
        definition: "export interface HostLocaleSubscribeItem {\n  languageTag: string;\n  timeZone?: string;\n}",
        description: "Host language and local time zone, replaced together when either changes.",
        fields: [
            {
                name: "language_tag",
                type: "string",
                description: "BCP 47 language tag selected by the host.",
            },
            {
                name: "time_zone",
                type: "string | undefined",
                description: "IANA time zone, or absent when the host cannot supply local time.",
            },
        ],
    },
    {
        id: "host-media-add-participant-request",
        name: "HostMediaAddParticipantRequest",
        category: "media",
        definition: "export interface HostMediaAddParticipantRequest {\n  operationId: MediaOperationId;\n  sessionId: MediaSessionId;\n  peer: MediaPeer;\n}",
        description: "Admit an outgoing invitation, not a wait for the remote person's answer.",
        fields: [
            {
                name: "operation_id",
                type: "MediaOperationId",
                description: "Idempotent runtime-wide mutation key.",
            },
            {
                name: "session_id",
                type: "MediaSessionId",
                description: "Owned live session capability.",
            },
            {
                name: "peer",
                type: "MediaPeer",
                description: "Authenticated peer in the same product and network.",
            },
        ],
    },
    {
        id: "host-media-add-participant-response",
        name: "HostMediaAddParticipantResponse",
        category: "media",
        definition: "export interface HostMediaAddParticipantResponse {\n  participant: MediaParticipantSnapshot;\n}",
        description: "Admitted participant, or the current nonterminal participant for a duplicate peer.",
        fields: [
            {
                name: "participant",
                type: "MediaParticipantSnapshot",
                description: "Authoritative participant, initially inviting for a new outbound offer.",
            },
        ],
    },
    {
        id: "host-media-cancel-operation-request",
        name: "HostMediaCancelOperationRequest",
        category: "media",
        definition: "export interface HostMediaCancelOperationRequest {\n  operationId: MediaOperationId;\n}",
        description: "Cancel before commit, or recover the committed outcome if commit won.",
        fields: [
            {
                name: "operation_id",
                type: "MediaOperationId",
                description: "Original key; unknown keys reserve a cancellation tombstone before reply.",
            },
        ],
    },
    {
        id: "host-media-create-session-request",
        name: "HostMediaCreateSessionRequest",
        category: "media",
        definition: "export interface HostMediaCreateSessionRequest {\n  operationId: MediaOperationId;\n  tracks: MediaLocalTracks;\n}",
        description: "Create an owned session without connecting to any peer.",
        fields: [
            {
                name: "operation_id",
                type: "MediaOperationId",
                description: "Idempotent runtime-wide mutation key.",
            },
            {
                name: "tracks",
                type: "MediaLocalTracks",
                description: "Complete initial capture intent, subject to calling and device consent.",
            },
        ],
    },
    {
        id: "host-media-create-session-response",
        name: "HostMediaCreateSessionResponse",
        category: "media",
        definition: "export interface HostMediaCreateSessionResponse {\n  session: MediaSessionSnapshot;\n}",
        description: "Successful session creation.",
        fields: [
            {
                name: "session",
                type: "MediaSessionSnapshot",
                description: "Authoritative ready session.",
            },
        ],
    },
    {
        id: "host-media-end-session-request",
        name: "HostMediaEndSessionRequest",
        category: "media",
        definition: "export interface HostMediaEndSessionRequest {\n  sessionId: MediaSessionId;\n}",
        description: "Idempotent owned-session teardown, never gated on permission or subscriptions.",
        fields: [
            {
                name: "session_id",
                type: "MediaSessionId",
                description: "Previously owned live or terminal session capability.",
            },
        ],
    },
    {
        id: "host-media-error",
        name: "HostMediaError",
        category: "media",
        definition: 'export type HostMediaError =\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "InvalidPeer"; value?: undefined }\n  | { tag: "NetworkMismatch"; value?: undefined }\n  | { tag: "ProductMismatch"; value?: undefined }\n  | { tag: "InvalidHandle"; value?: undefined }\n  | { tag: "SessionEnded"; value?: undefined }\n  | { tag: "IncomingExpired"; value?: undefined }\n  | { tag: "IncomingConsumed"; value?: undefined }\n  | { tag: "SubscriptionRequired"; value?: undefined }\n  | { tag: "CapacityExceeded"; value: { limit: number } }\n  | { tag: "InvalidState"; value?: undefined }\n  | { tag: "InvalidSurface"; value?: undefined }\n  | { tag: "StaleViewport"; value: { currentRevision: bigint } }\n  | { tag: "StaleLayout"; value: { currentRevision: bigint } }\n  | { tag: "SurfaceUnavailable"; value?: undefined }\n  | { tag: "DeviceUnavailable"; value?: undefined }\n  | { tag: "CaptureCancelled"; value?: undefined }\n  | { tag: "TimedOut"; value?: undefined }\n  | { tag: "EventOverflow"; value?: undefined }\n  | { tag: "InvalidOperation"; value?: undefined }\n  | { tag: "OperationConflict"; value?: undefined }\n  | { tag: "OperationCancelled"; value?: undefined }\n  | { tag: "ResourceExhausted"; value: { resource: MediaResource } }\n;',
        description: "Bounded public domain errors. Permission denial and unsupported service use\nframework CallError variants. Never attach backend/device/transport strings.",
        variants: [
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "Calling connectivity is unavailable.",
            },
            {
                name: "InvalidPeer",
                type: '{ tag: "InvalidPeer"; value?: undefined }',
                description: "Peer identity is malformed or unauthenticated.",
            },
            {
                name: "NetworkMismatch",
                type: '{ tag: "NetworkMismatch"; value?: undefined }',
                description: "Peer belongs to another network namespace.",
            },
            {
                name: "ProductMismatch",
                type: '{ tag: "ProductMismatch"; value?: undefined }',
                description: "Peer belongs to another canonical product.",
            },
            {
                name: "InvalidHandle",
                type: '{ tag: "InvalidHandle"; value?: undefined }',
                description: "Random and unowned handles are indistinguishable.",
            },
            {
                name: "SessionEnded",
                type: '{ tag: "SessionEnded"; value?: undefined }',
                description: "Owned session is terminal.",
            },
            {
                name: "IncomingExpired",
                type: '{ tag: "IncomingExpired"; value?: undefined }',
                description: "Incoming offer expired or was cancelled.",
            },
            {
                name: "IncomingConsumed",
                type: '{ tag: "IncomingConsumed"; value?: undefined }',
                description: "Incoming offer was already claimed.",
            },
            {
                name: "SubscriptionRequired",
                type: '{ tag: "SubscriptionRequired"; value?: undefined }',
                description: "No runtime listener has an initial snapshot enqueued.",
            },
            {
                name: "CapacityExceeded",
                type: '{ tag: "CapacityExceeded"; value: { limit: number } }',
                description: "Live endpoint capacity would be exceeded before any signaling.",
            },
            {
                name: "InvalidState",
                type: '{ tag: "InvalidState"; value?: undefined }',
                description: "Mutation is invalid or superseded by a newer admitted intent.",
            },
            {
                name: "InvalidSurface",
                type: '{ tag: "InvalidSurface"; value?: undefined }',
                description: "Invalid surface set, including conflicting reuse of a layout revision.",
            },
            {
                name: "StaleViewport",
                type: '{ tag: "StaleViewport"; value: { currentRevision: bigint } }',
                description: "Submitted viewport transform is no longer current.",
            },
            {
                name: "StaleLayout",
                type: '{ tag: "StaleLayout"; value: { currentRevision: bigint } }',
                description: "Submitted layout revision predates the committed or queued layout.",
            },
            {
                name: "SurfaceUnavailable",
                type: '{ tag: "SurfaceUnavailable"; value?: undefined }',
                description: "No authorized rendering attachment is available.",
            },
            {
                name: "DeviceUnavailable",
                type: '{ tag: "DeviceUnavailable"; value?: undefined }',
                description: "A required capture device is currently unavailable.",
            },
            {
                name: "CaptureCancelled",
                type: '{ tag: "CaptureCancelled"; value?: undefined }',
                description: "User cancelled the trusted screen picker.",
            },
            {
                name: "TimedOut",
                type: '{ tag: "TimedOut"; value?: undefined }',
                description: "Host operation or consent deadline elapsed; late work cannot commit.",
            },
            {
                name: "EventOverflow",
                type: '{ tag: "EventOverflow"; value?: undefined }',
                description: "Listener queue overflowed; resubscribe for an atomic fresh snapshot.",
            },
            {
                name: "InvalidOperation",
                type: '{ tag: "InvalidOperation"; value?: undefined }',
                description: "No operation exists for the queried key in this runtime.",
            },
            {
                name: "OperationConflict",
                type: '{ tag: "OperationConflict"; value?: undefined }',
                description: "Same key was previously bound to a different request.",
            },
            {
                name: "OperationCancelled",
                type: '{ tag: "OperationCancelled"; value?: undefined }',
                description: "Cancellation tombstone prevents the mutation from acting.",
            },
            {
                name: "ResourceExhausted",
                type: '{ tag: "ResourceExhausted"; value: { resource: MediaResource } }',
                description: "A finite runtime budget would be exceeded before effects begin.",
            },
        ],
    },
    {
        id: "host-media-get-operation-request",
        name: "HostMediaGetOperationRequest",
        category: "media",
        definition: "export interface HostMediaGetOperationRequest {\n  operationId: MediaOperationId;\n}",
        description: "Recover the exact outcome of a potentially lost mutation response.",
        fields: [
            {
                name: "operation_id",
                type: "MediaOperationId",
                description: "Original mutation key; unknown keys return InvalidOperation.",
            },
        ],
    },
    {
        id: "host-media-remove-participant-request",
        name: "HostMediaRemoveParticipantRequest",
        category: "media",
        definition: "export interface HostMediaRemoveParticipantRequest {\n  sessionId: MediaSessionId;\n  participantId: MediaParticipantId;\n}",
        description: "Idempotently remove a known participant, even after subscription or grant loss.",
        fields: [
            {
                name: "session_id",
                type: "MediaSessionId",
                description: "Owning session capability.",
            },
            {
                name: "participant_id",
                type: "MediaParticipantId",
                description: "Previously owned participant capability, live or terminal.",
            },
        ],
    },
    {
        id: "host-media-respond-incoming-request",
        name: "HostMediaRespondIncomingRequest",
        category: "media",
        definition: "export interface HostMediaRespondIncomingRequest {\n  incomingId: MediaIncomingId;\n  decision: MediaIncomingDecision;\n}",
        description: "Decide a single-use offer; a peer address cannot substitute for its capability.",
        fields: [
            {
                name: "incoming_id",
                type: "MediaIncomingId",
                description: "Owned, authenticated incoming capability.",
            },
            {
                name: "decision",
                type: "MediaIncomingDecision",
                description: "Refusal or operation-correlated acceptance.",
            },
        ],
    },
    {
        id: "host-media-set-local-tracks-request",
        name: "HostMediaSetLocalTracksRequest",
        category: "media",
        definition: "export interface HostMediaSetLocalTracksRequest {\n  operationId: MediaOperationId;\n  sessionId: MediaSessionId;\n  tracks: MediaLocalTracks;\n}",
        description: "Replace capture intent. Admission orders changes before asynchronous consent;\nnewer intent cancels older uncommitted work, whose late capture is released.",
        fields: [
            {
                name: "operation_id",
                type: "MediaOperationId",
                description: "Idempotent runtime-wide mutation key.",
            },
            {
                name: "session_id",
                type: "MediaSessionId",
                description: "Owned live session capability.",
            },
            {
                name: "tracks",
                type: "MediaLocalTracks",
                description: "Complete replacement intent; all-off remains allowed without a listener.",
            },
        ],
    },
    {
        id: "host-media-set-local-tracks-response",
        name: "HostMediaSetLocalTracksResponse",
        category: "media",
        definition: "export interface HostMediaSetLocalTracksResponse {\n  session: MediaSessionSnapshot;\n}",
        description: "Successful capture intent update; actual tracks may still be starting.",
        fields: [
            {
                name: "session",
                type: "MediaSessionSnapshot",
                description: "Authoritative session with the newly committed intent.",
            },
        ],
    },
    {
        id: "host-media-set-surfaces-request",
        name: "HostMediaSetSurfacesRequest",
        category: "media",
        definition: "export interface HostMediaSetSurfacesRequest {\n  sessionId: MediaSessionId;\n  viewportRevision: bigint;\n  layoutRevision: bigint;\n  surfaces: Array<MediaSurface>;\n}",
        description: "Atomically replace the complete session layout at one compositor frame.\nValidate every entry before queueing. A viewport change discards the entire\nstale queued set, and teardown overrides all pending layouts.",
        fields: [
            {
                name: "session_id",
                type: "MediaSessionId",
                description: "Owned live session capability.",
            },
            {
                name: "viewport_revision",
                type: "bigint",
                description: "Current authorized attachment/transform revision.",
            },
            {
                name: "layout_revision",
                type: "bigint",
                description: "Product-monotonic session revision; identical current retries succeed.",
            },
            {
                name: "surfaces",
                type: "Array<MediaSurface>",
                description: "Complete set with unique surface keys; an empty set clears pictures.",
            },
        ],
    },
    {
        id: "host-media-set-surfaces-response",
        name: "HostMediaSetSurfacesResponse",
        category: "media",
        definition: "export interface HostMediaSetSurfacesResponse {\n  layoutRevision: bigint;\n}",
        description: "Acknowledges an atomic queued commit, not immunity from viewport changes.",
        fields: [
            {
                name: "layout_revision",
                type: "bigint",
                description: "Accepted product layout revision.",
            },
        ],
    },
    {
        id: "host-native-chat-acknowledgment",
        name: "HostNativeChatAcknowledgment",
        category: "account",
        definition: "export interface HostNativeChatAcknowledgment {\n  peerIdentity: HexString;\n  requestId: string;\n  responseCode: number;\n}",
        description: "A peer's native delivery acknowledgment, not a payment-clearing receipt.",
        fields: [
            {
                name: "peer_identity",
                type: "HexString",
                description: "Authenticated acknowledging identity.",
            },
            {
                name: "request_id",
                type: "string",
                description: "Acknowledged native request identifier.",
            },
            {
                name: "response_code",
                type: "number",
                description: "Native response code; zero denotes successful delivery processing.",
            },
        ],
    },
    {
        id: "host-native-chat-attachment",
        name: "HostNativeChatAttachment",
        category: "account",
        definition: "export interface HostNativeChatAttachment {\n  attachmentId: HexString;\n  metadata: HostNativeChatAttachmentMetadata;\n  state: HostNativeChatAttachmentState;\n}",
        description: "Public attachment handle; only the Host can resolve its private backing.",
        fields: [
            {
                name: "attachment_id",
                type: "HexString",
                description: "Opaque handle scoped to the current wallet, network and calling product.",
            },
            {
                name: "metadata",
                type: "HostNativeChatAttachmentMetadata",
                description: "Non-secret native metadata.",
            },
            {
                name: "state",
                type: "HostNativeChatAttachmentState",
                description: "Current durable transfer progress.",
            },
        ],
    },
    {
        id: "host-native-chat-attachment-kind",
        name: "HostNativeChatAttachmentKind",
        category: "account",
        definition: 'export type HostNativeChatAttachmentKind =\n  | { tag: "File"; value?: undefined }\n  | { tag: "Image"; value: { width: number; height: number; thumbnail?: HexString } }\n  | { tag: "Video"; value: { durationSeconds: number; thumbnail?: HexString } }\n;',
        description: "Public native media metadata; thumbnails are BlurHash text, not executable images.",
        variants: [
            {
                name: "File",
                type: '{ tag: "File"; value?: undefined }',
                description: "A general document or other opaque file.",
            },
            {
                name: "Image",
                type: '{ tag: "Image"; value: { width: number; height: number; thumbnail?: HexString } }',
                description: "An image with native dimensions and an optional UTF-8 BlurHash.",
            },
            {
                name: "Video",
                type: '{ tag: "Video"; value: { durationSeconds: number; thumbnail?: HexString } }',
                description: "A video with native duration and an optional UTF-8 BlurHash.",
            },
        ],
    },
    {
        id: "host-native-chat-attachment-metadata",
        name: "HostNativeChatAttachmentMetadata",
        category: "account",
        definition: "export interface HostNativeChatAttachmentMetadata {\n  mimeType: string;\n  sizeBytes: number;\n  kind: HostNativeChatAttachmentKind;\n}",
        description: "Safe attachment description, independent of private transfer credentials.",
        fields: [
            {
                name: "mime_type",
                type: "string",
                description: "Validated media type; it does not authorize execution or network loading.",
            },
            {
                name: "size_bytes",
                type: "number",
                description: "Exact native file size, verified against the downloaded root and chunks.",
            },
            {
                name: "kind",
                type: "HostNativeChatAttachmentKind",
                description: "General file, image or video metadata.",
            },
        ],
    },
    {
        id: "host-native-chat-attachment-state",
        name: "HostNativeChatAttachmentState",
        category: "account",
        definition: 'export type HostNativeChatAttachmentState =\n  | { tag: "Preparing"; value?: undefined }\n  | { tag: "Uploading"; value: { uploadedBytes: number } }\n  | { tag: "Downloading"; value: { downloadedBytes: number } }\n  | { tag: "Ready"; value?: undefined }\n  | { tag: "Recovering"; value?: undefined }\n;',
        description: "Durable transfer progress, distinct from message delivery acknowledgment.",
        variants: [
            {
                name: "Preparing",
                type: '{ tag: "Preparing"; value?: undefined }',
                description: "The Host is securing an immutable selected source.",
            },
            {
                name: "Uploading",
                type: '{ tag: "Uploading"; value: { uploadedBytes: number } }',
                description: "Native HOP entries are being uploaded.",
            },
            {
                name: "Downloading",
                type: '{ tag: "Downloading"; value: { downloadedBytes: number } }',
                description: "Verified file bytes are being committed to private local storage.",
            },
            {
                name: "Ready",
                type: '{ tag: "Ready"; value?: undefined }',
                description: "Complete verified bytes are available through trusted Host presentation.",
            },
            {
                name: "Recovering",
                type: '{ tag: "Recovering"; value?: undefined }',
                description: "An interrupted transfer retains its exact credentials and progress for retry.",
            },
        ],
    },
    {
        id: "host-native-chat-binding",
        name: "HostNativeChatBinding",
        category: "account",
        definition: "export interface HostNativeChatBinding {\n  peerIdentity: HexString;\n  peerChatPublicKey: HexString;\n  identityProof: HexString;\n}",
        description: "Peer cryptographic identity independently resolved and bound by the Host.",
        fields: [
            {
                name: "peer_identity",
                type: "HexString",
                description: "Authenticated peer root identity.",
            },
            {
                name: "peer_chat_public_key",
                type: "HexString",
                description: "Peer identity-level native Chat encryption key.",
            },
            {
                name: "identity_proof",
                type: "HexString",
                description: "Identity proof used in the native invitation handshake.",
            },
        ],
    },
    {
        id: "host-native-chat-device",
        name: "HostNativeChatDevice",
        category: "account",
        definition: "export interface HostNativeChatDevice {\n  identityAccountId: HexString;\n  identityChatPublicKey: HexString;\n  productAccount: ProductAccountId;\n  accountId: HexString;\n  chatPublicKey: HexString;\n}",
        description: "The Host-owned device's public identity and statement-signing account.",
        fields: [
            {
                name: "identity_account_id",
                type: "HexString",
                description: "Wallet identity on the configured People chain.",
            },
            {
                name: "identity_chat_public_key",
                type: "HexString",
                description: "Wallet identity's public X25519 key.",
            },
            {
                name: "product_account",
                type: "ProductAccountId",
                description: "Product account used to obtain a statement-store allowance for this device.",
            },
            {
                name: "account_id",
                type: "HexString",
                description: "Public statement signer for the Host-owned device.",
            },
            {
                name: "chat_public_key",
                type: "HexString",
                description: "Public X25519 key; its secret never leaves the Host.",
            },
        ],
    },
    {
        id: "host-native-chat-invitation",
        name: "HostNativeChatInvitation",
        category: "account",
        definition: "export interface HostNativeChatInvitation {\n  invitationId: HexString;\n  peerIdentity: HexString;\n  username?: string;\n  timestamp: bigint;\n  text: string;\n}",
        description: "An authenticated invitation awaiting the user's Chat decision.",
        fields: [
            {
                name: "invitation_id",
                type: "HexString",
                description: "Host-generated stable invitation identifier.",
            },
            {
                name: "peer_identity",
                type: "HexString",
                description: "Authenticated sender identity.",
            },
            {
                name: "username",
                type: "string | undefined",
                description: "Host-resolved sender username, when available.",
            },
            {
                name: "timestamp",
                type: "bigint",
                description: "Authenticated native invitation timestamp in milliseconds.",
            },
            {
                name: "text",
                type: "string",
                description: "Ordinary initial text, never an embedded payment or control message.",
            },
        ],
    },
    {
        id: "host-native-chat-messages",
        name: "HostNativeChatMessages",
        category: "account",
        definition: "export interface HostNativeChatMessages {\n  peerIdentity: HexString;\n  incoming: boolean;\n  requestId: string;\n  messages: Array<HexString>;\n}",
        description: "Safe ordinary messages from one authenticated native request.",
        fields: [
            {
                name: "peer_identity",
                type: "HexString",
                description: "Authenticated counterparty identity.",
            },
            {
                name: "incoming",
                type: "boolean",
                description: "Whether the peer sent these messages; false also covers our welcome text.",
            },
            {
                name: "request_id",
                type: "string",
                description: "Native request identifier, retained for message-delivery correlation.",
            },
            {
                name: "messages",
                type: "Array<HexString>",
                description: "Native message encodings after custody-sensitive content is removed.",
            },
        ],
    },
    {
        id: "host-native-chat-migration-invitation",
        name: "HostNativeChatMigrationInvitation",
        category: "account",
        definition: "export interface HostNativeChatMigrationInvitation {\n  invitationId: HexString;\n  requestId: string;\n}",
        description: "Native request identity needed to answer a migrated legacy invitation.",
        fields: [
            {
                name: "invitation_id",
                type: "HexString",
                description: "Invitation handle in the accompanying legacy public view.",
            },
            {
                name: "request_id",
                type: "string",
                description: "Original native request identity to acknowledge when answering.",
            },
        ],
    },
    {
        id: "host-native-chat-open-page",
        name: "HostNativeChatOpenPage",
        category: "account",
        definition: "export interface HostNativeChatOpenPage {\n  openId: HexString;\n  cursor: number;\n  nextCursor?: number;\n}",
        description: "Continuation metadata for a bounded page of authenticated incoming plaintext.",
        fields: [
            {
                name: "open_id",
                type: "HexString",
                description: "Opaque identifier of the authenticated opening operation.",
            },
            {
                name: "cursor",
                type: "number",
                description: "Cursor identifying this page.",
            },
            {
                name: "next_cursor",
                type: "number | undefined",
                description: "Cursor to request next; absent when the authenticated batch is complete.",
            },
        ],
    },
    {
        id: "host-native-chat-opened",
        name: "HostNativeChatOpened",
        category: "account",
        definition: "export interface HostNativeChatOpened {\n  peerIdentity: HexString;\n  senderAccountId: HexString;\n  route: HostNativeChatRoute;\n  plaintext: HexString;\n}",
        description: "Authenticated incoming native plaintext, potentially containing incoming coin keys.",
        fields: [
            {
                name: "peer_identity",
                type: "HexString",
                description: "Authenticated peer root identity, never the local wallet's own identity.",
            },
            {
                name: "sender_account_id",
                type: "HexString",
                description: "Account that signed the accepted native statement.",
            },
            {
                name: "route",
                type: "HostNativeChatRoute",
                description: "Authenticated native context of the incoming statement.",
            },
            {
                name: "plaintext",
                type: "HexString",
                description: "Native invitation or tagged request/response plaintext; never outgoing payment memos.",
            },
        ],
    },
    {
        id: "host-native-chat-payment",
        name: "HostNativeChatPayment",
        category: "account",
        definition: "export interface HostNativeChatPayment {\n  operationId: HexString;\n  requestId: string;\n  messageId: string;\n  timestamp: bigint;\n  peerIdentity: HexString;\n  direction: HostNativeChatPaymentDirection;\n  amountCents: bigint;\n  state: HostNativeChatPaymentState;\n}",
        description: "A product-visible payment card; it contains no spendable memo material.",
        fields: [
            {
                name: "operation_id",
                type: "HexString",
                description: "Durable, product-scoped operation identifier.",
            },
            {
                name: "request_id",
                type: "string",
                description: "Caller request id for outgoing payments; native request id for incoming ones.",
            },
            {
                name: "message_id",
                type: "string",
                description: "Native message id used to place the payment in conversation history.",
            },
            {
                name: "timestamp",
                type: "bigint",
                description: "Native message timestamp in milliseconds.",
            },
            {
                name: "peer_identity",
                type: "HexString",
                description: "Counterparty identity authenticated by the Host.",
            },
            {
                name: "direction",
                type: "HostNativeChatPaymentDirection",
                description: "Incoming or outgoing relative to the current wallet.",
            },
            {
                name: "amount_cents",
                type: "bigint",
                description: "Exact requested/received value in cents.",
            },
            {
                name: "state",
                type: "HostNativeChatPaymentState",
                description: "Durable transport/clearing state.",
            },
        ],
    },
    {
        id: "host-native-chat-payment-direction",
        name: "HostNativeChatPaymentDirection",
        category: "account",
        definition: 'export type HostNativeChatPaymentDirection = "Outgoing" | "Incoming";',
        description: "Payment direction relative to the current wallet.",
        variants: [
            {
                name: "Outgoing",
                type: '{ tag: "Outgoing"; value?: undefined }',
                description: "An explicitly approved debit from the user's main purse.",
            },
            {
                name: "Incoming",
                type: '{ tag: "Incoming"; value?: undefined }',
                description: "A received memo being claimed into the user's main purse.",
            },
        ],
    },
    {
        id: "host-native-chat-payment-failure",
        name: "HostNativeChatPaymentFailure",
        category: "account",
        definition: 'export type HostNativeChatPaymentFailure = "Cancelled" | "InsufficientBalance" | "AlreadySpent" | "InvalidMemo" | "ChainRejected";',
        description: "Public, non-secret payment failure categories.",
        variants: [
            {
                name: "Cancelled",
                type: '{ tag: "Cancelled"; value?: undefined }',
                description: "No transaction or memo was accepted and the operation was cancelled.",
            },
            {
                name: "InsufficientBalance",
                type: '{ tag: "InsufficientBalance"; value?: undefined }',
                description: "The wallet could not fund the approved amount and maximum debit.",
            },
            {
                name: "AlreadySpent",
                type: '{ tag: "AlreadySpent"; value?: undefined }',
                description: "Received funds were already spent somewhere other than this claim.",
            },
            {
                name: "InvalidMemo",
                type: '{ tag: "InvalidMemo"; value?: undefined }',
                description: "The received memo was invalid for the native Coinage protocol.",
            },
            {
                name: "ChainRejected",
                type: '{ tag: "ChainRejected"; value?: undefined }',
                description: "A finalized transaction failed without completing the intended payment.",
            },
        ],
    },
    {
        id: "host-native-chat-payment-state",
        name: "HostNativeChatPaymentState",
        category: "account",
        definition: 'export type HostNativeChatPaymentState =\n  | { tag: "Preparing"; value?: undefined }\n  | { tag: "Delivering"; value?: undefined }\n  | { tag: "Delivered"; value?: undefined }\n  | { tag: "Claiming"; value?: undefined }\n  | { tag: "PartiallyCleared"; value: { clearedCents: bigint } }\n  | { tag: "Cleared"; value?: undefined }\n  | { tag: "Recovering"; value?: undefined }\n  | { tag: "Failed"; value: { reason: HostNativeChatPaymentFailure } }\n;',
        description: "Durable payment state. Delivery and on-chain clearing are deliberately distinct.",
        variants: [
            {
                name: "Preparing",
                type: '{ tag: "Preparing"; value?: undefined }',
                description: "Approved inputs are reserved; required split/unload work is in progress.",
            },
            {
                name: "Delivering",
                type: '{ tag: "Delivering"; value?: undefined }',
                description: "The encrypted memo is durable and transport delivery is being retried.",
            },
            {
                name: "Delivered",
                type: '{ tag: "Delivered"; value?: undefined }',
                description: "The peer acknowledged the memo; settlement has not yet been established.",
            },
            {
                name: "Claiming",
                type: '{ tag: "Claiming"; value?: undefined }',
                description: "Received secrets are durably held while their claim is in progress.",
            },
            {
                name: "PartiallyCleared",
                type: '{ tag: "PartiallyCleared"; value: { clearedCents: bigint } }',
                description: "Some, but not all, of the payment has been observed clearing on chain.",
            },
            {
                name: "Cleared",
                type: '{ tag: "Cleared"; value?: undefined }',
                description: "The complete payment has been verified at chain finality.",
            },
            {
                name: "Recovering",
                type: '{ tag: "Recovering"; value?: undefined }',
                description: "An ambiguous effect is retained for reconciliation; inputs remain reserved.",
            },
            {
                name: "Failed",
                type: '{ tag: "Failed"; value: { reason: HostNativeChatPaymentFailure } }',
                description: "A definitive failure; the Host has reconciled any possible prior effects.",
            },
        ],
    },
    {
        id: "host-native-chat-peer",
        name: "HostNativeChatPeer",
        category: "account",
        definition: "export interface HostNativeChatPeer {\n  identityAccountId: HexString;\n  username?: string;\n  devices: Array<HostNativeChatPeerDevice>;\n  incomingChannels: Array<HexString>;\n  readyForPayments: boolean;\n}",
        description: "Public conversation state; products cannot write this roster back to the Host.",
        fields: [
            {
                name: "identity_account_id",
                type: "HexString",
                description: "Recipient wallet identity.",
            },
            {
                name: "username",
                type: "string | undefined",
                description: "Username resolved by the Host, if currently available.",
            },
            {
                name: "devices",
                type: "Array<HostNativeChatPeerDevice>",
                description: "Devices admitted by authenticated native invitation/control messages.",
            },
            {
                name: "incoming_channels",
                type: "Array<HexString>",
                description: "Native session topics for subscriptions, not request/response channel hashes.",
            },
            {
                name: "ready_for_payments",
                type: "boolean",
                description: "Whether establishment and legacy-device revocation have been acknowledged.",
            },
        ],
    },
    {
        id: "host-native-chat-peer-device",
        name: "HostNativeChatPeerDevice",
        category: "account",
        definition: "export interface HostNativeChatPeerDevice {\n  accountId: HexString;\n  chatPublicKey: HexString;\n}",
        description: "Public metadata for one authenticated remote device.",
        fields: [
            {
                name: "account_id",
                type: "HexString",
                description: "Remote device's statement signer.",
            },
            {
                name: "chat_public_key",
                type: "HexString",
                description: "Remote device's authenticated public X25519 key.",
            },
        ],
    },
    {
        id: "host-native-chat-prepared",
        name: "HostNativeChatPrepared",
        category: "account",
        definition: "export interface HostNativeChatPrepared {\n  statement: SignedStatement;\n  peerIdentity: HexString;\n  requestId: string;\n  requiresAck: boolean;\n  clientRequestId?: string;\n}",
        description: "Signed ciphertext with the native identity required for durable product delivery.",
        fields: [
            {
                name: "statement",
                type: "SignedStatement",
                description: "Exact signed ciphertext to submit again when retrying delivery.",
            },
            {
                name: "peer_identity",
                type: "HexString",
                description: "Authenticated recipient root identity.",
            },
            {
                name: "request_id",
                type: "string",
                description: "Native request identity used to correlate delivery acknowledgments.",
            },
            {
                name: "requires_ack",
                type: "boolean",
                description: "Whether delivery remains pending until a native peer acknowledgment arrives.",
            },
            {
                name: "client_request_id",
                type: "string | undefined",
                description: "Original product intent id for correlating migrated pending UI, when retained.",
            },
        ],
    },
    {
        id: "host-native-chat-rich-message",
        name: "HostNativeChatRichMessage",
        category: "account",
        definition: "export interface HostNativeChatRichMessage {\n  peerIdentity: HexString;\n  incoming: boolean;\n  requestId: string;\n  messageId: string;\n  timestamp: bigint;\n  kind: HostNativeChatRichMessageKind;\n  text?: string;\n  attachments: Array<HostNativeChatAttachment>;\n}",
        description: "Authenticated rich content after private file capabilities have been removed.",
        fields: [
            {
                name: "peer_identity",
                type: "HexString",
                description: "Authenticated conversation identity.",
            },
            {
                name: "incoming",
                type: "boolean",
                description: "Whether the remote peer authored this content.",
            },
            {
                name: "request_id",
                type: "string",
                description: "Native request id used for delivery acknowledgment.",
            },
            {
                name: "message_id",
                type: "string",
                description: "Native id of this message or edit event.",
            },
            {
                name: "timestamp",
                type: "bigint",
                description: "Native timestamp in milliseconds.",
            },
            {
                name: "kind",
                type: "HostNativeChatRichMessageKind",
                description: "New message, reply or edit; authorship checks still apply to edits.",
            },
            {
                name: "text",
                type: "string | undefined",
                description: "Ordinary optional text.",
            },
            {
                name: "attachments",
                type: "Array<HostNativeChatAttachment>",
                description: "Opaque file handles and safe metadata, never native file references.",
            },
        ],
    },
    {
        id: "host-native-chat-rich-message-kind",
        name: "HostNativeChatRichMessageKind",
        category: "account",
        definition: 'export type HostNativeChatRichMessageKind =\n  | { tag: "Message"; value?: undefined }\n  | { tag: "Reply"; value: { messageId: string } }\n  | { tag: "Edited"; value: { messageId: string } }\n;',
        description: "Native rich-content timeline operation.",
        variants: [
            {
                name: "Message",
                type: '{ tag: "Message"; value?: undefined }',
                description: "A new ordinary rich message.",
            },
            {
                name: "Reply",
                type: '{ tag: "Reply"; value: { messageId: string } }',
                description: "A new rich message replying to an earlier message.",
            },
            {
                name: "Edited",
                type: '{ tag: "Edited"; value: { messageId: string } }',
                description: "A replacement of the same author's earlier rich content.",
            },
        ],
    },
    {
        id: "host-native-chat-route",
        name: "HostNativeChatRoute",
        category: "account",
        definition: 'export type HostNativeChatRoute = "Invitation" | "Identity" | "Device";',
        description: "The authenticated native encryption and statement-routing context.",
        variants: [
            {
                name: "Invitation",
                type: '{ tag: "Invitation"; value?: undefined }',
                description: "A native invitation addressed to a peer identity.",
            },
            {
                name: "Identity",
                type: '{ tag: "Identity"; value?: undefined }',
                description: "Native identity transport used for establishment and device admission.",
            },
            {
                name: "Device",
                type: '{ tag: "Device"; value?: undefined }',
                description: "Native transport between admitted Chat devices.",
            },
        ],
    },
    {
        id: "host-native-chat-state-page",
        name: "HostNativeChatStatePage",
        category: "account",
        definition: "export interface HostNativeChatStatePage {\n  stateId: HexString;\n  cursor: number;\n  nextCursor?: number;\n}",
        description: "Continuation metadata for a bounded page of a stable public state snapshot.",
        fields: [
            {
                name: "state_id",
                type: "HexString",
                description: "Opaque identifier of the Host-retained public state snapshot.",
            },
            {
                name: "cursor",
                type: "number",
                description: "Cursor identifying this page.",
            },
            {
                name: "next_cursor",
                type: "number | undefined",
                description: "Cursor to request next; absent when the snapshot is complete.",
            },
        ],
    },
    {
        id: "host-navigate-to-error",
        name: "HostNavigateToError",
        category: "system",
        definition: 'export type HostNavigateToError =\n  | { tag: "PermissionDenied"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error from [`crate::api::System::navigate_to`].",
        variants: [
            {
                name: "PermissionDenied",
                type: '{ tag: "PermissionDenied"; value?: undefined }',
                description: "The target host is not authorized for outbound access: the user answered\nno to the prompt, a stored decision already refused it, or no prompt\ncould be put to the user.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-navigate-to-request",
        name: "HostNavigateToRequest",
        category: "system",
        definition: "export interface HostNavigateToRequest {\n  url: string;\n}",
        description: "Request to navigate the host to an external URL.",
        fields: [
            {
                name: "url",
                type: "string",
                description: "URL to open.",
            },
        ],
    },
    {
        id: "host-notification-acknowledge-receiver-event-request",
        name: "HostNotificationAcknowledgeReceiverEventRequest",
        category: "notifications",
        definition: "export interface HostNotificationAcknowledgeReceiverEventRequest {\n  sequence: bigint;\n}",
        description: "Acknowledge a durable event after application handling.",
        fields: [
            {
                name: "sequence",
                type: "bigint",
                description: "Durable event sequence.",
            },
        ],
    },
    {
        id: "host-notification-disable-receiver-request",
        name: "HostNotificationDisableReceiverRequest",
        category: "notifications",
        definition: "export interface HostNotificationDisableReceiverRequest {\n  expectedRevision: bigint;\n}",
        description: "Disable locally without awaiting transport revocation.",
        fields: [
            {
                name: "expected_revision",
                type: "bigint",
                description: "Revision observed by the caller.",
            },
        ],
    },
    {
        id: "host-notification-receipt-result",
        name: "HostNotificationReceiptResult",
        category: "notifications",
        definition: "export interface HostNotificationReceiptResult {\n  displayed: boolean;\n  displayPending: boolean;\n}",
        description: "Actual display outcome after recording a receipt, distinct from enrollment ACKs.",
        fields: [
            {
                name: "displayed",
                type: "boolean",
                description: "An OS display was positively confirmed by the host or product.",
            },
            {
                name: "display_pending",
                type: "boolean",
                description: "A display is reserved but unconfirmed; do not start a competing fallback.\nExplicit failure cancels the reservation; unknown outcomes remain pending until expiry.",
            },
        ],
    },
    {
        id: "host-notification-receiver-events-request",
        name: "HostNotificationReceiverEventsRequest",
        category: "notifications",
        definition: "export interface HostNotificationReceiverEventsRequest {\n  afterSequence: bigint;\n}",
        description: "Poll durable events without creating a UI-lifetime subscription.",
        fields: [
            {
                name: "after_sequence",
                type: "bigint",
                description: "Return only events after this sequence.",
            },
        ],
    },
    {
        id: "host-notification-receiver-status",
        name: "HostNotificationReceiverStatus",
        category: "notifications",
        definition: "export interface HostNotificationReceiverStatus {\n  supported: boolean;\n  osPermission: boolean;\n  consent: boolean;\n  enabled: boolean;\n  revision: bigint;\n  syncPending: boolean;\n  transportReady: boolean;\n}",
        description: "Receiving support, consent and durable synchronization state.",
        fields: [
            {
                name: "supported",
                type: "boolean",
                description: "Whether this host supplies trusted receiving authority.",
            },
            {
                name: "os_permission",
                type: "boolean",
                description: "Current OS permission for visible notifications.",
            },
            {
                name: "consent",
                type: "boolean",
                description: "Whether current authority and watches have receiving consent.",
            },
            {
                name: "enabled",
                type: "boolean",
                description: "Whether receiving is locally enabled.",
            },
            {
                name: "revision",
                type: "bigint",
                description: "Compare-and-swap token for the durable registration.",
            },
            {
                name: "sync_pending",
                type: "boolean",
                description: "Whether the transport still needs to synchronize this revision.",
            },
            {
                name: "transport_ready",
                type: "boolean",
                description: "Whether the selected platform transport is ready.",
            },
        ],
    },
    {
        id: "host-notification-receiving-error",
        name: "HostNotificationReceivingError",
        category: "notifications",
        definition: 'export type HostNotificationReceivingError =\n  | { tag: "Unsupported"; value?: undefined }\n  | { tag: "PermissionDenied"; value?: undefined }\n  | { tag: "InvalidRequest"; value: { reason: string } }\n  | { tag: "Conflict"; value?: undefined }\n  | { tag: "Capacity"; value?: undefined }\n  | { tag: "Storage"; value: { reason: string } }\n;',
        description: "Receiving policy, persistence or support failure.",
        variants: [
            {
                name: "Unsupported",
                type: '{ tag: "Unsupported"; value?: undefined }',
                description: "This host has no receiving adapter.",
            },
            {
                name: "PermissionDenied",
                type: '{ tag: "PermissionDenied"; value?: undefined }',
                description: "Notification permission or scoped receiving consent was denied.",
            },
            {
                name: "InvalidRequest",
                type: '{ tag: "InvalidRequest"; value: { reason: string } }',
                description: "The request violates the receiving schema or authenticated policy.",
            },
            {
                name: "Conflict",
                type: '{ tag: "Conflict"; value?: undefined }',
                description: "The registration revision or trusted authority changed.",
            },
            {
                name: "Capacity",
                type: '{ tag: "Capacity"; value?: undefined }',
                description: "The bounded receiving store or watch budget is full.",
            },
            {
                name: "Storage",
                type: '{ tag: "Storage"; value: { reason: string } }',
                description: "Durable persistence failed.",
            },
        ],
    },
    {
        id: "host-notification-record-receipt-request",
        name: "HostNotificationRecordReceiptRequest",
        category: "notifications",
        definition: "export interface HostNotificationRecordReceiptRequest {\n  revision: bigint;\n  watchId: string;\n  eventId: string;\n  kind: ReceivingReceiptKind;\n}",
        description: "Record confirmed foreground handling or reading.",
        fields: [
            {
                name: "revision",
                type: "bigint",
                description: "Revision that accepted the event.",
            },
            {
                name: "watch_id",
                type: "string",
                description: "Product-local watch identifier.",
            },
            {
                name: "event_id",
                type: "string",
                description: "Authenticated event identifier.",
            },
            {
                name: "kind",
                type: "ReceivingReceiptKind",
                description: "Confirmed handling kind.",
            },
        ],
    },
    {
        id: "host-notification-replace-receiver-request",
        name: "HostNotificationReplaceReceiverRequest",
        category: "notifications",
        definition: "export interface HostNotificationReplaceReceiverRequest {\n  expectedRevision: bigint;\n  watches: Array<ReceivingWatch>;\n}",
        description: "Atomically replace the current authority's complete watch set.",
        fields: [
            {
                name: "expected_revision",
                type: "bigint",
                description: "Revision observed by the caller.",
            },
            {
                name: "watches",
                type: "Array<ReceivingWatch>",
                description: "Complete replacement, at most 256 watches and 10,000 senders total.\nEach watch permits at most 1,000 senders.",
            },
        ],
    },
    {
        id: "host-payment-balance-subscribe-error",
        name: "HostPaymentBalanceSubscribeError",
        category: "payment",
        definition: 'export type HostPaymentBalanceSubscribeError =\n  | { tag: "PermissionDenied"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error from [`crate::api::Payment::balance_subscribe`].\n\nSee [RFC 0006].\n\n[RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94",
        variants: [
            {
                name: "PermissionDenied",
                type: '{ tag: "PermissionDenied"; value?: undefined }',
                description: "User denied the balance disclosure request.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-payment-balance-subscribe-item",
        name: "HostPaymentBalanceSubscribeItem",
        category: "payment",
        definition: "export interface HostPaymentBalanceSubscribeItem {\n  available: bigint;\n}",
        description: "Current payment balance state pushed to subscribers.\n\nSee [RFC 0006].\n\n[RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94",
        fields: [
            {
                name: "available",
                type: "bigint",
                description: "Balance that can be spent right now.",
            },
        ],
    },
    {
        id: "host-payment-balance-subscribe-request",
        name: "HostPaymentBalanceSubscribeRequest",
        category: "payment",
        definition: "export interface HostPaymentBalanceSubscribeRequest {\n  purse?: number;\n}",
        description: "Request to subscribe to payment balance updates.",
        fields: [
            {
                name: "purse",
                type: "number | undefined",
                description: "Optional purse selector. `None` means MAIN_PURSE.",
            },
        ],
    },
    {
        id: "host-payment-error",
        name: "HostPaymentError",
        category: "payment",
        definition: 'export type HostPaymentError =\n  | { tag: "Rejected"; value?: undefined }\n  | { tag: "InsufficientBalance"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error from [`crate::api::Payment::request`].\n\nSee [RFC 0006].\n\n[RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94",
        variants: [
            {
                name: "Rejected",
                type: '{ tag: "Rejected"; value?: undefined }',
                description: "User rejected the payment request.",
            },
            {
                name: "InsufficientBalance",
                type: '{ tag: "InsufficientBalance"; value?: undefined }',
                description: "User's available balance is not sufficient for the requested amount.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-payment-request",
        name: "HostPaymentRequest",
        category: "payment",
        definition: "export interface HostPaymentRequest {\n  from?: number;\n  amount: bigint;\n  destination: HexString;\n}",
        description: "Request to initiate a payment to another account.",
        fields: [
            {
                name: "from",
                type: "number | undefined",
                description: "Optional purse selector. `None` means MAIN_PURSE.",
            },
            {
                name: "amount",
                type: "bigint",
                description: "Amount to pay.",
            },
            {
                name: "destination",
                type: "HexString",
                description: "Destination account.",
            },
        ],
    },
    {
        id: "host-payment-response",
        name: "HostPaymentResponse",
        category: "payment",
        definition: "export interface HostPaymentResponse {\n  id: string;\n}",
        description: "Receipt returned after a successful payment request.\n\nSee [RFC 0006].\n\n[RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94",
        fields: [
            {
                name: "id",
                type: "string",
                description: "The assigned payment identifier.",
            },
        ],
    },
    {
        id: "host-payment-status-subscribe-error",
        name: "HostPaymentStatusSubscribeError",
        category: "payment",
        definition: 'export type HostPaymentStatusSubscribeError =\n  | { tag: "PaymentNotFound"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error from [`crate::api::Payment::status_subscribe`].\n\nSee [RFC 0006].\n\n[RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94",
        variants: [
            {
                name: "PaymentNotFound",
                type: '{ tag: "PaymentNotFound"; value?: undefined }',
                description: "Payment ID was not found or does not belong to the current product.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-payment-status-subscribe-item",
        name: "HostPaymentStatusSubscribeItem",
        category: "payment",
        definition: 'export type HostPaymentStatusSubscribeItem =\n  | { tag: "Processing"; value?: undefined }\n  | { tag: "Completed"; value?: undefined }\n  | { tag: "Failed"; value: { reason: string } }\n;',
        description: "Payment lifecycle status pushed to subscribers.\n\nOnce a terminal state (`Completed` or `Failed`) is reached, the host\ndelivers it and may close the subscription.\n\nSee [RFC 0006].\n\n[RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94",
        variants: [
            {
                name: "Processing",
                type: '{ tag: "Processing"; value?: undefined }',
                description: "Payment is being processed.",
            },
            {
                name: "Completed",
                type: '{ tag: "Completed"; value?: undefined }',
                description: "Payment has been settled successfully.",
            },
            {
                name: "Failed",
                type: '{ tag: "Failed"; value: { reason: string } }',
                description: "Payment has failed.",
            },
        ],
    },
    {
        id: "host-payment-status-subscribe-request",
        name: "HostPaymentStatusSubscribeRequest",
        category: "payment",
        definition: "export interface HostPaymentStatusSubscribeRequest {\n  paymentId: string;\n}",
        description: "Request to subscribe to a payment status.",
        fields: [
            {
                name: "payment_id",
                type: "string",
                description: "Payment identifier to watch.",
            },
        ],
    },
    {
        id: "host-payment-top-up-error",
        name: "HostPaymentTopUpError",
        category: "payment",
        definition: 'export type HostPaymentTopUpError =\n  | { tag: "InvalidSource"; value?: undefined }\n  | { tag: "SourceBusy"; value?: undefined }\n  | { tag: "InvalidAmount"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n  | { tag: "AlreadyExists"; value?: undefined }\n  | { tag: "FundingNotServed"; value?: undefined }\n;',
        description: "Error from [`crate::api::Payment::top_up`].",
        variants: [
            {
                name: "InvalidSource",
                type: '{ tag: "InvalidSource"; value?: undefined }',
                description: "The source key is malformed, or the source was not found.",
            },
            {
                name: "SourceBusy",
                type: '{ tag: "SourceBusy"; value?: undefined }',
                description: "Another top-up from the same source is still running.",
            },
            {
                name: "InvalidAmount",
                type: '{ tag: "InvalidAmount"; value?: undefined }',
                description: "The amount is zero.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
            {
                name: "AlreadyExists",
                type: '{ tag: "AlreadyExists"; value?: undefined }',
                description: "A top-up with this id already exists.",
            },
            {
                name: "FundingNotServed",
                type: '{ tag: "FundingNotServed"; value?: undefined }',
                description: "The funding session named is not open and served by this worker for\ninbound funds.",
            },
        ],
    },
    {
        id: "host-payment-top-up-request",
        name: "HostPaymentTopUpRequest",
        category: "payment",
        definition: "export interface HostPaymentTopUpRequest {\n  into?: number;\n  amount: bigint;\n  source: PaymentTopUpSource;\n  id: HexString;\n  funding?: string;\n}",
        description: "Request to top up the product payment balance.",
        fields: [
            {
                name: "into",
                type: "number | undefined",
                description: "Optional purse selector. `None` means MAIN_PURSE.",
            },
            {
                name: "amount",
                type: "bigint",
                description: "Amount to top up.",
            },
            {
                name: "source",
                type: "PaymentTopUpSource",
                description: "Funding source for the top-up.",
            },
            {
                name: "id",
                type: "HexString",
                description: "Caller-chosen id the top-up's status is followed by. Reusing one is\nrefused with `AlreadyExists`, which makes a retried call safe.",
            },
            {
                name: "funding",
                type: "string | undefined",
                description: "The funding session this top-up credits, when a funding provider's\nworker starts it for one it serves.",
            },
        ],
    },
    {
        id: "host-payment-top-up-status-subscribe-error",
        name: "HostPaymentTopUpStatusSubscribeError",
        category: "payment",
        definition: 'export type HostPaymentTopUpStatusSubscribeError =\n  | { tag: "TopUpNotFound"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error from [`crate::api::Payment::top_up_status_subscribe`].",
        variants: [
            {
                name: "TopUpNotFound",
                type: '{ tag: "TopUpNotFound"; value?: undefined }',
                description: "No top-up with this id for the calling product.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-payment-top-up-status-subscribe-item",
        name: "HostPaymentTopUpStatusSubscribeItem",
        category: "payment",
        definition: 'export type HostPaymentTopUpStatusSubscribeItem =\n  | { tag: "Detecting"; value?: undefined }\n  | { tag: "Claiming"; value?: undefined }\n  | { tag: "Claimed"; value: { finalized: boolean } }\n  | { tag: "ClaimedPartially"; value: { actualClaimed: bigint } }\n  | { tag: "NotClaimed"; value?: undefined }\n;',
        description: "Progress of a top-up. `Claimed { finalized: true }`, `ClaimedPartially` and\n`NotClaimed` are terminal, and stay readable after the top-up ends.",
        variants: [
            {
                name: "Detecting",
                type: '{ tag: "Detecting"; value?: undefined }',
                description: "Waiting for the source's funds to be seen.",
            },
            {
                name: "Claiming",
                type: '{ tag: "Claiming"; value?: undefined }',
                description: "Claiming the funds into the balance.",
            },
            {
                name: "Claimed",
                type: '{ tag: "Claimed"; value: { finalized: boolean } }',
                description: "The full amount was claimed.",
            },
            {
                name: "ClaimedPartially",
                type: '{ tag: "ClaimedPartially"; value: { actualClaimed: bigint } }',
                description: "Less than the requested amount was claimed, such as when an amount\nbelow the smallest coin denomination remains.",
            },
            {
                name: "NotClaimed",
                type: '{ tag: "NotClaimed"; value?: undefined }',
                description: "Nothing was claimed.",
            },
        ],
    },
    {
        id: "host-payment-top-up-status-subscribe-request",
        name: "HostPaymentTopUpStatusSubscribeRequest",
        category: "payment",
        definition: "export interface HostPaymentTopUpStatusSubscribeRequest {\n  id: HexString;\n}",
        description: "Request to follow one top-up.",
        fields: [
            {
                name: "id",
                type: "HexString",
                description: "Id the top-up was started with.",
            },
        ],
    },
    {
        id: "host-platform",
        name: "HostPlatform",
        category: "system",
        definition: 'export type HostPlatform = "Web" | "Android" | "Ios" | "Desktop" | "Cli" | "Unknown";',
        description: "Platform category a host runs on.",
        variants: [
            {
                name: "Web",
                type: '{ tag: "Web"; value?: undefined }',
                description: "Browser-embedded product (an iframe inside a web host).",
            },
            {
                name: "Android",
                type: '{ tag: "Android"; value?: undefined }',
                description: "Android application.",
            },
            {
                name: "Ios",
                type: '{ tag: "Ios"; value?: undefined }',
                description: "iOS application.",
            },
            {
                name: "Desktop",
                type: '{ tag: "Desktop"; value?: undefined }',
                description: "Desktop application.",
            },
            {
                name: "Cli",
                type: '{ tag: "Cli"; value?: undefined }',
                description: "Command-line host running in a terminal or headless environment.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value?: undefined }',
                description: "Host could not classify its platform.",
            },
        ],
    },
    {
        id: "host-pocket-list-subscribe-item",
        name: "HostPocketListSubscribeItem",
        category: "pocket",
        definition: "export interface HostPocketListSubscribeItem {\n  cards: Array<PocketCard>;\n}",
        description: "The calling product's cards: the whole set on subscribe and after every change.",
        fields: [
            {
                name: "cards",
                type: "Array<PocketCard>",
                description: "Cards currently in Pocket for the calling product.",
            },
        ],
    },
    {
        id: "host-pocket-remove-card-error",
        name: "HostPocketRemoveCardError",
        category: "pocket",
        definition: 'export type HostPocketRemoveCardError =\n  | { tag: "Privileged"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Card removal failure.",
        variants: [
            {
                name: "Privileged",
                type: '{ tag: "Privileged"; value?: undefined }',
                description: "The card is privileged and stays in Pocket.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-pocket-remove-card-request",
        name: "HostPocketRemoveCardRequest",
        category: "pocket",
        definition: "export interface HostPocketRemoveCardRequest {\n  cardId: string;\n}",
        description: "Request to remove one of the calling product's cards.",
        fields: [
            {
                name: "card_id",
                type: "string",
                description: "Card to remove. A card that is not present is already removed.",
            },
        ],
    },
    {
        id: "host-product-device-chat-error",
        name: "HostProductDeviceChatError",
        category: "account",
        definition: 'export type HostProductDeviceChatError = "NotConnected" | "AccessNotGranted" | "UserRejected" | "AllowanceRequired" | "PeerNotReady" | "OperationConflict" | "InvalidRequest" | "InvalidStatement" | "RecipientNotFound" | "InsufficientBalance" | "StorageUnavailable" | "NetworkUnavailable" | "OperationNotFound" | "AttachmentsUnavailable";',
        description: "Failure of a Host-owned Chat operation before a public update is available.",
        variants: [
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "There is no current authenticated wallet session.",
            },
            {
                name: "AccessNotGranted",
                type: '{ tag: "AccessNotGranted"; value?: undefined }',
                description: "The calling product lacks the required Chat or transport capability.",
            },
            {
                name: "UserRejected",
                type: '{ tag: "UserRejected"; value?: undefined }',
                description: "The user declined a Host-mediated review, selection or export.",
            },
            {
                name: "AllowanceRequired",
                type: '{ tag: "AllowanceRequired"; value?: undefined }',
                description: "The device still needs its statement-store allowance.",
            },
            {
                name: "PeerNotReady",
                type: '{ tag: "PeerNotReady"; value?: undefined }',
                description: "The recipient has not completed authenticated establishment/revocation.",
            },
            {
                name: "OperationConflict",
                type: '{ tag: "OperationConflict"; value?: undefined }',
                description: "An id was reused with different immutable operation parameters.",
            },
            {
                name: "InvalidRequest",
                type: '{ tag: "InvalidRequest"; value?: undefined }',
                description: "The proposed request violates native bounds or message policy.",
            },
            {
                name: "InvalidStatement",
                type: '{ tag: "InvalidStatement"; value?: undefined }',
                description: "An incoming statement failed native authentication or decryption.",
            },
            {
                name: "RecipientNotFound",
                type: '{ tag: "RecipientNotFound"; value?: undefined }',
                description: "The configured network could not resolve the requested identity.",
            },
            {
                name: "InsufficientBalance",
                type: '{ tag: "InsufficientBalance"; value?: undefined }',
                description: "The main purse cannot fund the proposed payment.",
            },
            {
                name: "StorageUnavailable",
                type: '{ tag: "StorageUnavailable"; value?: undefined }',
                description: "Durable storage could not safely commit the operation.",
            },
            {
                name: "NetworkUnavailable",
                type: '{ tag: "NetworkUnavailable"; value?: undefined }',
                description: "The configured chain or statement-store service is unavailable.",
            },
            {
                name: "OperationNotFound",
                type: '{ tag: "OperationNotFound"; value?: undefined }',
                description: "The requested operation does not belong to the calling product.",
            },
            {
                name: "AttachmentsUnavailable",
                type: '{ tag: "AttachmentsUnavailable"; value?: undefined }',
                description: "This Host cannot select, recover or present the requested private file.",
            },
        ],
    },
    {
        id: "host-product-device-chat-request",
        name: "HostProductDeviceChatRequest",
        category: "account",
        definition: 'export type HostProductDeviceChatRequest =\n  | { tag: "Initialize"; value?: undefined }\n  | { tag: "Bind"; value: { username: string } }\n  | { tag: "Prepare"; value: { peerIdentity: HexString; route: HostNativeChatRoute; plaintext: HexString } }\n  | { tag: "Open"; value: { statement: SignedStatement } }\n  | { tag: "SendPayment"; value: { peerIdentity: HexString; requestId: string; amountCents: bigint } }\n  | { tag: "PaymentStatus"; value: { operationId: HexString } }\n  | { tag: "ReconcilePayments"; value?: undefined }\n  | { tag: "PrepareAttachments"; value: { peerIdentity: HexString; requestId: string; text?: string } }\n  | { tag: "OpenAttachment"; value: { attachmentId: HexString } }\n  | { tag: "CommitMigration"; value: { migrationId: HexString } }\n  | { tag: "ContinueOpen"; value: { openId: HexString; cursor: number } }\n  | { tag: "ContinueState"; value: { stateId: HexString; cursor: number } }\n  | { tag: "PaymentDenomination"; value?: undefined }\n;',
        description: "An operation using the calling product's non-exportable Host Chat device.",
        variants: [
            {
                name: "Initialize",
                type: '{ tag: "Initialize"; value?: undefined }',
                description: "Restore public metadata, pending ciphertext, and private file-transfer progress.",
            },
            {
                name: "Bind",
                type: '{ tag: "Bind"; value: { username: string } }',
                description: "Independently resolve and bind a peer on the trusted network.",
            },
            {
                name: "Prepare",
                type: '{ tag: "Prepare"; value: { peerIdentity: HexString; route: HostNativeChatRoute; plaintext: HexString } }',
                description: "Validate native plaintext and return signed ciphertext for product delivery.",
            },
            {
                name: "Open",
                type: '{ tag: "Open"; value: { statement: SignedStatement } }',
                description: "Authenticate and decrypt a complete external native statement, never own output.",
            },
            {
                name: "SendPayment",
                type: '{ tag: "SendPayment"; value: { peerIdentity: HexString; requestId: string; amountCents: bigint } }',
                description: "Propose one main-purse payment; this operation requires trusted Host review.",
            },
            {
                name: "PaymentStatus",
                type: '{ tag: "PaymentStatus"; value: { operationId: HexString } }',
                description: "Read durable payment status without authorizing another spend.",
            },
            {
                name: "ReconcilePayments",
                type: '{ tag: "ReconcilePayments"; value?: undefined }',
                description: "Reconcile payment custody and return opaque statements for product delivery.",
            },
            {
                name: "PrepareAttachments",
                type: '{ tag: "PrepareAttachments"; value: { peerIdentity: HexString; requestId: string; text?: string } }',
                description: "Select files in trusted Host UI and prepare native rich content without delivery.",
            },
            {
                name: "OpenAttachment",
                type: '{ tag: "OpenAttachment"; value: { attachmentId: HexString } }',
                description: "Resume a private download and present or export through trusted Host UI.",
            },
            {
                name: "CommitMigration",
                type: '{ tag: "CommitMigration"; value: { migrationId: HexString } }',
                description: "Acknowledge durable product storage of the legacy view and ordinary ciphertext.",
            },
            {
                name: "ContinueOpen",
                type: '{ tag: "ContinueOpen"; value: { openId: HexString; cursor: number } }',
                description: "Continue a Host-authenticated incoming batch without supplying new ciphertext.",
            },
            {
                name: "ContinueState",
                type: '{ tag: "ContinueState"; value: { stateId: HexString; cursor: number } }',
                description: "Continue a bounded snapshot of custody metadata and pending prepared statements.",
            },
            {
                name: "PaymentDenomination",
                type: '{ tag: "PaymentDenomination"; value?: undefined }',
                description: "Read configured raw chain units per native Coinage cent, without spending.",
            },
        ],
    },
    {
        id: "host-product-device-chat-response",
        name: "HostProductDeviceChatResponse",
        category: "account",
        definition: "export interface HostProductDeviceChatResponse {\n  device: HostNativeChatDevice;\n  peers: Array<HostNativeChatPeer>;\n  binding?: HostNativeChatBinding;\n  opened: Array<HostNativeChatOpened>;\n  prepared: Array<HostNativeChatPrepared>;\n  payments: Array<HostNativeChatPayment>;\n  richMessages: Array<HostNativeChatRichMessage>;\n  migration?: HostProductDeviceChatResponse;\n  migrationId?: HexString;\n  openPage?: HostNativeChatOpenPage;\n  migrationInvitations: Array<HostNativeChatMigrationInvitation>;\n  statePage?: HostNativeChatStatePage;\n  coinageCentsUnit?: bigint;\n}",
        description: "Cryptographic results and custody metadata; products drive delivery and import.",
        fields: [
            {
                name: "device",
                type: "HostNativeChatDevice",
                description: "Public local device metadata, including its allowance account.",
            },
            {
                name: "peers",
                type: "Array<HostNativeChatPeer>",
                description: "Host-authenticated peer and device metadata.",
            },
            {
                name: "binding",
                type: "HostNativeChatBinding | undefined",
                description: "Newly resolved peer binding, when requested.",
            },
            {
                name: "opened",
                type: "Array<HostNativeChatOpened>",
                description: "Authenticated incoming plaintext; incoming payment import is product-owned.",
            },
            {
                name: "prepared",
                type: "Array<HostNativeChatPrepared>",
                description: "Signed ciphertext for product submission and exact-identity retries.",
            },
            {
                name: "payments",
                type: "Array<HostNativeChatPayment>",
                description: "Durable public payment status, never outgoing bearer secrets.",
            },
            {
                name: "rich_messages",
                type: "Array<HostNativeChatRichMessage>",
                description: "Rich-content metadata and trusted private-transfer progress.",
            },
            {
                name: "migration",
                type: "HostProductDeviceChatResponse | undefined",
                description: "Legacy public view retained until the product durably commits migration.",
            },
            {
                name: "migration_id",
                type: "HexString | undefined",
                description: "Snapshot identifier to acknowledge only after persisting its view and ciphertext.",
            },
            {
                name: "open_page",
                type: "HostNativeChatOpenPage | undefined",
                description: "Continuation of an authenticated incoming batch, when opening is paginated.",
            },
            {
                name: "migration_invitations",
                type: "Array<HostNativeChatMigrationInvitation>",
                description: "Native request identities for invitations in the legacy migration view.",
            },
            {
                name: "state_page",
                type: "HostNativeChatStatePage | undefined",
                description: "Continuation of a bounded public state snapshot, when metadata is paginated.",
            },
            {
                name: "coinage_cents_unit",
                type: "bigint | undefined",
                description: "Configured raw chain units per native Coinage cent, only when requested.\nThis is positive denomination metadata, never a balance or fiat price.",
            },
        ],
    },
    {
        id: "host-profile-disclose-error",
        name: "HostProfileDiscloseError",
        category: "profile",
        definition: 'export type HostProfileDiscloseError =\n  | { tag: "InvalidReference"; value?: undefined }\n  | { tag: "PermissionDenied"; value?: undefined }\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Profile disclosure failure.",
        variants: [
            {
                name: "InvalidReference",
                type: '{ tag: "InvalidReference"; value?: undefined }',
                description: "The reference is empty, too long, or not printable ASCII.",
            },
            {
                name: "PermissionDenied",
                type: '{ tag: "PermissionDenied"; value?: undefined }',
                description: "The user declined to let this product disclose a profile to their\nchat contacts.",
            },
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "No user is signed in, so there are no contacts to disclose to.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-profile-disclose-request",
        name: "HostProfileDiscloseRequest",
        category: "profile",
        definition: "export interface HostProfileDiscloseRequest {\n  reference: string;\n  audiences: Array<ProfileAudience>;\n}",
        description: "Replace the user's disclosed reference and its complete set of audiences.\n\nAn empty audience retains the user's own profile but withdraws all delivery\ngrants. A contact handle that no longer resolves rejects the whole request.",
        fields: [
            {
                name: "reference",
                type: "string",
                description: "Opaque bearer reference, retained and relayed only by the host.",
            },
            {
                name: "audiences",
                type: "Array<ProfileAudience>",
                description: "Independent grants for this reference, at most 64.",
            },
        ],
    },
    {
        id: "host-profile-own-status-error",
        name: "HostProfileOwnStatusError",
        category: "profile",
        definition: 'export type HostProfileOwnStatusError =\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Failure while querying the signed-in user's profile status.",
        variants: [
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "No user is signed in.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-profile-own-status-response",
        name: "HostProfileOwnStatusResponse",
        category: "profile",
        definition: "export interface HostProfileOwnStatusResponse {\n  configured: boolean;\n}",
        description: "Whether the signed-in user currently has a profile disclosed through the\nhost. The reference itself never crosses into the product.",
        fields: [
            {
                name: "configured",
                type: "boolean",
                description: "`true` when the host holds a current own-profile reference.",
            },
        ],
    },
    {
        id: "host-profile-place-contact-avatars-error",
        name: "HostProfilePlaceContactAvatarsError",
        category: "profile",
        definition: 'export type HostProfilePlaceContactAvatarsError =\n  | { tag: "Unsupported"; value?: undefined }\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Contact avatar placement failure. Says nothing about any one slot.",
        variants: [
            {
                name: "Unsupported",
                type: '{ tag: "Unsupported"; value?: undefined }',
                description: "This host cannot draw over the product's surface.",
            },
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "No user is signed in.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all, including a malformed placement.",
            },
        ],
    },
    {
        id: "host-profile-place-contact-avatars-request",
        name: "HostProfilePlaceContactAvatarsRequest",
        category: "profile",
        definition: "export interface HostProfilePlaceContactAvatarsRequest {\n  surfaceWidth: number;\n  surfaceHeight: number;\n  own?: OwnAvatarSlot;\n  slots: Array<ContactAvatarSlot>;\n}",
        description: "A host-rendered avatar placement using peer identities or opaque handles.",
        fields: [
            {
                name: "surface_width",
                type: "number",
                description: "Width of the drawing surface, from 1 to 16384 units.",
            },
            {
                name: "surface_height",
                type: "number",
                description: "Height of the drawing surface, from 1 to 16384 units.",
            },
            {
                name: "own",
                type: "OwnAvatarSlot | undefined",
                description: "Optional slot for the signed-in user's own disclosed profile.",
            },
            {
                name: "slots",
                type: "Array<ContactAvatarSlot>",
                description: "Complete replacement of the contact slots, at most 64.",
            },
        ],
    },
    {
        id: "host-profile-present-contact-error",
        name: "HostProfilePresentContactError",
        category: "profile",
        definition: 'export type HostProfilePresentContactError =\n  | { tag: "NotShared"; value?: undefined }\n  | { tag: "InvalidReference"; value?: undefined }\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Contact profile presentation failure.",
        variants: [
            {
                name: "NotShared",
                type: '{ tag: "NotShared"; value?: undefined }',
                description: "This contact has not shared a profile with the user.",
            },
            {
                name: "InvalidReference",
                type: '{ tag: "InvalidReference"; value?: undefined }',
                description: "The host holds a reference it cannot parse.",
            },
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "No user is signed in.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-profile-present-contact-request",
        name: "HostProfilePresentContactRequest",
        category: "profile",
        definition: "export interface HostProfilePresentContactRequest {\n  contact: ProfileContact;\n}",
        description: "Ask the host to present a contact's available profile.\n\nUnknown handles, absent profiles and presentation failures return success,\nwithout disclosing whether the contact shares a profile.",
        fields: [
            {
                name: "contact",
                type: "ProfileContact",
                description: "The contact whose profile the host may present.",
            },
        ],
    },
    {
        id: "host-profile-present-error",
        name: "HostProfilePresentError",
        category: "profile",
        definition: 'export type HostProfilePresentError =\n  | { tag: "InvalidReference"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Profile presentation failure.",
        variants: [
            {
                name: "InvalidReference",
                type: '{ tag: "InvalidReference"; value?: undefined }',
                description: "The reference is malformed or names a format this host cannot open.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-profile-present-own-error",
        name: "HostProfilePresentOwnError",
        category: "profile",
        definition: 'export type HostProfilePresentOwnError =\n  | { tag: "NotConfigured"; value?: undefined }\n  | { tag: "InvalidReference"; value?: undefined }\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Failure while presenting the signed-in user's profile.",
        variants: [
            {
                name: "NotConfigured",
                type: '{ tag: "NotConfigured"; value?: undefined }',
                description: "The signed-in user has not configured a profile.",
            },
            {
                name: "InvalidReference",
                type: '{ tag: "InvalidReference"; value?: undefined }',
                description: "The host holds a reference it cannot parse.",
            },
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "No user is signed in.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-profile-present-request",
        name: "HostProfilePresentRequest",
        category: "profile",
        definition: "export interface HostProfilePresentRequest {\n  reference: string;\n}",
        description: "Request to show a profile the calling product references in host-owned UI.\n\nThe reference is a bearer capability: whoever holds it can read the profile\nit names. The host resolves and renders it itself, so profile bytes, the\navatar image included, never reach the product.",
        fields: [
            {
                name: "reference",
                type: "string",
                description: "Opaque profile reference, e.g. a Seity `<cid>#<key>` blob reference.",
            },
        ],
    },
    {
        id: "host-profile-retract-error",
        name: "HostProfileRetractError",
        category: "profile",
        definition: 'export type HostProfileRetractError =\n  | { tag: "NotDiscloser"; value?: undefined }\n  | { tag: "NotConnected"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Profile retraction failure.",
        variants: [
            {
                name: "NotDiscloser",
                type: '{ tag: "NotDiscloser"; value?: undefined }',
                description: "Another product disclosed the reference the host holds.",
            },
            {
                name: "NotConnected",
                type: '{ tag: "NotConnected"; value?: undefined }',
                description: "No user is signed in.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-push-notification-cancel-request",
        name: "HostPushNotificationCancelRequest",
        category: "notifications",
        definition: "export interface HostPushNotificationCancelRequest {\n  id: number;\n}",
        description: "Request to cancel a previously scheduled notification.",
        fields: [
            {
                name: "id",
                type: "number",
                description: "The notification identifier returned by [`HostPushNotificationResponse`].",
            },
        ],
    },
    {
        id: "host-push-notification-error",
        name: "HostPushNotificationError",
        category: "notifications",
        definition: 'export type HostPushNotificationError =\n  | { tag: "ScheduleLimitReached"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Push notification error.",
        variants: [
            {
                name: "ScheduleLimitReached",
                type: '{ tag: "ScheduleLimitReached"; value?: undefined }',
                description: "The host-wide queue of pending scheduled notifications is full.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-push-notification-request",
        name: "HostPushNotificationRequest",
        category: "notifications",
        definition: "export interface HostPushNotificationRequest {\n  text: string;\n  deeplink?: string;\n  scheduledAt?: bigint;\n}",
        description: "Push notification payload.\n\nWhen `scheduled_at` is `Some`, the notification is deferred to the given\nwall-clock instant (Unix milliseconds UTC). `None` fires immediately,\npreserving prior behaviour. See [RFC 0019].\n\n[RFC 0019]: https://github.com/paritytech/trinity-user-agents/blob/main/docs/rfcs/0019-scheduled-notifications.md",
        fields: [
            {
                name: "text",
                type: "string",
                description: "Notification text.",
            },
            {
                name: "deeplink",
                type: "string | undefined",
                description: "Optional URL to open on tap.",
            },
            {
                name: "scheduled_at",
                type: "bigint | undefined",
                description: "Optional Unix timestamp in milliseconds (UTC) at which the notification\nshould fire. `None` fires immediately.",
            },
        ],
    },
    {
        id: "host-push-notification-response",
        name: "HostPushNotificationResponse",
        category: "notifications",
        definition: "export interface HostPushNotificationResponse {\n  id: number;\n}",
        description: "Successful push notification response carrying the assigned id.",
        fields: [
            {
                name: "id",
                type: "number",
                description: "Host-assigned notification identifier.",
            },
        ],
    },
    {
        id: "host-remind-next-game-error",
        name: "HostRemindNextGameError",
        category: "game",
        definition: 'export type HostRemindNextGameError = "StartsInPast";',
        description: "Why a reminder was not taken.",
        variants: [
            {
                name: "StartsInPast",
                type: '{ tag: "StartsInPast"; value?: undefined }',
                description: "`starts_at` is not after the device's current time.",
            },
        ],
    },
    {
        id: "host-remind-next-game-request",
        name: "HostRemindNextGameRequest",
        category: "game",
        definition: "export interface HostRemindNextGameRequest {\n  startsAt: bigint;\n}",
        description: "Request to remind the user when this product's next game starts.",
        fields: [
            {
                name: "starts_at",
                type: "bigint",
                description: "Milliseconds since the Unix epoch, UTC, at which the game starts.",
            },
        ],
    },
    {
        id: "host-renderer-action-subscribe-item",
        name: "HostRendererActionSubscribeItem",
        category: "renderer",
        definition: "export interface HostRendererActionSubscribeItem {\n  context: RenderContext;\n  actionId: string;\n  payload: HexString;\n}",
        description: "An action triggered inside a product-rendered body.",
        fields: [
            {
                name: "context",
                type: "RenderContext",
                description: "Where the body lives.",
            },
            {
                name: "action_id",
                type: "string",
                description: "Which action was triggered, as named in the renderer tree.",
            },
            {
                name: "payload",
                type: "HexString",
                description: "Data the node attached to the action. A `Button` press carries an\nempty payload; a `TextField` value change carries the UTF-8 bytes of\nthe new value, with no length prefix.",
            },
        ],
    },
    {
        id: "host-request-login-error",
        name: "HostRequestLoginError",
        category: "account",
        definition: 'export type HostRequestLoginError =\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Login request error.",
        variants: [
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-request-login-request",
        name: "HostRequestLoginRequest",
        category: "account",
        definition: "export interface HostRequestLoginRequest {\n  reason?: string;\n}",
        description: "Request to present the host login flow.",
        fields: [
            {
                name: "reason",
                type: "string | undefined",
                description: "Optional human-readable reason shown in the login UI.",
            },
        ],
    },
    {
        id: "host-request-login-response",
        name: "HostRequestLoginResponse",
        category: "account",
        definition: 'export type HostRequestLoginResponse = "Success" | "AlreadyConnected" | "Rejected";',
        description: "Result of a login request.",
        variants: [
            {
                name: "Success",
                type: '{ tag: "Success"; value?: undefined }',
                description: "User successfully authenticated.",
            },
            {
                name: "AlreadyConnected",
                type: '{ tag: "AlreadyConnected"; value?: undefined }',
                description: "User is already authenticated — no action was taken.",
            },
            {
                name: "Rejected",
                type: '{ tag: "Rejected"; value?: undefined }',
                description: "User dismissed/rejected the login UI.",
            },
        ],
    },
    {
        id: "host-request-resource-allocation-request",
        name: "HostRequestResourceAllocationRequest",
        category: "resource_allocation",
        definition: "export interface HostRequestResourceAllocationRequest {\n  resources: Array<AllocatableResource>;\n}",
        description: "Batched resource pre-allocation request (RFC 0010).",
        fields: [
            {
                name: "resources",
                type: "Array<AllocatableResource>",
                description: "Resources to allocate.",
            },
        ],
    },
    {
        id: "host-request-resource-allocation-response",
        name: "HostRequestResourceAllocationResponse",
        category: "resource_allocation",
        definition: "export interface HostRequestResourceAllocationResponse {\n  outcomes: Array<AllocationOutcome>;\n}",
        description: "Per-resource outcomes for a batched allocation request (RFC 0010).",
        fields: [
            {
                name: "outcomes",
                type: "Array<AllocationOutcome>",
                description: "Per-resource allocation outcomes, in the same order as the request.",
            },
        ],
    },
    {
        id: "host-scanner-scan-error",
        name: "HostScannerScanError",
        category: "scanner",
        definition: 'export type HostScannerScanError =\n  | { tag: "CameraUnavailable"; value?: undefined }\n  | { tag: "Busy"; value?: undefined }\n  | { tag: "NotVisible"; value?: undefined }\n  | { tag: "InvalidRequest"; value: { reason: string } }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error returned by the scanner.\n\nA host with no scanner answers `Unsupported` at the framework level rather\nthan through this enum.",
        variants: [
            {
                name: "CameraUnavailable",
                type: '{ tag: "CameraUnavailable"; value?: undefined }',
                description: "The device has no camera, or the user refused the host application one.",
            },
            {
                name: "Busy",
                type: '{ tag: "Busy"; value?: undefined }',
                description: "Another scan is open.",
            },
            {
                name: "NotVisible",
                type: '{ tag: "NotVisible"; value?: undefined }',
                description: "The calling execution is not on screen, and is not a Worker handling a\ntap from the user, so no viewfinder was opened.",
            },
            {
                name: "InvalidRequest",
                type: '{ tag: "InvalidRequest"; value: { reason: string } }',
                description: "The request breaks a limit, so no viewfinder was shown.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-scanner-scan-request",
        name: "HostScannerScanRequest",
        category: "scanner",
        definition: "export interface HostScannerScanRequest {\n  formats: Array<CodeFormat>;\n  prefix?: string;\n  hint?: string;\n}",
        description: "Request to open the host's scanner.\n\nThe host draws the viewfinder and writes its title, naming the product.\nOnly `hint` is product text, shown as one plain line under the title.",
        fields: [
            {
                name: "formats",
                type: "Array<CodeFormat>",
                description: "Formats the product accepts. At least one, each named once.",
            },
            {
                name: "prefix",
                type: "string | undefined",
                description: "Start the text must have, compared ignoring ASCII letter case, since QR\ncodes often carry URLs in capitals. At most 256 bytes of UTF-8.",
            },
            {
                name: "hint",
                type: "string | undefined",
                description: "What to point the camera at, shown as the product's words. At most 80\nUnicode scalar values (`[...hint].length` in TypeScript). No control\ncharacters, line or paragraph separators, invisible characters, or\nbidirectional formatting characters.",
            },
        ],
    },
    {
        id: "host-scanner-scan-response",
        name: "HostScannerScanResponse",
        category: "scanner",
        definition: "export interface HostScannerScanResponse {\n  outcome: ScanOutcome;\n}",
        description: "Outcome of a scan.",
        fields: [
            {
                name: "outcome",
                type: "ScanOutcome",
                description: "How the scan ended.",
            },
        ],
    },
    {
        id: "host-sign-payload-data",
        name: "HostSignPayloadData",
        category: "signing",
        definition: "export interface HostSignPayloadData {\n  blockHash: HexString;\n  blockNumber: HexString;\n  era: HexString;\n  genesisHash: HexString;\n  method: HexString;\n  nonce: HexString;\n  specVersion: HexString;\n  tip: HexString;\n  transactionVersion: HexString;\n  signedExtensions: Array<string>;\n  version: number;\n  assetId?: HexString;\n  metadataHash?: HexString;\n  mode?: number;\n  withSignedTransaction?: boolean;\n}",
        description: "Full Substrate extrinsic signing payload with all fields needed for signature\ngeneration.",
        fields: [
            {
                name: "block_hash",
                type: "HexString",
                description: "Reference block hash.",
            },
            {
                name: "block_number",
                type: "HexString",
                description: "Reference block number.",
            },
            {
                name: "era",
                type: "HexString",
                description: "Mortality era encoding.",
            },
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash.",
            },
            {
                name: "method",
                type: "HexString",
                description: "SCALE-encoded call data.",
            },
            {
                name: "nonce",
                type: "HexString",
                description: "Account nonce.",
            },
            {
                name: "spec_version",
                type: "HexString",
                description: "Runtime spec version.",
            },
            {
                name: "tip",
                type: "HexString",
                description: "Transaction tip.",
            },
            {
                name: "transaction_version",
                type: "HexString",
                description: "Transaction format version.",
            },
            {
                name: "signed_extensions",
                type: "Array<string>",
                description: "Extension identifiers.",
            },
            {
                name: "version",
                type: "number",
                description: "Extrinsic version.",
            },
            {
                name: "asset_id",
                type: "HexString | undefined",
                description: "For multi-asset tips.",
            },
            {
                name: "metadata_hash",
                type: "HexString | undefined",
                description: "CheckMetadataHash extension.",
            },
            {
                name: "mode",
                type: "number | undefined",
                description: "Metadata mode.",
            },
            {
                name: "with_signed_transaction",
                type: "boolean | undefined",
                description: "Request signed transaction back, encoded as one byte: absent, true, or false.",
            },
        ],
    },
    {
        id: "host-sign-payload-error",
        name: "HostSignPayloadError",
        category: "signing",
        definition: 'export type HostSignPayloadError =\n  | { tag: "FailedToDecode"; value?: undefined }\n  | { tag: "Rejected"; value?: undefined }\n  | { tag: "PermissionDenied"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Signing operation error.",
        variants: [
            {
                name: "FailedToDecode",
                type: '{ tag: "FailedToDecode"; value?: undefined }',
                description: "Payload could not be deserialized.",
            },
            {
                name: "Rejected",
                type: '{ tag: "Rejected"; value?: undefined }',
                description: "User rejected signing.",
            },
            {
                name: "PermissionDenied",
                type: '{ tag: "PermissionDenied"; value?: undefined }',
                description: "Not authenticated.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "host-sign-payload-request",
        name: "HostSignPayloadRequest",
        category: "signing",
        definition: "export interface HostSignPayloadRequest {\n  account: ProductAccountId;\n  payload: HostSignPayloadData;\n}",
        description: "Request to sign an extrinsic payload with a product account.",
        fields: [
            {
                name: "account",
                type: "ProductAccountId",
                description: "Product account that will sign this payload.",
            },
            {
                name: "payload",
                type: "HostSignPayloadData",
                description: "The extrinsic payload to sign.",
            },
        ],
    },
    {
        id: "host-sign-payload-response",
        name: "HostSignPayloadResponse",
        category: "signing",
        definition: "export interface HostSignPayloadResponse {\n  signature: HexString;\n  signedTransaction?: HexString;\n}",
        description: "Result of a signing operation.",
        fields: [
            {
                name: "signature",
                type: "HexString",
                description: "The cryptographic signature.",
            },
            {
                name: "signed_transaction",
                type: "HexString | undefined",
                description: "Full signed transaction, if requested.",
            },
        ],
    },
    {
        id: "host-sign-payload-with-legacy-account-request",
        name: "HostSignPayloadWithLegacyAccountRequest",
        category: "signing",
        definition: "export interface HostSignPayloadWithLegacyAccountRequest {\n  signer: string;\n  payload: HostSignPayloadData;\n}",
        description: "Sign a Substrate extrinsic payload with a non-product (legacy) account.\nContains the same fields as [`HostSignPayloadRequest`] minus `address`\n(replaced by `signer`).",
        fields: [
            {
                name: "signer",
                type: "string",
                description: "Signer address (SS58 or hex) of the legacy account.",
            },
            {
                name: "payload",
                type: "HostSignPayloadData",
                description: "The extrinsic payload to sign.",
            },
        ],
    },
    {
        id: "host-sign-raw-request",
        name: "HostSignRawRequest",
        category: "signing",
        definition: "export interface HostSignRawRequest {\n  account: ProductAccountId;\n  payload: RawPayload;\n}",
        description: "A raw signing request pairing an account with the payload to sign.",
        fields: [
            {
                name: "account",
                type: "ProductAccountId",
                description: "Product account that will sign this payload.",
            },
            {
                name: "payload",
                type: "RawPayload",
                description: "The payload to sign.",
            },
        ],
    },
    {
        id: "host-sign-raw-with-legacy-account-request",
        name: "HostSignRawWithLegacyAccountRequest",
        category: "signing",
        definition: "export interface HostSignRawWithLegacyAccountRequest {\n  signer: string;\n  payload: RawPayload;\n}",
        description: "Sign raw bytes with a non-product (legacy) account. The signer field\nidentifies which legacy account to use.",
        fields: [
            {
                name: "signer",
                type: "string",
                description: "Signer address (SS58 or hex) of the legacy account.",
            },
            {
                name: "payload",
                type: "RawPayload",
                description: "The data to sign.",
            },
        ],
    },
    {
        id: "host-theme-subscribe-item",
        name: "HostThemeSubscribeItem",
        category: "theme",
        definition: "export interface HostThemeSubscribeItem {\n  name: ThemeName;\n  variant: ThemeVariant;\n}",
        description: "Current theme state pushed to subscribers.",
        fields: [
            {
                name: "name",
                type: "ThemeName",
                description: "Theme name.",
            },
            {
                name: "variant",
                type: "ThemeVariant",
                description: "Light or dark variant.",
            },
        ],
    },
    {
        id: "host-validator-audit-prove-request",
        name: "HostValidatorAuditProveRequest",
        category: "validator",
        definition: "export interface HostValidatorAuditProveRequest {\n  handle: string;\n  parameters: HexString;\n  input: ValidatorAuditInput;\n}",
        description: "Typed audit selection proof, never arbitrary-message signing.",
        fields: [
            {
                name: "handle",
                type: "string",
                description: "Owned execution-local handle.",
            },
            {
                name: "parameters",
                type: "HexString",
                description: "Canonical parameters matching the enrolled digest.",
            },
            {
                name: "input",
                type: "ValidatorAuditInput",
                description: "Exact audit selection domain.",
            },
        ],
    },
    {
        id: "host-validator-audit-prove-response",
        name: "HostValidatorAuditProveResponse",
        category: "validator",
        definition: "export interface HostValidatorAuditProveResponse {\n  signature: HexString;\n}",
        description: "Bandersnatch audit selection proof.",
        fields: [
            {
                name: "signature",
                type: "HexString",
                description: "Canonical Bandersnatch signature.",
            },
        ],
    },
    {
        id: "host-validator-close-request",
        name: "HostValidatorCloseRequest",
        category: "validator",
        definition: "export interface HostValidatorCloseRequest {\n  handle: string;\n}",
        description: "Stop admission, drain persistence/signing/transport, reap and release ownership.",
        fields: [
            {
                name: "handle",
                type: "string",
                description: "Opaque execution-local handle.",
            },
        ],
    },
    {
        id: "host-validator-commit-request",
        name: "HostValidatorCommitRequest",
        category: "validator",
        definition: 'export type HostValidatorCommitRequest =\n  | { tag: "Begin"; value: { handle: string; recovery: ValidatorRecoveryRef } }\n  | { tag: "Chunk"; value: { handle: string; offset: number; bytes: HexString } }\n  | { tag: "Finish"; value: { handle: string } }\n  | { tag: "Checkpoint"; value: { handle: string; revision: string; head: HexString; recovery: ValidatorRecoveryRef } }\n  | { tag: "Supersede"; value: { handle: string; revision: string; head: HexString; recovery: ValidatorRecoveryRef } }\n  | { tag: "ArchiveBegin"; value: { handle: string; recovery: ValidatorRecoveryRef } }\n  | { tag: "ArchiveChunk"; value: { handle: string; offset: number; bytes: HexString } }\n  | { tag: "ArchiveFinish"; value: { handle: string } }\n;',
        description: "Sequential bounded upload or a durable compare-and-append checkpoint.",
        variants: [
            {
                name: "Begin",
                type: '{ tag: "Begin"; value: { handle: string; recovery: ValidatorRecoveryRef } }',
                description: "Start the sole in-progress upload; does not create a signing intent.",
            },
            {
                name: "Chunk",
                type: '{ tag: "Chunk"; value: { handle: string; offset: number; bytes: HexString } }',
                description: "Append the next sequential chunk.",
            },
            {
                name: "Finish",
                type: '{ tag: "Finish"; value: { handle: string } }',
                description: "Verify hash/size and fsync complete immutable blob and its directory.",
            },
            {
                name: "Checkpoint",
                type: '{ tag: "Checkpoint"; value: { handle: string; revision: string; head: HexString; recovery: ValidatorRecoveryRef } }',
                description: "Commit a checkpoint referencing an already complete verified blob.",
            },
            {
                name: "Supersede",
                type: '{ tag: "Supersede"; value: { handle: string; revision: string; head: HexString; recovery: ValidatorRecoveryRef } }',
                description: "Replace all retained recovery witnesses with one complete checkpoint.\n\nThe ready execution asserts authenticated recovery coverage of every\nretained vote target; consumed-slot guards remain in the host journal.\nThe host binds this assertion to the exact expected head and durably\nrebinds witness references before reclaiming their former blobs. It\nnever removes signing choices or verifies opaque consensus state itself.\nMay reference the existing latest blob, requiring no upload capacity.",
            },
            {
                name: "ArchiveBegin",
                type: '{ tag: "ArchiveBegin"; value: { handle: string; recovery: ValidatorRecoveryRef } }',
                description: "Begin a separately quota-accounted immutable archive object.",
            },
            {
                name: "ArchiveChunk",
                type: '{ tag: "ArchiveChunk"; value: { handle: string; offset: number; bytes: HexString } }',
                description: "Append a bounded sequential archive chunk.",
            },
            {
                name: "ArchiveFinish",
                type: '{ tag: "ArchiveFinish"; value: { handle: string } }',
                description: "Verify and durably store the lossless archive object.",
            },
        ],
    },
    {
        id: "host-validator-commit-response",
        name: "HostValidatorCommitResponse",
        category: "validator",
        definition: 'export type HostValidatorCommitResponse =\n  | { tag: "Upload"; value: { offset: number } }\n  | { tag: "Stored"; value: { recovery: ValidatorRecoveryRef } }\n  | { tag: "Committed"; value: { revision: string; head: HexString } }\n;',
        description: "Upload progress or durably committed checkpoint.",
        variants: [
            {
                name: "Upload",
                type: '{ tag: "Upload"; value: { offset: number } }',
                description: "Next upload offset expected by the host.",
            },
            {
                name: "Stored",
                type: '{ tag: "Stored"; value: { recovery: ValidatorRecoveryRef } }',
                description: "Immutable complete blob is now referenceable.",
            },
            {
                name: "Committed",
                type: '{ tag: "Committed"; value: { revision: string; head: HexString } }',
                description: "Durable checkpoint head.",
            },
        ],
    },
    {
        id: "host-validator-entropy-source-request",
        name: "HostValidatorEntropySourceRequest",
        category: "validator",
        definition: "export interface HostValidatorEntropySourceRequest {\n  handle: string;\n  parameters: HexString;\n  ticketId: HexString;\n}",
        description: "Typed `jam_entropy` signature over a ticket id.",
        fields: [
            {
                name: "handle",
                type: "string",
                description: "Owned execution-local handle.",
            },
            {
                name: "parameters",
                type: "HexString",
                description: "Canonical parameters matching the enrolled digest.",
            },
            {
                name: "ticket_id",
                type: "HexString",
                description: "Entropy-source ticket id.",
            },
        ],
    },
    {
        id: "host-validator-entropy-source-response",
        name: "HostValidatorEntropySourceResponse",
        category: "validator",
        definition: "export interface HostValidatorEntropySourceResponse {\n  signature: HexString;\n}",
        description: "Entropy-source VRF signature.",
        fields: [
            {
                name: "signature",
                type: "HexString",
                description: "Canonical Bandersnatch signature.",
            },
        ],
    },
    {
        id: "host-validator-error",
        name: "HostValidatorError",
        category: "validator",
        definition: 'export type HostValidatorError =\n  | { tag: "Unsupported"; value?: undefined }\n  | { tag: "NotGranted"; value?: undefined }\n  | { tag: "Closed"; value?: undefined }\n  | { tag: "Busy"; value?: undefined }\n  | { tag: "Limit"; value?: undefined }\n  | { tag: "Invalid"; value?: undefined }\n  | { tag: "Stale"; value?: undefined }\n  | { tag: "Conflict"; value?: undefined }\n  | { tag: "RecoveryRequired"; value?: undefined }\n  | { tag: "Poisoned"; value?: undefined }\n  | { tag: "Unavailable"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Fail-closed custody errors. The runtime sanitizes private callback failures.",
        variants: [
            {
                name: "Unsupported",
                type: '{ tag: "Unsupported"; value?: undefined }',
                description: "The host has no protected validator backend.",
            },
            {
                name: "NotGranted",
                type: '{ tag: "NotGranted"; value?: undefined }',
                description: "This execution/account/artifact has no signing grant.",
            },
            {
                name: "Closed",
                type: '{ tag: "Closed"; value?: undefined }',
                description: "The execution-local handle is no longer owned.",
            },
            {
                name: "Busy",
                type: '{ tag: "Busy"; value?: undefined }',
                description: "Another owner holds this identity.",
            },
            {
                name: "Limit",
                type: '{ tag: "Limit"; value?: undefined }',
                description: "A transfer, storage, journal, or admission bound was exceeded.",
            },
            {
                name: "Invalid",
                type: '{ tag: "Invalid"; value?: undefined }',
                description: "Malformed fields, noncanonical decimal u64, or invalid transfer order.",
            },
            {
                name: "Stale",
                type: '{ tag: "Stale"; value?: undefined }',
                description: "Expected revision or head does not match durable custody state.",
            },
            {
                name: "Conflict",
                type: '{ tag: "Conflict"; value?: undefined }',
                description: "The duty conflicts with a retained signing intent.",
            },
            {
                name: "RecoveryRequired",
                type: '{ tag: "RecoveryRequired"; value?: undefined }',
                description: "Complete recovery material or replay acknowledgement is missing.",
            },
            {
                name: "Poisoned",
                type: '{ tag: "Poisoned"; value?: undefined }',
                description: "Missing/corrupt/ambiguous durable state; no signing is allowed.",
            },
            {
                name: "Unavailable",
                type: '{ tag: "Unavailable"; value?: undefined }',
                description: "A trusted host persistence or keyring operation failed.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Private platform bridge failure; runtime converts this to Poisoned and revokes.",
            },
        ],
    },
    {
        id: "host-validator-full-sign-request",
        name: "HostValidatorFullSignRequest",
        category: "validator",
        definition: "export interface HostValidatorFullSignRequest {\n  handle: string;\n  parameters: HexString;\n  revision: string;\n  head: HexString;\n  duty: ValidatorFullDuty;\n  recovery: ValidatorRecoveryRef;\n}",
        description: "Persist a typed full-duty intent before releasing its Ed25519 signature.",
        fields: [
            {
                name: "handle",
                type: "string",
                description: "Owned execution-local handle.",
            },
            {
                name: "parameters",
                type: "HexString",
                description: "Canonical parameters matching the enrolled digest.",
            },
            {
                name: "revision",
                type: "string",
                description: "Expected canonical decimal durable revision.",
            },
            {
                name: "head",
                type: "HexString",
                description: "Expected custody digest.",
            },
            {
                name: "duty",
                type: "ValidatorFullDuty",
                description: "Exact typed signing domain.",
            },
            {
                name: "recovery",
                type: "ValidatorRecoveryRef",
                description: "Complete recovery material bound to this intent.",
            },
        ],
    },
    {
        id: "host-validator-full-sign-response",
        name: "HostValidatorFullSignResponse",
        category: "validator",
        definition: "export interface HostValidatorFullSignResponse {\n  signature: HexString;\n  revision: string;\n  head: HexString;\n}",
        description: "Signature released only after the durable full-duty guard is recorded.",
        fields: [
            {
                name: "signature",
                type: "HexString",
                description: "Canonical Ed25519 signature.",
            },
            {
                name: "revision",
                type: "string",
                description: "Canonical decimal durable revision.",
            },
            {
                name: "head",
                type: "HexString",
                description: "Durable custody digest.",
            },
        ],
    },
    {
        id: "host-validator-open-request",
        name: "HostValidatorOpenRequest",
        category: "validator",
        definition: 'export type HostValidatorOpenRequest =\n  | { tag: "Acquire"; value: { genesis: HexString } }\n  | { tag: "Read"; value: { handle: string; recovery: ValidatorRecoveryRef; offset: number; maxBytes: number } }\n  | { tag: "Ready"; value: { handle: string; revision: string; head: HexString } }\n  | { tag: "Retained"; value: { handle: string; revision: string; head: HexString; offset: number } }\n  | { tag: "LookupIntent"; value: { handle: string; revision: string; head: HexString; stage: number; set: number; round: string } }\n  | { tag: "LookupSeal"; value: { handle: string; revision: string; head: HexString; slot: number } }\n  | { tag: "ArchiveRead"; value: { handle: string; recovery: ValidatorRecoveryRef; offset: number; maxBytes: number } }\n  | { tag: "ArchiveInfo"; value: { handle: string; hash: HexString } }\n  | { tag: "LookupFull"; value: { handle: string; revision: string; head: HexString; duty: ValidatorFullDuty } }\n;',
        description: "Acquire custody, read recovery material, or acknowledge completed guest replay.",
        variants: [
            {
                name: "Acquire",
                type: '{ tag: "Acquire"; value: { genesis: HexString } }',
                description: "Acquire an existing host-enrolled identity, never enroll/import a key.",
            },
            {
                name: "Read",
                type: '{ tag: "Read"; value: { handle: string; recovery: ValidatorRecoveryRef; offset: number; maxBytes: number } }',
                description: "Read a bounded range of a retained recovery blob.",
            },
            {
                name: "Ready",
                type: '{ tag: "Ready"; value: { handle: string; revision: string; head: HexString } }',
                description: "Guest has replayed/revalidated the acquired head; not proof of consensus.",
            },
            {
                name: "Retained",
                type: '{ tag: "Retained"; value: { handle: string; revision: string; head: HexString; offset: number } }',
                description: "Read one exact-head page; no full-history array is acquired.",
            },
            {
                name: "LookupIntent",
                type: '{ tag: "LookupIntent"; value: { handle: string; revision: string; head: HexString; stage: number; set: number; round: string } }',
                description: "Look up every historical conflict for one GRANDPA duty key.",
            },
            {
                name: "LookupSeal",
                type: '{ tag: "LookupSeal"; value: { handle: string; revision: string; head: HexString; slot: number } }',
                description: "Look up a consumed authoring slot, including archived history.",
            },
            {
                name: "ArchiveRead",
                type: '{ tag: "ArchiveRead"; value: { handle: string; recovery: ValidatorRecoveryRef; offset: number; maxBytes: number } }',
                description: "Read an immutable lossless archive object, not a live recovery witness.",
            },
            {
                name: "ArchiveInfo",
                type: '{ tag: "ArchiveInfo"; value: { handle: string; hash: HexString } }',
                description: "Authenticate an immutable archive object's hash and complete length.",
            },
            {
                name: "LookupFull",
                type: '{ tag: "LookupFull"; value: { handle: string; revision: string; head: HexString; duty: ValidatorFullDuty } }',
                description: "Look up a full-duty conflict key, including archived history.",
            },
        ],
    },
    {
        id: "host-validator-open-response",
        name: "HostValidatorOpenResponse",
        category: "validator",
        definition: 'export type HostValidatorOpenResponse =\n  | { tag: "Acquired"; value: { handle: string; ed25519: HexString; bandersnatch: HexString; p256: HexString; genesis: HexString; parameters: HexString; generation: string; revision: string; head: HexString; recovery?: ValidatorRecoveryRef; intentCount: number; sealCount: number; fullDutyCount: number; fullDuties: boolean; latestSealSlot?: number; historyRoot: HexString; authoring: boolean; unixMs: string; protection: ValidatorProtection; stages: HexString; maxRecoveryBytes: number; maxChunkBytes: number; maxStorageBytes: string; maxHistoryBytes: string; maxArchiveBytes: string } }\n  | { tag: "Read"; value: { bytes: HexString } }\n  | { tag: "Ready"; value?: undefined }\n  | { tag: "Retained"; value: { revision: string; head: HexString; offset: number; intents: Array<ValidatorIntent>; seals: Array<ValidatorSealIntent>; next?: number } }\n  | { tag: "Intent"; value: { revision: string; head: HexString; intent?: ValidatorIntent } }\n  | { tag: "Seal"; value: { revision: string; head: HexString; seal?: ValidatorSealIntent } }\n  | { tag: "ArchiveInfo"; value: { recovery: ValidatorRecoveryRef } }\n  | { tag: "Full"; value: { revision: string; head: HexString; intent?: ValidatorFullIntent } }\n;',
        description: "Custody acquisition or bounded recovery result.",
        variants: [
            {
                name: "Acquired",
                type: '{ tag: "Acquired"; value: { handle: string; ed25519: HexString; bandersnatch: HexString; p256: HexString; genesis: HexString; parameters: HexString; generation: string; revision: string; head: HexString; recovery?: ValidatorRecoveryRef; intentCount: number; sealCount: number; fullDutyCount: number; fullDuties: boolean; latestSealSlot?: number; historyRoot: HexString; authoring: boolean; unixMs: string; protection: ValidatorProtection; stages: HexString; maxRecoveryBytes: number; maxChunkBytes: number; maxStorageBytes: string; maxHistoryBytes: string; maxArchiveBytes: string } }',
                description: "Locked, intact custody state, not yet replay-ready.",
            },
            {
                name: "Read",
                type: '{ tag: "Read"; value: { bytes: HexString } }',
                description: "Bounded bytes starting at the requested offset.",
            },
            {
                name: "Ready",
                type: '{ tag: "Ready"; value?: undefined }',
                description: "The exact head was acknowledged for replay.",
            },
            {
                name: "Retained",
                type: '{ tag: "Retained"; value: { revision: string; head: HexString; offset: number; intents: Array<ValidatorIntent>; seals: Array<ValidatorSealIntent>; next?: number } }',
                description: "Exact-head bounded retained-history page.",
            },
            {
                name: "Intent",
                type: '{ tag: "Intent"; value: { revision: string; head: HexString; intent?: ValidatorIntent } }',
                description: "Authenticated historical GRANDPA lookup; absence is not a storage error.",
            },
            {
                name: "Seal",
                type: '{ tag: "Seal"; value: { revision: string; head: HexString; seal?: ValidatorSealIntent } }',
                description: "Authenticated historical consumed-slot lookup.",
            },
            {
                name: "ArchiveInfo",
                type: '{ tag: "ArchiveInfo"; value: { recovery: ValidatorRecoveryRef } }',
                description: "Verified immutable archive metadata.",
            },
            {
                name: "Full",
                type: '{ tag: "Full"; value: { revision: string; head: HexString; intent?: ValidatorFullIntent } }',
                description: "Exact-head retained full-duty lookup.",
            },
        ],
    },
    {
        id: "host-validator-seal-request",
        name: "HostValidatorSealRequest",
        category: "validator",
        definition: "export interface HostValidatorSealRequest {\n  handle: string;\n  parameters: HexString;\n  revision: string;\n  head: HexString;\n  input: ValidatorSealInput;\n  recovery: ValidatorRecoveryRef;\n  payload: HexString;\n}",
        description: "Compare-and-append one durable slot seal before releasing its signature.",
        fields: [
            {
                name: "handle",
                type: "string",
                description: "Owned execution-local handle.",
            },
            {
                name: "parameters",
                type: "HexString",
                description: "Canonical parameters matching the enrolled digest.",
            },
            {
                name: "revision",
                type: "string",
                description: "Expected canonical decimal durable revision.",
            },
            {
                name: "head",
                type: "HexString",
                description: "Expected durable journal digest.",
            },
            {
                name: "input",
                type: "ValidatorSealInput",
                description: "Exact seal VRF domain.",
            },
            {
                name: "recovery",
                type: "ValidatorRecoveryRef",
                description: "Complete recovery material uploaded before seal admission.",
            },
            {
                name: "payload",
                type: "HexString",
                description: "Canonical encoded SealPayload, at most 256 KiB; decoded by the helper.",
            },
        ],
    },
    {
        id: "host-validator-seal-response",
        name: "HostValidatorSealResponse",
        category: "validator",
        definition: "export interface HostValidatorSealResponse {\n  signature: HexString;\n  revision: string;\n  head: HexString;\n}",
        description: "Released only after intent fsync and durable-head barriers.",
        fields: [
            {
                name: "signature",
                type: "HexString",
                description: "Canonical Bandersnatch block seal.",
            },
            {
                name: "revision",
                type: "string",
                description: "Canonical decimal durable revision.",
            },
            {
                name: "head",
                type: "HexString",
                description: "Durable journal digest.",
            },
        ],
    },
    {
        id: "host-validator-sign-request",
        name: "HostValidatorSignRequest",
        category: "validator",
        definition: "export interface HostValidatorSignRequest {\n  handle: string;\n  revision: string;\n  head: HexString;\n  duty: ValidatorGrandpaDuty;\n  recovery: ValidatorRecoveryRef;\n}",
        description: "Compare, persist a typed GRANDPA intent, then sign its exact JAM domain.",
        fields: [
            {
                name: "handle",
                type: "string",
                description: "Opaque execution-local handle.",
            },
            {
                name: "revision",
                type: "string",
                description: "Expected canonical decimal u64 revision.",
            },
            {
                name: "head",
                type: "HexString",
                description: "Expected previous journal digest.",
            },
            {
                name: "duty",
                type: "ValidatorGrandpaDuty",
                description: "Supported typed signing domain.",
            },
            {
                name: "recovery",
                type: "ValidatorRecoveryRef",
                description: "Complete recovery material bound to the intent.",
            },
        ],
    },
    {
        id: "host-validator-sign-response",
        name: "HostValidatorSignResponse",
        category: "validator",
        definition: "export interface HostValidatorSignResponse {\n  signature: HexString;\n  revision: string;\n  head: HexString;\n}",
        description: "Signature released only after every required durability barrier succeeds.",
        fields: [
            {
                name: "signature",
                type: "HexString",
                description: "Deterministic Ed25519 signature over the exact 65-byte JAM domain.",
            },
            {
                name: "revision",
                type: "string",
                description: "Canonical decimal u64 durable revision.",
            },
            {
                name: "head",
                type: "HexString",
                description: "Durable journal digest.",
            },
        ],
    },
    {
        id: "host-validator-ticket-prove-request",
        name: "HostValidatorTicketProveRequest",
        category: "validator",
        definition: "export interface HostValidatorTicketProveRequest {\n  handle: string;\n  parameters: HexString;\n  ring: Array<HexString>;\n  index: number;\n  entropy: HexString;\n  attempt: number;\n}",
        description: "Ring ticket proof over the guest's consensus-selected waiting set.",
        fields: [
            {
                name: "handle",
                type: "string",
                description: "Owned execution-local handle.",
            },
            {
                name: "parameters",
                type: "HexString",
                description: "Canonical parameters matching the enrolled digest.",
            },
            {
                name: "ring",
                type: "Array<HexString>",
                description: "Ordered waiting-set public keys, at most 1023.",
            },
            {
                name: "index",
                type: "number",
                description: "Enrolled key's position in the ring.",
            },
            {
                name: "entropy",
                type: "HexString",
                description: "Epoch entropy.",
            },
            {
                name: "attempt",
                type: "number",
                description: "Bounded ticket attempt under the enrolled parameters.",
            },
        ],
    },
    {
        id: "host-validator-ticket-prove-response",
        name: "HostValidatorTicketProveResponse",
        category: "validator",
        definition: "export interface HostValidatorTicketProveResponse {\n  proof: HexString;\n}",
        description: "Anonymous ring-VRF proof.",
        fields: [
            {
                name: "proof",
                type: "HexString",
                description: "Canonical ring signature.",
            },
        ],
    },
    {
        id: "host-validator-vrf-output-request",
        name: "HostValidatorVrfOutputRequest",
        category: "validator",
        definition: "export interface HostValidatorVrfOutputRequest {\n  handle: string;\n  parameters: HexString;\n  input: ValidatorSealInput;\n}",
        description: "Deterministic eligibility output, not a signature.",
        fields: [
            {
                name: "handle",
                type: "string",
                description: "Owned execution-local handle.",
            },
            {
                name: "parameters",
                type: "HexString",
                description: "Canonical encoded parameters matching the enrolled digest, at most 1024 bytes.",
            },
            {
                name: "input",
                type: "ValidatorSealInput",
                description: "Exact eligibility domain.",
            },
        ],
    },
    {
        id: "host-validator-vrf-output-response",
        name: "HostValidatorVrfOutputResponse",
        category: "validator",
        definition: "export interface HostValidatorVrfOutputResponse {\n  output: HexString;\n}",
        description: "Bandersnatch eligibility result.",
        fields: [
            {
                name: "output",
                type: "HexString",
                description: "Deterministic VRF output.",
            },
        ],
    },
    {
        id: "host-worker-begin-operation-request",
        name: "HostWorkerBeginOperationRequest",
        category: "worker",
        definition: "export interface HostWorkerBeginOperationRequest {\n  label?: string;\n}",
        description: "Request to begin a pending operation.",
        fields: [
            {
                name: "label",
                type: "string | undefined",
                description: "Optional label for host logs and UI.",
            },
        ],
    },
    {
        id: "host-worker-begin-operation-response",
        name: "HostWorkerBeginOperationResponse",
        category: "worker",
        definition: "export interface HostWorkerBeginOperationResponse {\n  id: number;\n}",
        description: "Response carrying the id of a newly begun operation.",
        fields: [
            {
                name: "id",
                type: "number",
                description: "Id to pass to `end_operation`.",
            },
        ],
    },
    {
        id: "host-worker-end-operation-request",
        name: "HostWorkerEndOperationRequest",
        category: "worker",
        definition: "export interface HostWorkerEndOperationRequest {\n  id: number;\n}",
        description: "Request to end a pending operation.",
        fields: [
            {
                name: "id",
                type: "number",
                description: "Id returned by `begin_operation`.",
            },
        ],
    },
    {
        id: "host-worker-operation-error",
        name: "HostWorkerOperationError",
        category: "worker",
        definition: 'export type HostWorkerOperationError =\n  | { tag: "TooManyOpen"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Pending-operation error.",
        variants: [
            {
                name: "TooManyOpen",
                type: '{ tag: "TooManyOpen"; value?: undefined }',
                description: "The product is already at the host's per-product limit of open\noperations.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all host failure.",
            },
        ],
    },
    {
        id: "image-fit",
        name: "ImageFit",
        category: "renderer",
        definition: 'export type ImageFit = "None" | "Fill" | "Cover" | "Contain" | "ScaleDown";',
        description: "How an image meets the box its modifiers size.",
        variants: [
            {
                name: "None",
                type: '{ tag: "None"; value?: undefined }',
                description: "The image is not resized.",
            },
            {
                name: "Fill",
                type: '{ tag: "Fill"; value?: undefined }',
                description: "Resized to fill the container without preserving the aspect ratio.",
            },
            {
                name: "Cover",
                type: '{ tag: "Cover"; value?: undefined }',
                description: "Preserves the aspect ratio and fills the container, cutting overflow.",
            },
            {
                name: "Contain",
                type: '{ tag: "Contain"; value?: undefined }',
                description: "Preserves the aspect ratio and fits inside the container, leaving empty\nspace if needed.",
            },
            {
                name: "ScaleDown",
                type: '{ tag: "ScaleDown"; value?: undefined }',
                description: "Whichever of `None` or `Contain` yields the smaller image.",
            },
        ],
    },
    {
        id: "image-props",
        name: "ImageProps",
        category: "renderer",
        definition: "export interface ImageProps {\n  source: ImageSource;\n  fit?: ImageFit;\n}",
        description: "Properties of an `Image`.",
        fields: [
            {
                name: "source",
                type: "ImageSource",
                description: "Where the image bytes come from.",
            },
            {
                name: "fit",
                type: "ImageFit | undefined",
                description: "Defaults to `Fill`.",
            },
        ],
    },
    {
        id: "image-source",
        name: "ImageSource",
        category: "renderer",
        definition: 'export type ImageSource =\n  | { tag: "Bulletin"; value: string }\n  | { tag: "Archive"; value: string }\n;',
        description: "Where image bytes come from. The host fetches them; the tree carries no URL.",
        variants: [
            {
                name: "Bulletin",
                type: '{ tag: "Bulletin"; value: string }',
                description: "A Bulletin chain blob, addressed by its CID.",
            },
            {
                name: "Archive",
                type: '{ tag: "Archive"; value: string }',
                description: "A file inside the product's executable archive, as a path relative to\nthe archive root.",
            },
        ],
    },
    {
        id: "jam-peer-transport-event",
        name: "JamPeerTransportEvent",
        category: "jam_peer_transport",
        definition: 'export type JamPeerTransportEvent =\n  | { tag: "ConnClosed"; value: { conn: number } }\n  | { tag: "StreamFin"; value: { stream: number } }\n  | { tag: "Accepted"; value: { conn: number; stream: number; kind: number } }\n  | { tag: "PeerAccepted"; value: { conn: number; ed25519: HexString; ip: HexString; port: number } }\n;',
        description: "Asynchronous transport notification.",
        variants: [
            {
                name: "ConnClosed",
                type: '{ tag: "ConnClosed"; value: { conn: number } }',
                description: "The connection was closed by the peer or the host.",
            },
            {
                name: "StreamFin",
                type: '{ tag: "StreamFin"; value: { stream: number } }',
                description: "The peer finished its send side of a stream.",
            },
            {
                name: "Accepted",
                type: '{ tag: "Accepted"; value: { conn: number; stream: number; kind: number } }',
                description: "The peer opened a stream on an outgoing or accepted connection.",
            },
            {
                name: "PeerAccepted",
                type: '{ tag: "PeerAccepted"; value: { conn: number; ed25519: HexString; ip: HexString; port: number } }',
                description: "A mutually authenticated peer connected to the execution's listener.\nThis precedes every stream event for the connection.",
            },
        ],
    },
    {
        id: "legacy-account",
        name: "LegacyAccount",
        category: "account",
        definition: "export interface LegacyAccount {\n  publicKey: HexString;\n  name?: string;\n}",
        description: "A user-imported (legacy) account: public key plus an optional user-chosen\ndisplay name.\n\nReturned by [`HostGetLegacyAccountsResponse`]. Distinct from\n[`ProductAccount`], which is protocol-derived and never carries a label.",
        fields: [
            {
                name: "public_key",
                type: "HexString",
                description: "The account public key (variable-length bytes).",
            },
            {
                name: "name",
                type: "string | undefined",
                description: "Optional user-chosen display name.",
            },
        ],
    },
    {
        id: "legacy-account-tx-payload",
        name: "LegacyAccountTxPayload",
        category: "transaction",
        definition: "export interface LegacyAccountTxPayload {\n  signer: HexString;\n  genesisHash: HexString;\n  callData: HexString;\n  extensions: Array<TxPayloadExtension>;\n  txExtVersion: number;\n}",
        description: "Transaction payload for a legacy (non-product) account.\n\nIdentical to [`ProductAccountTxPayload`] except the signer is a raw\n32-byte account identifier.",
        fields: [
            {
                name: "signer",
                type: "HexString",
                description: "Raw 32-byte public key of the legacy account.",
            },
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain where the transaction will execute.",
            },
            {
                name: "call_data",
                type: "HexString",
                description: "SCALE-encoded Call data.",
            },
            {
                name: "extensions",
                type: "Array<TxPayloadExtension>",
                description: "Transaction extensions supplied by the caller.",
            },
            {
                name: "tx_ext_version",
                type: "number",
                description: "Version of the transaction extensions in `extensions`, as the runtime\nnumbers them.",
            },
        ],
    },
    {
        id: "media-account",
        name: "MediaAccount",
        category: "media",
        definition: 'export type MediaAccount =\n  | { tag: "Sr25519"; value: HexString }\n;',
        description: "Explicit algorithm and public key for a product-scoped remote account.",
        variants: [
            {
                name: "Sr25519",
                type: '{ tag: "Sr25519"; value: HexString }',
                description: "Product-derived sr25519 account; not a legacy wallet or transport address.",
            },
        ],
    },
    {
        id: "media-audio-route",
        name: "MediaAudioRoute",
        category: "media",
        definition: 'export type MediaAudioRoute = "Earpiece" | "Speaker" | "Headset" | "Other";',
        description: "Sanitized audio route class, never a device identifier or inventory.",
        variants: [
            {
                name: "Earpiece",
                type: '{ tag: "Earpiece"; value?: undefined }',
                description: "Handset earpiece.",
            },
            {
                name: "Speaker",
                type: '{ tag: "Speaker"; value?: undefined }',
                description: "Loudspeaker.",
            },
            {
                name: "Headset",
                type: '{ tag: "Headset"; value?: undefined }',
                description: "Headset output.",
            },
            {
                name: "Other",
                type: '{ tag: "Other"; value?: undefined }',
                description: "Any other route class.",
            },
        ],
    },
    {
        id: "media-call-outcome",
        name: "MediaCallOutcome",
        category: "media",
        definition: 'export type MediaCallOutcome = "LocalEnded" | "RemoteEnded" | "Refused" | "Busy" | "Unanswered" | "PermissionRevoked" | "IdentityLost" | "RuntimeClosed" | "ConnectivityLost" | "HostFailed";',
        description: "Bounded terminal business outcome; never a raw backend error string.",
        variants: [
            {
                name: "LocalEnded",
                type: '{ tag: "LocalEnded"; value?: undefined }',
                description: "Ended by the local product or trusted host controls.",
            },
            {
                name: "RemoteEnded",
                type: '{ tag: "RemoteEnded"; value?: undefined }',
                description: "Ended by the remote endpoint.",
            },
            {
                name: "Refused",
                type: '{ tag: "Refused"; value?: undefined }',
                description: "Invitation refused.",
            },
            {
                name: "Busy",
                type: '{ tag: "Busy"; value?: undefined }',
                description: "Remote endpoint busy.",
            },
            {
                name: "Unanswered",
                type: '{ tag: "Unanswered"; value?: undefined }',
                description: "Invitation reached its answer deadline.",
            },
            {
                name: "PermissionRevoked",
                type: '{ tag: "PermissionRevoked"; value?: undefined }',
                description: "Calling, microphone, or camera permission revoked.",
            },
            {
                name: "IdentityLost",
                type: '{ tag: "IdentityLost"; value?: undefined }',
                description: "Product/account/network authority lost.",
            },
            {
                name: "RuntimeClosed",
                type: '{ tag: "RuntimeClosed"; value?: undefined }',
                description: "Owning product runtime destroyed.",
            },
            {
                name: "ConnectivityLost",
                type: '{ tag: "ConnectivityLost"; value?: undefined }',
                description: "Connection or reconnection deadline reached.",
            },
            {
                name: "HostFailed",
                type: '{ tag: "HostFailed"; value?: undefined }',
                description: "Sanitized terminal host failure.",
            },
        ],
    },
    {
        id: "media-camera-kind",
        name: "MediaCameraKind",
        category: "media",
        definition: 'export type MediaCameraKind = "Front" | "Rear" | "Other";',
        description: "Sanitized camera class, never a device identifier or model.",
        variants: [
            {
                name: "Front",
                type: '{ tag: "Front"; value?: undefined }',
                description: "Front-facing camera.",
            },
            {
                name: "Rear",
                type: '{ tag: "Rear"; value?: undefined }',
                description: "Rear-facing camera.",
            },
            {
                name: "Other",
                type: '{ tag: "Other"; value?: undefined }',
                description: "Any other camera class.",
            },
        ],
    },
    {
        id: "media-capabilities",
        name: "MediaCapabilities",
        category: "media",
        definition: "export interface MediaCapabilities {\n  contractVersions: Array<number>;\n  network: MediaNetwork;\n  maxRemoteParticipants: number;\n  maxSessions: number;\n  maxSurfacesPerSession: number;\n  incomingLifetimeMs: number;\n  operationTimeoutMs: number;\n  consentTimeoutMs: number;\n  reconnectTimeoutMs: number;\n  limits: MediaRuntimeLimits;\n}",
        description: "Complete service discovery, with no permission prompt or capture side effect.\nMissing any mandatory capture, connectivity, picker, indicator, or unreadable\ncompositor facility makes the entire service unsupported, not partially ready.",
        fields: [
            {
                name: "contract_versions",
                type: "Array<number>",
                description: "Sorted unique supported contract versions, including 1 for this contract.",
            },
            {
                name: "network",
                type: "MediaNetwork",
                description: "Immutable host-configured network namespace for this runtime.",
            },
            {
                name: "max_remote_participants",
                type: "number",
                description: "Live remote endpoint limit, at least five; excludes the local endpoint.",
            },
            {
                name: "max_sessions",
                type: "number",
                description: "Live session limit, at least one.",
            },
            {
                name: "max_surfaces_per_session",
                type: "number",
                description: "At least twice the endpoint limit including the local endpoint.",
            },
            {
                name: "incoming_lifetime_ms",
                type: "number",
                description: "Incoming offer lifetime, 60,000 milliseconds in V1.",
            },
            {
                name: "operation_timeout_ms",
                type: "number",
                description: "Non-consent operation deadline, 5,000 milliseconds in V1.",
            },
            {
                name: "consent_timeout_ms",
                type: "number",
                description: "Host consent/picker deadline, 60,000 milliseconds in V1.",
            },
            {
                name: "reconnect_timeout_ms",
                type: "number",
                description: "Connection/reconnection deadline, 30,000 milliseconds in V1.",
            },
            {
                name: "limits",
                type: "MediaRuntimeLimits",
                description: "Actual finite budgets enforced by this runtime.",
            },
        ],
    },
    {
        id: "media-event",
        name: "MediaEvent",
        category: "media",
        definition: 'export type MediaEvent =\n  | { tag: "Snapshot"; value: { sequence: bigint; sessions: Array<MediaSessionSnapshot>; incoming: Array<MediaIncomingOffer>; viewport?: MediaViewport } }\n  | { tag: "SessionChanged"; value: { sequence: bigint; session: MediaSessionSnapshot } }\n  | { tag: "IncomingOffered"; value: { sequence: bigint; offer: MediaIncomingOffer } }\n  | { tag: "IncomingResolved"; value: { sequence: bigint; incomingId: MediaIncomingId; result: MediaIncomingResolution } }\n  | { tag: "ViewportChanged"; value: { sequence: bigint; viewport?: MediaViewport } }\n;',
        description: "Runtime-wide events. Each listener starts with an atomic current snapshot;\nsubsequent sequence values strictly increase. Resubscription does not replay\nold ringing events. Overflow terminates the stream with EventOverflow.",
        variants: [
            {
                name: "Snapshot",
                type: '{ tag: "Snapshot"; value: { sequence: bigint; sessions: Array<MediaSessionSnapshot>; incoming: Array<MediaIncomingOffer>; viewport?: MediaViewport } }',
                description: "Atomic initial state, including before any session exists.",
            },
            {
                name: "SessionChanged",
                type: '{ tag: "SessionChanged"; value: { sequence: bigint; session: MediaSessionSnapshot } }',
                description: "Authoritative session revision, including terminal teardown exactly once.",
            },
            {
                name: "IncomingOffered",
                type: '{ tag: "IncomingOffered"; value: { sequence: bigint; offer: MediaIncomingOffer } }',
                description: "Passive authenticated incoming offer; no consent or capture yet.",
            },
            {
                name: "IncomingResolved",
                type: '{ tag: "IncomingResolved"; value: { sequence: bigint; incomingId: MediaIncomingId; result: MediaIncomingResolution } }',
                description: "An offer can no longer be accepted.",
            },
            {
                name: "ViewportChanged",
                type: '{ tag: "ViewportChanged"; value: { sequence: bigint; viewport?: MediaViewport } }',
                description: "Transform changes hide stale pictures; detach/replace clears all layouts.",
            },
        ],
    },
    {
        id: "media-fit",
        name: "MediaFit",
        category: "media",
        definition: 'export type MediaFit = "Contain" | "Cover";',
        description: "Picture scaling inside its clipped, rounded rectangle.",
        variants: [
            {
                name: "Contain",
                type: '{ tag: "Contain"; value?: undefined }',
                description: "Preserve the full picture with letterboxing.",
            },
            {
                name: "Cover",
                type: '{ tag: "Cover"; value?: undefined }',
                description: "Crop to fill the rectangle.",
            },
        ],
    },
    {
        id: "media-incoming-decision",
        name: "MediaIncomingDecision",
        category: "media",
        definition: 'export type MediaIncomingDecision =\n  | { tag: "Refuse"; value?: undefined }\n  | { tag: "AcceptNew"; value: { operationId: MediaOperationId; tracks: MediaLocalTracks } }\n  | { tag: "AcceptExisting"; value: { operationId: MediaOperationId; sessionId: MediaSessionId } }\n;',
        description: "Incoming decisions atomically claim an offer once acceptance begins.",
        variants: [
            {
                name: "Refuse",
                type: '{ tag: "Refuse"; value?: undefined }',
                description: "Cleanup requiring no permission, subscription, or new operation quota.",
            },
            {
                name: "AcceptNew",
                type: '{ tag: "AcceptNew"; value: { operationId: MediaOperationId; tracks: MediaLocalTracks } }',
                description: "Atomically create a session and accept after required consent.",
            },
            {
                name: "AcceptExisting",
                type: '{ tag: "AcceptExisting"; value: { operationId: MediaOperationId; sessionId: MediaSessionId } }',
                description: "Join only the offer's matching existing session; never merge calls.",
            },
        ],
    },
    {
        id: "media-incoming-id",
        name: "MediaIncomingId",
        category: "media",
        definition: "export type MediaIncomingId = HexString;",
        description: "Host-minted, single-use authenticated incoming-offer capability.",
    },
    {
        id: "media-incoming-offer",
        name: "MediaIncomingOffer",
        category: "media",
        definition: "export interface MediaIncomingOffer {\n  incomingId: MediaIncomingId;\n  peer: MediaPeer;\n  requestedRemoteTracks: MediaRemoteState;\n  remainingMs: number;\n  existingSession?: MediaSessionId;\n}",
        description: "Authenticated, expiring offer; passive delivery does not create a session.",
        fields: [
            {
                name: "incoming_id",
                type: "MediaIncomingId",
                description: "Single-use capability bound to sender, nonce, destination, and authority.",
            },
            {
                name: "peer",
                type: "MediaPeer",
                description: "Authenticated remote product account.",
            },
            {
                name: "requested_remote_tracks",
                type: "MediaRemoteState",
                description: "Declared caller intent: only Off or Starting, not proof of live capture.",
            },
            {
                name: "remaining_ms",
                type: "number",
                description: "Remaining host-monotonic lifetime measured at emission.",
            },
            {
                name: "existing_session",
                type: "MediaSessionId | undefined",
                description: "Existing local session only for an authenticated offer from its group.",
            },
        ],
    },
    {
        id: "media-incoming-resolution",
        name: "MediaIncomingResolution",
        category: "media",
        definition: 'export type MediaIncomingResolution = "Accepted" | "Refused" | "Expired" | "Cancelled" | "AnsweredElsewhere";',
        description: "Bounded reason an incoming offer no longer rings.",
        variants: [
            {
                name: "Accepted",
                type: '{ tag: "Accepted"; value?: undefined }',
                description: "Accepted locally.",
            },
            {
                name: "Refused",
                type: '{ tag: "Refused"; value?: undefined }',
                description: "Refused locally.",
            },
            {
                name: "Expired",
                type: '{ tag: "Expired"; value?: undefined }',
                description: "Authoritative lifetime expired.",
            },
            {
                name: "Cancelled",
                type: '{ tag: "Cancelled"; value?: undefined }',
                description: "Cancelled before completion.",
            },
            {
                name: "AnsweredElsewhere",
                type: '{ tag: "AnsweredElsewhere"; value?: undefined }',
                description: "Claimed by another authorized host endpoint.",
            },
        ],
    },
    {
        id: "media-incoming-response",
        name: "MediaIncomingResponse",
        category: "media",
        definition: 'export type MediaIncomingResponse =\n  | { tag: "Refused"; value?: undefined }\n  | { tag: "Accepted"; value: { session: MediaSessionSnapshot; participant: MediaParticipantSnapshot } }\n;',
        description: "Result of a successful incoming decision.",
        variants: [
            {
                name: "Refused",
                type: '{ tag: "Refused"; value?: undefined }',
                description: "Offer refused without capture or signaling a new call.",
            },
            {
                name: "Accepted",
                type: '{ tag: "Accepted"; value: { session: MediaSessionSnapshot; participant: MediaParticipantSnapshot } }',
                description: "Offer accepted, returning both authoritative owned resources.",
            },
        ],
    },
    {
        id: "media-local-state",
        name: "MediaLocalState",
        category: "media",
        definition: "export interface MediaLocalState {\n  microphone: MediaTrackState;\n  camera: MediaTrackState;\n  screen: MediaTrackState;\n  cameraKind?: MediaCameraKind;\n  audioRoute?: MediaAudioRoute;\n}",
        description: "Host-observed local media and sanitized selected device classes.",
        fields: [
            {
                name: "microphone",
                type: "MediaTrackState",
                description: "Actual microphone state.",
            },
            {
                name: "camera",
                type: "MediaTrackState",
                description: "Actual camera state.",
            },
            {
                name: "screen",
                type: "MediaTrackState",
                description: "Actual screen-sharing state.",
            },
            {
                name: "camera_kind",
                type: "MediaCameraKind | undefined",
                description: "Actual camera class, if selected.",
            },
            {
                name: "audio_route",
                type: "MediaAudioRoute | undefined",
                description: "Actual audio route class, if selected.",
            },
        ],
    },
    {
        id: "media-local-tracks",
        name: "MediaLocalTracks",
        category: "media",
        definition: "export interface MediaLocalTracks {\n  microphone: boolean;\n  camera: boolean;\n  screen: boolean;\n  cameraPreference?: MediaCameraKind;\n  audioPreference?: MediaAudioRoute;\n}",
        description: "Complete replacement capture intent. All false means receive-only.\nPreferences are advisory; screen capture always uses the trusted host picker.",
        fields: [
            {
                name: "microphone",
                type: "boolean",
                description: "Request microphone capture.",
            },
            {
                name: "camera",
                type: "boolean",
                description: "Request camera capture.",
            },
            {
                name: "screen",
                type: "boolean",
                description: "Request screen capture without selecting a source on the product side.",
            },
            {
                name: "camera_preference",
                type: "MediaCameraKind | undefined",
                description: "Advisory camera class preference.",
            },
            {
                name: "audio_preference",
                type: "MediaAudioRoute | undefined",
                description: "Advisory audio route preference.",
            },
        ],
    },
    {
        id: "media-network",
        name: "MediaNetwork",
        category: "media",
        definition: "export interface MediaNetwork {\n  genesisHash: HexString;\n}",
        description: "Host-configured network namespace; never inferred from a display label or URL.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Genesis hash identifying the authenticated signaling namespace.",
            },
        ],
    },
    {
        id: "media-operation-failure",
        name: "MediaOperationFailure",
        category: "media",
        definition: 'export type MediaOperationFailure =\n  | { tag: "Denied"; value?: undefined }\n  | { tag: "Domain"; value: { error: HostMediaError } }\n  | { tag: "HostFailure"; value?: undefined }\n;',
        description: "Retained sanitized failure; diagnostics never enter the operation history.",
        variants: [
            {
                name: "Denied",
                type: '{ tag: "Denied"; value?: undefined }',
                description: "User or authority denied the operation.",
            },
            {
                name: "Domain",
                type: '{ tag: "Domain"; value: { error: HostMediaError } }',
                description: "Bounded Media domain failure.",
            },
            {
                name: "HostFailure",
                type: '{ tag: "HostFailure"; value?: undefined }',
                description: "Host failure without a diagnostic string.",
            },
        ],
    },
    {
        id: "media-operation-id",
        name: "MediaOperationId",
        category: "media",
        definition: "export type MediaOperationId = HexString;",
        description: "Client-random operation correlation key, shared across runtime listeners.\nReusing a key with a different request is an operation conflict.",
    },
    {
        id: "media-operation-kind",
        name: "MediaOperationKind",
        category: "media",
        definition: 'export type MediaOperationKind = "CreateSession" | "AddParticipant" | "AcceptIncoming" | "SetLocalTracks";',
        description: "Mutation category retained with a correlation key.",
        variants: [
            {
                name: "CreateSession",
                type: '{ tag: "CreateSession"; value?: undefined }',
                description: "Session creation.",
            },
            {
                name: "AddParticipant",
                type: '{ tag: "AddParticipant"; value?: undefined }',
                description: "Outbound invitation admission.",
            },
            {
                name: "AcceptIncoming",
                type: '{ tag: "AcceptIncoming"; value?: undefined }',
                description: "Incoming acceptance, new or existing session.",
            },
            {
                name: "SetLocalTracks",
                type: '{ tag: "SetLocalTracks"; value?: undefined }',
                description: "Complete local capture-intent replacement.",
            },
        ],
    },
    {
        id: "media-operation-result",
        name: "MediaOperationResult",
        category: "media",
        definition: 'export type MediaOperationResult =\n  | { tag: "Session"; value: { sessionId: MediaSessionId } }\n  | { tag: "Participant"; value: { sessionId: MediaSessionId; participantId: MediaParticipantId } }\n  | { tag: "Incoming"; value: { incomingId: MediaIncomingId; sessionId: MediaSessionId; participantId: MediaParticipantId } }\n  | { tag: "Tracks"; value: { sessionId: MediaSessionId } }\n;',
        description: "Exact committed resources, without guessing from concurrent session snapshots.",
        variants: [
            {
                name: "Session",
                type: '{ tag: "Session"; value: { sessionId: MediaSessionId } }',
                description: "Created a session.",
            },
            {
                name: "Participant",
                type: '{ tag: "Participant"; value: { sessionId: MediaSessionId; participantId: MediaParticipantId } }',
                description: "Admitted an outbound participant.",
            },
            {
                name: "Incoming",
                type: '{ tag: "Incoming"; value: { incomingId: MediaIncomingId; sessionId: MediaSessionId; participantId: MediaParticipantId } }',
                description: "Accepted a specific incoming offer.",
            },
            {
                name: "Tracks",
                type: '{ tag: "Tracks"; value: { sessionId: MediaSessionId } }',
                description: "Committed local intent for a session.",
            },
        ],
    },
    {
        id: "media-operation-snapshot",
        name: "MediaOperationSnapshot",
        category: "media",
        definition: "export interface MediaOperationSnapshot {\n  operationId: MediaOperationId;\n  kind?: MediaOperationKind;\n  state: MediaOperationState;\n}",
        description: "Authoritative runtime-wide correlation record, shared across all listeners.",
        fields: [
            {
                name: "operation_id",
                type: "MediaOperationId",
                description: "Client-random key identifying the original request.",
            },
            {
                name: "kind",
                type: "MediaOperationKind | undefined",
                description: "None only for cancellation-before-admission tombstones.",
            },
            {
                name: "state",
                type: "MediaOperationState",
                description: "Authoritative current or terminal outcome.",
            },
        ],
    },
    {
        id: "media-operation-state",
        name: "MediaOperationState",
        category: "media",
        definition: 'export type MediaOperationState =\n  | { tag: "Pending"; value?: undefined }\n  | { tag: "Committed"; value: { result: MediaOperationResult } }\n  | { tag: "Failed"; value: { failure: MediaOperationFailure } }\n  | { tag: "Cancelled"; value?: undefined }\n;',
        description: "Cancellation linearizes against commit; a committed result is never undone\nor misreported as cancelled. Terminal records last for the owning runtime.",
        variants: [
            {
                name: "Pending",
                type: '{ tag: "Pending"; value?: undefined }',
                description: "Admitted and not yet settled.",
            },
            {
                name: "Committed",
                type: '{ tag: "Committed"; value: { result: MediaOperationResult } }',
                description: "Effects committed before any cancellation won.",
            },
            {
                name: "Failed",
                type: '{ tag: "Failed"; value: { failure: MediaOperationFailure } }',
                description: "Settled without committing the mutation.",
            },
            {
                name: "Cancelled",
                type: '{ tag: "Cancelled"; value?: undefined }',
                description: "Cancellation won; delayed original requests and callbacks cannot act.",
            },
        ],
    },
    {
        id: "media-participant-id",
        name: "MediaParticipantId",
        category: "media",
        definition: "export type MediaParticipantId = HexString;",
        description: "Host-minted remote endpoint capability within one owned session.",
    },
    {
        id: "media-participant-snapshot",
        name: "MediaParticipantSnapshot",
        category: "media",
        definition: "export interface MediaParticipantSnapshot {\n  participantId: MediaParticipantId;\n  peer: MediaPeer;\n  state: MediaParticipantState;\n  media: MediaRemoteState;\n  outcome?: MediaCallOutcome;\n}",
        description: "Current state of one remote endpoint; the local endpoint has no participant ID.",
        fields: [
            {
                name: "participant_id",
                type: "MediaParticipantId",
                description: "Runtime-scoped participant capability.",
            },
            {
                name: "peer",
                type: "MediaPeer",
                description: "Authenticated remote product account.",
            },
            {
                name: "state",
                type: "MediaParticipantState",
                description: "Authoritative endpoint state.",
            },
            {
                name: "media",
                type: "MediaRemoteState",
                description: "Host-observed remote media state.",
            },
            {
                name: "outcome",
                type: "MediaCallOutcome | undefined",
                description: "Terminal outcome, if any.",
            },
        ],
    },
    {
        id: "media-participant-state",
        name: "MediaParticipantState",
        category: "media",
        definition: 'export type MediaParticipantState = "Inviting" | "Connecting" | "Connected" | "Reconnecting" | "Left";',
        description: "Authoritative state of one remote endpoint.",
        variants: [
            {
                name: "Inviting",
                type: '{ tag: "Inviting"; value?: undefined }',
                description: "An outbound invitation is awaiting an answer.",
            },
            {
                name: "Connecting",
                type: '{ tag: "Connecting"; value?: undefined }',
                description: "Accepted and establishing media connectivity.",
            },
            {
                name: "Connected",
                type: '{ tag: "Connected"; value?: undefined }',
                description: "Media connectivity established.",
            },
            {
                name: "Reconnecting",
                type: '{ tag: "Reconnecting"; value?: undefined }',
                description: "Recovering connectivity within the host deadline.",
            },
            {
                name: "Left",
                type: '{ tag: "Left"; value?: undefined }',
                description: "Terminal for this participant capability.",
            },
        ],
    },
    {
        id: "media-peer",
        name: "MediaPeer",
        category: "media",
        definition: "export interface MediaPeer {\n  network: MediaNetwork;\n  productId: string;\n  account: MediaAccount;\n}",
        description: "Authenticated destination. V1 permits only the caller's network and product.",
        fields: [
            {
                name: "network",
                type: "MediaNetwork",
                description: "Network namespace returned by discovery.",
            },
            {
                name: "product_id",
                type: "string",
                description: "Full canonical authenticated product identifier, including subdomains.",
            },
            {
                name: "account",
                type: "MediaAccount",
                description: "Product account resolved and authenticated by the host.",
            },
        ],
    },
    {
        id: "media-picture-kind",
        name: "MediaPictureKind",
        category: "media",
        definition: 'export type MediaPictureKind = "Camera" | "Screen";',
        description: "Host-owned picture kind, without a readable frame or stream handle.",
        variants: [
            {
                name: "Camera",
                type: '{ tag: "Camera"; value?: undefined }',
                description: "Camera picture.",
            },
            {
                name: "Screen",
                type: '{ tag: "Screen"; value?: undefined }',
                description: "Screen-sharing picture.",
            },
        ],
    },
    {
        id: "media-picture-source",
        name: "MediaPictureSource",
        category: "media",
        definition: 'export type MediaPictureSource =\n  | { tag: "Local"; value: { picture: MediaPictureKind } }\n  | { tag: "Remote"; value: { participantId: MediaParticipantId; picture: MediaPictureKind } }\n;',
        description: "Selects an unreadable host-composited local preview or remote picture.",
        variants: [
            {
                name: "Local",
                type: '{ tag: "Local"; value: { picture: MediaPictureKind } }',
                description: "Self-preview uses the same isolated compositor as remote pictures.",
            },
            {
                name: "Remote",
                type: '{ tag: "Remote"; value: { participantId: MediaParticipantId; picture: MediaPictureKind } }',
                description: "Picture belonging to an owned participant in this session.",
            },
        ],
    },
    {
        id: "media-placement",
        name: "MediaPlacement",
        category: "media",
        definition: 'export type MediaPlacement = "BelowProduct" | "AboveProduct";',
        description: "Placement relative to the complete product plane, always below trusted UI.",
        variants: [
            {
                name: "BelowProduct",
                type: '{ tag: "BelowProduct"; value?: undefined }',
                description: "Below all product content; the product must be transparent there.",
            },
            {
                name: "AboveProduct",
                type: '{ tag: "AboveProduct"; value?: undefined }',
                description: "Above all product content, not interleaved with arbitrary DOM z-indices.",
            },
        ],
    },
    {
        id: "media-rect",
        name: "MediaRect",
        category: "media",
        definition: "export interface MediaRect {\n  x: number;\n  y: number;\n  width: number;\n  height: number;\n}",
        description: "Axis-aligned logical viewport rectangle. Negative positions permit clipping;\narithmetic overflow is rejected, and zero size draws nothing.",
        fields: [
            {
                name: "x",
                type: "number",
                description: "Left edge relative to viewport origin.",
            },
            {
                name: "y",
                type: "number",
                description: "Top edge relative to viewport origin.",
            },
            {
                name: "width",
                type: "number",
                description: "Logical width.",
            },
            {
                name: "height",
                type: "number",
                description: "Logical height.",
            },
        ],
    },
    {
        id: "media-remote-state",
        name: "MediaRemoteState",
        category: "media",
        definition: "export interface MediaRemoteState {\n  microphone: MediaTrackState;\n  camera: MediaTrackState;\n  screen: MediaTrackState;\n}",
        description: "Remote track states, without quality metrics or device metadata.",
        fields: [
            {
                name: "microphone",
                type: "MediaTrackState",
                description: "Remote microphone state.",
            },
            {
                name: "camera",
                type: "MediaTrackState",
                description: "Remote camera state.",
            },
            {
                name: "screen",
                type: "MediaTrackState",
                description: "Remote screen-sharing state.",
            },
        ],
    },
    {
        id: "media-resource",
        name: "MediaResource",
        category: "media",
        definition: 'export type MediaResource = "Sessions" | "Participants" | "Incoming" | "Operations" | "Subscriptions";',
        description: "Exhausted finite resource class, without exposing another runtime's state.",
        variants: [
            {
                name: "Sessions",
                type: '{ tag: "Sessions"; value?: undefined }',
                description: "Runtime session issuance budget.",
            },
            {
                name: "Participants",
                type: '{ tag: "Participants"; value?: undefined }',
                description: "Runtime participant issuance budget.",
            },
            {
                name: "Incoming",
                type: '{ tag: "Incoming"; value?: undefined }',
                description: "Incoming issuance or pending-offer budget.",
            },
            {
                name: "Operations",
                type: '{ tag: "Operations"; value?: undefined }',
                description: "Retained operation budget.",
            },
            {
                name: "Subscriptions",
                type: '{ tag: "Subscriptions"; value?: undefined }',
                description: "Active subscription budget.",
            },
        ],
    },
    {
        id: "media-runtime-limits",
        name: "MediaRuntimeLimits",
        category: "media",
        definition: "export interface MediaRuntimeLimits {\n  maxIssuedSessions: number;\n  maxIssuedParticipants: number;\n  maxIssuedIncoming: number;\n  maxOperations: number;\n  maxPendingIncoming: number;\n  maxSubscriptions: number;\n  eventQueueCapacity: number;\n}",
        description: "Finite runtime-lifetime retention and delivery budgets, reserved before effects.\nKnown cleanup never allocates quota; terminal and operation tombstones are not\nsilently evicted. Lower host budgets must still support the six-endpoint floor.",
        fields: [
            {
                name: "max_issued_sessions",
                type: "number",
                description: "Total session IDs that may be issued in this runtime (core default 256).",
            },
            {
                name: "max_issued_participants",
                type: "number",
                description: "Total participant IDs that may be issued (core default 2048).",
            },
            {
                name: "max_issued_incoming",
                type: "number",
                description: "Total incoming IDs that may be issued (core default 4096).",
            },
            {
                name: "max_operations",
                type: "number",
                description: "Retained operation keys, including cancellation tombstones (default 8192).",
            },
            {
                name: "max_pending_incoming",
                type: "number",
                description: "Simultaneously pending incoming offers (core default 32).",
            },
            {
                name: "max_subscriptions",
                type: "number",
                description: "Simultaneous runtime listeners (core default 8).",
            },
            {
                name: "event_queue_capacity",
                type: "number",
                description: "Queued events per listener (core default 128); overflow terminates it.",
            },
        ],
    },
    {
        id: "media-session-id",
        name: "MediaSessionId",
        category: "media",
        definition: "export type MediaSessionId = HexString;",
        description: "Host-minted, unguessable session capability, bound to one product runtime.",
    },
    {
        id: "media-session-snapshot",
        name: "MediaSessionSnapshot",
        category: "media",
        definition: "export interface MediaSessionSnapshot {\n  sessionId: MediaSessionId;\n  revision: bigint;\n  state: MediaSessionState;\n  requested: MediaLocalTracks;\n  actual: MediaLocalState;\n  participants: Array<MediaParticipantSnapshot>;\n  outcome?: MediaCallOutcome;\n}",
        description: "Authoritative session state. Remote departure does not implicitly end it.",
        fields: [
            {
                name: "session_id",
                type: "MediaSessionId",
                description: "Runtime-scoped session capability.",
            },
            {
                name: "revision",
                type: "bigint",
                description: "Strictly increasing per-session revision.",
            },
            {
                name: "state",
                type: "MediaSessionState",
                description: "Aggregate endpoint state.",
            },
            {
                name: "requested",
                type: "MediaLocalTracks",
                description: "Last committed complete local intent.",
            },
            {
                name: "actual",
                type: "MediaLocalState",
                description: "Host-observed actual capture and routing state.",
            },
            {
                name: "participants",
                type: "Array<MediaParticipantSnapshot>",
                description: "Remote endpoints, including their terminal outcomes.",
            },
            {
                name: "outcome",
                type: "MediaCallOutcome | undefined",
                description: "Terminal session outcome, if any.",
            },
        ],
    },
    {
        id: "media-session-state",
        name: "MediaSessionState",
        category: "media",
        definition: 'export type MediaSessionState = "Ready" | "Negotiating" | "Connecting" | "Connected" | "Reconnecting" | "Ended";',
        description: "Authoritative aggregate session state, independent of track interruption.",
        variants: [
            {
                name: "Ready",
                type: '{ tag: "Ready"; value?: undefined }',
                description: "No nonterminal participants; the session remains explicitly owned.",
            },
            {
                name: "Negotiating",
                type: '{ tag: "Negotiating"; value?: undefined }',
                description: "Invitations are outstanding.",
            },
            {
                name: "Connecting",
                type: '{ tag: "Connecting"; value?: undefined }',
                description: "An accepted endpoint is connecting; takes precedence over negotiating.",
            },
            {
                name: "Connected",
                type: '{ tag: "Connected"; value?: undefined }',
                description: "All accepted nonterminal endpoints are connected and no invite remains.",
            },
            {
                name: "Reconnecting",
                type: '{ tag: "Reconnecting"; value?: undefined }',
                description: "An established endpoint is recovering; takes precedence over connecting.",
            },
            {
                name: "Ended",
                type: '{ tag: "Ended"; value?: undefined }',
                description: "Terminal, with all capture, signaling, playback, and surfaces released.",
            },
        ],
    },
    {
        id: "media-surface",
        name: "MediaSurface",
        category: "media",
        definition: "export interface MediaSurface {\n  surfaceId: number;\n  source: MediaPictureSource;\n  rect: MediaRect;\n  clip: MediaRect;\n  cornerRadius: number;\n  placement: MediaPlacement;\n  depth: number;\n  fit: MediaFit;\n  mirrored: boolean;\n  visible: boolean;\n}",
        description: "One unreadable sibling compositor layer. Layers do not receive product input\nand are excluded from product renderer/screenshot APIs. Off or interrupted\nsources never retain stale captured frames. Hiding pictures does not stop audio.",
        fields: [
            {
                name: "surface_id",
                type: "number",
                description: "Product-chosen layout key, unique within the session's submitted set.",
            },
            {
                name: "source",
                type: "MediaPictureSource",
                description: "Local or owned remote picture.",
            },
            {
                name: "rect",
                type: "MediaRect",
                description: "Target logical viewport rectangle.",
            },
            {
                name: "clip",
                type: "MediaRect",
                description: "Additional clipping rectangle, intersected with viewport and host region.",
            },
            {
                name: "corner_radius",
                type: "number",
                description: "Clamped to half the smaller target dimension.",
            },
            {
                name: "placement",
                type: "MediaPlacement",
                description: "Placement plane relative to all product content.",
            },
            {
                name: "depth",
                type: "number",
                description: "Lower is behind higher; ties sort by session bytes then surface ID.",
            },
            {
                name: "fit",
                type: "MediaFit",
                description: "Aspect-ratio treatment within the clip.",
            },
            {
                name: "mirrored",
                type: "boolean",
                description: "Presentation only; does not change what peers receive.",
            },
            {
                name: "visible",
                type: "boolean",
                description: "False draws no picture, without changing capture or audio playback.",
            },
        ],
    },
    {
        id: "media-track-state",
        name: "MediaTrackState",
        category: "media",
        definition: 'export type MediaTrackState = "Off" | "Starting" | "Live" | "Interrupted";',
        description: "Actual track state, without exposing underlying capture or stream objects.",
        variants: [
            {
                name: "Off",
                type: '{ tag: "Off"; value?: undefined }',
                description: "No sending or stale picture remains after an off intent commits.",
            },
            {
                name: "Starting",
                type: '{ tag: "Starting"; value?: undefined }',
                description: "Requested but not yet live.",
            },
            {
                name: "Live",
                type: '{ tag: "Live"; value?: undefined }',
                description: "Host-observed live track.",
            },
            {
                name: "Interrupted",
                type: '{ tag: "Interrupted"; value?: undefined }',
                description: "Temporarily interrupted, distinct from permission revocation.",
            },
        ],
    },
    {
        id: "media-viewport",
        name: "MediaViewport",
        category: "media",
        definition: "export interface MediaViewport {\n  revision: bigint;\n  width: number;\n  height: number;\n  deviceScaleNumerator: number;\n  deviceScaleDenominator: number;\n}",
        description: "One authorized rendering attachment shared by every session in a runtime.\nRevision never restarts after detach/replace. Product coordinates are logical\nviewport units (CSS pixels on web), not document or physical screen coordinates.",
        fields: [
            {
                name: "revision",
                type: "bigint",
                description: "Runtime-monotonic transform/attachment revision.",
            },
            {
                name: "width",
                type: "number",
                description: "Logical viewport width.",
            },
            {
                name: "height",
                type: "number",
                description: "Logical viewport height.",
            },
            {
                name: "device_scale_numerator",
                type: "number",
                description: "Effective uniform physical-pixels/logical-unit ratio numerator.",
            },
            {
                name: "device_scale_denominator",
                type: "number",
                description: "Positive scale denominator; products must not pre-scale rectangles.",
            },
        ],
    },
    {
        id: "modifier",
        name: "Modifier",
        category: "renderer",
        definition: 'export type Modifier =\n  | { tag: "Margin"; value: Dimensions }\n  | { tag: "Padding"; value: Dimensions }\n  | { tag: "Background"; value: Background }\n  | { tag: "Border"; value: BorderStyle }\n  | { tag: "Height"; value: Size }\n  | { tag: "Width"; value: Size }\n  | { tag: "MinWidth"; value: Size }\n  | { tag: "MinHeight"; value: Size }\n  | { tag: "FillWidth"; value: boolean }\n  | { tag: "FillHeight"; value: boolean }\n  | { tag: "Opacity"; value: number }\n  | { tag: "BlendingMode"; value: BlendingMode }\n;',
        description: "Layout and styling applied to one node.",
        variants: [
            {
                name: "Margin",
                type: '{ tag: "Margin"; value: Dimensions }',
                description: "Outer spacing.",
            },
            {
                name: "Padding",
                type: '{ tag: "Padding"; value: Dimensions }',
                description: "Inner spacing.",
            },
            {
                name: "Background",
                type: '{ tag: "Background"; value: Background }',
                description: "Background fill.",
            },
            {
                name: "Border",
                type: '{ tag: "Border"; value: BorderStyle }',
                description: "Border.",
            },
            {
                name: "Height",
                type: '{ tag: "Height"; value: Size }',
                description: "Fixed height.",
            },
            {
                name: "Width",
                type: '{ tag: "Width"; value: Size }',
                description: "Fixed width.",
            },
            {
                name: "MinWidth",
                type: '{ tag: "MinWidth"; value: Size }',
                description: "Minimum width.",
            },
            {
                name: "MinHeight",
                type: '{ tag: "MinHeight"; value: Size }',
                description: "Minimum height.",
            },
            {
                name: "FillWidth",
                type: '{ tag: "FillWidth"; value: boolean }',
                description: "Fill the available width.",
            },
            {
                name: "FillHeight",
                type: '{ tag: "FillHeight"; value: boolean }',
                description: "Fill the available height.",
            },
            {
                name: "Opacity",
                type: '{ tag: "Opacity"; value: number }',
                description: "0 is transparent, 255 is opaque.",
            },
            {
                name: "BlendingMode",
                type: '{ tag: "BlendingMode"; value: BlendingMode }',
                description: "Compositing mode against what is behind the node.",
            },
        ],
    },
    {
        id: "notification-activation",
        name: "NotificationActivation",
        category: "notifications",
        definition: "export interface NotificationActivation {\n  sequence: bigint;\n  notificationId: number;\n  route: string;\n}",
        description: "A host-admitted notification activation for the authenticated product,\naccount and environment bound to this runtime.",
        fields: [
            {
                name: "sequence",
                type: "bigint",
                description: "Host-assigned sequence, unique within the bound activation queue.",
            },
            {
                name: "notification_id",
                type: "number",
                description: "Identifier of the activated notification.",
            },
            {
                name: "route",
                type: "string",
                description: "Original product destination (local path or supported deep-link URI).\nOpaque data for the product router, never host navigation authority.",
            },
        ],
    },
    {
        id: "notification-activation-acknowledge-request",
        name: "NotificationActivationAcknowledgeRequest",
        category: "notifications",
        definition: "export interface NotificationActivationAcknowledgeRequest {\n  sequence: bigint;\n}",
        description: "Acknowledge one handled activation in the runtime's bound queue.",
        fields: [
            {
                name: "sequence",
                type: "bigint",
                description: "Exact sequence to acknowledge; never a cumulative watermark.",
            },
        ],
    },
    {
        id: "notification-activations",
        name: "NotificationActivations",
        category: "notifications",
        definition: "export interface NotificationActivations {\n  events: Array<NotificationActivation>;\n}",
        description: "Pending activations, retained until individually acknowledged. Hosts return\nat most 32 events in sequence order, without consuming them on retrieval.",
        fields: [
            {
                name: "events",
                type: "Array<NotificationActivation>",
                description: "Pending events in ascending sequence order.",
            },
        ],
    },
    {
        id: "operation-started-result",
        name: "OperationStartedResult",
        category: "chain",
        definition: 'export type OperationStartedResult =\n  | { tag: "Started"; value: { operationId: string } }\n  | { tag: "LimitReached"; value?: undefined }\n;',
        description: "Outcome of starting a chain-head operation.",
        variants: [
            {
                name: "Started",
                type: '{ tag: "Started"; value: { operationId: string } }',
                description: "The operation was accepted; results arrive as follow events.",
            },
            {
                name: "LimitReached",
                type: '{ tag: "LimitReached"; value?: undefined }',
                description: "Too many operations are in progress; retry after some complete.",
            },
        ],
    },
    {
        id: "own-avatar-slot",
        name: "OwnAvatarSlot",
        category: "profile",
        definition: "export interface OwnAvatarSlot {\n  slot: number;\n  rect: AvatarRect;\n  clip: AvatarRect;\n}",
        description: "Where the product draws the signed-in user's own avatar.",
        fields: [
            {
                name: "slot",
                type: "number",
                description: "Product-chosen id, unique within this placement.",
            },
            {
                name: "rect",
                type: "AvatarRect",
                description: "Bounding box of the avatar circle: square, 1 to 1024 units a side.",
            },
            {
                name: "clip",
                type: "AvatarRect",
                description: "Visible region the avatar is cut to.",
            },
        ],
    },
    {
        id: "payment-top-up-source",
        name: "PaymentTopUpSource",
        category: "payment",
        definition: 'export type PaymentTopUpSource =\n  | { tag: "ProductAccount"; value: { derivationIndex: DerivationIndex } }\n  | { tag: "PrivateKey"; value: { sr25519SecretKey: HexString } }\n  | { tag: "Coins"; value: { sr25519SecretKeys: Array<HexString> } }\n;',
        description: "Source for a payment top-up operation.\n\nSee [RFC 0006].\n\n[RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94",
        variants: [
            {
                name: "ProductAccount",
                type: '{ tag: "ProductAccount"; value: { derivationIndex: DerivationIndex } }',
                description: "Fund from one of the calling product's scoped accounts.",
            },
            {
                name: "PrivateKey",
                type: '{ tag: "PrivateKey"; value: { sr25519SecretKey: HexString } }',
                description: "Fund from a one-time account represented by its private key. This is a\nstandard account holding public funds, not a coin key.",
            },
            {
                name: "Coins",
                type: '{ tag: "Coins"; value: { sr25519SecretKeys: Array<HexString> } }',
                description: "Fund directly from coin secret keys. Each key is an sr25519 secret\ncontrolling a single coin.",
            },
        ],
    },
    {
        id: "pocket-card",
        name: "PocketCard",
        category: "pocket",
        definition: "export interface PocketCard {\n  cardId: string;\n  privileged: boolean;\n}",
        description: "One of the calling product's Pocket cards.",
        fields: [
            {
                name: "card_id",
                type: "string",
                description: "Card label declared by the product, unique within the product.",
            },
            {
                name: "privileged",
                type: "boolean",
                description: "Placed by the host itself; removable by neither the user nor the product.",
            },
        ],
    },
    {
        id: "preimage-submit-error",
        name: "PreimageSubmitError",
        category: "preimage",
        definition: 'export type PreimageSubmitError =\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Preimage submission error.",
        variants: [
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "product-account",
        name: "ProductAccount",
        category: "account",
        definition: "export interface ProductAccount {\n  publicKey: HexString;\n}",
        description: "A product account: public key only, no display name.",
        fields: [
            {
                name: "public_key",
                type: "HexString",
                description: "The account public key (variable-length bytes).",
            },
        ],
    },
    {
        id: "product-account-id",
        name: "ProductAccountId",
        category: "account",
        definition: "export interface ProductAccountId {\n  dotNsIdentifier: string;\n  derivationIndex: DerivationIndex;\n}",
        description: "Identifies a product-specific account by combining a dotNS domain name with a\nderivation index.",
        fields: [
            {
                name: "dot_ns_identifier",
                type: "string",
                description: 'A dotNS domain name identifier (e.g., `"my-product.dot"`).',
            },
            {
                name: "derivation_index",
                type: "DerivationIndex",
                description: "Account selector within the product subtree.",
            },
        ],
    },
    {
        id: "product-account-tx-payload",
        name: "ProductAccountTxPayload",
        category: "transaction",
        definition: "export interface ProductAccountTxPayload {\n  signer: ProductAccountId;\n  genesisHash: HexString;\n  callData: HexString;\n  extensions: Array<TxPayloadExtension>;\n  txExtVersion: number;\n  contacts: Array<ContactHandle>;\n}",
        description: "Transaction payload for a product account.\n\nContains everything the host needs to construct a signed extrinsic.\nThe signer is a [`ProductAccountId`]; the host resolves the\ncorresponding key pair through its account management layer.",
        fields: [
            {
                name: "signer",
                type: "ProductAccountId",
                description: "Product account that will sign the transaction.",
            },
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain where the transaction will execute.",
            },
            {
                name: "call_data",
                type: "HexString",
                description: "SCALE-encoded Call data.",
            },
            {
                name: "extensions",
                type: "Array<TxPayloadExtension>",
                description: "Transaction extensions supplied by the caller.",
            },
            {
                name: "tx_ext_version",
                type: "number",
                description: "Version of the transaction extensions in `extensions`, as the runtime\nnumbers them.",
            },
            {
                name: "contacts",
                type: "Array<ContactHandle>",
                description: "Contact handles `call_data` names, which the host replaces with the\naccounts they resolve to before anything is signed or shown.\n\nA product declares them rather than passing offsets: an offset is a\nnumber it computes about its own encoding and gets wrong silently,\nwhile a declared handle is either in the call or it is not, and a host\nthat cannot find one refuses rather than signing a call that names\nsomebody else. A call naming nobody leaves this empty.",
            },
        ],
    },
    {
        id: "product-proof-context",
        name: "ProductProofContext",
        category: "account",
        definition: "export interface ProductProofContext {\n  productId: string;\n  suffix: DerivationIndex;\n}",
        description: "A product-scoped proof context: a product and a context within it.\n\nHashed (with a `product/<product_id>/` prefix) into the 32-byte context bound\nto a ring VRF proof, so contexts cannot collide across products and the same\nmember key under different contexts yields unlinkable aliases.",
        fields: [
            {
                name: "product_id",
                type: "string",
                description: 'dotNS product identifier (e.g. `"my-product.dot"`) scoping the context.',
            },
            {
                name: "suffix",
                type: "DerivationIndex",
                description: "Selector distinguishing contexts within the product; expands to the\nsame 32-byte derivation index as [`ProductAccountId::derivation_index`].",
            },
        ],
    },
    {
        id: "product-renderer-render-request",
        name: "ProductRendererRenderRequest",
        category: "renderer",
        definition: "export interface ProductRendererRenderRequest {\n  context: RenderContext;\n  payload: HexString;\n}",
        description: "A body the host needs drawn.",
        fields: [
            {
                name: "context",
                type: "RenderContext",
                description: "Where the body lives.",
            },
            {
                name: "payload",
                type: "HexString",
                description: "Product-defined payload, opaque to the host.",
            },
        ],
    },
    {
        id: "profile-audience",
        name: "ProfileAudience",
        category: "profile",
        definition: 'export type ProfileAudience =\n  | { tag: "ChatApps"; value?: undefined }\n  | { tag: "App"; value: { productId: string } }\n  | { tag: "Contacts"; value: { handles: Array<ContactHandle> } }\n;',
        description: "Recipients of one profile reference. Multiple audiences form a union.",
        variants: [
            {
                name: "ChatApps",
                type: '{ tag: "ChatApps"; value?: undefined }',
                description: "Every ready Chat App, with profiles scoped to that App.",
            },
            {
                name: "App",
                type: '{ tag: "App"; value: { productId: string } }',
                description: "Contacts of this Chat App, with profiles scoped to that App.",
            },
            {
                name: "Contacts",
                type: '{ tag: "Contacts"; value: { handles: Array<ContactHandle> } }',
                description: "Selected contacts, with profiles available in any receiving App.",
            },
        ],
    },
    {
        id: "profile-contact",
        name: "ProfileContact",
        category: "profile",
        definition: 'export type ProfileContact =\n  | { tag: "Peer"; value: { peerIdentity: HexString } }\n  | { tag: "Handle"; value: { handle: ContactHandle } }\n;',
        description: "A contact named without exposing a handle's account to the product.",
        variants: [
            {
                name: "Peer",
                type: '{ tag: "Peer"; value: { peerIdentity: HexString } }',
                description: "An authenticated Chat network identity already known to the product.",
            },
            {
                name: "Handle",
                type: '{ tag: "Handle"; value: { handle: ContactHandle } }',
                description: "An opaque host-issued contact selection.",
            },
        ],
    },
    {
        id: "raw-payload",
        name: "RawPayload",
        category: "signing",
        definition: 'export type RawPayload =\n  | { tag: "Bytes"; value: { bytes: HexString } }\n  | { tag: "Payload"; value: { payload: string } }\n;',
        description: "Raw data to sign -- either binary bytes or a string message.",
        variants: [
            {
                name: "Bytes",
                type: '{ tag: "Bytes"; value: { bytes: HexString } }',
                description: "Raw binary data to sign.",
            },
            {
                name: "Payload",
                type: '{ tag: "Payload"; value: { payload: string } }',
                description: "String message to sign.",
            },
        ],
    },
    {
        id: "receiving-event",
        name: "ReceivingEvent",
        category: "notifications",
        definition: "export interface ReceivingEvent {\n  sequence: bigint;\n  revision: bigint;\n  watchId: string;\n  eventId: string;\n  kind: ReceivingEventKind;\n  route: string;\n  expiresAt: bigint;\n}",
        description: "A bounded durable event containing opaque identifiers, never plaintext.",
        fields: [
            {
                name: "sequence",
                type: "bigint",
                description: "Durable sequence used for polling and acknowledgement.",
            },
            {
                name: "revision",
                type: "bigint",
                description: "Registration revision that accepted the event.",
            },
            {
                name: "watch_id",
                type: "string",
                description: "Product-local watch identifier.",
            },
            {
                name: "event_id",
                type: "string",
                description: "Authenticated event identifier.",
            },
            {
                name: "kind",
                type: "ReceivingEventKind",
                description: "Delivery or user activation.",
            },
            {
                name: "route",
                type: "string",
                description: "Locally enrolled product-relative route.",
            },
            {
                name: "expires_at",
                type: "bigint",
                description: "Expiration in Unix milliseconds.",
            },
        ],
    },
    {
        id: "receiving-event-kind",
        name: "ReceivingEventKind",
        category: "notifications",
        definition: 'export type ReceivingEventKind = "Delivery" | "Activation";',
        description: "Why an authenticated receiving event was queued.",
        variants: [
            {
                name: "Delivery",
                type: '{ tag: "Delivery"; value?: undefined }',
                description: "An authenticated event arrived without focusing the product.",
            },
            {
                name: "Activation",
                type: '{ tag: "Activation"; value?: undefined }',
                description: "The user activated a locally accepted notification.",
            },
        ],
    },
    {
        id: "receiving-receipt-kind",
        name: "ReceivingReceiptKind",
        category: "notifications",
        definition: 'export type ReceivingReceiptKind = "Foreground" | "Read" | "Displayed";',
        description: "Confirmed application handling, independent of transport acknowledgement.",
        variants: [
            {
                name: "Foreground",
                type: '{ tag: "Foreground"; value?: undefined }',
                description: "The application handled the event in the foreground; not proof of OS display.",
            },
            {
                name: "Read",
                type: '{ tag: "Read"; value?: undefined }',
                description: "The user read the event.",
            },
            {
                name: "Displayed",
                type: '{ tag: "Displayed"; value?: undefined }',
                description: "The product's OS notification API successfully displayed the event.",
            },
        ],
    },
    {
        id: "receiving-watch",
        name: "ReceivingWatch",
        category: "notifications",
        definition: "export interface ReceivingWatch {\n  id: string;\n  genesis: string;\n  channel: string;\n  topics: Array<string>;\n  senders: Array<string>;\n  expiresAt: bigint;\n  mutedUntil: bigint;\n  route: string;\n}",
        description: "An authenticated source filter enrolled under host-owned receiving consent.",
        fields: [
            {
                name: "id",
                type: "string",
                description: "Product-local opaque watch identifier.",
            },
            {
                name: "genesis",
                type: "string",
                description: "Canonical lowercase 32-byte chain genesis hash.",
            },
            {
                name: "channel",
                type: "string",
                description: "Exact source channel, encoded as a canonical lowercase 32-byte hash.",
            },
            {
                name: "topics",
                type: "Array<string>",
                description: "One to four selected topics; every topic must occur in the signed header.",
            },
            {
                name: "senders",
                type: "Array<string>",
                description: "Approved Ed25519 public keys in canonical lowercase hex.",
            },
            {
                name: "expires_at",
                type: "bigint",
                description: "Expiration in Unix milliseconds, bounded to a JavaScript safe integer.",
            },
            {
                name: "muted_until",
                type: "bigint",
                description: "Unix milliseconds before which delivery is muted; `u64::MAX` means forever.",
            },
            {
                name: "route",
                type: "string",
                description: "Product-relative activation route, retained locally and never relayed.",
            },
        ],
    },
    {
        id: "registered-ring-vrf-key",
        name: "RegisteredRingVrfKey",
        category: "account",
        definition: "export interface RegisteredRingVrfKey {\n  handle: ProductAccountId;\n  rings: Array<RingLocation>;\n  publicKey?: HexString;\n}",
        description: "A registered ring-VRF key entry.",
        fields: [
            {
                name: "handle",
                type: "ProductAccountId",
                description: "Stable public name of the key.",
            },
            {
                name: "rings",
                type: "Array<RingLocation>",
                description: "Rings the owning product declared this key for.",
            },
            {
                name: "public_key",
                type: "HexString | undefined",
                description: "Present when the caller owns the key or requested/granted disclosure.",
            },
        ],
    },
    {
        id: "remote-chain-head-body-request",
        name: "RemoteChainHeadBodyRequest",
        category: "chain",
        definition: "export interface RemoteChainHeadBodyRequest {\n  genesisHash: HexString;\n  followSubscriptionId: string;\n  hash: HexString;\n}",
        description: "Request to fetch the body of a pinned block.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash.",
            },
            {
                name: "follow_subscription_id",
                type: "string",
                description: "Follow subscription identifier.",
            },
            {
                name: "hash",
                type: "HexString",
                description: "Block hash.",
            },
        ],
    },
    {
        id: "remote-chain-head-body-response",
        name: "RemoteChainHeadBodyResponse",
        category: "chain",
        definition: "export interface RemoteChainHeadBodyResponse {\n  operation: OperationStartedResult;\n}",
        description: "Response to a body request; results arrive as follow events.",
        fields: [
            {
                name: "operation",
                type: "OperationStartedResult",
                description: "Started operation result.",
            },
        ],
    },
    {
        id: "remote-chain-head-call-request",
        name: "RemoteChainHeadCallRequest",
        category: "chain",
        definition: "export interface RemoteChainHeadCallRequest {\n  genesisHash: HexString;\n  followSubscriptionId: string;\n  hash: HexString;\n  function: string;\n  callParameters: HexString;\n}",
        description: "Request to invoke a runtime call at a pinned block.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash.",
            },
            {
                name: "follow_subscription_id",
                type: "string",
                description: "Follow subscription identifier.",
            },
            {
                name: "hash",
                type: "HexString",
                description: "Block hash.",
            },
            {
                name: "function",
                type: "string",
                description: "Runtime API function name.",
            },
            {
                name: "call_parameters",
                type: "HexString",
                description: "SCALE-encoded call parameters.",
            },
        ],
    },
    {
        id: "remote-chain-head-call-response",
        name: "RemoteChainHeadCallResponse",
        category: "chain",
        definition: "export interface RemoteChainHeadCallResponse {\n  operation: OperationStartedResult;\n}",
        description: "Response to a runtime call request; the output arrives as a follow event.",
        fields: [
            {
                name: "operation",
                type: "OperationStartedResult",
                description: "Started operation result.",
            },
        ],
    },
    {
        id: "remote-chain-head-continue-request",
        name: "RemoteChainHeadContinueRequest",
        category: "chain",
        definition: "export interface RemoteChainHeadContinueRequest {\n  genesisHash: HexString;\n  followSubscriptionId: string;\n  operationId: string;\n}",
        description: "Request to continue a paused chain-head operation.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash.",
            },
            {
                name: "follow_subscription_id",
                type: "string",
                description: "Follow subscription identifier.",
            },
            {
                name: "operation_id",
                type: "string",
                description: "Operation identifier.",
            },
        ],
    },
    {
        id: "remote-chain-head-follow-item",
        name: "RemoteChainHeadFollowItem",
        category: "chain",
        definition: 'export type RemoteChainHeadFollowItem =\n  | { tag: "Initialized"; value: { finalizedBlockHashes: Array<HexString>; finalizedBlockRuntime?: RuntimeType } }\n  | { tag: "NewBlock"; value: { blockHash: HexString; parentBlockHash: HexString; newRuntime?: RuntimeType } }\n  | { tag: "BestBlockChanged"; value: { bestBlockHash: HexString } }\n  | { tag: "Finalized"; value: { finalizedBlockHashes: Array<HexString>; prunedBlockHashes: Array<HexString> } }\n  | { tag: "OperationBodyDone"; value: { operationId: string; value: Array<HexString> } }\n  | { tag: "OperationCallDone"; value: { operationId: string; output: HexString } }\n  | { tag: "OperationStorageItems"; value: { operationId: string; items: Array<StorageResultItem> } }\n  | { tag: "OperationStorageDone"; value: { operationId: string } }\n  | { tag: "OperationWaitingForContinue"; value: { operationId: string } }\n  | { tag: "OperationInaccessible"; value: { operationId: string } }\n  | { tag: "OperationError"; value: { operationId: string; error: string } }\n  | { tag: "Stop"; value?: undefined }\n;',
        description: "Event emitted on a chain-head follow subscription.",
        variants: [
            {
                name: "Initialized",
                type: '{ tag: "Initialized"; value: { finalizedBlockHashes: Array<HexString>; finalizedBlockRuntime?: RuntimeType } }',
                description: "First event of the subscription, describing the current finalized blocks.",
            },
            {
                name: "NewBlock",
                type: '{ tag: "NewBlock"; value: { blockHash: HexString; parentBlockHash: HexString; newRuntime?: RuntimeType } }',
                description: "A new non-finalized block was announced.",
            },
            {
                name: "BestBlockChanged",
                type: '{ tag: "BestBlockChanged"; value: { bestBlockHash: HexString } }',
                description: "The best block has changed.",
            },
            {
                name: "Finalized",
                type: '{ tag: "Finalized"; value: { finalizedBlockHashes: Array<HexString>; prunedBlockHashes: Array<HexString> } }',
                description: "One or more blocks were finalized.",
            },
            {
                name: "OperationBodyDone",
                type: '{ tag: "OperationBodyDone"; value: { operationId: string; value: Array<HexString> } }',
                description: "A body operation completed.",
            },
            {
                name: "OperationCallDone",
                type: '{ tag: "OperationCallDone"; value: { operationId: string; output: HexString } }',
                description: "A runtime call operation completed.",
            },
            {
                name: "OperationStorageItems",
                type: '{ tag: "OperationStorageItems"; value: { operationId: string; items: Array<StorageResultItem> } }',
                description: "A storage operation produced a batch of results.",
            },
            {
                name: "OperationStorageDone",
                type: '{ tag: "OperationStorageDone"; value: { operationId: string } }',
                description: "A storage operation finished emitting results.",
            },
            {
                name: "OperationWaitingForContinue",
                type: '{ tag: "OperationWaitingForContinue"; value: { operationId: string } }',
                description: "A storage operation is paused until the product requests continuation.",
            },
            {
                name: "OperationInaccessible",
                type: '{ tag: "OperationInaccessible"; value: { operationId: string } }',
                description: "The operation failed because the required data was not accessible; it can be retried.",
            },
            {
                name: "OperationError",
                type: '{ tag: "OperationError"; value: { operationId: string; error: string } }',
                description: "The operation failed with an error.",
            },
            {
                name: "Stop",
                type: '{ tag: "Stop"; value?: undefined }',
                description: "The subscription was stopped by the host and is no longer valid.",
            },
        ],
    },
    {
        id: "remote-chain-head-follow-request",
        name: "RemoteChainHeadFollowRequest",
        category: "chain",
        definition: "export interface RemoteChainHeadFollowRequest {\n  genesisHash: HexString;\n  withRuntime: boolean;\n}",
        description: "Request to start a chain-head follow subscription.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash.",
            },
            {
                name: "with_runtime",
                type: "boolean",
                description: "Whether to include runtime information in events.",
            },
        ],
    },
    {
        id: "remote-chain-head-header-request",
        name: "RemoteChainHeadHeaderRequest",
        category: "chain",
        definition: "export interface RemoteChainHeadHeaderRequest {\n  genesisHash: HexString;\n  followSubscriptionId: string;\n  hash: HexString;\n}",
        description: "Request to fetch the header of a pinned block.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash.",
            },
            {
                name: "follow_subscription_id",
                type: "string",
                description: "Follow subscription identifier.",
            },
            {
                name: "hash",
                type: "HexString",
                description: "Block hash.",
            },
        ],
    },
    {
        id: "remote-chain-head-header-response",
        name: "RemoteChainHeadHeaderResponse",
        category: "chain",
        definition: "export interface RemoteChainHeadHeaderResponse {\n  header?: HexString;\n}",
        description: "Response containing the requested block header.",
        fields: [
            {
                name: "header",
                type: "HexString | undefined",
                description: "SCALE-encoded block header.",
            },
        ],
    },
    {
        id: "remote-chain-head-stop-operation-request",
        name: "RemoteChainHeadStopOperationRequest",
        category: "chain",
        definition: "export interface RemoteChainHeadStopOperationRequest {\n  genesisHash: HexString;\n  followSubscriptionId: string;\n  operationId: string;\n}",
        description: "Request to stop an in-progress chain-head operation.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash.",
            },
            {
                name: "follow_subscription_id",
                type: "string",
                description: "Follow subscription identifier.",
            },
            {
                name: "operation_id",
                type: "string",
                description: "Operation identifier.",
            },
        ],
    },
    {
        id: "remote-chain-head-storage-request",
        name: "RemoteChainHeadStorageRequest",
        category: "chain",
        definition: "export interface RemoteChainHeadStorageRequest {\n  genesisHash: HexString;\n  followSubscriptionId: string;\n  hash: HexString;\n  items: Array<StorageQueryItem>;\n  childTrie?: HexString;\n}",
        description: "Request to query storage at a pinned block.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash.",
            },
            {
                name: "follow_subscription_id",
                type: "string",
                description: "Follow subscription identifier.",
            },
            {
                name: "hash",
                type: "HexString",
                description: "Block hash.",
            },
            {
                name: "items",
                type: "Array<StorageQueryItem>",
                description: "Storage items to query.",
            },
            {
                name: "child_trie",
                type: "HexString | undefined",
                description: "Optional child trie.",
            },
        ],
    },
    {
        id: "remote-chain-head-storage-response",
        name: "RemoteChainHeadStorageResponse",
        category: "chain",
        definition: "export interface RemoteChainHeadStorageResponse {\n  operation: OperationStartedResult;\n}",
        description: "Response to a storage request; results arrive as follow events.",
        fields: [
            {
                name: "operation",
                type: "OperationStartedResult",
                description: "Started operation result.",
            },
        ],
    },
    {
        id: "remote-chain-head-unpin-request",
        name: "RemoteChainHeadUnpinRequest",
        category: "chain",
        definition: "export interface RemoteChainHeadUnpinRequest {\n  genesisHash: HexString;\n  followSubscriptionId: string;\n  hashes: Array<HexString>;\n}",
        description: "Request to release pinned blocks.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash.",
            },
            {
                name: "follow_subscription_id",
                type: "string",
                description: "Follow subscription identifier.",
            },
            {
                name: "hashes",
                type: "Array<HexString>",
                description: "Block hashes to unpin.",
            },
        ],
    },
    {
        id: "remote-chain-info-error",
        name: "RemoteChainInfoError",
        category: "chain",
        definition: 'export type RemoteChainInfoError =\n  | { tag: "NotSupported"; value?: undefined }\n  | { tag: "Unknown"; value: GenericError }\n;',
        description: "Error from [`crate::api::Chain::get_chain_info`].",
        variants: [
            {
                name: "NotSupported",
                type: '{ tag: "NotSupported"; value?: undefined }',
                description: "The host does not serve the requested chain.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: GenericError }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "remote-chain-info-request",
        name: "RemoteChainInfoRequest",
        category: "chain",
        definition: "export interface RemoteChainInfoRequest {\n  chain: ChainIdentifier;\n}",
        description: "Request to resolve one chain identifier against the host's environment.",
        fields: [
            {
                name: "chain",
                type: "ChainIdentifier",
                description: "Chain to resolve.",
            },
        ],
    },
    {
        id: "remote-chain-info-response",
        name: "RemoteChainInfoResponse",
        category: "chain",
        definition: "export interface RemoteChainInfoResponse {\n  network: string;\n  chain: ChainIdentifier;\n  genesisHash: HexString;\n}",
        description: "Response carrying the resolved chain data.",
        fields: [
            {
                name: "network",
                type: "string",
                description: 'Ecosystem the host is configured for, e.g. "polkadot", "kusama", "paseo".',
            },
            {
                name: "chain",
                type: "ChainIdentifier",
                description: "Chain this response resolves, echoed from the request.",
            },
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Genesis hash identifying the chain in all chain-scoped calls.",
            },
        ],
    },
    {
        id: "remote-chain-spec-chain-name-request",
        name: "RemoteChainSpecChainNameRequest",
        category: "chain",
        definition: "export interface RemoteChainSpecChainNameRequest {\n  genesisHash: HexString;\n}",
        description: "Request for the display name of a chain.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash.",
            },
        ],
    },
    {
        id: "remote-chain-spec-chain-name-response",
        name: "RemoteChainSpecChainNameResponse",
        category: "chain",
        definition: "export interface RemoteChainSpecChainNameResponse {\n  chainName: string;\n}",
        description: "Response containing the chain display name.",
        fields: [
            {
                name: "chain_name",
                type: "string",
                description: "Chain display name.",
            },
        ],
    },
    {
        id: "remote-chain-spec-genesis-hash-request",
        name: "RemoteChainSpecGenesisHashRequest",
        category: "chain",
        definition: "export interface RemoteChainSpecGenesisHashRequest {\n  genesisHash: HexString;\n}",
        description: "Request for the canonical genesis hash of a chain.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash requested by the product.",
            },
        ],
    },
    {
        id: "remote-chain-spec-genesis-hash-response",
        name: "RemoteChainSpecGenesisHashResponse",
        category: "chain",
        definition: "export interface RemoteChainSpecGenesisHashResponse {\n  genesisHash: HexString;\n}",
        description: "Response containing the canonical genesis hash.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash.",
            },
        ],
    },
    {
        id: "remote-chain-spec-properties-request",
        name: "RemoteChainSpecPropertiesRequest",
        category: "chain",
        definition: "export interface RemoteChainSpecPropertiesRequest {\n  genesisHash: HexString;\n}",
        description: "Request for the JSON-encoded properties of a chain.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash.",
            },
        ],
    },
    {
        id: "remote-chain-spec-properties-response",
        name: "RemoteChainSpecPropertiesResponse",
        category: "chain",
        definition: "export interface RemoteChainSpecPropertiesResponse {\n  properties: string;\n}",
        description: "Response containing the chain properties.",
        fields: [
            {
                name: "properties",
                type: "string",
                description: "JSON-encoded properties.",
            },
        ],
    },
    {
        id: "remote-chain-transaction-broadcast-request",
        name: "RemoteChainTransactionBroadcastRequest",
        category: "chain",
        definition: "export interface RemoteChainTransactionBroadcastRequest {\n  genesisHash: HexString;\n  transaction: HexString;\n}",
        description: "Request to broadcast a signed transaction.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash.",
            },
            {
                name: "transaction",
                type: "HexString",
                description: "Signed transaction bytes.",
            },
        ],
    },
    {
        id: "remote-chain-transaction-broadcast-response",
        name: "RemoteChainTransactionBroadcastResponse",
        category: "chain",
        definition: "export interface RemoteChainTransactionBroadcastResponse {\n  operationId?: string;\n}",
        description: "Response to a transaction broadcast request.",
        fields: [
            {
                name: "operation_id",
                type: "string | undefined",
                description: "Broadcast operation identifier, if available.",
            },
        ],
    },
    {
        id: "remote-chain-transaction-stop-request",
        name: "RemoteChainTransactionStopRequest",
        category: "chain",
        definition: "export interface RemoteChainTransactionStopRequest {\n  genesisHash: HexString;\n  operationId: string;\n}",
        description: "Request to stop broadcasting a transaction.",
        fields: [
            {
                name: "genesis_hash",
                type: "HexString",
                description: "Chain genesis hash.",
            },
            {
                name: "operation_id",
                type: "string",
                description: "Operation identifier of the broadcast to stop.",
            },
        ],
    },
    {
        id: "remote-permission",
        name: "RemotePermission",
        category: "permissions",
        definition: 'export type RemotePermission =\n  | { tag: "Remote"; value: { domains: Array<string> } }\n  | { tag: "WebRtc"; value?: undefined }\n  | { tag: "ChainSubmit"; value?: undefined }\n  | { tag: "PreimageSubmit"; value?: undefined }\n  | { tag: "StatementSubmit"; value?: undefined }\n  | { tag: "JamPeers"; value: { genesis: HexString } }\n  | { tag: "Calling"; value?: undefined }\n  | { tag: "Validator"; value: { genesis: HexString; account: HexString; execution: string } }\n;',
        description: "One remote-operation permission requested by the product (RFC 0002).\n\n`ChainSubmit`, `PreimageSubmit`, `StatementSubmit` and `JamPeers` are also\ntriggered implicitly by the corresponding business calls when not yet\ngranted (`JamPeerTransport::dial` for `JamPeers`).",
        variants: [
            {
                name: "Remote",
                type: '{ tag: "Remote"; value: { domains: Array<string> } }',
                description: "Outbound HTTP/WebSocket access to a set of domains. External navigation\nuses [`HostDevicePermissionRequest::OpenUrl`] instead.",
            },
            {
                name: "WebRtc",
                type: '{ tag: "WebRtc"; value?: undefined }',
                description: "WebRTC access.\n\nThe container authorizes each peer connection through Rust before its\nfirst network method. Later methods on that connection share the same\ndecision, so a one-use grant permits one connection. New connections\ncheck current permissions without requiring a page reload.\n\nCamera and microphone capture is gated by the OS permission prompts and\n[`HostDevicePermissionRequest`], not by this permission.",
            },
            {
                name: "ChainSubmit",
                type: '{ tag: "ChainSubmit"; value?: undefined }',
                description: "Submitting transactions on behalf of the user via `remote_chain_transaction_broadcast`.",
            },
            {
                name: "PreimageSubmit",
                type: '{ tag: "PreimageSubmit"; value?: undefined }',
                description: "Submitting preimages on behalf of the user via `remote_preimage_submit`.",
            },
            {
                name: "StatementSubmit",
                type: '{ tag: "StatementSubmit"; value?: undefined }',
                description: "Submitting statements on behalf of the user via `remote_statement_store_submit`.",
            },
            {
                name: "JamPeers",
                type: '{ tag: "JamPeers"; value: { genesis: HexString } }',
                description: "Peer access over JAMNP-S QUIC/WebTransport, authorized for the full\ngenesis hash through the `JamPeerTransport` service.\n\nThe app names endpoints and pinned keys. Native QUIC negotiates the\ngenesis-derived ALPN; WebTransport negotiates HTTP/3. Neither proves\nchain membership. The guest must verify chain data itself. The grant\ncarries no host account, signing or submission authority and does not\nrestrict which framed protocol messages the guest sends.",
            },
            {
                name: "Calling",
                type: '{ tag: "Calling"; value?: undefined }',
                description: "Host-owned Media calling, scoped to authenticated product/account/network.\n\nDistinct from browser-realm WebRtc. Receive-only sessions still require\nthis grant; microphone and camera additionally require device grants.\nScreen selection is exclusively a trusted host picker, not a permission\nto enumerate or name capture sources. Revocation ends affected sessions.",
            },
            {
                name: "Validator",
                type: '{ tag: "Validator"; value: { genesis: HexString; account: HexString; execution: string } }',
                description: "Experimental host-custodied validator signing.\nScope is one trusted account and execution; artifacts need host consent.\nIndex 112 matches trait 112 and the TrUAPI 0.30 line, clear of the\npositional variants (JamPeers 5, Calling 6).",
            },
        ],
    },
    {
        id: "remote-permission-request",
        name: "RemotePermissionRequest",
        category: "permissions",
        definition: "export interface RemotePermissionRequest {\n  permission: RemotePermission;\n}",
        description: "remote-permission request (RFC 0002).",
        fields: [
            {
                name: "permission",
                type: "RemotePermission",
                description: "Permission requested by the product.",
            },
        ],
    },
    {
        id: "remote-permission-response",
        name: "RemotePermissionResponse",
        category: "permissions",
        definition: "export interface RemotePermissionResponse {\n  granted: boolean;\n}",
        description: "Outcome of a remote-permission request.",
        fields: [
            {
                name: "granted",
                type: "boolean",
                description: "Whether the permission was granted.",
            },
        ],
    },
    {
        id: "remote-preimage-lookup-subscribe-item",
        name: "RemotePreimageLookupSubscribeItem",
        category: "preimage",
        definition: "export interface RemotePreimageLookupSubscribeItem {\n  value?: HexString;\n}",
        description: "Item containing an optional preimage lookup result.",
        fields: [
            {
                name: "value",
                type: "HexString | undefined",
                description: "Preimage data, if found.",
            },
        ],
    },
    {
        id: "remote-preimage-lookup-subscribe-request",
        name: "RemotePreimageLookupSubscribeRequest",
        category: "preimage",
        definition: "export interface RemotePreimageLookupSubscribeRequest {\n  key: HexString;\n}",
        description: "Request to subscribe to preimage lookup results.",
        fields: [
            {
                name: "key",
                type: "HexString",
                description: "Hash of the preimage.",
            },
        ],
    },
    {
        id: "remote-statement-store-create-proof-error",
        name: "RemoteStatementStoreCreateProofError",
        category: "statement_store",
        definition: 'export type RemoteStatementStoreCreateProofError =\n  | { tag: "UnableToSign"; value?: undefined }\n  | { tag: "UnknownAccount"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Statement proof creation error.",
        variants: [
            {
                name: "UnableToSign",
                type: '{ tag: "UnableToSign"; value?: undefined }',
                description: "Signing operation failed.",
            },
            {
                name: "UnknownAccount",
                type: '{ tag: "UnknownAccount"; value?: undefined }',
                description: "Account not recognized.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "remote-statement-store-create-proof-request",
        name: "RemoteStatementStoreCreateProofRequest",
        category: "statement_store",
        definition: "export interface RemoteStatementStoreCreateProofRequest {\n  productAccountId: ProductAccountId;\n  statement: Statement;\n}",
        description: "Request to create a cryptographic proof for a statement.",
        fields: [
            {
                name: "product_account_id",
                type: "ProductAccountId",
                description: "Product account that should create the proof.",
            },
            {
                name: "statement",
                type: "Statement",
                description: "Statement to prove.",
            },
        ],
    },
    {
        id: "remote-statement-store-create-proof-response",
        name: "RemoteStatementStoreCreateProofResponse",
        category: "statement_store",
        definition: "export interface RemoteStatementStoreCreateProofResponse {\n  proof: StatementProof;\n}",
        description: "Response containing a statement proof.",
        fields: [
            {
                name: "proof",
                type: "StatementProof",
                description: "Created statement proof.",
            },
        ],
    },
    {
        id: "remote-statement-store-subscribe-item",
        name: "RemoteStatementStoreSubscribeItem",
        category: "statement_store",
        definition: "export interface RemoteStatementStoreSubscribeItem {\n  statements: Array<SignedStatement>;\n  isComplete: boolean;\n}",
        description: "Page of signed statements delivered by the statement store subscription\n(RFC 0008). The `is_complete` flag distinguishes the historical-dump phase\n(`false`) from the live-update phase (`true`).",
        fields: [
            {
                name: "statements",
                type: "Array<SignedStatement>",
                description: "Signed statements matching the subscription.",
            },
            {
                name: "is_complete",
                type: "boolean",
                description: "`false` while the host is still streaming the historical dump (more\npages to follow). `true` once the dump is complete; all subsequent\npages are also `true` and carry only newly-arrived statements.",
            },
        ],
    },
    {
        id: "remote-statement-store-subscribe-request",
        name: "RemoteStatementStoreSubscribeRequest",
        category: "statement_store",
        definition: 'export type RemoteStatementStoreSubscribeRequest =\n  | { tag: "MatchAll"; value: Array<HexString> }\n  | { tag: "MatchAny"; value: Array<HexString> }\n;',
        description: "Request to subscribe to statements via a topic filter (RFC 0008).",
        variants: [
            {
                name: "MatchAll",
                type: '{ tag: "MatchAll"; value: Array<HexString> }',
                description: "AND: statement must contain every listed topic.",
            },
            {
                name: "MatchAny",
                type: '{ tag: "MatchAny"; value: Array<HexString> }',
                description: "OR: statement must contain at least one listed topic.",
            },
        ],
    },
    {
        id: "render-context",
        name: "RenderContext",
        category: "renderer",
        definition: 'export type RenderContext =\n  | { tag: "ChatMessage"; value: { roomId: string; messageId: string; messageType: string } }\n  | { tag: "InputWidget"; value: { candidateId: string } }\n  | { tag: "PocketCard"; value: { cardId: string } }\n;',
        description: "Where a product-rendered body lives, and the id that names it there.",
        variants: [
            {
                name: "ChatMessage",
                type: '{ tag: "ChatMessage"; value: { roomId: string; messageId: string; messageType: string } }',
                description: "A message in a chat room.",
            },
            {
                name: "InputWidget",
                type: '{ tag: "InputWidget"; value: { candidateId: string } }',
                description: "A candidate answered to an input query.",
            },
            {
                name: "PocketCard",
                type: '{ tag: "PocketCard"; value: { cardId: string } }',
                description: "A card face in the host's Pocket collection.",
            },
        ],
    },
    {
        id: "renderer-node",
        name: "RendererNode",
        category: "renderer",
        definition: 'export type RendererNode =\n  | { tag: "Nil"; value?: undefined }\n  | { tag: "String"; value: { text: string } }\n  | { tag: "Box"; value: { modifiers: Array<Modifier>; props: BoxProps; children: Array<RendererNode> } }\n  | { tag: "Column"; value: { modifiers: Array<Modifier>; props: ColumnProps; children: Array<RendererNode> } }\n  | { tag: "Row"; value: { modifiers: Array<Modifier>; props: RowProps; children: Array<RendererNode> } }\n  | { tag: "Spacer"; value: { modifiers: Array<Modifier> } }\n  | { tag: "Text"; value: { modifiers: Array<Modifier>; props: TextProps; children: Array<RendererNode> } }\n  | { tag: "Button"; value: { modifiers: Array<Modifier>; props: ButtonProps; children: Array<RendererNode> } }\n  | { tag: "TextField"; value: { modifiers: Array<Modifier>; props: TextFieldProps } }\n  | { tag: "Image"; value: { modifiers: Array<Modifier>; props: ImageProps } }\n  | { tag: "Effect"; value: { props: EffectProps; children: Array<RendererNode> } }\n;',
        description: "A node in a product-rendered tree. Container variants recurse through\n`children`.",
        variants: [
            {
                name: "Nil",
                type: '{ tag: "Nil"; value?: undefined }',
                description: "Draws nothing.",
            },
            {
                name: "String",
                type: '{ tag: "String"; value: { text: string } }',
                description: "A text run.",
            },
            {
                name: "Box",
                type: '{ tag: "Box"; value: { modifiers: Array<Modifier>; props: BoxProps; children: Array<RendererNode> } }',
                description: "Generic container.",
            },
            {
                name: "Column",
                type: '{ tag: "Column"; value: { modifiers: Array<Modifier>; props: ColumnProps; children: Array<RendererNode> } }',
                description: "Vertical layout.",
            },
            {
                name: "Row",
                type: '{ tag: "Row"; value: { modifiers: Array<Modifier>; props: RowProps; children: Array<RendererNode> } }',
                description: "Horizontal layout.",
            },
            {
                name: "Spacer",
                type: '{ tag: "Spacer"; value: { modifiers: Array<Modifier> } }',
                description: "Flexible space.",
            },
            {
                name: "Text",
                type: '{ tag: "Text"; value: { modifiers: Array<Modifier>; props: TextProps; children: Array<RendererNode> } }',
                description: "Styled text.",
            },
            {
                name: "Button",
                type: '{ tag: "Button"; value: { modifiers: Array<Modifier>; props: ButtonProps; children: Array<RendererNode> } }',
                description: "Interactive button.",
            },
            {
                name: "TextField",
                type: '{ tag: "TextField"; value: { modifiers: Array<Modifier>; props: TextFieldProps } }',
                description: "Single-line text input.",
            },
            {
                name: "Image",
                type: '{ tag: "Image"; value: { modifiers: Array<Modifier>; props: ImageProps } }',
                description: "Image, sized by modifiers.",
            },
            {
                name: "Effect",
                type: '{ tag: "Effect"; value: { props: EffectProps; children: Array<RendererNode> } }',
                description: "Applies its effect to its children.",
            },
        ],
    },
    {
        id: "resource-allocation-error",
        name: "ResourceAllocationError",
        category: "resource_allocation",
        definition: 'export type ResourceAllocationError =\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error from [`crate::api::ResourceAllocation::request`].",
        variants: [
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "ring-location",
        name: "RingLocation",
        category: "account",
        definition: "export interface RingLocation {\n  chainId: HexString;\n  junctions: Array<RingLocationJunction>;\n}",
        description: "Locates a ring for ring VRF operations using only identifiers that are\nstable across membership changes.",
        fields: [
            {
                name: "chain_id",
                type: "HexString",
                description: "Genesis hash of the chain hosting the ring.",
            },
            {
                name: "junctions",
                type: "Array<RingLocationJunction>",
                description: "Path addressing the ring within the chain.",
            },
        ],
    },
    {
        id: "ring-location-junction",
        name: "RingLocationJunction",
        category: "account",
        definition: 'export type RingLocationJunction =\n  | { tag: "PalletInstance"; value: number }\n  | { tag: "CollectionId"; value: HexString }\n;',
        description: "A single step in a [`RingLocation`] path, addressing a ring within a chain.",
        variants: [
            {
                name: "PalletInstance",
                type: '{ tag: "PalletInstance"; value: number }',
                description: "Pallet instance hosting the ring collection.",
            },
            {
                name: "CollectionId",
                type: '{ tag: "CollectionId"; value: HexString }',
                description: "Ring collection identifier within the pallet.",
            },
        ],
    },
    {
        id: "ring-vrf-key-disclosure",
        name: "RingVrfKeyDisclosure",
        category: "account",
        definition: 'export type RingVrfKeyDisclosure = "Anonymized" | "PublicKey";',
        description: "How much of a registry entry the caller asks for.",
        variants: [
            {
                name: "Anonymized",
                type: '{ tag: "Anonymized"; value?: undefined }',
                description: "Handle and declared rings only.",
            },
            {
                name: "PublicKey",
                type: '{ tag: "PublicKey"; value?: undefined }',
                description: "Include the member public key.",
            },
        ],
    },
    {
        id: "row-props",
        name: "RowProps",
        category: "renderer",
        definition: "export interface RowProps {\n  verticalAlignment?: VerticalAlignment;\n  horizontalArrangement?: Arrangement;\n}",
        description: "Properties of a `Row`.",
        fields: [
            {
                name: "vertical_alignment",
                type: "VerticalAlignment | undefined",
                description: "Cross-axis alignment of children.",
            },
            {
                name: "horizontal_arrangement",
                type: "Arrangement | undefined",
                description: "Main-axis distribution of children.",
            },
        ],
    },
    {
        id: "runtime-api",
        name: "RuntimeApi",
        category: "chain",
        definition: "export interface RuntimeApi {\n  name: string;\n  version: number;\n}",
        description: "One entry of a runtime's supported API list.",
        fields: [
            {
                name: "name",
                type: "string",
                description: "Runtime API name.",
            },
            {
                name: "version",
                type: "number",
                description: "Runtime API version.",
            },
        ],
    },
    {
        id: "runtime-spec",
        name: "RuntimeSpec",
        category: "chain",
        definition: "export interface RuntimeSpec {\n  specName: string;\n  implName: string;\n  specVersion: number;\n  implVersion: number;\n  transactionVersion?: number;\n  apis: Array<RuntimeApi>;\n}",
        description: "Runtime version information for a block's runtime.",
        fields: [
            {
                name: "spec_name",
                type: "string",
                description: "Specification name.",
            },
            {
                name: "impl_name",
                type: "string",
                description: "Implementation name.",
            },
            {
                name: "spec_version",
                type: "number",
                description: "Spec version number.",
            },
            {
                name: "impl_version",
                type: "number",
                description: "Implementation version.",
            },
            {
                name: "transaction_version",
                type: "number | undefined",
                description: "Transaction format version.",
            },
            {
                name: "apis",
                type: "Array<RuntimeApi>",
                description: "Supported runtime APIs.",
            },
        ],
    },
    {
        id: "runtime-type",
        name: "RuntimeType",
        category: "chain",
        definition: 'export type RuntimeType =\n  | { tag: "Valid"; value: RuntimeSpec }\n  | { tag: "Invalid"; value: { error: string } }\n;',
        description: "Runtime attached to follow events, either a decoded spec or a decode error.",
        variants: [
            {
                name: "Valid",
                type: '{ tag: "Valid"; value: RuntimeSpec }',
                description: "Runtime spec decoded successfully.",
            },
            {
                name: "Invalid",
                type: '{ tag: "Invalid"; value: { error: string } }',
                description: "The runtime could not be decoded.",
            },
        ],
    },
    {
        id: "scan-outcome",
        name: "ScanOutcome",
        category: "scanner",
        definition: 'export type ScanOutcome =\n  | { tag: "Scanned"; value: { text: string; format: CodeFormat } }\n  | { tag: "Dismissed"; value?: undefined }\n;',
        description: "How a scan ended.\n\nA dismissal is an outcome rather than an error, because it is worth\noffering again.",
        variants: [
            {
                name: "Scanned",
                type: '{ tag: "Scanned"; value: { text: string; format: CodeFormat } }',
                description: "The user scanned a code the request accepts.",
            },
            {
                name: "Dismissed",
                type: '{ tag: "Dismissed"; value?: undefined }',
                description: "The user closed the viewfinder without scanning.",
            },
        ],
    },
    {
        id: "shape",
        name: "Shape",
        category: "renderer",
        definition: 'export type Shape =\n  | { tag: "Rounded"; value: Size }\n  | { tag: "Circle"; value?: undefined }\n  | { tag: "Square"; value?: undefined }\n;',
        description: "Outline of a background or border.",
        variants: [
            {
                name: "Rounded",
                type: '{ tag: "Rounded"; value: Size }',
                description: "Rounded corners with the given radius.",
            },
            {
                name: "Circle",
                type: '{ tag: "Circle"; value?: undefined }',
                description: "Circular shape.",
            },
            {
                name: "Square",
                type: '{ tag: "Square"; value?: undefined }',
                description: "Square corners.",
            },
        ],
    },
    {
        id: "signed-statement",
        name: "SignedStatement",
        category: "statement_store",
        definition: "export interface SignedStatement {\n  proof: StatementProof;\n  decryptionKey?: HexString;\n  expiry?: bigint;\n  channel?: HexString;\n  topics: Array<HexString>;\n  data?: HexString;\n}",
        description: "A statement with a required (not optional) proof.",
        fields: [
            {
                name: "proof",
                type: "StatementProof",
                description: "Required cryptographic proof.",
            },
            {
                name: "decryption_key",
                type: "HexString | undefined",
                description: "Optional decryption key.",
            },
            {
                name: "expiry",
                type: "bigint | undefined",
                description: "Optional Unix timestamp expiry.",
            },
            {
                name: "channel",
                type: "HexString | undefined",
                description: "Optional channel.",
            },
            {
                name: "topics",
                type: "Array<HexString>",
                description: "[u8; 32] tags.",
            },
            {
                name: "data",
                type: "HexString | undefined",
                description: "Optional data payload.",
            },
        ],
    },
    {
        id: "size",
        name: "Size",
        category: "renderer",
        definition: "export type Size = number | bigint;",
        description: "A size in logical pixels, SCALE-encoded as `Compact<u64>`.",
    },
    {
        id: "statement",
        name: "Statement",
        category: "statement_store",
        definition: "export interface Statement {\n  proof?: StatementProof;\n  decryptionKey?: HexString;\n  expiry?: bigint;\n  channel?: HexString;\n  topics: Array<HexString>;\n  data?: HexString;\n}",
        description: "A statement with optional proof and metadata.",
        fields: [
            {
                name: "proof",
                type: "StatementProof | undefined",
                description: "Optional cryptographic proof.",
            },
            {
                name: "decryption_key",
                type: "HexString | undefined",
                description: "Optional decryption key.",
            },
            {
                name: "expiry",
                type: "bigint | undefined",
                description: "Optional Unix timestamp expiry.",
            },
            {
                name: "channel",
                type: "HexString | undefined",
                description: "Optional channel.",
            },
            {
                name: "topics",
                type: "Array<HexString>",
                description: "[u8; 32] tags.",
            },
            {
                name: "data",
                type: "HexString | undefined",
                description: "Optional data payload.",
            },
        ],
    },
    {
        id: "statement-proof",
        name: "StatementProof",
        category: "statement_store",
        definition: 'export type StatementProof =\n  | { tag: "Sr25519"; value: { signature: HexString; signer: HexString } }\n  | { tag: "Ed25519"; value: { signature: HexString; signer: HexString } }\n  | { tag: "Ecdsa"; value: { signature: HexString; signer: HexString } }\n  | { tag: "OnChain"; value: { who: HexString; blockHash: HexString; event: bigint } }\n;',
        description: "Cryptographic proof for a statement.",
        variants: [
            {
                name: "Sr25519",
                type: '{ tag: "Sr25519"; value: { signature: HexString; signer: HexString } }',
                description: "Sr25519 signature proof.",
            },
            {
                name: "Ed25519",
                type: '{ tag: "Ed25519"; value: { signature: HexString; signer: HexString } }',
                description: "Ed25519 signature proof.",
            },
            {
                name: "Ecdsa",
                type: '{ tag: "Ecdsa"; value: { signature: HexString; signer: HexString } }',
                description: "ECDSA signature proof.",
            },
            {
                name: "OnChain",
                type: '{ tag: "OnChain"; value: { who: HexString; blockHash: HexString; event: bigint } }',
                description: "On-chain event proof.",
            },
        ],
    },
    {
        id: "storage-query-item",
        name: "StorageQueryItem",
        category: "chain",
        definition: "export interface StorageQueryItem {\n  key: HexString;\n  queryType: StorageQueryType;\n}",
        description: "A single key query within a chain-head storage request.",
        fields: [
            {
                name: "key",
                type: "HexString",
                description: "Storage key to query.",
            },
            {
                name: "query_type",
                type: "StorageQueryType",
                description: "What to return.",
            },
        ],
    },
    {
        id: "storage-query-type",
        name: "StorageQueryType",
        category: "chain",
        definition: 'export type StorageQueryType = "Value" | "Hash" | "ClosestDescendantMerkleValue" | "DescendantsValues" | "DescendantsHashes";',
        description: "What a chain-head storage query returns for a key.",
        variants: [
            {
                name: "Value",
                type: '{ tag: "Value"; value?: undefined }',
                description: "Return the value under the key.",
            },
            {
                name: "Hash",
                type: '{ tag: "Hash"; value?: undefined }',
                description: "Return the hash of the value under the key.",
            },
            {
                name: "ClosestDescendantMerkleValue",
                type: '{ tag: "ClosestDescendantMerkleValue"; value?: undefined }',
                description: "Return the Merkle value of the closest descendant of the key.",
            },
            {
                name: "DescendantsValues",
                type: '{ tag: "DescendantsValues"; value?: undefined }',
                description: "Return the values of the key and all its descendants.",
            },
            {
                name: "DescendantsHashes",
                type: '{ tag: "DescendantsHashes"; value?: undefined }',
                description: "Return the value hashes of the key and all its descendants.",
            },
        ],
    },
    {
        id: "storage-result-item",
        name: "StorageResultItem",
        category: "chain",
        definition: "export interface StorageResultItem {\n  key: HexString;\n  value?: HexString;\n  hash?: HexString;\n  closestDescendantMerkleValue?: HexString;\n}",
        description: "Result for one queried storage key.",
        fields: [
            {
                name: "key",
                type: "HexString",
                description: "The queried key.",
            },
            {
                name: "value",
                type: "HexString | undefined",
                description: "Value, if requested.",
            },
            {
                name: "hash",
                type: "HexString | undefined",
                description: "Hash, if requested.",
            },
            {
                name: "closest_descendant_merkle_value",
                type: "HexString | undefined",
                description: "Merkle value, if requested.",
            },
        ],
    },
    {
        id: "text-field-props",
        name: "TextFieldProps",
        category: "renderer",
        definition: "export interface TextFieldProps {\n  text: string;\n  placeholder?: string;\n  label?: string;\n  enabled?: boolean;\n  valueChangeAction?: string;\n}",
        description: "Properties of a `TextField`.",
        fields: [
            {
                name: "text",
                type: "string",
                description: "Current value.",
            },
            {
                name: "placeholder",
                type: "string | undefined",
                description: "Shown when the value is empty.",
            },
            {
                name: "label",
                type: "string | undefined",
                description: "Field label.",
            },
            {
                name: "enabled",
                type: "boolean | undefined",
                description: "Whether the field accepts input. Absent leaves the default to the host.",
            },
            {
                name: "value_change_action",
                type: "string | undefined",
                description: "Action triggered on every value change. The action carries the new\nvalue as UTF-8 bytes, with no length prefix.",
            },
        ],
    },
    {
        id: "text-props",
        name: "TextProps",
        category: "renderer",
        definition: "export interface TextProps {\n  style?: TypographyStyle;\n  color?: ColorToken;\n}",
        description: "Properties of a `Text`.",
        fields: [
            {
                name: "style",
                type: "TypographyStyle | undefined",
                description: "Typography preset.",
            },
            {
                name: "color",
                type: "ColorToken | undefined",
                description: "Text color.",
            },
        ],
    },
    {
        id: "theme-name",
        name: "ThemeName",
        category: "theme",
        definition: 'export type ThemeName =\n  | { tag: "Custom"; value: string }\n  | { tag: "Default"; value?: undefined }\n;',
        description: "Identifies a named theme.",
        variants: [
            {
                name: "Custom",
                type: '{ tag: "Custom"; value: string }',
                description: "A custom named theme.",
            },
            {
                name: "Default",
                type: '{ tag: "Default"; value?: undefined }',
                description: "The host's default theme.",
            },
        ],
    },
    {
        id: "theme-variant",
        name: "ThemeVariant",
        category: "theme",
        definition: 'export type ThemeVariant = "Light" | "Dark";',
        description: "Light or dark variant.",
        variants: [
            {
                name: "Light",
                type: '{ tag: "Light"; value?: undefined }',
                description: "Light appearance.",
            },
            {
                name: "Dark",
                type: '{ tag: "Dark"; value?: undefined }',
                description: "Dark appearance.",
            },
        ],
    },
    {
        id: "tx-payload-extension",
        name: "TxPayloadExtension",
        category: "transaction",
        definition: "export interface TxPayloadExtension {\n  id: string;\n  extra: HexString;\n  additionalSigned: HexString;\n}",
        description: "A signed extension for a transaction payload.",
        fields: [
            {
                name: "id",
                type: "string",
                description: 'Extension name (e.g., `"CheckSpecVersion"`).',
            },
            {
                name: "extra",
                type: "HexString",
                description: "SCALE-encoded extra data (in extrinsic body).",
            },
            {
                name: "additional_signed",
                type: "HexString",
                description: "SCALE-encoded implicit data (signed, not in body).",
            },
        ],
    },
    {
        id: "typography-style",
        name: "TypographyStyle",
        category: "renderer",
        definition: 'export type TypographyStyle = "HeadlineLarge" | "TitleMediumRegular" | "BodyLargeRegular" | "BodyMediumRegular" | "BodySmallRegular";',
        description: "Typography presets, resolved by the host's design system.",
        variants: [
            {
                name: "HeadlineLarge",
                type: '{ tag: "HeadlineLarge"; value?: undefined }',
                description: "Large headline text.",
            },
            {
                name: "TitleMediumRegular",
                type: '{ tag: "TitleMediumRegular"; value?: undefined }',
                description: "Medium title text, regular weight.",
            },
            {
                name: "BodyLargeRegular",
                type: '{ tag: "BodyLargeRegular"; value?: undefined }',
                description: "Large body text, regular weight.",
            },
            {
                name: "BodyMediumRegular",
                type: '{ tag: "BodyMediumRegular"; value?: undefined }',
                description: "Medium body text, regular weight.",
            },
            {
                name: "BodySmallRegular",
                type: '{ tag: "BodySmallRegular"; value?: undefined }',
                description: "Small body text, regular weight.",
            },
        ],
    },
    {
        id: "v-01-host-chat-post-message-request",
        name: "V01HostChatPostMessageRequest",
        category: "chat",
        definition: "export interface V01HostChatPostMessageRequest {\n  roomId: string;\n  payload: ChatMessageContent;\n}",
        description: "Request to post a message to a chat room.",
        fields: [
            {
                name: "room_id",
                type: "string",
                description: "Room to post to.",
            },
            {
                name: "payload",
                type: "ChatMessageContent",
                description: "Message content.",
            },
        ],
    },
    {
        id: "v-01-host-local-storage-read-error",
        name: "V01HostLocalStorageReadError",
        category: "local_storage",
        definition: 'export type V01HostLocalStorageReadError =\n  | { tag: "Full"; value?: undefined }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Local storage operation error.",
        variants: [
            {
                name: "Full",
                type: '{ tag: "Full"; value?: undefined }',
                description: "Storage quota exceeded.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "v-01-host-local-storage-read-request",
        name: "V01HostLocalStorageReadRequest",
        category: "local_storage",
        definition: "export interface V01HostLocalStorageReadRequest {\n  key: string;\n}",
        description: "Request to read a local storage value.",
        fields: [
            {
                name: "key",
                type: "string",
                description: "Storage key to read.",
            },
        ],
    },
    {
        id: "v-01-host-locale-subscribe-item",
        name: "V01HostLocaleSubscribeItem",
        category: "locale",
        definition: "export interface V01HostLocaleSubscribeItem {\n  languageTag: string;\n}",
        description: "Locale the host currently presents its interface in, pushed to subscribers.",
        fields: [
            {
                name: "language_tag",
                type: "string",
                description: "BCP 47 language tag, such as `en`, `pt-BR` or `zh-Hans`. The set is\nopen: a product that does not ship the tag chooses its own fallback.",
            },
        ],
    },
    {
        id: "v-01-host-payment-top-up-error",
        name: "V01HostPaymentTopUpError",
        category: "payment",
        definition: 'export type V01HostPaymentTopUpError =\n  | { tag: "InsufficientFunds"; value?: undefined }\n  | { tag: "InvalidSource"; value?: undefined }\n  | { tag: "PartialPayment"; value: { credited: bigint } }\n  | { tag: "Unknown"; value: { reason: string } }\n;',
        description: "Error from [`crate::api::Payment::top_up`].\n\nSee [RFC 0006].\n\n[RFC 0006]: https://github.com/paritytech/triangle-js-sdks/pull/94",
        variants: [
            {
                name: "InsufficientFunds",
                type: '{ tag: "InsufficientFunds"; value?: undefined }',
                description: "The source account does not hold sufficient funds.",
            },
            {
                name: "InvalidSource",
                type: '{ tag: "InvalidSource"; value?: undefined }',
                description: "The source account was not found or is invalid.",
            },
            {
                name: "PartialPayment",
                type: '{ tag: "PartialPayment"; value: { credited: bigint } }',
                description: "Some coins were claimed but the total fell short of the requested amount.",
            },
            {
                name: "Unknown",
                type: '{ tag: "Unknown"; value: { reason: string } }',
                description: "Catch-all.",
            },
        ],
    },
    {
        id: "v-01-host-payment-top-up-request",
        name: "V01HostPaymentTopUpRequest",
        category: "payment",
        definition: "export interface V01HostPaymentTopUpRequest {\n  into?: number;\n  amount: bigint;\n  source: PaymentTopUpSource;\n}",
        description: "Request to top up the product payment balance.",
        fields: [
            {
                name: "into",
                type: "number | undefined",
                description: "Optional purse selector. `None` means MAIN_PURSE.",
            },
            {
                name: "amount",
                type: "bigint",
                description: "Amount to top up.",
            },
            {
                name: "source",
                type: "PaymentTopUpSource",
                description: "Funding source for the top-up.",
            },
        ],
    },
    {
        id: "v-01-host-profile-disclose-request",
        name: "V01HostProfileDiscloseRequest",
        category: "profile",
        definition: "export interface V01HostProfileDiscloseRequest {\n  reference: string;\n}",
        description: "Request to give the user's chat contacts a profile reference.\n\nThe reference is a bearer capability for everyone the host relays it to.\nThe host stores it as the user's own and never parses it.",
        fields: [
            {
                name: "reference",
                type: "string",
                description: "Opaque profile reference, e.g. a Seity contacts reference.",
            },
        ],
    },
    {
        id: "v-01-host-profile-place-contact-avatars-request",
        name: "V01HostProfilePlaceContactAvatarsRequest",
        category: "profile",
        definition: "export interface V01HostProfilePlaceContactAvatarsRequest {\n  surfaceWidth: number;\n  surfaceHeight: number;\n  slots: Array<ContactAvatarSlot>;\n}",
        description: "Where a chat product draws contact avatars, so the host can draw the\nphoto and mood ring each contact shared over them, on its own layer.\n\nThe product sends geometry only. The host decides which slots it can fill\nand never says which, so the product cannot learn who shared a profile.",
        fields: [
            {
                name: "surface_width",
                type: "number",
                description: "Width of the product's drawing surface, in the units of every rect:\nframebuffer pixels for a PolkaVM product, CSS pixels of its viewport\nfor a web product. 1 to 16384.",
            },
            {
                name: "surface_height",
                type: "number",
                description: "Height of the drawing surface, in the same units. 1 to 16384.",
            },
            {
                name: "slots",
                type: "Array<ContactAvatarSlot>",
                description: "Replaces the product's previous placement entirely; empty clears it.\nAt most 64, each with its own `slot`.",
            },
        ],
    },
    {
        id: "v-01-host-profile-present-contact-request",
        name: "V01HostProfilePresentContactRequest",
        category: "profile",
        definition: "export interface V01HostProfilePresentContactRequest {\n  peerIdentity: HexString;\n}",
        description: "Request to show a chat contact's profile in host-owned UI.\n\nThe product names the contact, never a reference: the host looks up the\nreference that contact's host sent, so the product cannot read, keep or\nsubstitute it.",
        fields: [
            {
                name: "peer_identity",
                type: "HexString",
                description: "The contact's authenticated root identity, as the chat API names it.",
            },
        ],
    },
    {
        id: "v-02-host-product-device-chat-request",
        name: "V02HostProductDeviceChatRequest",
        category: "account",
        definition: 'export type V02HostProductDeviceChatRequest =\n  | { tag: "Initialize"; value?: undefined }\n  | { tag: "Invite"; value: { username: string; text: string } }\n  | { tag: "Receive"; value: { statement: SignedStatement } }\n  | { tag: "AcceptInvitation"; value: { invitationId: HexString } }\n  | { tag: "RejectInvitation"; value: { invitationId: HexString } }\n  | { tag: "Send"; value: { peerIdentity: HexString; requestId: string; messages: Array<HexString> } }\n  | { tag: "SendPayment"; value: { peerIdentity: HexString; requestId: string; amountCents: bigint } }\n  | { tag: "PaymentStatus"; value: { operationId: HexString } }\n  | { tag: "Reconcile"; value?: undefined }\n  | { tag: "SendAttachments"; value: { peerIdentity: HexString; requestId: string; text?: string } }\n  | { tag: "OpenAttachment"; value: { attachmentId: HexString } }\n;',
        description: "An operation on the calling product's Host-owned native Chat device.",
        variants: [
            {
                name: "Initialize",
                type: '{ tag: "Initialize"; value?: undefined }',
                description: "Restore the installation's public device and durable conversation state.",
            },
            {
                name: "Invite",
                type: '{ tag: "Invite"; value: { username: string; text: string } }',
                description: "Resolve a username in the configured network and send a fresh invitation.",
            },
            {
                name: "Receive",
                type: '{ tag: "Receive"; value: { statement: SignedStatement } }',
                description: "Authenticate, decrypt and durably process a native statement.",
            },
            {
                name: "AcceptInvitation",
                type: '{ tag: "AcceptInvitation"; value: { invitationId: HexString } }',
                description: "Accept an invitation previously authenticated and retained by the Host.",
            },
            {
                name: "RejectInvitation",
                type: '{ tag: "RejectInvitation"; value: { invitationId: HexString } }',
                description: "Reject an invitation previously authenticated and retained by the Host.",
            },
            {
                name: "Send",
                type: '{ tag: "Send"; value: { peerIdentity: HexString; requestId: string; messages: Array<HexString> } }',
                description: "Send ordinary messages to an established, Host-authenticated peer roster.",
            },
            {
                name: "SendPayment",
                type: '{ tag: "SendPayment"; value: { peerIdentity: HexString; requestId: string; amountCents: bigint } }',
                description: "Propose one main-purse payment; this operation always requires Host review.",
            },
            {
                name: "PaymentStatus",
                type: '{ tag: "PaymentStatus"; value: { operationId: HexString } }',
                description: "Read a payment's durable status without authorizing another spend.",
            },
            {
                name: "Reconcile",
                type: '{ tag: "Reconcile"; value?: undefined }',
                description: "Resume durable transport work and return newly available public views.",
            },
            {
                name: "SendAttachments",
                type: '{ tag: "SendAttachments"; value: { peerIdentity: HexString; requestId: string; text?: string } }',
                description: "Select immutable files in trusted Host UI and send native rich content.",
            },
            {
                name: "OpenAttachment",
                type: '{ tag: "OpenAttachment"; value: { attachmentId: HexString } }',
                description: "Resume a private download and present or export through trusted Host UI.",
            },
        ],
    },
    {
        id: "v-02-host-product-device-chat-response",
        name: "V02HostProductDeviceChatResponse",
        category: "account",
        definition: "export interface V02HostProductDeviceChatResponse {\n  device: HostNativeChatDevice;\n  peers: Array<HostNativeChatPeer>;\n  invitations: Array<HostNativeChatInvitation>;\n  messages: Array<HostNativeChatMessages>;\n  acknowledgments: Array<HostNativeChatAcknowledgment>;\n  payments: Array<HostNativeChatPayment>;\n  richMessages: Array<HostNativeChatRichMessage>;\n}",
        description: "Public updates from a Host-owned Chat operation.",
        fields: [
            {
                name: "device",
                type: "HostNativeChatDevice",
                description: "Public local device metadata, including its allowance account.",
            },
            {
                name: "peers",
                type: "Array<HostNativeChatPeer>",
                description: "Current authenticated peers and subscription channels.",
            },
            {
                name: "invitations",
                type: "Array<HostNativeChatInvitation>",
                description: "Invitations still awaiting a user decision.",
            },
            {
                name: "messages",
                type: "Array<HostNativeChatMessages>",
                description: "Newly processed safe ordinary messages.",
            },
            {
                name: "acknowledgments",
                type: "Array<HostNativeChatAcknowledgment>",
                description: "Newly processed native delivery acknowledgments.",
            },
            {
                name: "payments",
                type: "Array<HostNativeChatPayment>",
                description: "Current public payment statuses belonging to the calling product.",
            },
            {
                name: "rich_messages",
                type: "Array<HostNativeChatRichMessage>",
                description: "Safe rich-content views and their current private-transfer progress.",
            },
        ],
    },
    {
        id: "v-02-host-profile-place-contact-avatars-request",
        name: "V02HostProfilePlaceContactAvatarsRequest",
        category: "profile",
        definition: "export interface V02HostProfilePlaceContactAvatarsRequest {\n  surfaceWidth: number;\n  surfaceHeight: number;\n  own?: OwnAvatarSlot;\n  slots: Array<ContactAvatarSlot>;\n}",
        description: "Where a chat product draws avatars the host fills in: its contacts' and,\noptionally, the signed-in user's own.\n\nv0.2 adds `own` to the v0.1 placement. A v0.1 placement is this one with no\nown slot, which is exactly what v0.1 meant. Both kinds live in one\nplacement so a product never has two placements replacing each other's\noverlay.",
        fields: [
            {
                name: "surface_width",
                type: "number",
                description: "Width of the product's drawing surface, in the units of every rect:\nframebuffer pixels for a PolkaVM product, CSS pixels of its viewport\nfor a web product. 1 to 16384.",
            },
            {
                name: "surface_height",
                type: "number",
                description: "Height of the drawing surface, in the same units. 1 to 16384.",
            },
            {
                name: "own",
                type: "OwnAvatarSlot | undefined",
                description: "Where the signed-in user's own avatar is drawn, if the product draws\none. The host fills it only when the user has disclosed a profile.",
            },
            {
                name: "slots",
                type: "Array<ContactAvatarSlot>",
                description: "Replaces the product's previous placement entirely; empty clears it.\nAt most 64, each with its own `slot`, unique across `own` too.",
            },
        ],
    },
    {
        id: "v-03-contact-avatar-slot",
        name: "V03ContactAvatarSlot",
        category: "profile",
        definition: "export interface V03ContactAvatarSlot {\n  slot: number;\n  contact: ProfileContact;\n  rect: AvatarRect;\n  clip: AvatarRect;\n}",
        description: "Geometry and opaque contact selection for one host-rendered avatar.",
        fields: [
            {
                name: "slot",
                type: "number",
                description: "Product-chosen id, unique across contact and own slots.",
            },
            {
                name: "contact",
                type: "ProfileContact",
                description: "A peer identity or host-issued handle. Unresolved handles remain blank.",
            },
            {
                name: "rect",
                type: "AvatarRect",
                description: "Square avatar bounds, from 1 to 1024 units per side.",
            },
            {
                name: "clip",
                type: "AvatarRect",
                description: "Visible region to which the avatar is clipped.",
            },
        ],
    },
    {
        id: "validator-audit-input",
        name: "ValidatorAuditInput",
        category: "validator",
        definition: 'export type ValidatorAuditInput =\n  | { tag: "Initial"; value: { entropy: HexString } }\n  | { tag: "Subsequent"; value: { entropy: HexString; report: HexString; tranche: number } }\n;',
        description: "Exact Bandersnatch audit selection domain.",
        variants: [
            {
                name: "Initial",
                type: '{ tag: "Initial"; value: { entropy: HexString } }',
                description: "Initial audit selection.",
            },
            {
                name: "Subsequent",
                type: '{ tag: "Subsequent"; value: { entropy: HexString; report: HexString; tranche: number } }',
                description: "Subsequent audit selection.",
            },
        ],
    },
    {
        id: "validator-audit-report",
        name: "ValidatorAuditReport",
        category: "validator",
        definition: "export interface ValidatorAuditReport {\n  core: number;\n  report: HexString;\n}",
        description: "One canonical audit announcement report.",
        fields: [
            {
                name: "core",
                type: "number",
                description: "Core index under the enrolled parameters.",
            },
            {
                name: "report",
                type: "HexString",
                description: "Work-report hash.",
            },
        ],
    },
    {
        id: "validator-authority",
        name: "ValidatorAuthority",
        category: "validator",
        definition: "export interface ValidatorAuthority {\n  productId: string;\n  account: HexString;\n  executionId: string;\n}",
        description: "Runtime-owned authority, passed only to trusted platform callbacks.",
        fields: [
            {
                name: "product_id",
                type: "string",
                description: "Verified product namespace from the host connection.",
            },
            {
                name: "account",
                type: "HexString",
                description: "Current root account from runtime authority, not the guest.",
            },
            {
                name: "execution_id",
                type: "string",
                description: "Canonical unsigned decimal runtime instance id.",
            },
        ],
    },
    {
        id: "validator-full-duty",
        name: "ValidatorFullDuty",
        category: "validator",
        definition: 'export type ValidatorFullDuty =\n  | { tag: "Assurance"; value: { anchor: HexString; statementHash: HexString } }\n  | { tag: "Guarantee"; value: { report: HexString } }\n  | { tag: "Announcement"; value: { anchor: HexString; tranche: number; reports: Array<ValidatorAuditReport> } }\n  | { tag: "Judgement"; value: { report: HexString; valid: boolean } }\n;',
        description: "Full-validator signing domains, requiring explicit role-4 consent.",
        variants: [
            {
                name: "Assurance",
                type: '{ tag: "Assurance"; value: { anchor: HexString; statementHash: HexString } }',
                description: "Availability assurance, guarded by anchor.",
            },
            {
                name: "Guarantee",
                type: '{ tag: "Guarantee"; value: { report: HexString } }',
                description: "Work-report guarantee, guarded by report.",
            },
            {
                name: "Announcement",
                type: '{ tag: "Announcement"; value: { anchor: HexString; tranche: number; reports: Array<ValidatorAuditReport> } }',
                description: "Audit announcement, guarded by its exact canonical message hash.",
            },
            {
                name: "Judgement",
                type: '{ tag: "Judgement"; value: { report: HexString; valid: boolean } }',
                description: "Validity judgement; opposite validity for one report conflicts.",
            },
        ],
    },
    {
        id: "validator-full-intent",
        name: "ValidatorFullIntent",
        category: "validator",
        definition: "export interface ValidatorFullIntent {\n  revision: string;\n  duty: ValidatorFullDuty;\n  recovery: ValidatorRecoveryRef;\n}",
        description: "Durable full-duty guard; never enumerated in retained-history pages.",
        fields: [
            {
                name: "revision",
                type: "string",
                description: "Canonical decimal durable revision.",
            },
            {
                name: "duty",
                type: "ValidatorFullDuty",
                description: "Exact typed domain that was signed.",
            },
            {
                name: "recovery",
                type: "ValidatorRecoveryRef",
                description: "Complete recovery material bound before signing.",
            },
        ],
    },
    {
        id: "validator-grandpa-duty",
        name: "ValidatorGrandpaDuty",
        category: "validator",
        definition: "export interface ValidatorGrandpaDuty {\n  stage: number;\n  set: number;\n  round: string;\n  target: HexString;\n  stateRoot: HexString;\n  slot: number;\n}",
        description: "One supported GRANDPA signing domain. No arbitrary-byte signing exists.",
        fields: [
            {
                name: "stage",
                type: "number",
                description: "0 prevote, 1 precommit, 2 proposal; all other values refuse.",
            },
            {
                name: "set",
                type: "number",
                description: "Authority set identifier.",
            },
            {
                name: "round",
                type: "string",
                description: "Canonical unsigned decimal u64, never a JSON number.",
            },
            {
                name: "target",
                type: "HexString",
                description: "Target header hash.",
            },
            {
                name: "state_root",
                type: "HexString",
                description: "Target posterior state root, independently computed by execution.",
            },
            {
                name: "slot",
                type: "number",
                description: "Target slot.",
            },
        ],
    },
    {
        id: "validator-intent",
        name: "ValidatorIntent",
        category: "validator",
        definition: "export interface ValidatorIntent {\n  revision: string;\n  duty: ValidatorGrandpaDuty;\n  recovery: ValidatorRecoveryRef;\n}",
        description: "Retained durable signing intent needed by guest recovery.",
        fields: [
            {
                name: "revision",
                type: "string",
                description: "Canonical unsigned decimal u64 journal revision.",
            },
            {
                name: "duty",
                type: "ValidatorGrandpaDuty",
                description: "Exact domain that was durably accepted.",
            },
            {
                name: "recovery",
                type: "ValidatorRecoveryRef",
                description: "Complete recovery material bound before signing.",
            },
        ],
    },
    {
        id: "validator-protection",
        name: "ValidatorProtection",
        category: "validator",
        definition: 'export type ValidatorProtection = "OsKeyringWrappedSoftware";',
        description: "Honest protection classes offered by this experiment.",
        variants: [
            {
                name: "OsKeyringWrappedSoftware",
                type: '{ tag: "OsKeyringWrappedSoftware"; value?: undefined }',
                description: "OS keyring wraps a software seed, which exists in trusted host memory.",
            },
        ],
    },
    {
        id: "validator-recovery-ref",
        name: "ValidatorRecoveryRef",
        category: "validator",
        definition: "export interface ValidatorRecoveryRef {\n  hash: HexString;\n  length: number;\n}",
        description: "Content-addressed complete recovery material; hashes are Blake2b-256.",
        fields: [
            {
                name: "hash",
                type: "HexString",
                description: "Complete blob hash.",
            },
            {
                name: "length",
                type: "number",
                description: "Complete byte length, at most 64 MiB.",
            },
        ],
    },
    {
        id: "validator-seal-duty",
        name: "ValidatorSealDuty",
        category: "validator",
        definition: "export interface ValidatorSealDuty {\n  slot: number;\n  authorIndex: number;\n  input: ValidatorSealInput;\n  payloadHash: HexString;\n}",
        description: "Canonical decoded seal domain retained by the durable helper.",
        fields: [
            {
                name: "slot",
                type: "number",
                description: "Consumed slot; at most one payload can be sealed per slot.",
            },
            {
                name: "author_index",
                type: "number",
                description: "Author index decoded from the canonical seal payload.",
            },
            {
                name: "input",
                type: "ValidatorSealInput",
                description: "Exact VRF domain.",
            },
            {
                name: "payload_hash",
                type: "HexString",
                description: "Blake2b-256 of the canonical encoded seal payload.",
            },
        ],
    },
    {
        id: "validator-seal-input",
        name: "ValidatorSealInput",
        category: "validator",
        definition: 'export type ValidatorSealInput =\n  | { tag: "TicketSeal"; value: { entropy: HexString; attempt: number } }\n  | { tag: "FallbackSeal"; value: { entropy: HexString } }\n;',
        description: "Exact Safrole VRF domain selector; no arbitrary signing message.",
        variants: [
            {
                name: "TicketSeal",
                type: '{ tag: "TicketSeal"; value: { entropy: HexString; attempt: number } }',
                description: "Ticket-based eligibility and seal domain.",
            },
            {
                name: "FallbackSeal",
                type: '{ tag: "FallbackSeal"; value: { entropy: HexString } }',
                description: "Fallback slot eligibility and seal domain.",
            },
        ],
    },
    {
        id: "validator-seal-intent",
        name: "ValidatorSealIntent",
        category: "validator",
        definition: "export interface ValidatorSealIntent {\n  revision: string;\n  duty: ValidatorSealDuty;\n  recovery: ValidatorRecoveryRef;\n}",
        description: "Persisted seal intent exposed for complete guest recovery.",
        fields: [
            {
                name: "revision",
                type: "string",
                description: "Canonical decimal durable revision.",
            },
            {
                name: "duty",
                type: "ValidatorSealDuty",
                description: "Consumed slot and exact domain.",
            },
            {
                name: "recovery",
                type: "ValidatorRecoveryRef",
                description: "Complete pre-seal recovery material.",
            },
        ],
    },
    {
        id: "vertical-alignment",
        name: "VerticalAlignment",
        category: "renderer",
        definition: 'export type VerticalAlignment = "Top" | "Center" | "Bottom";',
        description: "Cross-axis alignment of `Row` children.",
        variants: [
            {
                name: "Top",
                type: '{ tag: "Top"; value?: undefined }',
                description: "Align to the top.",
            },
            {
                name: "Center",
                type: '{ tag: "Center"; value?: undefined }',
                description: "Center vertically.",
            },
            {
                name: "Bottom",
                type: '{ tag: "Bottom"; value?: undefined }',
                description: "Align to the bottom.",
            },
        ],
    },
    {
        id: "vrf-signature",
        name: "VrfSignature",
        category: "account",
        definition: "export interface VrfSignature {\n  preOutput: HexString;\n  proof: HexString;\n}",
        description: "An sr25519 (schnorrkel) VRF signature: the VRF pre-output and its proof.",
        fields: [
            {
                name: "pre_output",
                type: "HexString",
                description: "schnorrkel `VRFPreOut` — the 32-byte VRF output point.",
            },
            {
                name: "proof",
                type: "HexString",
                description: "schnorrkel `VRFProof` — the 64-byte DLEQ proof.",
            },
        ],
    },
    {
        id: "vrf-transcript-item",
        name: "VrfTranscriptItem",
        category: "account",
        definition: "export interface VrfTranscriptItem {\n  label: HexString;\n  value: HexString;\n}",
        description: "One `append_message` call replayed against the signing transcript.",
        fields: [
            {
                name: "label",
                type: "HexString",
                description: "Merlin `append_message` label.",
            },
            {
                name: "value",
                type: "HexString",
                description: "Merlin `append_message` value.",
            },
        ],
    },
];
