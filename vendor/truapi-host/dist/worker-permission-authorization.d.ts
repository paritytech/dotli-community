import type { ProductId } from "@parity/truapi";
import type { PermissionAuthorizationStatus } from "./runtime.js";
import type { WorkerToMain } from "./worker-protocol.js";
export interface PermissionAuthorizationRuntime {
    permissionAuthorizationStatus(productId: ProductId, request: Uint8Array): Promise<PermissionAuthorizationStatus>;
    permissionAuthorizationStatuses(productId: ProductId, requests: Uint8Array[]): Promise<PermissionAuthorizationStatus[]>;
    setPermissionAuthorizationStatus(productId: ProductId, request: Uint8Array, status: PermissionAuthorizationStatus): Promise<void>;
    refreshPermissionAuthorization(productId: ProductId, request: Uint8Array): Promise<void>;
}
type PostToMain = (msg: WorkerToMain) => void;
export declare function handleGetPermissionAuthorizationStatus(runtime: PermissionAuthorizationRuntime | null, postToMain: PostToMain, productId: ProductId, requestId: number, request: Uint8Array): Promise<void>;
export declare function handleGetPermissionAuthorizationStatuses(runtime: PermissionAuthorizationRuntime | null, postToMain: PostToMain, productId: ProductId, requestId: number, requests: Uint8Array[]): Promise<void>;
export declare function handleSetPermissionAuthorizationStatus(runtime: PermissionAuthorizationRuntime | null, postToMain: PostToMain, productId: ProductId, requestId: number, request: Uint8Array, status: PermissionAuthorizationStatus): Promise<void>;
export declare function handleRefreshPermissionAuthorization(runtime: PermissionAuthorizationRuntime | null, postToMain: PostToMain, productId: ProductId, requestId: number, request: Uint8Array): Promise<void>;
export {};
