import type { WorkerRendererSubscription, WasmWorkerExecution } from "./wasm-module.js";
import type { WorkerToMain } from "./worker-protocol.js";
type PostToMain = (msg: WorkerToMain) => void;
/**
 * Live render subscriptions keyed by render ID, with the execution
 * that owns each stream.
 */
export type RenderSubscriptions = Map<number, {
    executionId: bigint;
    subscription: WorkerRendererSubscription;
}>;
/**
 * Open one render stream on the core and forward its items to the main thread.
 * The core rejects a request it cannot start by throwing. It delivers each
 * redraw and the terminal callback asynchronously until cancellation.
 */
export declare function handleRenderStart(core: Pick<WasmWorkerExecution, "render"> | undefined, postToMain: PostToMain, renders: RenderSubscriptions, executionId: bigint, renderId: number, request: Uint8Array): void;
/** Cancel and release one render subscription. Idempotent. */
export declare function stopRender(renders: RenderSubscriptions, renderId: number): void;
/** Cancel every render belonging to the retiring execution. */
export declare function stopExecutionRenders(renders: RenderSubscriptions, executionId: bigint): void;
export {};
