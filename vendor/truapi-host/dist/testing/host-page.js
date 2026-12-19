// Browser half of the test host: the page a Playwright fixture drives.
//
// It embeds the product in an iframe, runs a real truapi core against
// `createMockHost`'s callbacks, and publishes the mock's control surface on
// `window.__TRUAPI_TEST_HOST__` so the fixture can reach it through
// `page.evaluate`.
//
//   Playwright (node)                    this page (browser)
//   +------------------+                 +----------------------------------+
//   | fixture          |  page.evaluate  | window.__TRUAPI_TEST_HOST__      |
//   | testHost.*       |---------------->| createMockHost() control surface |
//   +------------------+                 +----------------------------------+
//                                             ^ callbacks
//                                        +----------------------------------+
//                                        | truapi WASM core                 |
//                                        +----------------------------------+
//                                             ^ SCALE frames over MessagePort
//                                        +----------------------------------+
//                                        | product iframe (#product-frame)  |
//                                        +----------------------------------+
//
// The core runs on the page's main thread rather than in a Worker: a test host
// has no UI to keep responsive, and one less moving part is one less thing to
// debug when a suite fails.
import { DerivationIndex } from "@parity/truapi";
import { createLoginRequests, } from "./login-requests.js";
import { createIframeHost } from "../web/create-iframe-host.js";
import { createWebWorkerSigningHostRuntime } from "../web/create-worker-host-runtime.js";
import { createMockHost, mockRuntimeConfig, } from "../web/create-mock-host.js";
import { stackGenesisHashes } from "./networks.js";
import { checkDerivationIndex, resolveAccount, } from "./dev-accounts.js";
/**
 * Id the test host gives the product iframe.
 *
 * The Playwright fixture's `productFrame()` resolves against this, so the two
 * must agree; it is exported rather than duplicated as a string literal.
 */
export const PRODUCT_FRAME_ID = "product-frame";
/**
 * Publish `control` under both global names, and return the undo.
 *
 * One object under two names, never a copy: a suite reaching the page through
 * either name drives the same mock, and two objects would let them drift.
 */
export function publishTestHostGlobals(control) {
    window.__TRUAPI_TEST_HOST__ = control;
    window.__TEST_HOST__ = control;
    return () => {
        delete window.__TRUAPI_TEST_HOST__;
        delete window.__TEST_HOST__;
    };
}
/**
 * Boot the test host into `container` and publish its control surface.
 *
 * Resolves once the core is running and the product iframe is created. The
 * product may still be loading, so a caller waits for the product itself
 * before relying on the wire.
 */
export async function startTestHost(options) {
    const { productId: requestedProduct, ...hostConfig } = mockRuntimeConfig(options.runtimeConfig ?? {});
    const host = createMockHost({
        servedChains: stackGenesisHashes(hostConfig.testStack),
        ...options.mock,
    });
    // A signing host, not a pairing host: a test host owns its keys. Note the
    // behavioural consequence -- a signing host answers `request_login` with
    // AlreadyConnected instead of starting a pairing flow, so a suite asserting
    // on pairing UI is asserting on a host role this is not.
    let worker;
    // Exactly one of these is set; which one is the topology.
    let workerRuntime;
    let directRuntime;
    let runtime;
    // The derivation and storage-key helpers are pure: they need `default()` and
    // no session. So the worker topology, which keeps the core off this thread,
    // loads the glue here just to call them.
    const wasmUrl = options.wasmUrl ?? "./wasm/testing/truapi_server.js";
    let derivation;
    const deriveHelpers = () => {
        derivation ??= (async () => {
            const glue = (await import(/* @vite-ignore */ wasmUrl));
            await glue.default();
            return glue;
        })();
        return derivation;
    };
    if ((options.topology ?? "worker") === "worker") {
        // Production topology: the core runs in a Web Worker, reached over the
        // same protocol a real web host uses.
        worker = new Worker(options.workerUrl ?? "/test-host-worker.js", {
            type: "module",
        });
        workerRuntime = (await createWebWorkerSigningHostRuntime(worker, host.callbacks, { hostConfig: hostConfig }));
        if (options.logLevel)
            workerRuntime.setLogLevel?.(options.logLevel);
        if ((options.allowances ?? "granted") === "granted") {
            await workerRuntime.setGrantAllowancesUnchecked?.(true);
        }
        if (options.withheldResources?.length) {
            await workerRuntime.setWithheldResources?.(options.withheldResources);
        }
        runtime = workerRuntime;
    }
    else {
        const glue = (await import(/* @vite-ignore */ wasmUrl));
        await glue.default();
        if (options.logLevel)
            glue.setLogLevel?.(options.logLevel);
        const { createWasmRawCallbacks } = await import("../generated/host-callbacks-adapter.js");
        directRuntime = await glue.WasmSigningHostRuntime.create({
            // A raw bridge callback rather than a generated host callback, so it
            // is supplied here the way the worker runtime does. The test host runs
            // one product and starts no workers.
            ...createWasmRawCallbacks(host.callbacks),
            requestWorkerTransition: () => { },
        }, hostConfig);
        // The direct core takes a name through a separate entry point, so the
        // shared `activate` above cannot call it directly. Adapt here rather than
        // branching there, so both topologies activate identically.
        if ((options.allowances ?? "granted") === "granted") {
            directRuntime.setGrantAllowancesUnchecked?.(true);
        }
        if (options.withheldResources?.length) {
            directRuntime.setWithheldResources?.(options.withheldResources);
        }
        const direct = directRuntime;
        runtime = {
            activateLocalSession(secret, liteUsername) {
                if (liteUsername !== undefined) {
                    return direct.activateLocalSessionWithIdentity(secret, liteUsername);
                }
                return direct.activateLocalSession(secret);
            },
            disconnectSession: () => direct.disconnectSession(),
        };
    }
    let roster = (options.accounts ?? ["alice"]).map(resolveAccount);
    let active;
    const activate = async (account) => {
        if (active)
            await runtime.disconnectSession();
        // Named, not anonymous: a session with no username makes
        // `account.get_user_id` answer `Unknown`, where a real host names the
        // signed-in identity. The name is the account's, which is what
        // `@parity/host-api-test-sdk` answers with too.
        await runtime.activateLocalSession(account.entropy, account.name);
        active = account;
    };
    if ((options.loginBehavior ?? "auto") === "auto") {
        const first = roster[0];
        if (!first)
            throw new Error("test host needs at least one account");
        await activate(first);
    }
    const loginRequests = createLoginRequests({
        signedIn: () => active !== undefined,
        accounts: () => roster.map((account) => account.name),
        async signIn(name) {
            const account = roster.find((entry) => entry.name === name);
            if (!account)
                throw new Error(`no account "${name}" on this host`);
            await activate(account);
        },
    });
    // The core and the product each hold one end of a MessageChannel. Frames are
    // raw SCALE bytes in both directions; nothing interprets them here.
    //
    // The two topologies expose the core differently -- a worker hands back a
    // wire provider, the main thread hands back a product core -- so each is
    // normalised to the same "pipe this port" step.
    // Set when the product connects, by whichever topology is running.
    let publishChatAction;
    // A suite names a product as it likes, and the core opens a product only
    // under an id its stack serves: `tx-demo.dot` names `tx-demo.paseo` on the
    // mock stack. The host asks for that id once and uses it for everything it
    // does for the product.
    const servedId = async (name) => directRuntime
        ? directRuntime.parseProductId(name)
        : workerRuntime.parseProductId(name);
    const hostProduct = await servedId(requestedProduct).catch((error) => {
        // The stack serves no such product, so nothing here will be used.
        worker?.terminate();
        host.dispose();
        throw error;
    });
    const seedKey = async (served, key) => (await deriveHelpers()).productStorageKey(served, key);
    // Before the iframe exists, so a product that reads its storage once at
    // startup finds these entries rather than racing a seed.
    const seeded = Object.entries(options.productStorage ?? {});
    const bootStorage = [];
    for (const [key, value] of seeded) {
        bootStorage.push([
            await seedKey(hostProduct, key),
            new TextEncoder().encode(value),
        ]);
    }
    const writeBootStorage = () => {
        for (const [storedKey, value] of bootStorage) {
            host.writeProductStorage(storedKey, value);
        }
    };
    writeBootStorage();
    const iframeHost = createIframeHost({
        iframeUrl: options.productUrl,
        container: options.container,
        // Called again when the product navigates its whole document. The new
        // document gets a core of its own, and the old one's is torn down.
        onPort(port) {
            let retired = false;
            let detach;
            void (async () => {
                if (workerRuntime) {
                    const provider = await workerRuntime.createProvider({
                        productId: hostProduct,
                    });
                    if (retired) {
                        provider.dispose();
                        return;
                    }
                    const unsubscribe = provider.subscribe((frame) => {
                        port.postMessage(frame);
                    });
                    port.onmessage = (event) => {
                        const frame = event.data;
                        if (!(frame instanceof Uint8Array))
                            return;
                        if (loginRequests.handle(frame, (answer) => port.postMessage(answer))) {
                            return;
                        }
                        provider.postMessage(frame);
                    };
                    const publish = provider.publishChatAction
                        ? (action) => provider.publishChatAction(action)
                        : undefined;
                    publishChatAction = publish;
                    detach = () => {
                        unsubscribe();
                        if (publishChatAction === publish)
                            publishChatAction = undefined;
                        provider.dispose();
                    };
                }
                else {
                    const core = directRuntime.productRuntime({ productId: hostProduct }, {
                        emitFrame(frame) {
                            port.postMessage(frame);
                        },
                    });
                    port.onmessage = (event) => {
                        const frame = event.data;
                        if (!(frame instanceof Uint8Array))
                            return;
                        if (loginRequests.handle(frame, (answer) => port.postMessage(answer))) {
                            return;
                        }
                        void core.receiveFrame(frame);
                    };
                    // The direct core takes bytes, so the value is encoded here rather
                    // than inside the provider.
                    const publish = core.publishChatAction
                        ? async (action) => {
                            const { HostChatActionSubscribeItem } = await import("@parity/truapi");
                            core.publishChatAction(HostChatActionSubscribeItem.enc(action));
                        }
                        : undefined;
                    publishChatAction = publish;
                    detach = () => {
                        if (publishChatAction === publish)
                            publishChatAction = undefined;
                        core.dispose();
                    };
                }
                port.start();
            })();
            return () => {
                retired = true;
                detach?.();
            };
        },
    });
    const resetMock = host.reset.bind(host);
    const control = Object.assign(host, {
        // The boot-time product storage is part of the state this host was
        // constructed with, so a reset writes it back after clearing the store.
        reset() {
            resetMock();
            writeBootStorage();
            loginRequests.clear();
        },
        getAccounts: () => roster.map((account) => account.name),
        getActiveAccount: () => active?.name,
        async seedProductStorage(key, value, productId) {
            const served = productId ? await servedId(productId) : hostProduct;
            host.writeProductStorage(await seedKey(served, key), typeof value === "string" ? new TextEncoder().encode(value) : value);
        },
        async getProductAccountAddress(productId, index = 0) {
            const target = productId ? await servedId(productId) : hostProduct;
            const subtree = await (directRuntime
                ? directRuntime.productSubtreePublicKey(target)
                : workerRuntime?.getProductSubtreePublicKey(target));
            // No session: there is no root to derive from, and answering an address
            // would name an account the host cannot sign for.
            if (!subtree)
                return undefined;
            const helpers = await deriveHelpers();
            // The index crosses SCALE-encoded, so the chain code stays core-owned.
            const encoded = DerivationIndex.enc({
                tag: "Index",
                value: checkDerivationIndex(index),
            });
            return helpers.productAccountAddress(helpers.deriveProductAccountPublicKey(subtree, encoded));
        },
        injectChatAction: async (action) => {
            if (!publishChatAction) {
                throw new Error("no product is connected, so there is no Chat action stream to " +
                    "publish into; wait for the product frame before injecting");
            }
            await publishChatAction(action);
        },
        async switchAccount(name) {
            await loginRequests.settled();
            const account = roster.find((entry) => entry.name === name);
            if (!account) {
                throw new Error(`no account "${name}" on this host; have ${roster
                    .map((entry) => entry.name)
                    .join(", ")}`);
            }
            await activate(account);
        },
        async setAccounts(names) {
            await loginRequests.settled();
            roster = names.map(resolveAccount);
            const first = roster[0];
            if (!first)
                throw new Error("test host needs at least one account");
            await activate(first);
        },
        async signOut() {
            await loginRequests.settled();
            if (!active)
                return;
            await runtime.disconnectSession();
            active = undefined;
        },
        setLoginBehavior(behavior, account) {
            loginRequests.set(behavior, account);
        },
    });
    // The fixture locates the product by id. `createIframeHost` does not set
    // one -- a production host has no reason to -- so the test host does.
    iframeHost.iframe.id = PRODUCT_FRAME_ID;
    const unpublish = publishTestHostGlobals(control);
    return {
        host: control,
        iframe: iframeHost.iframe,
        dispose() {
            unpublish();
            iframeHost.dispose();
            worker?.terminate();
            host.dispose();
        },
    };
}
