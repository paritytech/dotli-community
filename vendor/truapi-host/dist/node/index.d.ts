import { type CreateWebWorkerPairingHostRuntimeOptions, type WebWorkerHostCallbacks, type WorkerPairingHostRuntime } from "../web/create-worker-host-runtime.js";
export type { CreateWebWorkerPairingHostRuntimeOptions, WebWorkerHostCallbacks, WebWorkerHostConfig, WorkerPairingHostRuntime, } from "../web/create-worker-host-runtime.js";
export { createHeadlessHostCallbacks, type HeadlessHostOptions, } from "./default-callbacks.js";
/**
 * Start a pairing host whose core runs in a worker thread. Resolves once the
 * core is loaded; `dispose()` stops the thread.
 */
export declare function createNodePairingHostRuntime(callbacks: WebWorkerHostCallbacks, options: CreateWebWorkerPairingHostRuntimeOptions): Promise<WorkerPairingHostRuntime>;
