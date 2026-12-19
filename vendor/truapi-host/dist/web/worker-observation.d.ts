import type { WorkerExecutionState } from "../runtime.js";
/** One collection of the Rust manager's state updates for a product. */
export declare class WorkerObservation implements AsyncIterator<WorkerExecutionState> {
    private readonly unsubscribe;
    private readonly buffered;
    private readonly pending;
    private closed;
    constructor(unsubscribe: () => void);
    publish(state: WorkerExecutionState): void;
    next(): Promise<IteratorResult<WorkerExecutionState>>;
    finish(): void;
    close(): void;
    return(): Promise<IteratorResult<WorkerExecutionState>>;
}
