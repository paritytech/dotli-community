import type { ProductId } from "@parity/truapi";
import type { WorkerEngine, TrUApiProductProvider } from "../runtime.js";
import type { MainToWorker } from "../worker-protocol.js";
/** Keeps page-side engine resources addressed to the exact attempt that owns them. */
export declare class WebWorkerInstances {
    private readonly engine;
    private readonly post;
    private readonly nextCoreId;
    private readonly openCore;
    private readonly cancelOpen;
    private readonly instances;
    constructor(engine: WorkerEngine | undefined, post: (msg: MainToWorker) => void, nextCoreId: () => number, openCore: (product: ProductId, id: bigint, coreId: number) => Promise<TrUApiProductProvider>, cancelOpen: (coreId: number) => void);
    start(productId: ProductId, id: bigint): void;
    stop(id: bigint): void;
    close(): void;
}
