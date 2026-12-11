// Playwright fixture over the test host.
//
// The node half of the pair described in `host-page.ts`: every method here is
// a `page.evaluate` against `window.__TRUAPI_TEST_HOST__`, so the control
// surface a test drives is the same object the core is answering through.
//
// The method names are `@parity/host-api-test-sdk`'s `TestHost` names, so a
// suite written against either reads the same. Where a name is absent it is
// because TrUAPI has no seam for it -- see `notModeled` in
// `create-mock-host.ts`; those throw rather than silently pass.
import { coreProductStorageKey, } from "../web/create-mock-host.js";
// The address a product account will be given, derivable without a host: a
// suite funding that account does it once, in setup, not per test.
export { productAccountAddress } from "./product-account.js";
import { PRODUCT_FRAME_ID } from "./host-page.js";
import { withNetworks, } from "./networks.js";
import { createTestHostServer } from "./server.js";
export { fromNetworks } from "./networks.js";
import { accountNames, deepLinkUrl, hostPageUrl } from "./host-page-url.js";
// Re-exported so a test file imports the fixture and the chain constants from
// one path, the way `@parity/host-api-test-sdk/playwright` does.
export { DEFAULT_CHAIN, DEV_ACCOUNTS, LIVE_CHAINS, PASEO_ASSET_HUB, liveChain, } from "./dev-accounts.js";
export { DEV_ACCOUNT_NAMES } from "./dev-accounts.js";
/** Selector for the product iframe the host page creates. */
const PRODUCT_FRAME = `#${PRODUCT_FRAME_ID}`;
/**
 * Why the payment controls cannot be served.
 *
 * The core serves payments through `TopUpPlatform`, `PaymentPlatform` and
 * `BalancePlatform`, which only a native or Rust host can install: the browser
 * host-callback bridge cannot carry them yet. This host therefore answers
 * every payment call `Unsupported`, and has no payment engine to record or
 * drive.
 */
const NO_PAYMENT_SEAM = "is not available in the TrUAPI test host: payments are served only by " +
    "native and Rust hosts, since the browser host-callback bridge cannot carry " +
    "the payment platforms yet, so this host answers every payment call " +
    "Unsupported. See the payment platforms in rust/crates/truapi/RUNTIME.md.";
/** Why a product account cannot be pinned to a chosen key. */
const NO_PINNED_PRODUCT_ACCOUNT = "is not supported by the TrUAPI test host: a product account is DERIVED " +
    "from (session root, product id), so it cannot be mapped to a chosen dev " +
    "account. `@parity/host-api-test-sdk` could pin one because it reimplements " +
    "the protocol with no core behind it. Read the address back from the host " +
    "instead of pinning it, and expect `switchAccount` to change it: the next " +
    "call derives from the new session root, with no reconnect needed. That is " +
    "the real behaviour, not a test-host limitation.";
/**
 * The product-storage entry `key` names, or `undefined` when nothing holds it.
 *
 * Reads the product's own key out of each stored one with the parse
 * `getProductStorageValue` uses, so the byte reader and the string reader
 * cannot disagree about which entry a key names. Falls back to the whole key
 * for a value written straight through the host seam, which never passed
 * through the core's namespacing.
 */
export function productStorageEntry(stored, key) {
    const match = Object.entries(stored).find(([entry]) => (coreProductStorageKey(entry) ?? entry) === key);
    return match?.[1];
}
/**
 * Build the `testHost` fixture.
 *
 * ```ts
 * export const test = base.extend(createTestHostFixture({
 *   productUrl: "http://127.0.0.1:5173",
 *   hostUrl: server.url,
 * }));
 * ```
 */
export function createTestHostFixture(defaults) {
    if (defaults.productAccounts) {
        throw new Error(`testHost \`productAccounts\` ${NO_PINNED_PRODUCT_ACCOUNT}`);
    }
    // Started at most once and shared by every test in the file. Held as the
    // promise, not the server, so concurrent first tests await one start rather
    // than racing two.
    // Validated here rather than in the fixture body: a bad option should fail
    // when the suite is constructed, not inside the first test that runs.
    const accounts = defaults.accounts
        ? accountNames(defaults.accounts)
        : undefined;
    let ownServer;
    const hostBase = async () => {
        if (defaults.hostUrl)
            return defaults.hostUrl;
        ownServer ??= createTestHostServer({ unref: true });
        return (await ownServer).url;
    };
    // Defaults to on when allocation is granted unchecked, so a product handed
    // an unregistered allowance key has somewhere its statements are accepted.
    // Carried as "default" rather than `true` so the networks the suite declared
    // decide the rest: a derived store steps aside where none can be served, a
    // named one says so.
    const loopbackStatements = defaults.loopbackStatements ??
        ((defaults.allowances ?? "granted") === "granted" ? "default" : false);
    // Only the refused entries travel: `true` is what every unlisted resource
    // already is, so carrying it would say something the host does not act on.
    const withheldResources = Object.entries(defaults.behaviors?.resourceAllocation ?? {})
        .filter(([, allowed]) => !allowed)
        .map(([resource]) => resource);
    const { mock, runtimeConfig } = withNetworks(defaults, loopbackStatements);
    return {
        testHost: async ({ page }, use) => {
            const url = hostPageUrl(await hostBase(), {
                productUrl: defaults.productUrl,
                productId: defaults.productId,
                mock,
                runtimeConfig,
                accounts,
                loginBehavior: defaults.loginBehavior,
                topology: defaults.topology,
                allowances: defaults.allowances,
                withheldResources,
                logLevel: defaults.logLevel,
                productStorage: defaults.productStorage,
            });
            await page.goto(url);
            // The page publishes its control surface once the WASM core is up and
            // the product iframe is created. The product may still be loading, so
            // a spec waits for the product's own UI before relying on it.
            await page.waitForFunction(() => !!window.__TRUAPI_TEST_HOST__, {
                timeout: defaults.readyTimeoutMs ?? 30_000,
            });
            /** Call one control method in the page and return its result. */
            const call = (method, ...args) => page.evaluate(([name, callArgs]) => {
                const host = window.__TRUAPI_TEST_HOST__;
                if (!host)
                    throw new Error("test host is not running on this page");
                const fn = host[name];
                if (typeof fn !== "function") {
                    throw new Error(`test host has no control method ${name}`);
                }
                return fn.apply(host, callArgs);
            }, [method, args]);
            const testHost = {
                page,
                productFrame: () => page.frameLocator(PRODUCT_FRAME),
                getNavigationLog: () => call("getNavigationLog"),
                clearNavigationLog: () => call("clearNavigationLog"),
                getNotificationLog: () => call("getNotificationLog"),
                clearNotificationLog: () => call("clearNotificationLog"),
                getSigningLog: () => call("getSigningLog"),
                clearSigningLog: () => call("clearSigningLog"),
                getPermissionLog: () => call("getPermissionLog"),
                clearPermissionLog: () => call("clearPermissionLog"),
                getGrantedPermissions: () => call("getGrantedPermissions"),
                grantPermission: (permission) => call("grantPermission", permission),
                revokePermission: (permission) => call("revokePermission", permission),
                setEnforcePermissions: (enforce) => call("setEnforcePermissions", enforce),
                setPermissionBehavior: (behavior) => call("setPermissionBehavior", behavior),
                getChatRooms: () => call("getChatRooms"),
                getChatBots: () => call("getChatBots"),
                getChatMessageLog: () => call("getChatMessageLog"),
                clearChatState: () => call("clearChatState"),
                // `page.evaluate` serialises a Uint8Array as a plain index object, so
                // binary values are converted to arrays in the page and rebuilt here.
                // Without this a caller gets `{0: 114, …}` and any decode of it
                // silently yields "".
                getProductStorage: async () => {
                    const raw = await page.evaluate(() => {
                        const host = window.__TRUAPI_TEST_HOST__;
                        if (!host)
                            throw new Error("test host is not running on this page");
                        return Object.fromEntries(Object.entries(host.getProductStorage()).map(([key, value]) => [
                            key,
                            Array.from(value),
                        ]));
                    });
                    return Object.fromEntries(Object.entries(raw).map(([key, value]) => [
                        key,
                        Uint8Array.from(value),
                    ]));
                },
                getProductAccountAddress: (productId, index) => call("getProductAccountAddress", productId, index),
                seedProductStorage: (key, value, productId) => page.evaluate(([storageKey, stored, product]) => {
                    const host = window.__TRUAPI_TEST_HOST__;
                    if (!host)
                        throw new Error("test host is not running on this page");
                    return host.seedProductStorage(storageKey, typeof stored === "string" ? stored : Uint8Array.from(stored), product);
                }, [
                    key,
                    typeof value === "string" ? value : Array.from(value),
                    productId,
                ]),
                findProductStorage: async (key) => productStorageEntry(await testHost.getProductStorage(), key),
                getProductStorageValue: async (key) => page.evaluate((storageKey) => {
                    const host = window.__TRUAPI_TEST_HOST__;
                    if (!host)
                        throw new Error("test host is not running on this page");
                    return host.getProductStorageValue(storageKey);
                }, key),
                getPreimages: async () => {
                    const raw = await page.evaluate(() => {
                        const host = window.__TRUAPI_TEST_HOST__;
                        if (!host)
                            throw new Error("test host is not running on this page");
                        return host.getPreimages().map((value) => Array.from(value));
                    });
                    return raw.map((value) => Uint8Array.from(value));
                },
                // Bytes cross `page.evaluate` as arrays in both directions, as for
                // `getPreimages`, rather than relying on how a Playwright version
                // serialises a Uint8Array.
                seedPreimage: async (value) => Uint8Array.from(await page.evaluate((bytes) => {
                    const host = window.__TRUAPI_TEST_HOST__;
                    if (!host)
                        throw new Error("test host is not running on this page");
                    return Array.from(host.seedPreimage(Uint8Array.from(bytes)));
                }, Array.from(value))),
                clearPreimages: () => call("clearPreimages"),
                getTheme: () => call("getTheme"),
                setTheme: (variant) => call("setTheme", variant),
                setScanAnswer: (answer) => call("setScanAnswer", answer),
                setConfirmUserActions: (confirm) => call("setConfirmUserActions", confirm),
                openDeepLink: async (link) => {
                    await page.goto(deepLinkUrl(url, link));
                    await page.waitForFunction(() => !!window.__TRUAPI_TEST_HOST__, {
                        timeout: defaults.readyTimeoutMs ?? 30_000,
                    });
                },
                getIsAuthenticated: () => call("getIsAuthenticated"),
                getChainStatus: () => call("getChainStatus"),
                getConnectionStatus: () => call("getConnectionStatus"),
                getSentRpc: () => call("sentRpc"),
                clearSentRpc: () => call("clearSentRpc"),
                simulateDisconnect: () => call("simulateDisconnect"),
                simulateReconnect: () => call("simulateReconnect"),
                async waitForConnection(timeoutMs = 30_000) {
                    // A live wire means the core has actually called the host, not
                    // merely that the page finished loading.
                    await page.waitForFunction(() => (window.__TRUAPI_TEST_HOST__?.getHostCallCount() ?? 0) > 0, { timeout: timeoutMs });
                },
                getAccounts: () => call("getAccounts"),
                getActiveAccount: () => call("getActiveAccount"),
                // Switching account re-activates the session; the product is not
                // reloaded, as on a real host. The wait below only confirms the frame
                // is still attached, so a spec waits on the product's UI for the change.
                switchAccount: async (name) => {
                    await call("switchAccount", name);
                    await page
                        .frameLocator(PRODUCT_FRAME)
                        .locator("body")
                        .waitFor({ state: "attached" });
                },
                setAccounts: async (names) => {
                    await call("setAccounts", names);
                    await page
                        .frameLocator(PRODUCT_FRAME)
                        .locator("body")
                        .waitFor({ state: "attached" });
                },
                signOut: () => call("signOut"),
                reset: () => call("reset"),
                // Sent as hex, not bytes: `page.evaluate` serialises a Uint8Array as a
                // plain index object, which would inject a statement of nothing.
                injectStatement: (statement) => page.evaluate((value) => {
                    const host = window.__TRUAPI_TEST_HOST__;
                    if (!host)
                        throw new Error("test host is not running on this page");
                    return host.injectStatement(value);
                }, 
                // A `Uint8Array` is reduced to hex here because `page.evaluate`
                // serialises it as a plain index object, which would inject a
                // statement of nothing. The decoded shape survives as it is.
                statement instanceof Uint8Array
                    ? `0x${Array.from(statement, (byte) => byte.toString(16).padStart(2, "0")).join("")}`
                    : statement),
                getInjectedStatements: () => call("getInjectedStatements"),
                clearStatements: () => call("clearStatements"),
                getSubmittedStatements: () => call("getSubmittedStatements"),
                getStatements: () => call("getStatements"),
                // Playwright closes the page after the fixture yields, so there is
                // genuinely nothing to do -- not a silent stub standing in for work.
                dispose: () => Promise.resolve(),
                setPaymentBalance: () => {
                    throw new Error(`testHost.setPaymentBalance ${NO_PAYMENT_SEAM}`);
                },
                getPaymentLog: () => {
                    throw new Error(`testHost.getPaymentLog ${NO_PAYMENT_SEAM}`);
                },
                clearPaymentLog: () => {
                    throw new Error(`testHost.clearPaymentLog ${NO_PAYMENT_SEAM}`);
                },
                setPaymentTopUpBehavior: () => {
                    throw new Error(`testHost.setPaymentTopUpBehavior ${NO_PAYMENT_SEAM}`);
                },
                simulatePaymentStatus: () => {
                    throw new Error(`testHost.simulatePaymentStatus ${NO_PAYMENT_SEAM}`);
                },
                injectChatAction: (action) => page.evaluate((value) => {
                    const host = window.__TRUAPI_TEST_HOST__;
                    if (!host)
                        throw new Error("test host is not running on this page");
                    return host.injectChatAction(value);
                }, action),
                setLoginBehavior: (behavior, account) => {
                    // A function cannot cross into the page, so the old package's custom
                    // answer has no equivalent here.
                    if (typeof behavior === "function") {
                        throw new Error('testHost.setLoginBehavior takes "success" or "reject". A ' +
                            "function cannot reach the host page, which answers the request.");
                    }
                    return call("setLoginBehavior", behavior, account);
                },
            };
            await use(testHost);
        },
    };
}
