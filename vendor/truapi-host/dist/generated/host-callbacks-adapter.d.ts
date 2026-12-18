import type { GenericError, ProductId } from "@parity/truapi";
import type { RequiredHostCallbacks } from "./host-callbacks.js";
import type { ChainConnect } from "../runtime.js";
/**
 * Byte-oriented callback surface the WASM core invokes. Members of an
 * optional capability are absent when the host omits the capability;
 * the core then answers the matching product calls with `Unsupported`.
 */
export interface RawCallbacks {
    authStateChanged(state: Uint8Array): void;
    chainConnect: ChainConnect;
    createChatRoom?(product: Uint8Array, roomId: string, request: Uint8Array): Promise<Uint8Array>;
    registerChatBot?(product: Uint8Array, request: Uint8Array): Promise<Uint8Array>;
    postChatMessage?(product: Uint8Array, request: Uint8Array): Promise<Uint8Array>;
    setChatRoomFooter?(product: Uint8Array, request: Uint8Array): Promise<void>;
    subscribeChatRooms?(product: Uint8Array, sendItem: (item?: Uint8Array) => void, sendError: (error: GenericError) => void): (() => void) | void;
    chatRoom?(product: Uint8Array, roomId: string): Promise<Uint8Array>;
    setChatRoomMetadata?(product: Uint8Array, request: Uint8Array): Promise<Uint8Array>;
    setChatRoomPreview?(product: Uint8Array, request: Uint8Array): Promise<Uint8Array>;
    deleteChatRoom?(product: Uint8Array, request: Uint8Array): Promise<Uint8Array>;
    updateChatFeed?(product: Uint8Array, request: Uint8Array, persist: boolean): Promise<Uint8Array>;
    pickContact?(product: Uint8Array): Promise<Uint8Array>;
    contactUsernames?(product: Uint8Array): Promise<Uint8Array>;
    readCoreStorage(key: Uint8Array): Promise<Uint8Array | null | undefined>;
    writeCoreStorage(key: Uint8Array, value: Uint8Array): Promise<void>;
    clearCoreStorage(key: Uint8Array): Promise<void>;
    transactionExtensionVersions(): Promise<Uint8Array>;
    featureSupported(request: Uint8Array): Promise<Uint8Array>;
    scheduleGameReminder?(product: Uint8Array, startsAt: bigint): Promise<Uint8Array>;
    cancelGameReminder?(product: Uint8Array): Promise<void>;
    subscribeLocale(sendItem: (item?: Uint8Array) => void, sendError: (error: GenericError) => void): (() => void) | void;
    localizeTimestamps(request: Uint8Array): Promise<Uint8Array>;
    navigateTo(url: string): Promise<void>;
    pushNotification(notification: Uint8Array): Promise<Uint8Array>;
    cancelNotification(id: number): Promise<void>;
    devicePermissionStatus?(request: Uint8Array): Promise<Uint8Array>;
    devicePermission(product: Uint8Array, request: Uint8Array): Promise<Uint8Array>;
    remotePermission(product: Uint8Array, request: Uint8Array): Promise<Uint8Array>;
    subscribePocketCards?(product: Uint8Array, sendItem: (item?: Uint8Array) => void, sendError: (error: GenericError) => void): (() => void) | void;
    removePocketCard?(product: Uint8Array, request: Uint8Array): Promise<void>;
    lookupPreimage(key: Uint8Array, sendItem: (item?: Uint8Array) => void, sendError: (error: GenericError) => void): (() => void) | void;
    read(key: string): Promise<Uint8Array | null | undefined>;
    write(key: string, value: Uint8Array): Promise<void>;
    clear(key: string): Promise<void>;
    clearProduct(productId: ProductId): Promise<void>;
    subscribeStorage(key: string, sendItem: (item?: Uint8Array) => void, sendError: (error: GenericError) => void): (() => void) | void;
    scanCode?(product: Uint8Array, request: Uint8Array): Promise<Uint8Array>;
    subscribeTheme(sendItem: (item?: Uint8Array) => void, sendError: (error: GenericError) => void): (() => void) | void;
    confirmPermission(review: Uint8Array): Promise<Uint8Array>;
    confirmUserAction(review: Uint8Array): Promise<boolean>;
}
/** Adapt typed host callbacks into the raw SCALE callback surface the
 *  WASM core invokes. */
export declare function createWasmRawCallbacks(callbacks: RequiredHostCallbacks): RawCallbacks;
