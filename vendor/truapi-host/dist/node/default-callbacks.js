// Host callbacks for a pairing host with no screen, such as a CLI. The host
// passes what only it can provide, including how the user answers reviews;
// every other capability gets a fixed answer.
import { ok } from "neverthrow";
import { localizeTimestamps } from "../locale.js";
const unsupported = (capability) => new Error(`${capability} is not available on a headless host`);
/**
 * A stream that emits `value` once and then stays open until the consumer
 * closes it, for state that never changes on a headless host.
 */
function unchangingStream(value) {
    return {
        [Symbol.asyncIterator]() {
            let emitted = false;
            let closed = false;
            const waiting = [];
            const done = { value: undefined, done: true };
            return {
                next() {
                    if (closed)
                        return Promise.resolve(done);
                    if (!emitted) {
                        emitted = true;
                        return Promise.resolve({
                            value: ok(value),
                            done: false,
                        });
                    }
                    return new Promise((resolve) => waiting.push(() => resolve(done)));
                },
                return() {
                    closed = true;
                    for (const wake of waiting.splice(0))
                        wake();
                    return Promise.resolve(done);
                },
            };
        },
    };
}
/** Fill in every capability a headless pairing host does not own. */
export function createHeadlessHostCallbacks(host) {
    const supportedGenesis = new Set(host.servedChains.map((genesisHash) => genesisHash.toLowerCase()));
    let nextOperationId = 0;
    return {
        coreStorage: host.coreStorage,
        chain: host.chain,
        auth: host.auth,
        productStorage: host.productStorage,
        userConfirmation: host.userConfirmation,
        permissions: host.permissions,
        features: {
            async featureSupported(request) {
                return {
                    supported: request.tag === "Chain" &&
                        supportedGenesis.has(request.value.genesisHash.toLowerCase()),
                };
            },
        },
        navigation: {
            async navigateTo() {
                throw unsupported("Navigation");
            },
        },
        notifications: {
            async pushNotification() {
                throw unsupported("Push notifications");
            },
            async cancelNotification() { },
        },
        productOperations: {
            async beginOperation() {
                return { id: nextOperationId++ };
            },
            async endOperation() { },
        },
        extrinsicVersion: host.extrinsicVersion ?? {
            async transactionExtensionVersions() {
                return { chains: [] };
            },
        },
        theme: {
            subscribeTheme() {
                return unchangingStream({ name: { tag: "Default" }, variant: "Dark" });
            },
        },
        locale: {
            subscribeLocale() {
                const { locale: languageTag, timeZone } = Intl.DateTimeFormat().resolvedOptions();
                return unchangingStream({ languageTag, timeZone });
            },
            localizeTimestamps,
        },
        preimage: {
            lookupPreimage() {
                return unchangingStream(undefined);
            },
        },
    };
}
