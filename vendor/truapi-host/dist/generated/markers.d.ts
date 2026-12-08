/** How loud an exported marker is once a host's logger has it. */
export type MarkerSeverity = "info" | "warn" | "error";
/** Whether a marker may leave the device, and at what severity if it may. */
export type MarkerClass = {
    readonly kind: "local";
} | {
    readonly kind: "export";
    readonly severity: MarkerSeverity;
};
/**
 * Every marker the core may address to a host, keyed by its dotted target.
 *
 * A host reads this once and looks up each marker it is handed. A
 * target this map does not hold stays on the device, because nothing
 * has said what its detail carries.
 */
export declare const CORE_MARKERS: ReadonlyMap<string, MarkerClass>;
