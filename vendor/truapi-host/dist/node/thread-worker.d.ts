/**
 * A worker thread behind the Web Worker interface, so the host driver the web
 * entry uses runs a Node thread unchanged.
 */
export declare class ThreadWorker extends EventTarget {
    #private;
    constructor(entry: URL);
    addEventListener(type: string, listener: EventListenerOrEventListenerObject | null, options?: AddEventListenerOptions | boolean): void;
    removeEventListener(type: string, listener: EventListenerOrEventListenerObject | null, options?: EventListenerOptions | boolean): void;
    postMessage(message: unknown, transfer?: Transferable[]): void;
    terminate(): void;
}
