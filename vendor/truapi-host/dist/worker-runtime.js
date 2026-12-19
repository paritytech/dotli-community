/// <reference lib="webworker" />
// Worker entrypoint. Loads the web-targeted truapi WASM bundle and
// bridges every host callback over postMessage. The main thread keeps the
// state that needs DOM access (localStorage, prompts) while the core dispatcher
// runs here off the page main thread.
//
// Importing this module starts the worker: it loads the WASM glue and posts
// `loaded` once. Test files share one module registry under `bun test`, so only
// `worker-signing-host.test.ts` imports it; anything testable on its own lives
// in a side-effect-free module such as `worker-debugger-link.ts`.
import { coreWireSchemaHash, createDebuggerLink, } from "./worker-debugger-link.js";
import { createWorkerRawCallbacks, } from "./generated/worker-callbacks.js";
import { handleGetPermissionAuthorizationStatus, handleGetPermissionAuthorizationStatuses, handleSetPermissionAuthorizationStatus, } from "./worker-permission-authorization.js";
import { errorMessage } from "./error.js";
import { resolveLocalIdentity } from "./worker-local-identity.js";
import { validateAllowanceProductIds, validateWalletAllowanceSnapshot, } from "./wallet-allowances.js";
import { CHAT_ACTION_ENTRY_POINT, RENDERER_ACTION_ENTRY_POINT, handlePublishAction, } from "./worker-actions.js";
import { handleRenderStart, stopRender, stopExecutionRenders, } from "./worker-renderer.js";
import { dispatchChainResponse, dispatchSubscriptionError, dispatchSubscriptionItem, } from "./worker-dispatch.js";
import { dispatchFrame, disposeAwaitingFrames, } from "./worker-core-registry.js";
// A literal specifier so bundlers resolve the glue statically and emit it
// alongside `truapi_server_bg.wasm`. It is typed by the ambient declaration in
// `src/wasm/web/`, and resolves against `dist/worker-runtime.js` at runtime,
// where `make wasm` puts the artifact.
const wasmModulePromise = import("./wasm/web/truapi_server.js");
const ctx = self;
function postToMain(msg) {
    ctx.postMessage(msg);
}
let nextRequestId = 0;
const pendingCallbacks = new Map();
let nextSubId = 0;
const subscriptionListeners = new Map();
let nextConnId = 0;
const chainConnectAcks = new Map();
const chainResponseListeners = new Map();
function callbackRequest(name, args, coreId) {
    return new Promise((resolve, reject) => {
        const requestId = ++nextRequestId;
        pendingCallbacks.set(requestId, (r) => {
            if (r.ok)
                resolve(r.value);
            else
                reject(new Error(r.error));
        });
        postToMain({
            kind: "callbackRequest",
            requestId,
            name,
            args,
            ...(coreId === undefined ? {} : { coreId }),
        });
    });
}
function startSubscription(name, payload, sendItem, sendError, coreId) {
    const subId = ++nextSubId;
    subscriptionListeners.set(subId, {
        sendItem: sendItem,
        sendError: (error) => sendError({ reason: error }),
    });
    postToMain({
        kind: "subscriptionStart",
        subId,
        name,
        payload,
        ...(coreId === undefined ? {} : { coreId }),
    });
    return () => {
        subscriptionListeners.delete(subId);
        postToMain({ kind: "subscriptionStop", subId });
    };
}
/**
 * Worker-side half of the host chain-connect bridge.
 *
 * The Rust core runs in this worker but owns no socket. When it needs chain
 * access (Asset Hub reads for dotNS / statement-store SSO) it
 * calls this; the actual transport lives on the host main thread and is reached
 * over postMessage. The data crossing here is JSON-RPC strings, not SCALE: only
 * the product<->core wire is SCALE.
 *
 *   per-tab / sandboxed          core-owned (this Web Worker)       host-owned (main thread)
 *   +-------------------+  SCALE  +--------------------------+      +--------------------------------+
 *   | Product (iframe)  |<------->| truapi WASM core         |      | host.connect() (ChainProvider) |
 *   | speaks TrUAPI     |  frames | chainHead v1, SSO,       |      | host-owned JSON-RPC transport  |
 *   | never sees chains |         | dotNS identity (AH)      |      | remote RPC, native client, ... |
 *   +-------------------+         +--------------------------+      +--------------------------------+
 *                                      |   ^  JSON-RPC strings (not SCALE)        ^   |
 *                       chainConnect() |   | onResponse(json)           connect   |   | responses()
 *                         (this fn)    v   |                                      |   v
 *                 worker-runtime.ts  <======== postMessage ========>  create-worker-host-runtime.ts
 *                 chainConnectStart / chainSend / chainClose   -->   handleChainConnect* -> host.connect()
 *                 chainConnectAck   / chainResponse            <--   (pumped from connection.responses())
 *
 * Allocates a `connId`, posts `chainConnectStart`, and resolves a
 * `{ send, close }` handle once the main thread acks. `send` posts `chainSend`,
 * `close` posts `chainClose`, and every `chainResponse` for this `connId` is
 * delivered to `onResponse`.
 */
function chainConnect(genesisHash, onResponse) {
    const connId = ++nextConnId;
    return new Promise((resolve, reject) => {
        chainConnectAcks.set(connId, (ack) => {
            if (!ack.ok) {
                chainResponseListeners.delete(connId);
                reject(new Error(ack.error));
                return;
            }
            resolve({
                send(request) {
                    postToMain({ kind: "chainSend", connId, request });
                },
                close() {
                    chainResponseListeners.delete(connId);
                    postToMain({ kind: "chainClose", connId });
                },
            });
        });
        chainResponseListeners.set(connId, onResponse);
        postToMain({ kind: "chainConnectStart", connId, genesisHash });
    });
}
function buildPlatformCallbacks(capabilities, coreId) {
    return createWorkerRawCallbacks({
        callbackRequest: (name, args) => callbackRequest(name, args, coreId),
        startSubscription: (name, payload, sendItem, sendError) => startSubscription(name, payload, sendItem, sendError, coreId),
        chainConnect,
    }, capabilities);
}
/** Build the shared host callbacks, including its Rust-managed worker engine. */
function buildRawCallbacks(capabilities) {
    return {
        ...buildPlatformCallbacks(capabilities),
        workerCrashing(productId, crashes) {
            postToMain({ kind: "workerCrashing", productId, crashes });
        },
        startWorker(attempt) {
            const attemptId = attempt.id;
            const entry = { attempt };
            workerAttempts.set(attemptId, entry);
            postToMain({
                kind: "startWorker",
                productId: attempt.productId,
                attemptId,
            });
            return {
                stop() {
                    if (!workerAttempts.delete(attemptId))
                        return;
                    stopExecutionRenders(renders, attemptId);
                    entry.execution?.free();
                    postToMain({ kind: "stopWorker", attemptId });
                    if (entry.coreId !== undefined)
                        void disposeCore(entry.coreId);
                    // Opening the execution or reporting a failure may have called stop synchronously.
                    queueMicrotask(() => attempt.free());
                },
            };
        },
    };
}
let debuggerLink = null;
function buildCoreCallbacks(coreId) {
    const callbacks = {
        emitFrame(frame) {
            postToMain({ kind: "frame", coreId, bytes: frame });
        },
        dispose() {
            // Main thread owns lifecycle and disposes explicitly.
        },
    };
    if (!debuggerLink)
        return callbacks;
    // Adding `debugEmit` is what makes the Rust host install its debug sink. The
    // link is created once, from `init`, and never replaced, so a core either has
    // a tap for its whole life or never has one - there is no window in which this
    // decision and the link disagree.
    return {
        ...callbacks,
        debugEmit(channelId, dir, frame) {
            debuggerLink?.emit(channelId, dir, frame);
        },
    };
}
let host = null;
/** Set while `init` builds the runtime. */
let initializing = false;
const cores = new Map();
const workerAttempts = new Map();
const workerClaims = new Map();
const workerObservations = new Map();
// Outstanding receiveFrame calls per core. wasm-bindgen holds a borrow of the
// core for the whole duration of an async method, so `free()` throws while one
// is in flight. `disposeCore` aborts these then awaits them before freeing.
const inFlightFrames = new Map();
/** Live render subscriptions, keyed by main-thread render id. */
const renders = new Map();
let wasm = null;
let identityAbort = null;
const identityOperations = new Set();
let allowanceNetworkSuffix = null;
let allowanceGeneration = 0;
const allowanceOperations = new Set();
function handleWalletAllowanceSnapshot(requestId, input) {
    const rt = host?.role === "signing" ? host.runtime : null;
    const generation = allowanceGeneration;
    const operation = (async () => {
        try {
            if (!rt || allowanceNetworkSuffix === null) {
                throw new Error("wallet allowance inspection requires a signing runtime");
            }
            const productIds = validateAllowanceProductIds(input);
            const context = rt.localIdentityContext();
            const snapshot = await rt.getWalletAllowanceSnapshot(context.activationId, productIds);
            if (host?.runtime !== rt ||
                generation !== allowanceGeneration ||
                rt.localIdentityContext().activationId !== context.activationId) {
                throw new Error("local identity activation changed during allowance inspection");
            }
            validateWalletAllowanceSnapshot(snapshot, context.identityAccountId, allowanceNetworkSuffix, productIds);
            postToMain({
                kind: "walletAllowanceSnapshotResponse",
                requestId,
                ok: true,
                snapshot,
            });
        }
        catch (error) {
            postToMain({
                kind: "walletAllowanceSnapshotResponse",
                requestId,
                ok: false,
                error: errorMessage(error),
            });
        }
    })();
    allowanceOperations.add(operation);
    void operation.finally(() => allowanceOperations.delete(operation));
}
function handleLocalIdentity(requestId, registration) {
    const rt = host?.role === "signing" ? host.runtime : null;
    if (!rt || identityAbort) {
        postToMain({
            kind: "localIdentityResponse",
            requestId,
            ok: false,
            error: identityAbort
                ? "local identity operation already in progress"
                : "signing runtime is not active",
        });
        return;
    }
    const controller = new AbortController();
    identityAbort = controller;
    const operation = (async () => {
        try {
            const identity = await resolveLocalIdentity(rt, controller.signal, registration, (progress) => {
                if (controller.signal.aborted || identityAbort !== controller)
                    return;
                postToMain({ kind: "localIdentityProgress", requestId, progress });
            });
            controller.signal.throwIfAborted();
            postToMain({
                kind: "localIdentityResponse",
                requestId,
                ok: true,
                identity,
            });
        }
        catch (error) {
            postToMain({
                kind: "localIdentityResponse",
                requestId,
                ok: false,
                error: errorMessage(error),
            });
        }
        finally {
            if (identityAbort === controller)
                identityAbort = null;
        }
    })();
    identityOperations.add(operation);
    void operation.finally(() => identityOperations.delete(operation));
}
(async () => {
    try {
        wasm = await wasmModulePromise;
        await wasm.default();
        postToMain({ kind: "loaded" });
    }
    catch (err) {
        postToMain({ kind: "fatalError", error: errorMessage(err) });
    }
})();
ctx.addEventListener("message", (ev) => {
    const msg = ev.data;
    switch (msg.kind) {
        case "init":
            void handleInit(msg);
            break;
        case "createCore":
            if (!host) {
                postToMain({
                    kind: "coreError",
                    coreId: msg.coreId,
                    error: "createCore received before runtime is ready",
                });
                break;
            }
            try {
                const core = host.runtime.productRuntime(msg.product, buildCoreCallbacks(msg.coreId), msg.capabilities === undefined
                    ? undefined
                    : buildPlatformCallbacks(msg.capabilities, msg.coreId));
                cores.set(msg.coreId, core);
                postToMain({ kind: "coreReady", coreId: msg.coreId });
            }
            catch (err) {
                postToMain({
                    kind: "coreError",
                    coreId: msg.coreId,
                    error: errorMessage(err),
                });
            }
            break;
        case "setLogLevel":
            wasm?.setLogLevel?.(msg.level);
            break;
        case "frame":
            void handleFrame(msg.coreId, msg.bytes);
            break;
        case "disconnectSession":
            void handleDisconnectSession(msg.requestId);
            break;
        case "cancelPairing":
            // A signing host has no pairing to cancel.
            if (host?.role === "pairing")
                host.runtime.cancelPairing();
            break;
        case "getSessionChatIdentityKey":
            handleGetSessionChatIdentityKey(msg.requestId);
            break;
        case "getDeviceStatementKey":
            handleGetDeviceStatementKey(msg.requestId);
            break;
        case "getDeviceEncryptionKey":
            void handleGetDeviceEncryptionKey(msg.requestId);
            break;
        case "parseProductId":
            try {
                if (!host)
                    throw new Error("runtime is not ready");
                postToMain({
                    kind: "parseProductIdResponse",
                    requestId: msg.requestId,
                    ok: true,
                    value: host.runtime.parseProductId(msg.value),
                });
            }
            catch (error) {
                postToMain({
                    kind: "parseProductIdResponse",
                    requestId: msg.requestId,
                    ok: false,
                    error: errorMessage(error),
                });
            }
            break;
        case "getProductSubtreePublicKey":
            void handleGetProductSubtreePublicKey(msg.requestId, msg.productId, msg.timeoutMs);
            break;
        case "notifySessionStoreChanged":
            // Only a pairing host restores its session from the store.
            if (host?.role === "pairing")
                host.runtime.notifySessionStoreChanged();
            break;
        case "claimWorker": {
            const claim = host?.runtime.claimWorker(msg.productId);
            if (claim)
                workerClaims.set(msg.claimId, claim);
            postToMain({
                kind: "workerClaimed",
                claimId: msg.claimId,
                accepted: !!claim,
            });
            break;
        }
        case "openWorkerExecution": {
            try {
                const entry = workerAttempts.get(msg.attemptId);
                if (!entry || (!host && !initializing))
                    throw new Error("worker attempt is closed");
                const core = entry.attempt.openExecution(buildCoreCallbacks(msg.coreId));
                entry.coreId = msg.coreId;
                cores.set(msg.coreId, core);
                postToMain({ kind: "coreReady", coreId: msg.coreId });
            }
            catch (error) {
                postToMain({
                    kind: "coreError",
                    coreId: msg.coreId,
                    error: errorMessage(error),
                });
            }
            break;
        }
        case "moduleStarted":
            workerAttempts.get(msg.attemptId)?.attempt.moduleStarted();
            break;
        case "workerFailed":
            workerAttempts.get(msg.attemptId)?.attempt.failed(msg.reason);
            break;
        case "reloadWorker":
            withWorkerProduct(() => host?.runtime.reloadWorker(msg.productId));
            break;
        case "waitForExecution":
        case "observeWorker": {
            const { observationId } = msg;
            const listen = workerListener(observationId);
            const observation = msg.kind === "waitForExecution"
                ? workerClaims.get(msg.claimId)?.waitForExecution(listen)
                : withWorkerProduct(() => host?.runtime.observeWorker(msg.productId, listen));
            if (observation)
                workerObservations.set(observationId, observation);
            else
                listen("finished");
            break;
        }
        case "unobserveWorker":
            workerObservations.get(msg.observationId)?.free();
            workerObservations.delete(msg.observationId);
            break;
        case "releaseWorker":
            workerClaims.get(msg.claimId)?.free();
            workerClaims.delete(msg.claimId);
            break;
        case "activateStoredSession":
            void handleSessionActivation(msg.requestId, "activateStoredSession", (booted) => pairingRuntime(booted, "activateStoredSession").activateStoredSession());
            break;
        case "activateExternalSession": {
            const { blob } = msg;
            void handleSessionActivation(msg.requestId, "activateExternalSession", (booted) => pairingRuntime(booted, "activateExternalSession").activateExternalSession(blob));
            break;
        }
        case "activateLocalSession": {
            const { secret, liteUsername } = msg;
            void handleSessionActivation(msg.requestId, "activateLocalSession", (booted) => {
                const signing = signingRuntime(booted, "activateLocalSession");
                if (liteUsername !== undefined) {
                    return signing.activateLocalSessionWithIdentity(secret, liteUsername);
                }
                return signing.activateLocalSession(secret);
            });
            break;
        }
        case "setGrantAllowancesUnchecked": {
            const { granted } = msg;
            void handleSessionActivation(msg.requestId, "setGrantAllowancesUnchecked", (booted) => {
                const signing = signingRuntime(booted, "setGrantAllowancesUnchecked");
                if (typeof signing.setGrantAllowancesUnchecked !== "function") {
                    return Promise.reject(new Error("setGrantAllowancesUnchecked needs a signing host built with " +
                        "`test-host`; this core does not carry it"));
                }
                signing.setGrantAllowancesUnchecked(granted);
                return Promise.resolve();
            }, false);
            break;
        }
        case "setSubmitPreimagesLocally": {
            const { local } = msg;
            void handleSessionActivation(msg.requestId, "setSubmitPreimagesLocally", ({ runtime }) => {
                if (typeof runtime.setSubmitPreimagesLocally !== "function") {
                    return Promise.reject(new Error("setSubmitPreimagesLocally needs a core built with " +
                        "`test-host`; this core does not carry it"));
                }
                runtime.setSubmitPreimagesLocally(local);
                return Promise.resolve();
            }, false);
            break;
        }
        case "setWithheldResources": {
            const { tags } = msg;
            void handleSessionActivation(msg.requestId, "setWithheldResources", (booted) => {
                const signing = signingRuntime(booted, "setWithheldResources");
                if (typeof signing.setWithheldResources !== "function") {
                    return Promise.reject(new Error("setWithheldResources needs a signing host built with " +
                        "`test-host`; this core does not carry it"));
                }
                signing.setWithheldResources(tags);
                return Promise.resolve();
            }, false);
            break;
        }
        case "resetSessionState":
            void handleSessionActivation(msg.requestId, "resetSessionState", (booted) => pairingRuntime(booted, "resetSessionState").resetSessionState());
            break;
        case "activateLocalSessionWithIdentity": {
            const { secret, liteUsername } = msg;
            void handleSessionActivation(msg.requestId, "activateLocalSessionWithIdentity", (booted) => signingRuntime(booted, "activateLocalSessionWithIdentity").activateLocalSessionWithIdentity(secret, liteUsername));
            break;
        }
        case "refreshLocalIdentity":
            handleLocalIdentity(msg.requestId);
            break;
        case "registerLocalLiteUsername":
            handleLocalIdentity(msg.requestId, msg);
            break;
        case "getWalletAllowanceSnapshot":
            handleWalletAllowanceSnapshot(msg.requestId, msg.productIds);
            break;
        case "clearProductState": {
            const { productId } = msg;
            void handleSessionActivation(msg.requestId, "clearProductState", (booted) => booted.runtime.clearProductState(productId), false);
            break;
        }
        case "getPermissionAuthorizationStatus":
            void handleGetPermissionAuthorizationStatus(host?.runtime ?? null, postToMain, msg.productId, msg.requestId, msg.request);
            break;
        case "getPermissionAuthorizationStatuses":
            void handleGetPermissionAuthorizationStatuses(host?.runtime ?? null, postToMain, msg.productId, msg.requestId, msg.requests);
            break;
        case "setPermissionAuthorizationStatus":
            void handleSetPermissionAuthorizationStatus(host?.runtime ?? null, postToMain, msg.productId, msg.requestId, msg.request, msg.status);
            break;
        case "callbackResponse": {
            const cb = pendingCallbacks.get(msg.requestId);
            if (cb) {
                pendingCallbacks.delete(msg.requestId);
                cb(msg.ok
                    ? { ok: true, value: msg.value }
                    : { ok: false, error: msg.error });
            }
            break;
        }
        case "subscriptionItem": {
            dispatchSubscriptionItem(msg.subId, msg.value, subscriptionListeners, postToMain);
            break;
        }
        case "subscriptionError": {
            dispatchSubscriptionError(msg.subId, msg.error, subscriptionListeners, postToMain);
            break;
        }
        case "chainConnectAck": {
            const cb = chainConnectAcks.get(msg.connId);
            if (cb) {
                chainConnectAcks.delete(msg.connId);
                cb(msg.ok ? { ok: true } : { ok: false, error: msg.error });
            }
            break;
        }
        case "chainResponse": {
            dispatchChainResponse(msg.connId, msg.json, chainResponseListeners, postToMain);
            break;
        }
        case "publishChatAction":
            handlePublishAction(CHAT_ACTION_ENTRY_POINT, workerAttempts.get(msg.executionId)?.execution, postToMain, msg.requestId, msg.action);
            break;
        case "publishRendererAction":
            handlePublishAction(RENDERER_ACTION_ENTRY_POINT, workerAttempts.get(msg.executionId)?.execution, postToMain, msg.requestId, msg.action);
            break;
        case "renderStart":
            handleRenderStart(workerAttempts.get(msg.executionId)?.execution, postToMain, renders, msg.executionId, msg.renderId, msg.request);
            break;
        case "renderStop":
            stopRender(renders, msg.renderId);
            break;
        case "disposeCore":
            void disposeCore(msg.coreId);
            break;
        case "dispose": {
            // Null the runtime synchronously so a message arriving mid-disposal takes
            // its `if (!host)` path instead of calling into a runtime being torn
            // down; free the captured handle after the cores finish disposing.
            const disposing = host;
            host = null;
            allowanceGeneration++;
            identityAbort?.abort(new Error("runtime disposed"));
            for (const claim of workerClaims.values())
                claim.free();
            workerClaims.clear();
            for (const observation of workerObservations.values())
                observation.free();
            workerObservations.clear();
            void (async () => {
                try {
                    if (disposing?.role === "signing")
                        await disposing.runtime.disconnectSession();
                    await Promise.allSettled(identityOperations);
                    await Promise.allSettled(allowanceOperations);
                    await Promise.all([...cores.keys()].map((coreId) => disposeCore(coreId)));
                    disposing?.runtime.free();
                }
                catch (err) {
                    postToMain({ kind: "disposeError", error: errorMessage(err) });
                }
            })();
            break;
        }
        default: {
            const { kind } = msg;
            console.warn(`[truapi worker-runtime] unknown message kind: ${String(kind)}`);
        }
    }
});
function withWorkerProduct(operation) {
    try {
        return operation();
    }
    catch (error) {
        // The core rejects malformed product IDs with a string. Wasm traps must still surface.
        if (typeof error !== "string")
            throw error;
        console.warn("[truapi worker]", error);
    }
}
function workerListener(observationId) {
    return (...[state, execution]) => {
        if (state === "finished") {
            postToMain({ kind: "workerObservationFinished", observationId });
            return;
        }
        if (state !== "running") {
            postToMain({
                kind: "workerState",
                observationId,
                state: { state },
            });
            return;
        }
        const executionId = execution.id;
        const entry = workerAttempts.get(executionId);
        if (entry && !entry.execution)
            entry.execution = execution;
        else
            execution.free();
        postToMain({
            kind: "workerState",
            observationId,
            state: { state, executionId },
        });
    };
}
async function disposeCore(coreId) {
    const core = cores.get(coreId);
    if (!core)
        return;
    cores.delete(coreId);
    try {
        await disposeAwaitingFrames(core, coreId, inFlightFrames);
    }
    catch (err) {
        postToMain({ kind: "disposeError", error: errorMessage(err) });
    }
}
function pairingRuntime(booted, label) {
    if (booted.role === "signing") {
        throw new Error(`${label} needs a pairing host; this runtime is a signing host`);
    }
    return booted.runtime;
}
function signingRuntime(booted, label) {
    if (booted.role === "pairing") {
        throw new Error(`${label} needs a signing host; this runtime is a pairing host ` +
            '(pass role: "signing" to init)');
    }
    return booted.runtime;
}
/**
 * Builds the runtime `init` asks for. Creating it reads the core's stored
 * stack record through the host, so it is asynchronous, and a second `init`
 * while it runs is refused like one after it.
 */
async function handleInit(msg) {
    const glue = wasm;
    if (!glue) {
        postToMain({
            kind: "fatalError",
            error: "init received before WASM loaded",
        });
        return;
    }
    if (host || initializing) {
        postToMain({
            kind: "fatalError",
            error: "init: runtime already initialized",
        });
        return;
    }
    initializing = true;
    glue.setLogLevel?.(msg.logLevel);
    if (msg.debuggerUrl && !debuggerLink) {
        // The hash comes from the core that will encode the frames, not from this
        // package's client constant: they are separate artifacts and the WASM
        // bundle is built by hand.
        debuggerLink = createDebuggerLink(msg.debuggerUrl, {
            schema: coreWireSchemaHash(glue),
        });
    }
    try {
        if (msg.role === "signing") {
            const SigningRuntime = glue.WasmSigningHostRuntime;
            if (!SigningRuntime) {
                postToMain({
                    kind: "fatalError",
                    error: "init: this WASM bundle was built without `wasm-signing-host`.",
                });
                return;
            }
            const runtime = await SigningRuntime.create(buildRawCallbacks(msg.capabilities), msg.hostConfig);
            allowanceNetworkSuffix = runtime.networkSuffix();
            host = { role: "signing", runtime };
        }
        else {
            host = {
                role: "pairing",
                runtime: await glue.WasmPairingHostRuntime.create(buildRawCallbacks(msg.capabilities), msg.hostConfig),
            };
        }
        postToMain({
            kind: "ready",
            schema: coreWireSchemaHash(glue),
            ...(allowanceNetworkSuffix === null
                ? {}
                : { networkSuffix: allowanceNetworkSuffix }),
        });
    }
    catch (err) {
        postToMain({ kind: "fatalError", error: `init: ${errorMessage(err)}` });
    }
    finally {
        initializing = false;
    }
}
async function handleSessionActivation(requestId, label, activate, changesIdentity = true) {
    if (!host) {
        postToMain({
            kind: "sessionActivationResponse",
            requestId,
            ok: false,
            error: `${label} received before runtime is ready`,
        });
        return;
    }
    if (changesIdentity) {
        allowanceGeneration++;
        identityAbort?.abort(new Error("local identity activation changed"));
    }
    try {
        await activate(host);
        postToMain({ kind: "sessionActivationResponse", requestId, ok: true });
    }
    catch (err) {
        postToMain({
            kind: "sessionActivationResponse",
            requestId,
            ok: false,
            error: errorMessage(err),
        });
    }
}
async function handleDisconnectSession(requestId) {
    if (!host) {
        postToMain({
            kind: "disconnectSessionResponse",
            requestId,
            ok: false,
            error: "disconnectSession received before runtime is ready",
        });
        return;
    }
    allowanceGeneration++;
    identityAbort?.abort(new Error("local identity disconnected"));
    try {
        await host.runtime.disconnectSession();
        postToMain({ kind: "disconnectSessionResponse", requestId, ok: true });
    }
    catch (err) {
        postToMain({
            kind: "disconnectSessionResponse",
            requestId,
            ok: false,
            error: errorMessage(err),
        });
    }
}
function handleGetSessionChatIdentityKey(requestId) {
    if (!host) {
        postToMain({
            kind: "sessionChatIdentityKeyResponse",
            requestId,
            ok: false,
            error: "getSessionChatIdentityKey received before runtime is ready",
        });
        return;
    }
    try {
        postToMain({
            kind: "sessionChatIdentityKeyResponse",
            requestId,
            ok: true,
            key: host.runtime.sessionChatIdentityKey(),
        });
    }
    catch (err) {
        postToMain({
            kind: "sessionChatIdentityKeyResponse",
            requestId,
            ok: false,
            error: errorMessage(err),
        });
    }
}
function handleGetDeviceStatementKey(requestId) {
    if (!host) {
        postToMain({
            kind: "deviceStatementKeyResponse",
            requestId,
            ok: false,
            error: "getDeviceStatementKey received before runtime is ready",
        });
        return;
    }
    try {
        postToMain({
            kind: "deviceStatementKeyResponse",
            requestId,
            ok: true,
            key: pairingRuntime(host, "getDeviceStatementKey").deviceStatementKey(),
        });
    }
    catch (err) {
        postToMain({
            kind: "deviceStatementKeyResponse",
            requestId,
            ok: false,
            error: errorMessage(err),
        });
    }
}
async function handleGetProductSubtreePublicKey(requestId, productId, timeoutMs) {
    if (!host) {
        postToMain({
            kind: "productSubtreePublicKeyResponse",
            requestId,
            ok: false,
            error: "getProductSubtreePublicKey received before runtime is ready",
        });
        return;
    }
    try {
        postToMain({
            kind: "productSubtreePublicKeyResponse",
            requestId,
            ok: true,
            key: await host.runtime.productSubtreePublicKey(productId, timeoutMs),
        });
    }
    catch (err) {
        postToMain({
            kind: "productSubtreePublicKeyResponse",
            requestId,
            ok: false,
            error: errorMessage(err),
        });
    }
}
async function handleGetDeviceEncryptionKey(requestId) {
    if (!host) {
        postToMain({
            kind: "deviceEncryptionKeyResponse",
            requestId,
            ok: false,
            error: "getDeviceEncryptionKey received before runtime is ready",
        });
        return;
    }
    try {
        postToMain({
            kind: "deviceEncryptionKeyResponse",
            requestId,
            ok: true,
            key: await host.runtime.deviceEncryptionKey(),
        });
    }
    catch (err) {
        postToMain({
            kind: "deviceEncryptionKeyResponse",
            requestId,
            ok: false,
            error: errorMessage(err),
        });
    }
}
async function handleFrame(coreId, bytes) {
    const core = cores.get(coreId);
    if (!core) {
        postToMain({
            kind: "frameError",
            coreId,
            error: `frame received for unknown core ${coreId}`,
        });
        return;
    }
    try {
        await dispatchFrame(core, coreId, bytes, inFlightFrames);
    }
    catch (err) {
        postToMain({
            kind: "frameError",
            coreId,
            error: errorMessage(err),
        });
    }
}
