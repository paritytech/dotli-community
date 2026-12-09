export declare const SYSTEM_HANDSHAKE: {
    readonly trait: 1;
    readonly method: 0;
    readonly kind: "request";
};
export declare const SYSTEM_FEATURE_SUPPORTED: {
    readonly trait: 1;
    readonly method: 1;
    readonly kind: "request";
};
export declare const SYSTEM_NAVIGATE_TO: {
    readonly trait: 1;
    readonly method: 2;
    readonly kind: "request";
};
export declare const SYSTEM_HOST_INFO: {
    readonly trait: 1;
    readonly method: 3;
    readonly kind: "request";
};
export declare const SYSTEM_GET_PRODUCT_CONTEXT: {
    readonly trait: 1;
    readonly method: 4;
    readonly kind: "request";
};
export declare const ACCOUNT_CONNECTION_STATUS_SUBSCRIBE: {
    readonly trait: 2;
    readonly method: 0;
    readonly kind: "subscription";
};
export declare const ACCOUNT_GET_ACCOUNT: {
    readonly trait: 2;
    readonly method: 1;
    readonly kind: "request";
};
export declare const ACCOUNT_GET_ACCOUNT_ALIAS: {
    readonly trait: 2;
    readonly method: 2;
    readonly kind: "request";
};
export declare const ACCOUNT_CREATE_ACCOUNT_PROOF: {
    readonly trait: 2;
    readonly method: 3;
    readonly kind: "request";
};
export declare const ACCOUNT_GET_LEGACY_ACCOUNTS: {
    readonly trait: 2;
    readonly method: 4;
    readonly kind: "request";
};
export declare const ACCOUNT_GET_USER_ID: {
    readonly trait: 2;
    readonly method: 5;
    readonly kind: "request";
};
export declare const ACCOUNT_REQUEST_LOGIN: {
    readonly trait: 2;
    readonly method: 6;
    readonly kind: "request";
};
export declare const ACCOUNT_SIGN_VRF: {
    readonly trait: 2;
    readonly method: 7;
    readonly kind: "request";
};
export declare const ACCOUNT_REGISTER_RING_VRF_KEY: {
    readonly trait: 2;
    readonly method: 8;
    readonly kind: "request";
};
export declare const ACCOUNT_LIST_RING_VRF_KEYS: {
    readonly trait: 2;
    readonly method: 9;
    readonly kind: "request";
};
export declare const ACCOUNT_RING_VRF_SIGN: {
    readonly trait: 2;
    readonly method: 10;
    readonly kind: "request";
};
export declare const ACCOUNT_PRODUCT_DEVICE_CHAT: {
    readonly trait: 2;
    readonly method: 12;
    readonly kind: "request";
};
export declare const CHAIN_FOLLOW_HEAD_SUBSCRIBE: {
    readonly trait: 3;
    readonly method: 0;
    readonly kind: "subscription";
};
export declare const CHAIN_GET_HEAD_HEADER: {
    readonly trait: 3;
    readonly method: 1;
    readonly kind: "request";
};
export declare const CHAIN_GET_HEAD_BODY: {
    readonly trait: 3;
    readonly method: 2;
    readonly kind: "request";
};
export declare const CHAIN_GET_HEAD_STORAGE: {
    readonly trait: 3;
    readonly method: 3;
    readonly kind: "request";
};
export declare const CHAIN_CALL_HEAD: {
    readonly trait: 3;
    readonly method: 4;
    readonly kind: "request";
};
export declare const CHAIN_UNPIN_HEAD: {
    readonly trait: 3;
    readonly method: 5;
    readonly kind: "request";
};
export declare const CHAIN_CONTINUE_HEAD: {
    readonly trait: 3;
    readonly method: 6;
    readonly kind: "request";
};
export declare const CHAIN_STOP_HEAD_OPERATION: {
    readonly trait: 3;
    readonly method: 7;
    readonly kind: "request";
};
export declare const CHAIN_GET_SPEC_GENESIS_HASH: {
    readonly trait: 3;
    readonly method: 8;
    readonly kind: "request";
};
export declare const CHAIN_GET_SPEC_CHAIN_NAME: {
    readonly trait: 3;
    readonly method: 9;
    readonly kind: "request";
};
export declare const CHAIN_GET_SPEC_PROPERTIES: {
    readonly trait: 3;
    readonly method: 10;
    readonly kind: "request";
};
export declare const CHAIN_BROADCAST_TRANSACTION: {
    readonly trait: 3;
    readonly method: 11;
    readonly kind: "request";
};
export declare const CHAIN_STOP_TRANSACTION: {
    readonly trait: 3;
    readonly method: 12;
    readonly kind: "request";
};
export declare const CHAIN_GET_CHAIN_INFO: {
    readonly trait: 3;
    readonly method: 13;
    readonly kind: "request";
};
export declare const CHAT_CREATE_ROOM: {
    readonly trait: 4;
    readonly method: 0;
    readonly kind: "request";
};
export declare const CHAT_REGISTER_BOT: {
    readonly trait: 4;
    readonly method: 1;
    readonly kind: "request";
};
export declare const CHAT_LIST_SUBSCRIBE: {
    readonly trait: 4;
    readonly method: 2;
    readonly kind: "subscription";
};
export declare const CHAT_POST_MESSAGE: {
    readonly trait: 4;
    readonly method: 3;
    readonly kind: "request";
};
export declare const CHAT_ACTION_SUBSCRIBE: {
    readonly trait: 4;
    readonly method: 4;
    readonly kind: "subscription";
};
export declare const CHAT_SET_ROOM_FOOTER: {
    readonly trait: 4;
    readonly method: 6;
    readonly kind: "request";
};
export declare const CHAT_SET_ROOM_METADATA: {
    readonly trait: 4;
    readonly method: 8;
    readonly kind: "request";
};
export declare const CHAT_SET_ROOM_PREVIEW: {
    readonly trait: 4;
    readonly method: 9;
    readonly kind: "request";
};
export declare const CHAT_DELETE_ROOM: {
    readonly trait: 4;
    readonly method: 10;
    readonly kind: "request";
};
export declare const CHAT_UPDATE_FEED: {
    readonly trait: 4;
    readonly method: 11;
    readonly kind: "request";
};
export declare const CHAT_MESSAGES_QUERY: {
    readonly trait: 4;
    readonly method: 12;
    readonly kind: "subscription";
};
export declare const CHAT_USER_ACTION: {
    readonly trait: 4;
    readonly method: 13;
    readonly kind: "subscription";
};
export declare const CHAT_REACTIONS_QUERY: {
    readonly trait: 4;
    readonly method: 14;
    readonly kind: "subscription";
};
export declare const COIN_PAYMENT_CREATE_PURSE: {
    readonly trait: 5;
    readonly method: 0;
    readonly kind: "request";
};
export declare const COIN_PAYMENT_QUERY_PURSE: {
    readonly trait: 5;
    readonly method: 1;
    readonly kind: "request";
};
export declare const COIN_PAYMENT_REBALANCE_PURSE: {
    readonly trait: 5;
    readonly method: 2;
    readonly kind: "subscription";
};
export declare const COIN_PAYMENT_DELETE_PURSE: {
    readonly trait: 5;
    readonly method: 3;
    readonly kind: "subscription";
};
export declare const COIN_PAYMENT_CREATE_RECEIVABLE: {
    readonly trait: 5;
    readonly method: 4;
    readonly kind: "request";
};
export declare const COIN_PAYMENT_CREATE_CHEQUE: {
    readonly trait: 5;
    readonly method: 5;
    readonly kind: "request";
};
export declare const COIN_PAYMENT_DEPOSIT: {
    readonly trait: 5;
    readonly method: 6;
    readonly kind: "subscription";
};
export declare const COIN_PAYMENT_REFUND: {
    readonly trait: 5;
    readonly method: 7;
    readonly kind: "subscription";
};
export declare const COIN_PAYMENT_LISTEN_FOR_PAYMENT: {
    readonly trait: 5;
    readonly method: 8;
    readonly kind: "subscription";
};
export declare const ENTROPY_DERIVE: {
    readonly trait: 6;
    readonly method: 0;
    readonly kind: "request";
};
export declare const LOCAL_STORAGE_READ: {
    readonly trait: 7;
    readonly method: 0;
    readonly kind: "request";
};
export declare const LOCAL_STORAGE_WRITE: {
    readonly trait: 7;
    readonly method: 1;
    readonly kind: "request";
};
export declare const LOCAL_STORAGE_CLEAR: {
    readonly trait: 7;
    readonly method: 2;
    readonly kind: "request";
};
export declare const LOCAL_STORAGE_SUBSCRIBE: {
    readonly trait: 7;
    readonly method: 3;
    readonly kind: "subscription";
};
export declare const NOTIFICATIONS_SEND_PUSH_NOTIFICATION: {
    readonly trait: 8;
    readonly method: 0;
    readonly kind: "request";
};
export declare const NOTIFICATIONS_CANCEL_PUSH_NOTIFICATION: {
    readonly trait: 8;
    readonly method: 1;
    readonly kind: "request";
};
export declare const NOTIFICATIONS_RECEIVER_STATUS: {
    readonly trait: 8;
    readonly method: 2;
    readonly kind: "request";
};
export declare const NOTIFICATIONS_REPLACE_RECEIVER: {
    readonly trait: 8;
    readonly method: 3;
    readonly kind: "request";
};
export declare const NOTIFICATIONS_DISABLE_RECEIVER: {
    readonly trait: 8;
    readonly method: 4;
    readonly kind: "request";
};
export declare const NOTIFICATIONS_RECORD_RECEIPT: {
    readonly trait: 8;
    readonly method: 5;
    readonly kind: "request";
};
export declare const NOTIFICATIONS_RECEIVER_EVENTS: {
    readonly trait: 8;
    readonly method: 6;
    readonly kind: "request";
};
export declare const NOTIFICATIONS_ACKNOWLEDGE_RECEIVER_EVENT: {
    readonly trait: 8;
    readonly method: 7;
    readonly kind: "request";
};
export declare const NOTIFICATIONS_ACTIVATION_EVENTS: {
    readonly trait: 8;
    readonly method: 8;
    readonly kind: "request";
};
export declare const NOTIFICATIONS_ACKNOWLEDGE_ACTIVATION: {
    readonly trait: 8;
    readonly method: 9;
    readonly kind: "request";
};
export declare const PAYMENT_BALANCE_SUBSCRIBE: {
    readonly trait: 9;
    readonly method: 0;
    readonly kind: "subscription";
};
export declare const PAYMENT_TOP_UP: {
    readonly trait: 9;
    readonly method: 1;
    readonly kind: "request";
};
export declare const PAYMENT_REQUEST: {
    readonly trait: 9;
    readonly method: 2;
    readonly kind: "request";
};
export declare const PAYMENT_STATUS_SUBSCRIBE: {
    readonly trait: 9;
    readonly method: 3;
    readonly kind: "subscription";
};
export declare const PAYMENT_TOP_UP_STATUS_SUBSCRIBE: {
    readonly trait: 9;
    readonly method: 4;
    readonly kind: "subscription";
};
export declare const PERMISSIONS_REQUEST_DEVICE_PERMISSION: {
    readonly trait: 10;
    readonly method: 0;
    readonly kind: "request";
};
export declare const PERMISSIONS_REQUEST_REMOTE_PERMISSION: {
    readonly trait: 10;
    readonly method: 1;
    readonly kind: "request";
};
export declare const PERMISSIONS_AUTHORIZE_REMOTE_PERMISSION: {
    readonly trait: 10;
    readonly method: 2;
    readonly kind: "request";
};
export declare const PERMISSIONS_AUTHORIZE_DEVICE_PERMISSION: {
    readonly trait: 10;
    readonly method: 3;
    readonly kind: "request";
};
export declare const PREIMAGE_LOOKUP_SUBSCRIBE: {
    readonly trait: 11;
    readonly method: 0;
    readonly kind: "subscription";
};
export declare const PREIMAGE_SUBMIT: {
    readonly trait: 11;
    readonly method: 1;
    readonly kind: "request";
};
export declare const RESOURCE_ALLOCATION_REQUEST: {
    readonly trait: 12;
    readonly method: 0;
    readonly kind: "request";
};
export declare const SIGNING_CREATE_TRANSACTION: {
    readonly trait: 13;
    readonly method: 0;
    readonly kind: "request";
};
export declare const SIGNING_CREATE_TRANSACTION_WITH_LEGACY_ACCOUNT: {
    readonly trait: 13;
    readonly method: 1;
    readonly kind: "request";
};
export declare const SIGNING_SIGN_RAW_WITH_LEGACY_ACCOUNT: {
    readonly trait: 13;
    readonly method: 2;
    readonly kind: "request";
};
export declare const SIGNING_SIGN_PAYLOAD_WITH_LEGACY_ACCOUNT: {
    readonly trait: 13;
    readonly method: 3;
    readonly kind: "request";
};
export declare const SIGNING_SIGN_RAW: {
    readonly trait: 13;
    readonly method: 4;
    readonly kind: "request";
};
export declare const SIGNING_SIGN_PAYLOAD: {
    readonly trait: 13;
    readonly method: 5;
    readonly kind: "request";
};
export declare const SIGNING_SIGN_RAW_UNWATERMARKED_DEPRECATED: {
    readonly trait: 13;
    readonly method: 6;
    readonly kind: "request";
};
export declare const SIGNING_SIGN_RAW_UNWATERMARKED_DEPRECATED_WITH_LEGACY_ACCOUNT: {
    readonly trait: 13;
    readonly method: 7;
    readonly kind: "request";
};
export declare const STATEMENT_STORE_SUBSCRIBE: {
    readonly trait: 14;
    readonly method: 0;
    readonly kind: "subscription";
};
export declare const STATEMENT_STORE_CREATE_PROOF: {
    readonly trait: 14;
    readonly method: 1;
    readonly kind: "request";
};
export declare const STATEMENT_STORE_SUBMIT: {
    readonly trait: 14;
    readonly method: 2;
    readonly kind: "request";
};
export declare const STATEMENT_STORE_CREATE_PROOF_AUTHORIZED: {
    readonly trait: 14;
    readonly method: 3;
    readonly kind: "request";
};
export declare const THEME_SUBSCRIBE: {
    readonly trait: 15;
    readonly method: 0;
    readonly kind: "subscription";
};
export declare const LOCALE_SUBSCRIBE: {
    readonly trait: 16;
    readonly method: 0;
    readonly kind: "subscription";
};
export declare const LOCALE_LOCALIZE_TIMESTAMPS: {
    readonly trait: 16;
    readonly method: 1;
    readonly kind: "request";
};
export declare const RENDERER_RENDER: {
    readonly trait: 17;
    readonly method: 0;
    readonly kind: "subscription";
};
export declare const RENDERER_ACTION_SUBSCRIBE: {
    readonly trait: 17;
    readonly method: 1;
    readonly kind: "subscription";
};
export declare const RENDERER_FAILURE_SUBSCRIBE: {
    readonly trait: 17;
    readonly method: 2;
    readonly kind: "subscription";
};
export declare const POCKET_LIST_SUBSCRIBE: {
    readonly trait: 18;
    readonly method: 0;
    readonly kind: "subscription";
};
export declare const POCKET_REMOVE_CARD: {
    readonly trait: 18;
    readonly method: 1;
    readonly kind: "request";
};
export declare const WORKER_BEGIN_OPERATION: {
    readonly trait: 19;
    readonly method: 0;
    readonly kind: "request";
};
export declare const WORKER_END_OPERATION: {
    readonly trait: 19;
    readonly method: 1;
    readonly kind: "request";
};
export declare const CONTACTS_PICK: {
    readonly trait: 20;
    readonly method: 0;
    readonly kind: "request";
};
export declare const CONTACTS_USERNAMES: {
    readonly trait: 20;
    readonly method: 1;
    readonly kind: "request";
};
export declare const CONTACTS_PICK_MANY: {
    readonly trait: 20;
    readonly method: 2;
    readonly kind: "request";
};
export declare const CONTACTS_PLACE_LABELS: {
    readonly trait: 20;
    readonly method: 3;
    readonly kind: "request";
};
export declare const GAME_REMIND_NEXT_GAME: {
    readonly trait: 21;
    readonly method: 0;
    readonly kind: "request";
};
export declare const GAME_CANCEL_NEXT_GAME: {
    readonly trait: 21;
    readonly method: 1;
    readonly kind: "request";
};
export declare const FUNDING_REQUEST: {
    readonly trait: 22;
    readonly method: 0;
    readonly kind: "request";
};
export declare const FUNDING_STATUS_SUBSCRIBE: {
    readonly trait: 22;
    readonly method: 1;
    readonly kind: "subscription";
};
export declare const EXPANDED_CARD_SET_FACE_SHOWN: {
    readonly trait: 23;
    readonly method: 0;
    readonly kind: "request";
};
export declare const EXPANDED_CARD_SET_BACK_SHOWN: {
    readonly trait: 23;
    readonly method: 1;
    readonly kind: "request";
};
export declare const FUNDING_PROVIDER_QUOTE: {
    readonly trait: 24;
    readonly method: 0;
    readonly kind: "subscription";
};
export declare const FUNDING_PROVIDER_ASSIGN: {
    readonly trait: 24;
    readonly method: 1;
    readonly kind: "subscription";
};
export declare const FUNDING_PROVIDER_CANCEL: {
    readonly trait: 24;
    readonly method: 2;
    readonly kind: "subscription";
};
export declare const FUNDING_PROVIDER_SETTLE_CANCEL: {
    readonly trait: 24;
    readonly method: 3;
    readonly kind: "subscription";
};
export declare const FUNDING_PROVIDER_REPORT: {
    readonly trait: 24;
    readonly method: 4;
    readonly kind: "request";
};
export declare const FUNDING_PROVIDER_PRESENT_FRAME: {
    readonly trait: 24;
    readonly method: 5;
    readonly kind: "request";
};
export declare const FUNDING_PROVIDER_CLOSE_FRAME: {
    readonly trait: 24;
    readonly method: 6;
    readonly kind: "request";
};
export declare const SCANNER_SCAN: {
    readonly trait: 25;
    readonly method: 0;
    readonly kind: "request";
};
export declare const NFT_PURSE_CREATE_PURSE: {
    readonly trait: 26;
    readonly method: 0;
    readonly kind: "request";
};
export declare const NFT_PURSE_CREATE_ITEMS: {
    readonly trait: 26;
    readonly method: 1;
    readonly kind: "request";
};
export declare const NFT_PURSE_QUERY_PURSE: {
    readonly trait: 26;
    readonly method: 2;
    readonly kind: "request";
};
export declare const NFT_PURSE_LIST_PURSES: {
    readonly trait: 26;
    readonly method: 3;
    readonly kind: "request";
};
export declare const NFT_PURSE_REBALANCE_PURSE: {
    readonly trait: 26;
    readonly method: 4;
    readonly kind: "request";
};
export declare const NFT_PURSE_CREATE_RECEIVE_KEY: {
    readonly trait: 26;
    readonly method: 5;
    readonly kind: "request";
};
export declare const NFT_PURSE_LISTEN_ONE_TIME_PAYMENT: {
    readonly trait: 26;
    readonly method: 6;
    readonly kind: "subscription";
};
export declare const NFT_PURSE_CREATE_CHEQUE: {
    readonly trait: 26;
    readonly method: 7;
    readonly kind: "request";
};
export declare const NFT_PURSE_REVOKE_CHEQUE: {
    readonly trait: 26;
    readonly method: 8;
    readonly kind: "request";
};
export declare const NFT_PURSE_DEPOSIT: {
    readonly trait: 26;
    readonly method: 9;
    readonly kind: "request";
};
export declare const NFT_PURSE_REFUND: {
    readonly trait: 26;
    readonly method: 10;
    readonly kind: "request";
};
export declare const NFT_PURSE_TRANSFER_ITEM: {
    readonly trait: 26;
    readonly method: 11;
    readonly kind: "request";
};
export declare const NFT_PURSE_OBSERVE_OPERATION_STATUS: {
    readonly trait: 26;
    readonly method: 12;
    readonly kind: "subscription";
};
export declare const NFT_PURSE_STATIC_RECEIVE_KEY: {
    readonly trait: 26;
    readonly method: 13;
    readonly kind: "request";
};
export declare const NFT_PURSE_LISTEN_PAYMENT_INBOX: {
    readonly trait: 26;
    readonly method: 14;
    readonly kind: "subscription";
};
export declare const NFT_PURSE_LIST_CHEQUES: {
    readonly trait: 26;
    readonly method: 15;
    readonly kind: "request";
};
export declare const PROFILE_PRESENT: {
    readonly trait: 69;
    readonly method: 0;
    readonly kind: "request";
};
export declare const PROFILE_DISCLOSE: {
    readonly trait: 69;
    readonly method: 1;
    readonly kind: "request";
};
export declare const PROFILE_RETRACT: {
    readonly trait: 69;
    readonly method: 2;
    readonly kind: "request";
};
export declare const PROFILE_PRESENT_CONTACT: {
    readonly trait: 69;
    readonly method: 3;
    readonly kind: "request";
};
export declare const PROFILE_PLACE_CONTACT_AVATARS: {
    readonly trait: 69;
    readonly method: 4;
    readonly kind: "request";
};
export declare const PROFILE_OWN_STATUS: {
    readonly trait: 69;
    readonly method: 5;
    readonly kind: "request";
};
export declare const PROFILE_PRESENT_OWN: {
    readonly trait: 69;
    readonly method: 6;
    readonly kind: "request";
};
export declare const JAM_PEER_TRANSPORT_DIAL: {
    readonly trait: 111;
    readonly method: 0;
    readonly kind: "request";
};
export declare const JAM_PEER_TRANSPORT_OPEN: {
    readonly trait: 111;
    readonly method: 1;
    readonly kind: "request";
};
export declare const JAM_PEER_TRANSPORT_SEND: {
    readonly trait: 111;
    readonly method: 2;
    readonly kind: "request";
};
export declare const JAM_PEER_TRANSPORT_RECV: {
    readonly trait: 111;
    readonly method: 3;
    readonly kind: "request";
};
export declare const JAM_PEER_TRANSPORT_RESET: {
    readonly trait: 111;
    readonly method: 4;
    readonly kind: "request";
};
export declare const JAM_PEER_TRANSPORT_CLOSE: {
    readonly trait: 111;
    readonly method: 5;
    readonly kind: "request";
};
export declare const JAM_PEER_TRANSPORT_EVENTS: {
    readonly trait: 111;
    readonly method: 6;
    readonly kind: "request";
};
export declare const JAM_PEER_TRANSPORT_LISTEN: {
    readonly trait: 111;
    readonly method: 7;
    readonly kind: "request";
};
export declare const JAM_PEER_TRANSPORT_SEND_CHUNK: {
    readonly trait: 111;
    readonly method: 8;
    readonly kind: "request";
};
export declare const JAM_PEER_TRANSPORT_RECV_CHUNK: {
    readonly trait: 111;
    readonly method: 9;
    readonly kind: "request";
};
export declare const VALIDATOR_OPEN: {
    readonly trait: 112;
    readonly method: 0;
    readonly kind: "request";
};
export declare const VALIDATOR_COMMIT: {
    readonly trait: 112;
    readonly method: 1;
    readonly kind: "request";
};
export declare const VALIDATOR_SIGN: {
    readonly trait: 112;
    readonly method: 2;
    readonly kind: "request";
};
export declare const VALIDATOR_CLOSE: {
    readonly trait: 112;
    readonly method: 3;
    readonly kind: "request";
};
export declare const VALIDATOR_VRF_OUTPUT: {
    readonly trait: 112;
    readonly method: 4;
    readonly kind: "request";
};
export declare const VALIDATOR_TICKET_PROVE: {
    readonly trait: 112;
    readonly method: 5;
    readonly kind: "request";
};
export declare const VALIDATOR_ENTROPY_SOURCE: {
    readonly trait: 112;
    readonly method: 6;
    readonly kind: "request";
};
export declare const VALIDATOR_SEAL: {
    readonly trait: 112;
    readonly method: 7;
    readonly kind: "request";
};
export declare const VALIDATOR_FULL_SIGN: {
    readonly trait: 112;
    readonly method: 8;
    readonly kind: "request";
};
export declare const VALIDATOR_AUDIT_PROVE: {
    readonly trait: 112;
    readonly method: 9;
    readonly kind: "request";
};
export declare const MEDIA_GET_CAPABILITIES: {
    readonly trait: 218;
    readonly method: 0;
    readonly kind: "request";
};
export declare const MEDIA_SESSION_SUBSCRIBE: {
    readonly trait: 218;
    readonly method: 1;
    readonly kind: "subscription";
};
export declare const MEDIA_CREATE_SESSION: {
    readonly trait: 218;
    readonly method: 2;
    readonly kind: "request";
};
export declare const MEDIA_ADD_PARTICIPANT: {
    readonly trait: 218;
    readonly method: 3;
    readonly kind: "request";
};
export declare const MEDIA_RESPOND_INCOMING: {
    readonly trait: 218;
    readonly method: 4;
    readonly kind: "request";
};
export declare const MEDIA_REMOVE_PARTICIPANT: {
    readonly trait: 218;
    readonly method: 5;
    readonly kind: "request";
};
export declare const MEDIA_SET_LOCAL_TRACKS: {
    readonly trait: 218;
    readonly method: 6;
    readonly kind: "request";
};
export declare const MEDIA_SET_SURFACES: {
    readonly trait: 218;
    readonly method: 7;
    readonly kind: "request";
};
export declare const MEDIA_END_SESSION: {
    readonly trait: 218;
    readonly method: 8;
    readonly kind: "request";
};
export declare const MEDIA_GET_OPERATION: {
    readonly trait: 218;
    readonly method: 9;
    readonly kind: "request";
};
export declare const MEDIA_CANCEL_OPERATION: {
    readonly trait: 218;
    readonly method: 10;
    readonly kind: "request";
};
