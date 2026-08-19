type Handler = (...args: unknown[]) => void;

export class EventBus {
    private static handlers = new Map<string, Set<Handler>>();

    static on(name: string, handler: Handler): void {
        let set = this.handlers.get(name);
        if (!set) {
            set = new Set<Handler>();
            this.handlers.set(name, set);
        }
        set.add(handler);
    }

    static off(name: string, handler: Handler): void {
        this.handlers.get(name)?.delete(handler);
    }

    static emit(name: string, ...args: unknown[]): void {
        this.handlers.get(name)?.forEach(h => h(...args));
    }

    static clear(): void {
        this.handlers.clear();
    }
}
