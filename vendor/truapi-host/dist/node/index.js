// `@parity/truapi-host/node`: the pairing host for a Node process, such as a
// CLI that pairs with the user's wallet. The Node counterpart of `./web`: the
// same callbacks, options and runtime, with the core in a worker thread
// instead of a Web Worker.
import { createWebWorkerPairingHostRuntime, } from "../web/create-worker-host-runtime.js";
import { ThreadWorker } from "./thread-worker.js";
export { createHeadlessHostCallbacks, } from "./default-callbacks.js";
/**
 * Start a pairing host whose core runs in a worker thread. Resolves once the
 * core is loaded; `dispose()` stops the thread.
 */
export function createNodePairingHostRuntime(callbacks, options) {
    const thread = new ThreadWorker(new URL("./worker.js", import.meta.url));
    // A browser worker left behind costs nothing, but a thread keeps the process
    // alive, so stop it whenever setup fails.
    const stopThread = (error) => {
        thread.terminate();
        return Promise.reject(error);
    };
    try {
        return createWebWorkerPairingHostRuntime(thread, callbacks, options).catch(stopThread);
    }
    catch (error) {
        return stopThread(error);
    }
}
