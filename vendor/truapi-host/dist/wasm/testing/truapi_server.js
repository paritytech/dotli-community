/* @ts-self-types="./truapi_server.d.ts" */
import { alias, member, prove, read, sign, start } from './snippets/truapi-0d9d1debf5c97e93/inline0.js';


/**
 * Standalone receiver with one durable writer and no wallet or product execution.
 * The host must serialize ownership across service-worker replacement and bind
 * command product IDs to trusted execution sessions, never message-body claims.
 */
export class WasmNotificationReceiver {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmNotificationReceiverFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmnotificationreceiver_free(ptr, 0);
    }
    /**
     * Execute actions 2..7 under the immutable authority captured by the trusted
     * execution channel. Authority is SCALE ReceivingAuthority, never page input.
     * Request has no version tag; response is SCALE
     * `Result<latest response, HostNotificationReceivingError>`. Action 3 requires
     * the forwarding runtime's ordinary Notifications permission authorization.
     * @param {Uint8Array} authority
     * @param {number} action
     * @param {Uint8Array} payload
     * @returns {Promise<Uint8Array>}
     */
    commandForExecution(authority, action, payload) {
        const ptr0 = passArray8ToWasm0(authority, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArray8ToWasm0(payload, wasm.__wbindgen_export);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmnotificationreceiver_commandForExecution(this.__wbg_ptr, ptr0, len0, action, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Construct from raw receiverAuthority/receiverConsent/receiverChanged,
     * readReceivingState and writeReceivingState callbacks. Persistence callbacks
     * are required; absent authority advertises unsupported, never enrollment.
     * @param {any} callbacks
     */
    constructor(callbacks) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.wasmnotificationreceiver_new(retptr, addHeapObject(callbacks));
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            this.__wbg_ptr = r0;
            WasmNotificationReceiverFinalization.register(this, this.__wbg_ptr, this);
            return this;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Queue durable activation only after the matching product is ready.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<Uint8Array>}
     */
    receivingActivate(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmnotificationreceiver_receivingActivate(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Clear a reservation only after explicit display failure, not an unknown outcome.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<void>}
     */
    receivingCancelDisplay(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmnotificationreceiver_receivingCancelDisplay(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Confirm actual visible display, not ingestion or transport acknowledgement.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<void>}
     */
    receivingConfirmDisplay(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmnotificationreceiver_receivingConfirmDisplay(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Authenticate observed source metadata and carrier; returns SCALE `Vec<ReceivingEvent>`.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} watch_id
     * @param {string} actual_genesis
     * @param {string} actual_channel
     * @param {string[]} actual_topics
     * @param {Uint8Array} frame
     * @returns {Promise<Uint8Array>}
     */
    receivingIngest(product_id, revision, watch_id, actual_genesis, actual_channel, actual_topics, frame) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(watch_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(actual_genesis, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passStringToWasm0(actual_channel, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len3 = WASM_VECTOR_LEN;
        const ptr4 = passArrayJsValueToWasm0(actual_topics, wasm.__wbindgen_export);
        const len4 = WASM_VECTOR_LEN;
        const ptr5 = passArray8ToWasm0(frame, wasm.__wbindgen_export);
        const len5 = WASM_VECTOR_LEN;
        const ret = wasm.wasmnotificationreceiver_receivingIngest(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5);
        return takeObject(ret);
    }
    /**
     * Authenticate a SCALE statement including source metadata; returns SCALE `Vec<ReceivingEvent>`.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} watch_id
     * @param {string} actual_genesis
     * @param {Uint8Array} statement
     * @returns {Promise<Uint8Array>}
     */
    receivingIngestStatement(product_id, revision, watch_id, actual_genesis, statement) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(watch_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(actual_genesis, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passArray8ToWasm0(statement, wasm.__wbindgen_export);
        const len3 = WASM_VECTOR_LEN;
        const ret = wasm.wasmnotificationreceiver_receivingIngestStatement(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1, ptr2, len2, ptr3, len3);
        return takeObject(ret);
    }
    /**
     * Queue synchronization after the host durably changes the selected transport.
     * @param {string} product_id
     * @returns {Promise<void>}
     */
    receivingMarkTransportChanged(product_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmnotificationreceiver_receivingMarkTransportChanged(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * All local registrations, including synchronized ones, as SCALE Vec.
     * @returns {Promise<Uint8Array>}
     */
    receivingPending() {
        const ret = wasm.wasmnotificationreceiver_receivingPending(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Revalidate and reserve display after foreground grace; returns SCALE `Option<ReceivingEvent>`.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<Uint8Array>}
     */
    receivingPrepareDisplay(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmnotificationreceiver_receivingPrepareDisplay(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Revoke locally before logout or destructive identity erasure.
     * @param {string} product_id
     * @returns {Promise<void>}
     */
    receivingRevoke(product_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmnotificationreceiver_receivingRevoke(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * Acknowledge only the revision actually synchronized by transport.
     * @param {string} product_id
     * @param {bigint} revision
     * @returns {Promise<boolean>}
     */
    receivingSynchronized(product_id, revision) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmnotificationreceiver_receivingSynchronized(this.__wbg_ptr, ptr0, len0, revision);
        return takeObject(ret);
    }
    /**
     * Read-only click validation before loading the verified product; sequence is zero.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<Uint8Array>}
     */
    receivingValidateActivation(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmnotificationreceiver_receivingValidateActivation(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
}
if (Symbol.dispose) WasmNotificationReceiver.prototype[Symbol.dispose] = WasmNotificationReceiver.prototype.free;

/**
 * JS-callable handle to a long-lived pairing-host runtime shared by product
 * cores.
 */
export class WasmPairingHostRuntime {
    static __wrap(ptr) {
        const obj = Object.create(WasmPairingHostRuntime.prototype);
        obj.__wbg_ptr = ptr;
        WasmPairingHostRuntimeFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmPairingHostRuntimeFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmpairinghostruntime_free(ptr, 0);
    }
    /**
     * Take one reference on the product's worker for a modality holder. The
     * first one reports `"Start"` to the host's `requestWorkerTransition`
     * callback. Pair every call with one `releaseWorker`. An id that is not a
     * product id is logged and dropped.
     * @param {string} raw_product_id
     */
    acquireWorker(raw_product_id) {
        const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.wasmpairinghostruntime_acquireWorker(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Activate an externally persisted canonical session without writing it
     * to core storage; resolves only after product frames may use it.
     * @param {Uint8Array} blob
     * @returns {Promise<void>}
     */
    activateExternalSession(blob) {
        const ptr0 = passArray8ToWasm0(blob, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_activateExternalSession(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * Restore the persisted auth session and resolve only after it is active.
     * @returns {Promise<void>}
     */
    activateStoredSession() {
        const ret = wasm.wasmpairinghostruntime_activateStoredSession(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Resolve the current Calling slot as a SCALE-encoded
     * `PermissionAuthorizationRequest`, without prompting or opening Media.
     * @param {string} product_id
     * @returns {Promise<Uint8Array>}
     */
    callingPermissionAuthorizationRequest(product_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_callingPermissionAuthorizationRequest(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * Cancel an in-flight pairing flow.
     */
    cancelPairing() {
        wasm.wasmpairinghostruntime_cancelPairing(this.__wbg_ptr);
    }
    /**
     * Clear one product's durable and in-memory capability state and the
     * values it wrote to product storage.
     * @param {string} raw_product_id
     * @returns {Promise<void>}
     */
    clearProductState(raw_product_id) {
        const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_clearProductState(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * Build a shared runtime from host-level platform callbacks and host
     * config. Resolves once the core has read its stack record from the
     * host's core storage, or after a few seconds without it.
     * @param {any} callbacks
     * @param {any} host_config
     * @returns {Promise<WasmPairingHostRuntime>}
     */
    static create(callbacks, host_config) {
        const ret = wasm.wasmpairinghostruntime_create(addHeapObject(callbacks), addHeapObject(host_config));
        return takeObject(ret);
    }
    /**
     * Read this device's X25519 encryption secret, the one behind
     * `deviceEncPublicKey`, or `undefined` before pairing.
     * @returns {Promise<Uint8Array | undefined>}
     */
    deviceEncryptionKey() {
        const ret = wasm.wasmpairinghostruntime_deviceEncryptionKey(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Read the active session's sr25519 statement-store secret, or
     * `undefined` when no session is active.
     * @returns {Uint8Array | undefined}
     */
    deviceStatementKey() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.wasmpairinghostruntime_deviceStatementKey(retptr, this.__wbg_ptr);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            let v1;
            if (r0 !== 0) {
                v1 = getArrayU8FromWasm0(r0, r1).slice();
                wasm.__wbindgen_export4(r0, r1 * 1, 1);
            }
            return v1;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Disconnect the shared account-authority session.
     * @returns {Promise<void>}
     */
    disconnectSession() {
        const ret = wasm.wasmpairinghostruntime_disconnectSession(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Pairing hosts cannot expose the signing host's private Chat roster.
     * @returns {Promise<any>}
     */
    getNativeChatContacts() {
        const ret = wasm.wasmpairinghostruntime_getNativeChatContacts(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Notify the runtime that the host's contacts changed, so cached contact
     * handles are dropped and the next resolution reads the list.
     */
    notifyContactsChanged() {
        wasm.wasmpairinghostruntime_notifyContactsChanged(this.__wbg_ptr);
    }
    /**
     * Notify the runtime that the auth session slot may have changed.
     */
    notifySessionStoreChanged() {
        wasm.wasmpairinghostruntime_notifySessionStoreChanged(this.__wbg_ptr);
    }
    /**
     * Read a permission authorization status for a product.
     *
     * A device capability resolves the host application's OS gate as well as
     * storage, so an OS refusal reads as `Denied` whatever is stored. Remote,
     * identity-disclosure and account-access decisions have no OS gate.
     * @param {string} raw_product_id
     * @param {Uint8Array} payload
     * @returns {Promise<any>}
     */
    permissionAuthorizationStatus(raw_product_id, payload) {
        const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArray8ToWasm0(payload, wasm.__wbindgen_export);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_permissionAuthorizationStatus(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Read permission authorization statuses for a product.
     *
     * A device capability resolves the host application's OS gate as well as
     * storage, so an OS refusal reads as `Denied` whatever is stored. Remote,
     * identity-disclosure and account-access decisions have no OS gate.
     * @param {string} raw_product_id
     * @param {Array<any>} payloads
     * @returns {Promise<Array<any>>}
     */
    permissionAuthorizationStatuses(raw_product_id, payloads) {
        const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_permissionAuthorizationStatuses(this.__wbg_ptr, ptr0, len0, addHeapObject(payloads));
        return takeObject(ret);
    }
    /**
     * Build one product-scoped runtime from this pairing host runtime.
     * Optional platform callbacks are execution-local; shared authority stays here.
     * @param {any} product
     * @param {any} core_callbacks
     * @param {any | null} [platform_callbacks]
     * @returns {WasmProductRuntime}
     */
    productRuntime(product, core_callbacks, platform_callbacks) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.wasmpairinghostruntime_productRuntime(retptr, this.__wbg_ptr, addHeapObject(product), addHeapObject(core_callbacks), isLikeNone(platform_callbacks) ? 0 : addHeapObject(platform_callbacks));
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return WasmProductRuntime.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Resolve a product's hard-subtree public key from the cache, the
     * persisted slot, or the Account Holder. `timeoutMs` bounds that wait and
     * exceeding it rejects. `undefined` when no session is active.
     * @param {string} raw_product_id
     * @param {number | null} [timeout_ms]
     * @returns {Promise<Uint8Array | undefined>}
     */
    productSubtreePublicKey(raw_product_id, timeout_ms) {
        const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_productSubtreePublicKey(this.__wbg_ptr, ptr0, len0, isLikeNone(timeout_ms) ? Number.MAX_SAFE_INTEGER : (timeout_ms) >>> 0);
        return takeObject(ret);
    }
    /**
     * Resolve a click under current authority; returns SCALE `Option<ReceivingEvent>`.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<Uint8Array>}
     */
    receivingActivate(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_receivingActivate(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Clear a reservation only after explicit platform display failure.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<void>}
     */
    receivingCancelDisplay(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_receivingCancelDisplay(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Confirm actual platform display, not ingestion or transport acknowledgement.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<void>}
     */
    receivingConfirmDisplay(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_receivingConfirmDisplay(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Verify source chain/channel/topics and all candidates; returns SCALE `Vec<ReceivingEvent>`.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} watch_id
     * @param {string} actual_genesis
     * @param {string} actual_channel
     * @param {string[]} actual_topics
     * @param {Uint8Array} frame
     * @returns {Promise<Uint8Array>}
     */
    receivingIngest(product_id, revision, watch_id, actual_genesis, actual_channel, actual_topics, frame) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(watch_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(actual_genesis, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passStringToWasm0(actual_channel, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len3 = WASM_VECTOR_LEN;
        const ptr4 = passArrayJsValueToWasm0(actual_topics, wasm.__wbindgen_export);
        const len4 = WASM_VECTOR_LEN;
        const ptr5 = passArray8ToWasm0(frame, wasm.__wbindgen_export);
        const len5 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_receivingIngest(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5);
        return takeObject(ret);
    }
    /**
     * Authenticate a raw SCALE statement; returns SCALE `Vec<ReceivingEvent>`.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} watch_id
     * @param {string} actual_genesis
     * @param {Uint8Array} statement
     * @returns {Promise<Uint8Array>}
     */
    receivingIngestStatement(product_id, revision, watch_id, actual_genesis, statement) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(watch_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(actual_genesis, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passArray8ToWasm0(statement, wasm.__wbindgen_export);
        const len3 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_receivingIngestStatement(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1, ptr2, len2, ptr3, len3);
        return takeObject(ret);
    }
    /**
     * Queue synchronization after durable provider-token rotation.
     * @param {string} product_id
     * @returns {Promise<void>}
     */
    receivingMarkTransportChanged(product_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_receivingMarkTransportChanged(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * All durable registrations as SCALE `Vec<ReceivingRegistration>`.
     * @returns {Promise<Uint8Array>}
     */
    receivingPending() {
        const ret = wasm.wasmpairinghostruntime_receivingPending(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Reserve display after grace and revalidation; returns SCALE `Option<ReceivingEvent>`.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<Uint8Array>}
     */
    receivingPrepareDisplay(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_receivingPrepareDisplay(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Revoke locally without waiting for remote transport.
     * @param {string} product_id
     * @returns {Promise<void>}
     */
    receivingRevoke(product_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_receivingRevoke(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * Acknowledge the exact durable local revision synchronized by transport.
     * @param {string} product_id
     * @param {bigint} revision
     * @returns {Promise<boolean>}
     */
    receivingSynchronized(product_id, revision) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_receivingSynchronized(this.__wbg_ptr, ptr0, len0, revision);
        return takeObject(ret);
    }
    /**
     * Validate a click without enqueueing activation; returns SCALE `Option<ReceivingEvent>`.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<Uint8Array>}
     */
    receivingValidateActivation(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_receivingValidateActivation(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Re-read a product's stored authorization after another core changes it.
     * @param {string} product_id
     * @param {Uint8Array} payload
     * @returns {Promise<void>}
     */
    refreshPermissionAuthorization(product_id, payload) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArray8ToWasm0(payload, wasm.__wbindgen_export);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_refreshPermissionAuthorization(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Fetch the stack's descriptor now instead of when the copy is an hour
     * old. Returns at once. A status the fetch changes arrives through
     * `stackChanged`, and `stackStatus()` reads it at any time. Does nothing
     * for a test stack or without a `fetchStackDescriptor` callback.
     */
    refreshStack() {
        wasm.wasmpairinghostruntime_refreshStack(this.__wbg_ptr);
    }
    /**
     * Release one reference. The last one reports `"Stop"`, after which the
     * host may stop the worker; releasing with none held is a no-op, and so
     * is an id that is not a product id.
     * @param {string} raw_product_id
     */
    releaseWorker(raw_product_id) {
        const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.wasmpairinghostruntime_releaseWorker(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Clear canonical paired-session state without notifying the peer.
     * @returns {Promise<void>}
     */
    resetSessionState() {
        const ret = wasm.wasmpairinghostruntime_resetSessionState(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Read the active session's X25519 chat identity private key, or
     * `undefined` when no session is active.
     * @returns {Uint8Array | undefined}
     */
    sessionChatIdentityKey() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.wasmpairinghostruntime_sessionChatIdentityKey(retptr, this.__wbg_ptr);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            let v1;
            if (r0 !== 0) {
                v1 = getArrayU8FromWasm0(r0, r1).slice();
                wasm.__wbindgen_export4(r0, r1 * 1, 1);
            }
            return v1;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Update a stored permission authorization status for a product.
     * @param {string} raw_product_id
     * @param {Uint8Array} payload
     * @param {string} status
     * @returns {Promise<void>}
     */
    setPermissionAuthorizationStatus(raw_product_id, payload, status) {
        const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArray8ToWasm0(payload, wasm.__wbindgen_export);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(status, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len2 = WASM_VECTOR_LEN;
        const ret = wasm.wasmpairinghostruntime_setPermissionAuthorizationStatus(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2);
        return takeObject(ret);
    }
    /**
     * Keep preimage submissions in the core instead of the Bulletin chain.
     *
     * For a test host whose wallet answers allowances in-page: the Bulletin
     * allowance it hands out was never authorized on chain, so a real `store`
     * would be refused at dry-run. The product gets the content key back and
     * reads the value from the core's lookup cache, as after a landed
     * submission. A refused Bulletin allowance still refuses the submission.
     * @param {boolean} local
     */
    setSubmitPreimagesLocally(local) {
        wasm.wasmpairinghostruntime_setSubmitPreimagesLocally(this.__wbg_ptr, local);
    }
    /**
     * The stack the runtime runs: `{ descriptor, generation, stale, expired,
     * restartRequired, lastRefresh? }`, the value the `stackChanged`
     * callback receives. `undefined` for a test stack.
     * @returns {any}
     */
    stackStatus() {
        const ret = wasm.wasmpairinghostruntime_stackStatus(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Report that the product's worker stopped running without being asked
     * to. While references remain, `"Start"` is reported again to the
     * host's `requestWorkerTransition` callback. An id that is not a product
     * id is logged and dropped.
     * @param {string} product_id
     */
    workerExited(product_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.wasmpairinghostruntime_workerExited(this.__wbg_ptr, ptr0, len0);
    }
}
if (Symbol.dispose) WasmPairingHostRuntime.prototype[Symbol.dispose] = WasmPairingHostRuntime.prototype.free;

/**
 * JS-callable handle to one product-scoped TrUAPI core.
 */
export class WasmProductRuntime {
    static __wrap(ptr) {
        const obj = Object.create(WasmProductRuntime.prototype);
        obj.__wbg_ptr = ptr;
        WasmProductRuntimeFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmProductRuntimeFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmproductruntime_free(ptr, 0);
    }
    /**
     * Resolve this connection's current Calling slot as a SCALE-encoded
     * `PermissionAuthorizationRequest`, without prompting or opening Media.
     * @returns {Promise<Uint8Array>}
     */
    callingPermissionAuthorizationRequest() {
        const ret = wasm.wasmproductruntime_callingPermissionAuthorizationRequest(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Build the core from a JS callbacks object. The object must define
     * every host capability the [`crate::platform::Platform`] trait set
     * requires (camelCase property names; see the source for the full
     * list). Resolves once the core has read its stack record from the host's
     * core storage, or after a few seconds without it. A product runtime
     * built on its own starts from that record but does not refresh the
     * descriptor: it has no `stackStatus` or `refreshStack`, and a host
     * runtime is what keeps the stack current.
     * @param {any} callbacks
     * @param {any} runtime_config
     * @returns {Promise<WasmProductRuntime>}
     */
    static create(callbacks, runtime_config) {
        const ret = wasm.wasmproductruntime_create(addHeapObject(callbacks), addHeapObject(runtime_config));
        return takeObject(ret);
    }
    /**
     * Core-owned logout/disconnect. Best-effort notifies the SSO peer when
     * the session has channel material, then clears in-memory and persisted
     * session state.
     * @returns {Promise<void>}
     */
    disconnectSession() {
        const ret = wasm.wasmproductruntime_disconnectSession(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Tear down the bridge. Invokes the JS-side `dispose` callback so the
     * host can drop its end of the wiring.
     */
    dispose() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.wasmproductruntime_dispose(retptr, this.__wbg_ptr);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Notify the runtime that the host's contacts changed, so cached contact
     * handles are dropped and the next resolution asks the host.
     */
    notifyContactsChanged() {
        wasm.wasmproductruntime_notifyContactsChanged(this.__wbg_ptr);
    }
    /**
     * Read a permission authorization status without prompting.
     *
     * A device capability resolves the host application's OS gate as well as
     * storage, so an OS refusal reads as `Denied` whatever is stored. Remote,
     * identity-disclosure and account-access decisions have no OS gate.
     *
     * `payload` is a SCALE-encoded `PermissionAuthorizationRequest`.
     * @param {Uint8Array} payload
     * @returns {Promise<any>}
     */
    permissionAuthorizationStatus(payload) {
        const ptr0 = passArray8ToWasm0(payload, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmproductruntime_permissionAuthorizationStatus(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * Read permission authorization statuses without prompting.
     *
     * A device capability resolves the host application's OS gate as well as
     * storage, so an OS refusal reads as `Denied` whatever is stored. Remote,
     * identity-disclosure and account-access decisions have no OS gate.
     *
     * `payloads` is an array of SCALE-encoded
     * `PermissionAuthorizationRequest` values. Results follow the same order.
     * @param {Array<any>} payloads
     * @returns {Promise<Array<any>>}
     */
    permissionAuthorizationStatuses(payloads) {
        const ret = wasm.wasmproductruntime_permissionAuthorizationStatuses(this.__wbg_ptr, addHeapObject(payloads));
        return takeObject(ret);
    }
    /**
     * Publish one host-authored Chat action into this connection's action
     * stream, buffered until the product subscribes. Takes a SCALE-encoded
     * `HostChatActionSubscribeItem`.
     * @param {Uint8Array} action
     */
    publishChatAction(action) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArray8ToWasm0(action, wasm.__wbindgen_export);
            const len0 = WASM_VECTOR_LEN;
            wasm.wasmproductruntime_publishChatAction(retptr, this.__wbg_ptr, ptr0, len0);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Publish one action triggered inside a product-rendered body, buffered
     * until the product subscribes. Takes a SCALE-encoded
     * `HostRendererActionSubscribeItem`.
     * @param {Uint8Array} item
     */
    publishRendererAction(item) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArray8ToWasm0(item, wasm.__wbindgen_export);
            const len0 = WASM_VECTOR_LEN;
            wasm.wasmproductruntime_publishRendererAction(retptr, this.__wbg_ptr, ptr0, len0);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            if (r1) {
                throw takeObject(r0);
            }
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Push a SCALE-encoded protocol frame into the dispatcher. Responses
     * (and subscription items) flow back through the `emitFrame`
     * callback.
     * @param {Uint8Array} frame
     * @returns {Promise<void>}
     */
    receiveFrame(frame) {
        const ptr0 = passArray8ToWasm0(frame, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmproductruntime_receiveFrame(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * Re-read stored authorization without prompting, OS queries or writes.
     * @param {Uint8Array} payload
     * @returns {Promise<void>}
     */
    refreshPermissionAuthorization(payload) {
        const ptr0 = passArray8ToWasm0(payload, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmproductruntime_refreshPermissionAuthorization(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * Start the host-initiated render subscription for one body. `request` is
     * a SCALE-encoded `ProductRendererRenderRequest`. `onUpdate` receives each
     * replacement tree as a SCALE-encoded `RendererNode`. Exactly one terminal
     * follows: `onComplete` when the stream ended with the last tree standing,
     * or `onError` when the product could not serve the render and the last
     * tree is partial. Rejects when this connection may not render.
     * @param {Uint8Array} request
     * @param {Function} on_update
     * @param {Function} on_complete
     * @param {Function} on_error
     * @returns {WasmRendererSubscription}
     */
    render(request, on_update, on_complete, on_error) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passArray8ToWasm0(request, wasm.__wbindgen_export);
            const len0 = WASM_VECTOR_LEN;
            wasm.wasmproductruntime_render(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(on_update), addHeapObject(on_complete), addHeapObject(on_error));
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return WasmRendererSubscription.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Trusted connection identity; bind host adapters before dispatching frames.
     * @returns {bigint}
     */
    get runtimeId() {
        const ret = wasm.wasmproductruntime_runtimeId(this.__wbg_ptr);
        return BigInt.asUintN(64, ret);
    }
    /**
     * Update a stored permission authorization status. Passing
     * `"NotDetermined"` resets the decision so the next product request
     * prompts again.
     * @param {Uint8Array} payload
     * @param {string} status
     * @returns {Promise<void>}
     */
    setPermissionAuthorizationStatus(payload, status) {
        const ptr0 = passArray8ToWasm0(payload, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(status, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmproductruntime_setPermissionAuthorizationStatus(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        return takeObject(ret);
    }
}
if (Symbol.dispose) WasmProductRuntime.prototype[Symbol.dispose] = WasmProductRuntime.prototype.free;

/**
 * Cancellable observation of one render instance. Dropping the handle on the
 * JS side does not stop the stream; call `cancel`.
 */
export class WasmRendererSubscription {
    static __wrap(ptr) {
        const obj = Object.create(WasmRendererSubscription.prototype);
        obj.__wbg_ptr = ptr;
        WasmRendererSubscriptionFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmRendererSubscriptionFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmrenderersubscription_free(ptr, 0);
    }
    /**
     * Stop delivering renderer updates. Idempotent.
     */
    cancel() {
        wasm.wasmrenderersubscription_cancel(this.__wbg_ptr);
    }
}
if (Symbol.dispose) WasmRendererSubscription.prototype[Symbol.dispose] = WasmRendererSubscription.prototype.free;

/**
 * JS-callable handle to a wallet-local signing-host runtime.
 */
export class WasmSigningHostRuntime {
    static __wrap(ptr) {
        const obj = Object.create(WasmSigningHostRuntime.prototype);
        obj.__wbg_ptr = ptr;
        WasmSigningHostRuntimeFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmSigningHostRuntimeFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmsigninghostruntime_free(ptr, 0);
    }
    /**
     * Take one reference on the product's worker for a modality holder. The
     * first one reports `"Start"` to the host's `requestWorkerTransition`
     * callback. Pair every call with one `releaseWorker`. An id that is not a
     * product id is logged and dropped.
     * @param {string} raw_product_id
     */
    acquireWorker(raw_product_id) {
        const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.wasmsigninghostruntime_acquireWorker(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Activate a wallet-local session from raw BIP-39 entropy.
     * @param {Uint8Array} secret
     * @returns {Promise<void>}
     */
    activateLocalSession(secret) {
        const ptr0 = passArray8ToWasm0(secret, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_activateLocalSession(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * Activate a wallet-local session and attach known identity metadata.
     * @param {Uint8Array} secret
     * @param {string | null} [lite_username]
     * @returns {Promise<void>}
     */
    activateLocalSessionWithIdentity(secret, lite_username) {
        const ptr0 = passArray8ToWasm0(secret, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        var ptr1 = isLikeNone(lite_username) ? 0 : passStringToWasm0(lite_username, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        var len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_activateLocalSessionWithIdentity(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Resolve the current Calling slot as a SCALE-encoded
     * `PermissionAuthorizationRequest`, without prompting or opening Media.
     * @param {string} product_id
     * @returns {Promise<Uint8Array>}
     */
    callingPermissionAuthorizationRequest(product_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_callingPermissionAuthorizationRequest(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * Revoke one product's grants from the current local activation and
     * clear the values it wrote to product storage.
     * @param {string} raw_product_id
     * @returns {Promise<void>}
     */
    clearProductState(raw_product_id) {
        const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_clearProductState(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * Build a shared signing runtime from host callbacks and host config.
     * Resolves once the core has read its stack record from the host's core
     * storage, or after a few seconds without it.
     * @param {any} callbacks
     * @param {any} host_config
     * @returns {Promise<WasmSigningHostRuntime>}
     */
    static create(callbacks, host_config) {
        const ret = wasm.wasmsigninghostruntime_create(addHeapObject(callbacks), addHeapObject(host_config));
        return takeObject(ret);
    }
    /**
     * Read this browser's X25519 encryption secret, generating and persisting
     * it on first read.
     * @returns {Promise<Uint8Array>}
     */
    deviceEncryptionKey() {
        const ret = wasm.wasmsigninghostruntime_deviceEncryptionKey(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Disconnect the active wallet-local session.
     * @returns {Promise<void>}
     */
    disconnectSession() {
        const ret = wasm.wasmsigninghostruntime_disconnectSession(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Read the active signing wallet's authenticated native Chat directory for host UI.
     * @returns {Promise<any>}
     */
    getNativeChatContacts() {
        const ret = wasm.wasmsigninghostruntime_getNativeChatContacts(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Read finalized allowance state for this activation; never allocate or sign.
     * @param {string} activation_id
     * @param {string[]} product_ids
     * @returns {Promise<any>}
     */
    getWalletAllowanceSnapshot(activation_id, product_ids) {
        const ptr0 = passStringToWasm0(activation_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArrayJsValueToWasm0(product_ids, wasm.__wbindgen_export);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_getWalletAllowanceSnapshot(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Return the UID public key followed by its native sr25519 backend-auth proof.
     * @param {string} activation_id
     * @param {Uint8Array} challenge
     * @returns {Uint8Array}
     */
    localIdentityAuthProof(activation_id, challenge) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(activation_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            const len0 = WASM_VECTOR_LEN;
            const ptr1 = passArray8ToWasm0(challenge, wasm.__wbindgen_export);
            const len1 = WASM_VECTOR_LEN;
            wasm.wasmsigninghostruntime_localIdentityAuthProof(retptr, this.__wbg_ptr, ptr0, len0, ptr1, len1);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
            if (r3) {
                throw takeObject(r2);
            }
            var v3 = getArrayU8FromWasm0(r0, r1).slice();
            wasm.__wbindgen_export4(r0, r1 * 1, 1);
            return v3;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Capture an opaque activation fence and its UID account.
     * @returns {any}
     */
    localIdentityContext() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.wasmsigninghostruntime_localIdentityContext(retptr, this.__wbg_ptr);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return takeObject(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Build registration JSON without exporting entropy or implementing proofs in JavaScript.
     * @param {string} activation_id
     * @param {string} username_base
     * @param {Uint8Array} verifier
     * @returns {Promise<string>}
     */
    localLiteRegistrationBody(activation_id, username_base, verifier) {
        const ptr0 = passStringToWasm0(activation_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(username_base, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passArray8ToWasm0(verifier, wasm.__wbindgen_export);
        const len2 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_localLiteRegistrationBody(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2);
        return takeObject(ret);
    }
    /**
     * Network suffix from the verified stack this runtime actually runs.
     * @returns {string}
     */
    networkSuffix() {
        let deferred1_0;
        let deferred1_1;
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.wasmsigninghostruntime_networkSuffix(retptr, this.__wbg_ptr);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            deferred1_0 = r0;
            deferred1_1 = r1;
            return getStringFromWasm0(r0, r1);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
            wasm.__wbindgen_export4(deferred1_0, deferred1_1, 1);
        }
    }
    /**
     * Tell the runtime that the host's contact list changed, so cached
     * handles are dropped and the next resolution reads the list.
     */
    notifyContactsChanged() {
        wasm.wasmsigninghostruntime_notifyContactsChanged(this.__wbg_ptr);
    }
    /**
     * Read a permission authorization status for a product.
     *
     * A device capability resolves the host application's OS gate as well as
     * storage, so an OS refusal reads as `Denied` whatever is stored. Remote,
     * identity-disclosure and account-access decisions have no OS gate.
     * @param {string} raw_product_id
     * @param {Uint8Array} payload
     * @returns {Promise<any>}
     */
    permissionAuthorizationStatus(raw_product_id, payload) {
        const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArray8ToWasm0(payload, wasm.__wbindgen_export);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_permissionAuthorizationStatus(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Read permission authorization statuses for a product.
     *
     * A device capability resolves the host application's OS gate as well as
     * storage, so an OS refusal reads as `Denied` whatever is stored. Remote,
     * identity-disclosure and account-access decisions have no OS gate.
     * @param {string} raw_product_id
     * @param {Array<any>} payloads
     * @returns {Promise<Array<any>>}
     */
    permissionAuthorizationStatuses(raw_product_id, payloads) {
        const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_permissionAuthorizationStatuses(this.__wbg_ptr, ptr0, len0, addHeapObject(payloads));
        return takeObject(ret);
    }
    /**
     * Build one product-scoped runtime from this signing host.
     * Optional platform callbacks are execution-local; shared authority stays here.
     * @param {any} product
     * @param {any} core_callbacks
     * @param {any | null} [platform_callbacks]
     * @returns {WasmProductRuntime}
     */
    productRuntime(product, core_callbacks, platform_callbacks) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.wasmsigninghostruntime_productRuntime(retptr, this.__wbg_ptr, addHeapObject(product), addHeapObject(core_callbacks), isLikeNone(platform_callbacks) ? 0 : addHeapObject(platform_callbacks));
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            if (r2) {
                throw takeObject(r1);
            }
            return WasmProductRuntime.__wrap(r0);
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * The product's hard-subtree public key, derived from the active session
     * root, or `undefined` while no session is active.
     *
     * Paired with `deriveProductAccountPublicKey` and `productAccountAddress`
     * this gives a host the product's address without asking the product.
     * @param {string} raw_product_id
     * @returns {Uint8Array | undefined}
     */
    productSubtreePublicKey(raw_product_id) {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            const len0 = WASM_VECTOR_LEN;
            wasm.wasmsigninghostruntime_productSubtreePublicKey(retptr, this.__wbg_ptr, ptr0, len0);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
            var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
            if (r3) {
                throw takeObject(r2);
            }
            let v2;
            if (r0 !== 0) {
                v2 = getArrayU8FromWasm0(r0, r1).slice();
                wasm.__wbindgen_export4(r0, r1 * 1, 1);
            }
            return v2;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Resolve a click under current authority; returns SCALE `Option<ReceivingEvent>`.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<Uint8Array>}
     */
    receivingActivate(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_receivingActivate(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Clear a reservation only after explicit platform display failure.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<void>}
     */
    receivingCancelDisplay(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_receivingCancelDisplay(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Confirm actual platform display, not ingestion or transport acknowledgement.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<void>}
     */
    receivingConfirmDisplay(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_receivingConfirmDisplay(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Verify source chain/channel/topics and all candidates; returns SCALE `Vec<ReceivingEvent>`.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} watch_id
     * @param {string} actual_genesis
     * @param {string} actual_channel
     * @param {string[]} actual_topics
     * @param {Uint8Array} frame
     * @returns {Promise<Uint8Array>}
     */
    receivingIngest(product_id, revision, watch_id, actual_genesis, actual_channel, actual_topics, frame) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(watch_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(actual_genesis, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passStringToWasm0(actual_channel, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len3 = WASM_VECTOR_LEN;
        const ptr4 = passArrayJsValueToWasm0(actual_topics, wasm.__wbindgen_export);
        const len4 = WASM_VECTOR_LEN;
        const ptr5 = passArray8ToWasm0(frame, wasm.__wbindgen_export);
        const len5 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_receivingIngest(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1, ptr2, len2, ptr3, len3, ptr4, len4, ptr5, len5);
        return takeObject(ret);
    }
    /**
     * Authenticate a raw SCALE statement; returns SCALE `Vec<ReceivingEvent>`.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} watch_id
     * @param {string} actual_genesis
     * @param {Uint8Array} statement
     * @returns {Promise<Uint8Array>}
     */
    receivingIngestStatement(product_id, revision, watch_id, actual_genesis, statement) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(watch_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(actual_genesis, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len2 = WASM_VECTOR_LEN;
        const ptr3 = passArray8ToWasm0(statement, wasm.__wbindgen_export);
        const len3 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_receivingIngestStatement(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1, ptr2, len2, ptr3, len3);
        return takeObject(ret);
    }
    /**
     * Queue synchronization after durable provider-token rotation.
     * @param {string} product_id
     * @returns {Promise<void>}
     */
    receivingMarkTransportChanged(product_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_receivingMarkTransportChanged(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * All durable registrations as SCALE `Vec<ReceivingRegistration>`.
     * @returns {Promise<Uint8Array>}
     */
    receivingPending() {
        const ret = wasm.wasmsigninghostruntime_receivingPending(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Reserve display after grace and revalidation; returns SCALE `Option<ReceivingEvent>`.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<Uint8Array>}
     */
    receivingPrepareDisplay(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_receivingPrepareDisplay(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Revoke locally without waiting for remote transport.
     * @param {string} product_id
     * @returns {Promise<void>}
     */
    receivingRevoke(product_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_receivingRevoke(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * Acknowledge the exact durable local revision synchronized by transport.
     * @param {string} product_id
     * @param {bigint} revision
     * @returns {Promise<boolean>}
     */
    receivingSynchronized(product_id, revision) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_receivingSynchronized(this.__wbg_ptr, ptr0, len0, revision);
        return takeObject(ret);
    }
    /**
     * Validate a click without enqueueing activation; returns SCALE `Option<ReceivingEvent>`.
     * @param {string} product_id
     * @param {bigint} revision
     * @param {string} event_id
     * @returns {Promise<Uint8Array>}
     */
    receivingValidateActivation(product_id, revision, event_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(event_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_receivingValidateActivation(this.__wbg_ptr, ptr0, len0, revision, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Install freshly verified dotNS metadata only for the captured local activation.
     * @param {string} activation_id
     * @returns {Promise<any>}
     */
    refreshLocalIdentity(activation_id) {
        const ptr0 = passStringToWasm0(activation_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_refreshLocalIdentity(this.__wbg_ptr, ptr0, len0);
        return takeObject(ret);
    }
    /**
     * Re-read a product's stored authorization after another core changes it.
     * @param {string} product_id
     * @param {Uint8Array} payload
     * @returns {Promise<void>}
     */
    refreshPermissionAuthorization(product_id, payload) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArray8ToWasm0(payload, wasm.__wbindgen_export);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_refreshPermissionAuthorization(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        return takeObject(ret);
    }
    /**
     * Fetch the stack's descriptor now instead of when the copy is an hour
     * old. Returns at once. A status the fetch changes arrives through
     * `stackChanged`, and `stackStatus()` reads it at any time. Does nothing
     * for a test stack or without a `fetchStackDescriptor` callback.
     */
    refreshStack() {
        wasm.wasmsigninghostruntime_refreshStack(this.__wbg_ptr);
    }
    /**
     * Release one reference. The last one reports `"Stop"`, after which the
     * host may stop the worker; releasing with none held is a no-op, and so
     * is an id that is not a product id.
     * @param {string} raw_product_id
     */
    releaseWorker(raw_product_id) {
        const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.wasmsigninghostruntime_releaseWorker(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * Read the active local session's X25519 chat identity private key.
     * @returns {Uint8Array | undefined}
     */
    sessionChatIdentityKey() {
        try {
            const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
            wasm.wasmsigninghostruntime_sessionChatIdentityKey(retptr, this.__wbg_ptr);
            var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
            var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
            let v1;
            if (r0 !== 0) {
                v1 = getArrayU8FromWasm0(r0, r1).slice();
                wasm.__wbindgen_export4(r0, r1 * 1, 1);
            }
            return v1;
        } finally {
            wasm.__wbindgen_add_to_stack_pointer(16);
        }
    }
    /**
     * Answer resource allocation as granted without performing it.
     *
     * A test host serves suites that exercise allowance-dependent product
     * paths without an on-chain personhood identity. Nothing is allocated, so
     * a green run says the product handles a grant, not that a host would
     * have given one.
     *
     * Preimage submissions then stay in the core: the Bulletin allowance was
     * never authorized on chain, so a real `store` would be refused. The
     * product gets the content key back and reads the value from the core's
     * lookup cache, as after a landed submission.
     * @param {boolean} granted
     */
    setGrantAllowancesUnchecked(granted) {
        wasm.wasmsigninghostruntime_setGrantAllowancesUnchecked(this.__wbg_ptr, granted);
    }
    /**
     * Update a stored permission authorization status for a product.
     * @param {string} raw_product_id
     * @param {Uint8Array} payload
     * @param {string} status
     * @returns {Promise<void>}
     */
    setPermissionAuthorizationStatus(raw_product_id, payload, status) {
        const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArray8ToWasm0(payload, wasm.__wbindgen_export);
        const len1 = WASM_VECTOR_LEN;
        const ptr2 = passStringToWasm0(status, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len2 = WASM_VECTOR_LEN;
        const ret = wasm.wasmsigninghostruntime_setPermissionAuthorizationStatus(this.__wbg_ptr, ptr0, len0, ptr1, len1, ptr2, len2);
        return takeObject(ret);
    }
    /**
     * Keep preimage submissions in the core instead of the Bulletin chain.
     *
     * For a test host whose wallet answers allowances in-page: the Bulletin
     * allowance it hands out was never authorized on chain, so a real `store`
     * would be refused at dry-run. The product gets the content key back and
     * reads the value from the core's lookup cache, as after a landed
     * submission. A refused Bulletin allowance still refuses the submission.
     * @param {boolean} local
     */
    setSubmitPreimagesLocally(local) {
        wasm.wasmsigninghostruntime_setSubmitPreimagesLocally(this.__wbg_ptr, local);
    }
    /**
     * Answer these resource tags as refused, replacing any earlier set.
     *
     * A suite proving its product survives a refused resource needs that one
     * withheld while the rest stay granted. The tag is the
     * `AllocatableResource` variant name, so `SmartContractAllowance`
     * withholds every derivation index.
     * @param {string[]} tags
     */
    setWithheldResources(tags) {
        const ptr0 = passArrayJsValueToWasm0(tags, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.wasmsigninghostruntime_setWithheldResources(this.__wbg_ptr, ptr0, len0);
    }
    /**
     * The stack the runtime runs: `{ descriptor, generation, stale, expired,
     * restartRequired, lastRefresh? }`, the value the `stackChanged`
     * callback receives. `undefined` for a test stack.
     * @returns {any}
     */
    stackStatus() {
        const ret = wasm.wasmsigninghostruntime_stackStatus(this.__wbg_ptr);
        return takeObject(ret);
    }
    /**
     * Report that the product's worker stopped running without being asked
     * to. While references remain, `"Start"` is reported again to the
     * host's `requestWorkerTransition` callback. An id that is not a product
     * id is logged and dropped.
     * @param {string} product_id
     */
    workerExited(product_id) {
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.wasmsigninghostruntime_workerExited(this.__wbg_ptr, ptr0, len0);
    }
}
if (Symbol.dispose) WasmSigningHostRuntime.prototype[Symbol.dispose] = WasmSigningHostRuntime.prototype.free;

/**
 * Soft-derive a product account public key from a product's hard-subtree key
 * and a SCALE-encoded `DerivationIndex`.
 *
 * The index crosses encoded rather than as a number so the chain code stays
 * core-owned: a host that rebuilds it wrongly gets a valid-looking wrong
 * address rather than an error.
 * @param {Uint8Array} product_subtree_public_key
 * @param {Uint8Array} derivation_index
 * @returns {Uint8Array}
 */
export function deriveProductAccountPublicKey(product_subtree_public_key, derivation_index) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        const ptr0 = passArray8ToWasm0(product_subtree_public_key, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passArray8ToWasm0(derivation_index, wasm.__wbindgen_export);
        const len1 = WASM_VECTOR_LEN;
        wasm.deriveProductAccountPublicKey(retptr, ptr0, len0, ptr1, len1);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeObject(r2);
        }
        var v3 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export4(r0, r1 * 1, 1);
        return v3;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Derive a product's hard-subtree public key from a session's root entropy.
 *
 * Pure: no runtime and no session, so a test harness can work out the address
 * a product will be given before it starts a host. The entropy is the same 32
 * bytes `activateLocalSession` takes.
 * @param {Uint8Array} root_entropy
 * @param {string} raw_product_id
 * @returns {Uint8Array}
 */
export function deriveProductSubtreePublicKey(root_entropy, raw_product_id) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        const ptr0 = passArray8ToWasm0(root_entropy, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        wasm.deriveProductSubtreePublicKey(retptr, ptr0, len0, ptr1, len1);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        if (r3) {
            throw takeObject(r2);
        }
        var v3 = getArrayU8FromWasm0(r0, r1).slice();
        wasm.__wbindgen_export4(r0, r1 * 1, 1);
        return v3;
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Strictly decode a SCALE-encoded core-storage key for host storage policy.
 * @param {Uint8Array} encoded
 * @returns {any}
 */
export function describeCoreStorageKey(encoded) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        const ptr0 = passArray8ToWasm0(encoded, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.describeCoreStorageKey(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        if (r2) {
            throw takeObject(r1);
        }
        return takeObject(r0);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

/**
 * Whether `productId` is a first-party product with host-provided default
 * remote grants. Device permissions still need the OS grant, and protected
 * validator custody still requires explicit consent.
 *
 * Hosts mediating product network access can use this check before storage.
 *
 * Normalizes before matching, and answers `false` for an id that does not
 * normalize, so an unknown spelling is never read as trusted.
 * @param {string} raw_product_id
 * @returns {boolean}
 */
export function hasTrustedRemotePermissions(raw_product_id) {
    const ptr0 = passStringToWasm0(raw_product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.hasTrustedRemotePermissions(ptr0, len0);
    return ret !== 0;
}

/**
 * Validate and normalize an identifier before the host stores it.
 * @param {string} value
 * @returns {string}
 */
export function parseProductId(value) {
    let deferred3_0;
    let deferred3_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        const ptr0 = passStringToWasm0(value, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        wasm.parseProductId(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr2 = r0;
        var len2 = r1;
        if (r3) {
            ptr2 = 0; len2 = 0;
            throw takeObject(r2);
        }
        deferred3_0 = ptr2;
        deferred3_1 = len2;
        return getStringFromWasm0(ptr2, len2);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export4(deferred3_0, deferred3_1, 1);
    }
}

/**
 * Format a product account public key as the SS58 address host-spec C.6
 * mandates, so hosts do not each pick a prefix.
 * @param {Uint8Array} public_key
 * @returns {string}
 */
export function productAccountAddress(public_key) {
    let deferred3_0;
    let deferred3_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        const ptr0 = passArray8ToWasm0(public_key, wasm.__wbindgen_export);
        const len0 = WASM_VECTOR_LEN;
        wasm.productAccountAddress(retptr, ptr0, len0);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr2 = r0;
        var len2 = r1;
        if (r3) {
            ptr2 = 0; len2 = 0;
            throw takeObject(r2);
        }
        deferred3_0 = ptr2;
        deferred3_1 = len2;
        return getStringFromWasm0(ptr2, len2);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export4(deferred3_0, deferred3_1, 1);
    }
}

/**
 * The key the host stores `product_id`'s storage entry `key` under.
 *
 * Pure, so a test host can seed an entry where the core will read it without
 * rebuilding the core's namespacing or its product id normalization.
 * @param {string} product_id
 * @param {string} key
 * @returns {string}
 */
export function productStorageKey(product_id, key) {
    let deferred4_0;
    let deferred4_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        const ptr0 = passStringToWasm0(product_id, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(key, wasm.__wbindgen_export, wasm.__wbindgen_export2);
        const len1 = WASM_VECTOR_LEN;
        wasm.productStorageKey(retptr, ptr0, len0, ptr1, len1);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        var r2 = getDataViewMemory0().getInt32(retptr + 4 * 2, true);
        var r3 = getDataViewMemory0().getInt32(retptr + 4 * 3, true);
        var ptr3 = r0;
        var len3 = r1;
        if (r3) {
            ptr3 = 0; len3 = 0;
            throw takeObject(r2);
        }
        deferred4_0 = ptr3;
        deferred4_1 = len3;
        return getStringFromWasm0(ptr3, len3);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export4(deferred4_0, deferred4_1, 1);
    }
}

/**
 * The ring-VRF member for `entropy`, derived through the module this core
 * loads on demand.
 *
 * For test hosts: it shows the core finds `truapi_verifiable` beside it and accepts
 * the build it pins, which no product call reaches without a chain.
 * @param {Uint8Array} entropy
 * @returns {Promise<Uint8Array>}
 */
export function ringVrfMember(entropy) {
    const ptr0 = passArray8ToWasm0(entropy, wasm.__wbindgen_export);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.ringVrfMember(ptr0, len0);
    return takeObject(ret);
}

/**
 * Set the live log level (`off`/`error`/`warn`/`info`/`debug`/`trace`).
 * Hosts may call this during boot, or again at any time to re-tune verbosity.
 * Unknown values are parsed as `off`.
 * @param {string} level
 */
export function setLogLevel(level) {
    const ptr0 = passStringToWasm0(level, wasm.__wbindgen_export, wasm.__wbindgen_export2);
    const len0 = WASM_VECTOR_LEN;
    wasm.setLogLevel(ptr0, len0);
}

/**
 * This core's wire-contract fingerprint, for a host to stamp on each debug
 * envelope it forwards to the debugger.
 *
 * The frames a web host taps are encoded by *this* core, so the identity the
 * debugger checks has to come from here. A host that stamped its JS client's
 * hash instead would attest to a table it did not encode with: `dist/wasm/web/`
 * is a hand-built, gitignored artifact, so a stale core paired with a fresh
 * client would pass the identity check while emitting frames from a different
 * contract - exactly the silent mis-decode the fingerprint exists to stop.
 * @returns {string}
 */
export function wireSchemaHash() {
    let deferred1_0;
    let deferred1_1;
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        wasm.wireSchemaHash(retptr);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        deferred1_0 = r0;
        deferred1_1 = r1;
        return getStringFromWasm0(r0, r1);
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
        wasm.__wbindgen_export4(deferred1_0, deferred1_1, 1);
    }
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg___wbindgen_boolean_get_fa956cfa2d1bd751: function(arg0) {
            const v = getObject(arg0);
            const ret = typeof(v) === 'boolean' ? v : undefined;
            return isLikeNone(ret) ? 0xFFFFFF : ret ? 1 : 0;
        },
        __wbg___wbindgen_debug_string_c25d447a39f5578f: function(arg0, arg1) {
            const ret = debugString(getObject(arg1));
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_is_function_1ff95bcc5517c252: function(arg0) {
            const ret = typeof(getObject(arg0)) === 'function';
            return ret;
        },
        __wbg___wbindgen_is_null_ea9085d691f535d3: function(arg0) {
            const ret = getObject(arg0) === null;
            return ret;
        },
        __wbg___wbindgen_is_object_a27215656b807791: function(arg0) {
            const val = getObject(arg0);
            const ret = typeof(val) === 'object' && val !== null;
            return ret;
        },
        __wbg___wbindgen_is_string_ea5e6cc2e4141dfe: function(arg0) {
            const ret = typeof(getObject(arg0)) === 'string';
            return ret;
        },
        __wbg___wbindgen_is_undefined_c05833b95a3cf397: function(arg0) {
            const ret = getObject(arg0) === undefined;
            return ret;
        },
        __wbg___wbindgen_string_get_b0ca35b86a603356: function(arg0, arg1) {
            const obj = getObject(arg1);
            const ret = typeof(obj) === 'string' ? obj : undefined;
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_throw_344f42d3211c4765: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg__wbg_cb_unref_fffb441def202758: function(arg0) {
            getObject(arg0)._wbg_cb_unref();
        },
        __wbg_alias_b199696192c0a515: function(arg0, arg1, arg2, arg3, arg4) {
            const ret = alias(getArrayU8FromWasm0(arg1, arg2), getArrayU8FromWasm0(arg3, arg4));
            const ptr1 = passArray8ToWasm0(ret, wasm.__wbindgen_export);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg_apply_3ac86a26fdb56c05: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = getObject(arg0).apply(getObject(arg1), getObject(arg2));
            return addHeapObject(ret);
        }, arguments); },
        __wbg_call_44b7209e1e252e6a: function() { return handleError(function (arg0, arg1, arg2, arg3, arg4) {
            const ret = getObject(arg0).call(getObject(arg1), getObject(arg2), getObject(arg3), getObject(arg4));
            return addHeapObject(ret);
        }, arguments); },
        __wbg_call_8a2dd23819f8a60a: function() { return handleError(function (arg0, arg1) {
            const ret = getObject(arg0).call(getObject(arg1));
            return addHeapObject(ret);
        }, arguments); },
        __wbg_call_a6e5c5dce5018821: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = getObject(arg0).call(getObject(arg1), getObject(arg2));
            return addHeapObject(ret);
        }, arguments); },
        __wbg_call_e3b662382210db98: function() { return handleError(function (arg0, arg1, arg2, arg3) {
            const ret = getObject(arg0).call(getObject(arg1), getObject(arg2), getObject(arg3));
            return addHeapObject(ret);
        }, arguments); },
        __wbg_clearTimeout_3629d6209dfcc46e: function(arg0) {
            const ret = clearTimeout(takeObject(arg0));
            return addHeapObject(ret);
        },
        __wbg_crypto_38df2bab126b63dc: function(arg0) {
            const ret = getObject(arg0).crypto;
            return addHeapObject(ret);
        },
        __wbg_debug_87fd9b1a625b7efb: function(arg0) {
            console.debug(getObject(arg0));
        },
        __wbg_error_744744ff0c9861e6: function(arg0) {
            console.error(getObject(arg0));
        },
        __wbg_error_a6fa202b58aa1cd3: function(arg0, arg1) {
            let deferred0_0;
            let deferred0_1;
            try {
                deferred0_0 = arg0;
                deferred0_1 = arg1;
                console.error(getStringFromWasm0(arg0, arg1));
            } finally {
                wasm.__wbindgen_export4(deferred0_0, deferred0_1, 1);
            }
        },
        __wbg_getRandomValues_c44a50d8cfdaebeb: function() { return handleError(function (arg0, arg1) {
            getObject(arg0).getRandomValues(getObject(arg1));
        }, arguments); },
        __wbg_get_78f252d074a84d0b: function() { return handleError(function (arg0, arg1) {
            const ret = Reflect.get(getObject(arg0), getObject(arg1));
            return addHeapObject(ret);
        }, arguments); },
        __wbg_get_unchecked_6e0ad6d2a41b06f6: function(arg0, arg1) {
            const ret = getObject(arg0)[arg1 >>> 0];
            return addHeapObject(ret);
        },
        __wbg_info_eadbe775a8e2e9eb: function(arg0) {
            console.info(getObject(arg0));
        },
        __wbg_instanceof_Error_1fdac9f13a8181ba: function(arg0) {
            let result;
            try {
                result = getObject(arg0) instanceof Error;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Promise_4cb210c0b8f8c959: function(arg0) {
            let result;
            try {
                result = getObject(arg0) instanceof Promise;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Uint8Array_309b927aaf7a3fc7: function(arg0) {
            let result;
            try {
                result = getObject(arg0) instanceof Uint8Array;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_length_1f0964f4a5e2c6d8: function(arg0) {
            const ret = getObject(arg0).length;
            return ret;
        },
        __wbg_length_370319915dc99107: function(arg0) {
            const ret = getObject(arg0).length;
            return ret;
        },
        __wbg_member_2b73540ed22585b6: function(arg0, arg1, arg2) {
            const ret = member(getArrayU8FromWasm0(arg1, arg2));
            const ptr1 = passArray8ToWasm0(ret, wasm.__wbindgen_export);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg_message_8326fb1d549bebc5: function(arg0) {
            const ret = getObject(arg0).message;
            return addHeapObject(ret);
        },
        __wbg_msCrypto_bd5a034af96bcba6: function(arg0) {
            const ret = getObject(arg0).msCrypto;
            return addHeapObject(ret);
        },
        __wbg_new_227d7c05414eb861: function() {
            const ret = new Error();
            return addHeapObject(ret);
        },
        __wbg_new_32b398fb48b6d94a: function() {
            const ret = new Array();
            return addHeapObject(ret);
        },
        __wbg_new_b667d279fd5aa943: function(arg0, arg1) {
            const ret = new Error(getStringFromWasm0(arg0, arg1));
            return addHeapObject(ret);
        },
        __wbg_new_da52cf8fe3429cb2: function() {
            const ret = new Object();
            return addHeapObject(ret);
        },
        __wbg_new_from_slice_77cdfb7977362f3c: function(arg0, arg1) {
            const ret = new Uint8Array(getArrayU8FromWasm0(arg0, arg1));
            return addHeapObject(ret);
        },
        __wbg_new_typed_1824d93f294193e5: function(arg0, arg1) {
            try {
                var state0 = {a: arg0, b: arg1};
                var cb0 = (arg0, arg1) => {
                    const a = state0.a;
                    state0.a = 0;
                    try {
                        return __wasm_bindgen_func_elem_16963(a, state0.b, arg0, arg1);
                    } finally {
                        state0.a = a;
                    }
                };
                const ret = new Promise(cb0);
                return addHeapObject(ret);
            } finally {
                state0.a = 0;
            }
        },
        __wbg_new_with_length_e6785c33c8e4cce8: function(arg0) {
            const ret = new Uint8Array(arg0 >>> 0);
            return addHeapObject(ret);
        },
        __wbg_node_84ea875411254db1: function(arg0) {
            const ret = getObject(arg0).node;
            return addHeapObject(ret);
        },
        __wbg_now_86c0d4ba3fa605b8: function() {
            const ret = Date.now();
            return ret;
        },
        __wbg_now_e7c6795a7f81e10f: function(arg0) {
            const ret = getObject(arg0).now();
            return ret;
        },
        __wbg_parse_1c0d8a8656d7e016: function() { return handleError(function (arg0, arg1) {
            const ret = JSON.parse(getStringFromWasm0(arg0, arg1));
            return addHeapObject(ret);
        }, arguments); },
        __wbg_performance_3fcf6e32a7e1ed0a: function(arg0) {
            const ret = getObject(arg0).performance;
            return addHeapObject(ret);
        },
        __wbg_process_44c7a14e11e9f69e: function(arg0) {
            const ret = getObject(arg0).process;
            return addHeapObject(ret);
        },
        __wbg_prototypesetcall_4770620bbe4688a0: function(arg0, arg1, arg2) {
            Uint8Array.prototype.set.call(getArrayU8FromWasm0(arg0, arg1), getObject(arg2));
        },
        __wbg_prove_3b98a04b6acbe861: function(arg0, arg1, arg2, arg3, arg4, arg5, arg6, arg7, arg8, arg9, arg10, arg11) {
            const ret = prove(getArrayU8FromWasm0(arg1, arg2), arg3 >>> 0, getArrayU8FromWasm0(arg4, arg5), getArrayU8FromWasm0(arg6, arg7), getArrayU8FromWasm0(arg8, arg9), getArrayU8FromWasm0(arg10, arg11));
            const ptr1 = passArray8ToWasm0(ret, wasm.__wbindgen_export);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg_push_d2ae3af0c1217ae6: function(arg0, arg1) {
            const ret = getObject(arg0).push(getObject(arg1));
            return ret;
        },
        __wbg_queueMicrotask_0ab5b2d2393e99b9: function(arg0) {
            const ret = getObject(arg0).queueMicrotask;
            return addHeapObject(ret);
        },
        __wbg_queueMicrotask_6a09b7bc46549209: function(arg0) {
            queueMicrotask(getObject(arg0));
        },
        __wbg_randomFillSync_6c25eac9869eb53c: function() { return handleError(function (arg0, arg1) {
            getObject(arg0).randomFillSync(takeObject(arg1));
        }, arguments); },
        __wbg_read_b519f5c98e7da109: function() {
            const ret = read();
            return addHeapObject(ret);
        },
        __wbg_require_b4edbdcf3e2a1ef0: function() { return handleError(function () {
            const ret = module.require;
            return addHeapObject(ret);
        }, arguments); },
        __wbg_resolve_2191a4dfe481c25b: function(arg0) {
            const ret = Promise.resolve(getObject(arg0));
            return addHeapObject(ret);
        },
        __wbg_setTimeout_56bcdccbad22fd44: function() { return handleError(function (arg0, arg1) {
            const ret = setTimeout(getObject(arg0), arg1);
            return addHeapObject(ret);
        }, arguments); },
        __wbg_set_8535240470bf2500: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = Reflect.set(getObject(arg0), getObject(arg1), getObject(arg2));
            return ret;
        }, arguments); },
        __wbg_sign_a09c51ae5197454c: function(arg0, arg1, arg2, arg3, arg4) {
            const ret = sign(getArrayU8FromWasm0(arg1, arg2), getArrayU8FromWasm0(arg3, arg4));
            const ptr1 = passArray8ToWasm0(ret, wasm.__wbindgen_export);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg_stack_3b0d974bbf31e44f: function(arg0, arg1) {
            const ret = getObject(arg1).stack;
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_export, wasm.__wbindgen_export2);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32(arg0 + 4 * 1, len1, true);
            getDataViewMemory0().setInt32(arg0 + 4 * 0, ptr1, true);
        },
        __wbg_start_726f55dbba58e077: function(arg0) {
            const ret = start(getObject(arg0));
            return addHeapObject(ret);
        },
        __wbg_static_accessor_GLOBAL_4ef717fb391d88b7: function() {
            const ret = typeof global === 'undefined' ? null : global;
            return isLikeNone(ret) ? 0 : addHeapObject(ret);
        },
        __wbg_static_accessor_GLOBAL_THIS_8d1badc68b5a74f4: function() {
            const ret = typeof globalThis === 'undefined' ? null : globalThis;
            return isLikeNone(ret) ? 0 : addHeapObject(ret);
        },
        __wbg_static_accessor_SELF_146583524fe1469b: function() {
            const ret = typeof self === 'undefined' ? null : self;
            return isLikeNone(ret) ? 0 : addHeapObject(ret);
        },
        __wbg_static_accessor_WINDOW_f2829a2234d7819e: function() {
            const ret = typeof window === 'undefined' ? null : window;
            return isLikeNone(ret) ? 0 : addHeapObject(ret);
        },
        __wbg_subarray_3ed232c8a6baee09: function(arg0, arg1, arg2) {
            const ret = getObject(arg0).subarray(arg1 >>> 0, arg2 >>> 0);
            return addHeapObject(ret);
        },
        __wbg_then_16d107c451e9905d: function(arg0, arg1, arg2) {
            const ret = getObject(arg0).then(getObject(arg1), getObject(arg2));
            return addHeapObject(ret);
        },
        __wbg_then_6ec10ae38b3e92f7: function(arg0, arg1) {
            const ret = getObject(arg0).then(getObject(arg1));
            return addHeapObject(ret);
        },
        __wbg_versions_276b2795b1c6a219: function(arg0) {
            const ret = getObject(arg0).versions;
            return addHeapObject(ret);
        },
        __wbg_warn_b1370d804fa3e259: function(arg0) {
            console.warn(getObject(arg0));
        },
        __wbg_wasmpairinghostruntime_new: function(arg0) {
            const ret = WasmPairingHostRuntime.__wrap(arg0);
            return addHeapObject(ret);
        },
        __wbg_wasmproductruntime_new: function(arg0) {
            const ret = WasmProductRuntime.__wrap(arg0);
            return addHeapObject(ret);
        },
        __wbg_wasmsigninghostruntime_new: function(arg0) {
            const ret = WasmSigningHostRuntime.__wrap(arg0);
            return addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000001: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [Externref], shim_idx: 150, ret: Unit, inner_ret: Some(Unit) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, __wasm_bindgen_func_elem_7296);
            return addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000002: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [Externref], shim_idx: 560, ret: Result(Unit), inner_ret: Some(Result(Unit)) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, __wasm_bindgen_func_elem_16907);
            return addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000003: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [], shim_idx: 148, ret: Result(Unit), inner_ret: Some(Result(Unit)) }, mutable: false }) -> Externref`.
            const ret = makeClosure(arg0, arg1, __wasm_bindgen_func_elem_7290);
            return addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000004: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [], shim_idx: 219, ret: Unit, inner_ret: Some(Unit) }, mutable: true }) -> Externref`.
            const ret = makeMutClosure(arg0, arg1, __wasm_bindgen_func_elem_16775);
            return addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000005: function(arg0, arg1) {
            // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [], shim_idx: 3, ret: Unit, inner_ret: Some(Unit) }, mutable: false }) -> Externref`.
            const ret = makeClosure(arg0, arg1, __wasm_bindgen_func_elem_7293);
            return addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000006: function(arg0) {
            // Cast intrinsic for `F64 -> Externref`.
            const ret = arg0;
            return addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000007: function(arg0, arg1) {
            // Cast intrinsic for `Ref(Slice(U8)) -> NamedExternref("Uint8Array")`.
            const ret = getArrayU8FromWasm0(arg0, arg1);
            return addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000008: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return addHeapObject(ret);
        },
        __wbindgen_cast_0000000000000009: function(arg0) {
            // Cast intrinsic for `U64 -> Externref`.
            const ret = BigInt.asUintN(64, arg0);
            return addHeapObject(ret);
        },
        __wbindgen_cast_000000000000000a: function(arg0, arg1) {
            var v0 = getArrayU8FromWasm0(arg0, arg1).slice();
            wasm.__wbindgen_export4(arg0, arg1 * 1, 1);
            // Cast intrinsic for `Vector(U8) -> Externref`.
            const ret = v0;
            return addHeapObject(ret);
        },
        __wbindgen_object_clone_ref: function(arg0) {
            const ret = getObject(arg0);
            return addHeapObject(ret);
        },
        __wbindgen_object_drop_ref: function(arg0) {
            takeObject(arg0);
        },
    };
    return {
        __proto__: null,
        "./truapi_server_bg.js": import0,
    };
}

function __wasm_bindgen_func_elem_16775(arg0, arg1) {
    wasm.__wasm_bindgen_func_elem_16775(arg0, arg1);
}

function __wasm_bindgen_func_elem_7293(arg0, arg1) {
    wasm.__wasm_bindgen_func_elem_7293(arg0, arg1);
}

function __wasm_bindgen_func_elem_7296(arg0, arg1, arg2) {
    wasm.__wasm_bindgen_func_elem_7296(arg0, arg1, addHeapObject(arg2));
}

function __wasm_bindgen_func_elem_7290(arg0, arg1) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        wasm.__wasm_bindgen_func_elem_7290(retptr, arg0, arg1);
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeObject(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

function __wasm_bindgen_func_elem_16907(arg0, arg1, arg2) {
    try {
        const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
        wasm.__wasm_bindgen_func_elem_16907(retptr, arg0, arg1, addHeapObject(arg2));
        var r0 = getDataViewMemory0().getInt32(retptr + 4 * 0, true);
        var r1 = getDataViewMemory0().getInt32(retptr + 4 * 1, true);
        if (r1) {
            throw takeObject(r0);
        }
    } finally {
        wasm.__wbindgen_add_to_stack_pointer(16);
    }
}

function __wasm_bindgen_func_elem_16963(arg0, arg1, arg2, arg3) {
    wasm.__wasm_bindgen_func_elem_16963(arg0, arg1, addHeapObject(arg2), addHeapObject(arg3));
}

const WasmNotificationReceiverFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmnotificationreceiver_free(ptr, 1));
const WasmPairingHostRuntimeFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmpairinghostruntime_free(ptr, 1));
const WasmProductRuntimeFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmproductruntime_free(ptr, 1));
const WasmRendererSubscriptionFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmrenderersubscription_free(ptr, 1));
const WasmSigningHostRuntimeFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmsigninghostruntime_free(ptr, 1));

function addHeapObject(obj) {
    if (heap_next === heap.length) heap.push(heap.length + 1);
    const idx = heap_next;
    heap_next = heap[idx];

    heap[idx] = obj;
    return idx;
}

const CLOSURE_DTORS = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(state => wasm.__wbindgen_export5(state.a, state.b));

function debugString(val) {
    // primitive types
    const type = typeof val;
    if (type == 'number' || type == 'boolean' || val == null) {
        return  `${val}`;
    }
    if (type == 'string') {
        return `"${val}"`;
    }
    if (type == 'symbol') {
        const description = val.description;
        if (description == null) {
            return 'Symbol';
        } else {
            return `Symbol(${description})`;
        }
    }
    if (type == 'function') {
        const name = val.name;
        if (typeof name == 'string' && name.length > 0) {
            return `Function(${name})`;
        } else {
            return 'Function';
        }
    }
    // objects
    if (Array.isArray(val)) {
        const length = val.length;
        let debug = '[';
        if (length > 0) {
            debug += debugString(val[0]);
        }
        for(let i = 1; i < length; i++) {
            debug += ', ' + debugString(val[i]);
        }
        debug += ']';
        return debug;
    }
    // Test for built-in
    const builtInMatches = /\[object ([^\]]+)\]/.exec(toString.call(val));
    let className;
    if (builtInMatches && builtInMatches.length > 1) {
        className = builtInMatches[1];
    } else {
        // Failed to match the standard '[object ClassName]'
        return toString.call(val);
    }
    if (className == 'Object') {
        // we're a user defined class or Object
        // JSON.stringify avoids problems with cycles, and is generally much
        // easier than looping through ownProperties of `val`.
        try {
            return 'Object(' + JSON.stringify(val) + ')';
        } catch (_) {
            return 'Object';
        }
    }
    // errors
    if (val instanceof Error) {
        return `${val.name}: ${val.message}\n${val.stack}`;
    }
    // TODO we could test for more things here, like `Set`s and `Map`s.
    return className;
}

function dropObject(idx) {
    if (idx < 1028) return;
    heap[idx] = heap_next;
    heap_next = idx;
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

function getStringFromWasm0(ptr, len) {
    return decodeText(ptr >>> 0, len);
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function getObject(idx) { return heap[idx]; }

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        wasm.__wbindgen_export3(addHeapObject(e));
    }
}

let heap = new Array(1024).fill(undefined);
heap.push(undefined, null, true, false);

let heap_next = heap.length;

function isLikeNone(x) {
    return x === undefined || x === null;
}

function makeClosure(arg0, arg1, f) {
    const state = { a: arg0, b: arg1, cnt: 1 };
    const real = (...args) => {

        // First up with a closure we increment the internal reference
        // count. This ensures that the Rust closure environment won't
        // be deallocated while we're invoking it.
        state.cnt++;
        try {
            return f(state.a, state.b, ...args);
        } finally {
            real._wbg_cb_unref();
        }
    };
    real._wbg_cb_unref = () => {
        if (--state.cnt === 0) {
            wasm.__wbindgen_export5(state.a, state.b);
            state.a = 0;
            CLOSURE_DTORS.unregister(state);
        }
    };
    CLOSURE_DTORS.register(real, state, state);
    return real;
}

function makeMutClosure(arg0, arg1, f) {
    const state = { a: arg0, b: arg1, cnt: 1 };
    const real = (...args) => {

        // First up with a closure we increment the internal reference
        // count. This ensures that the Rust closure environment won't
        // be deallocated while we're invoking it.
        state.cnt++;
        const a = state.a;
        state.a = 0;
        try {
            return f(a, state.b, ...args);
        } finally {
            state.a = a;
            real._wbg_cb_unref();
        }
    };
    real._wbg_cb_unref = () => {
        if (--state.cnt === 0) {
            wasm.__wbindgen_export5(state.a, state.b);
            state.a = 0;
            CLOSURE_DTORS.unregister(state);
        }
    };
    CLOSURE_DTORS.register(real, state, state);
    return real;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArrayJsValueToWasm0(array, malloc) {
    const ptr = malloc(array.length * 4, 4) >>> 0;
    const mem = getDataViewMemory0();
    for (let i = 0; i < array.length; i++) {
        mem.setUint32(ptr + 4 * i, addHeapObject(array[i]), true);
    }
    WASM_VECTOR_LEN = array.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeObject(idx) {
    const ret = getObject(idx);
    dropObject(idx);
    return ret;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(ptr, len) {
    numBytesDecoded += len;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
        cachedTextDecoder.decode();
        numBytesDecoded = len;
    }
    return cachedTextDecoder.decode(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedDataViewMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = module.ok && expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;


    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('truapi_server_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
