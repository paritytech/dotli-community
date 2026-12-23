const done = { done: true, value: undefined };
/** One collection of the Rust manager's state updates for a product. */
export class WorkerObservation {
    unsubscribe;
    buffered = [];
    pending = [];
    closed = false;
    constructor(unsubscribe) {
        this.unsubscribe = unsubscribe;
    }
    publish(state) {
        if (this.closed)
            return;
        const read = this.pending.shift();
        if (read)
            read({ done: false, value: state });
        else
            this.buffered.push(state);
    }
    async next() {
        const value = this.buffered.shift();
        if (value)
            return { done: false, value };
        if (this.closed)
            return done;
        return new Promise((resolve) => this.pending.push(resolve));
    }
    finish() {
        if (this.closed)
            return;
        this.closed = true;
        for (const read of this.pending.splice(0))
            read(done);
        this.unsubscribe();
    }
    close() {
        this.buffered.length = 0;
        this.finish();
    }
    async return() {
        this.close();
        return done;
    }
}
