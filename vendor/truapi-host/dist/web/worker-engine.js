import { errorMessage } from "../error.js";
const closed = () => new Error("worker execution is closed");
/** Keeps page-side engine resources addressed to the exact attempt that owns them. */
export class WebWorkerInstances {
    engine;
    post;
    nextCoreId;
    openCore;
    cancelOpen;
    instances = new Map();
    constructor(engine, post, nextCoreId, openCore, cancelOpen) {
        this.engine = engine;
        this.post = post;
        this.nextCoreId = nextCoreId;
        this.openCore = openCore;
        this.cancelOpen = cancelOpen;
    }
    start(productId, id) {
        if (this.instances.has(id))
            return;
        const entry = {};
        this.instances.set(id, entry);
        const active = () => this.instances.get(id) === entry;
        const attempt = {
            productId,
            openExecution: async () => {
                if (!active())
                    throw closed();
                if (entry.coreId !== undefined)
                    throw new Error("worker execution was already opened");
                entry.coreId = this.nextCoreId();
                const provider = await this.openCore(productId, id, entry.coreId);
                if (!active()) {
                    provider.dispose();
                    throw closed();
                }
                entry.provider = provider;
                return provider;
            },
            moduleStarted: () => {
                if (active())
                    this.post({ kind: "moduleStarted", attemptId: id });
            },
            failed: (reason) => {
                if (active())
                    this.post({ kind: "workerFailed", attemptId: id, reason });
            },
        };
        if (!this.engine) {
            attempt.failed("no worker engine was supplied");
            return;
        }
        try {
            const launch = this.engine.start(attempt);
            if (typeof launch?.stop !== "function")
                throw new Error("worker engine start must return a launch with stop()");
            if (active())
                entry.launch = launch;
            else
                stopLaunch(launch);
        }
        catch (error) {
            attempt.failed(errorMessage(error));
        }
    }
    stop(id) {
        const entry = this.instances.get(id);
        if (!entry)
            return;
        this.instances.delete(id);
        if (entry.coreId !== undefined)
            this.cancelOpen(entry.coreId);
        try {
            entry.provider?.dispose();
        }
        catch (error) {
            console.warn("[truapi worker] provider disposal failed:", error);
        }
        if (entry.launch)
            stopLaunch(entry.launch);
    }
    close() {
        for (const id of this.instances.keys())
            this.stop(id);
    }
}
function stopLaunch(launch) {
    try {
        launch.stop();
    }
    catch (error) {
        console.warn("[truapi worker] engine stop failed:", error);
    }
}
