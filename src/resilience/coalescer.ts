export class RequestCoalescer {
  private readonly debounceMs: number;
  private readonly maxConcurrency: number;
  private readonly timers = new Map<string, NodeJS.Timeout>();
  private readonly inFlight = new Set<string>();
  private readonly queue: string[] = [];
  private handler?: (file: string) => Promise<void>;

  constructor(debounceMs = 600, maxConcurrency = 3) {
    this.debounceMs = debounceMs;
    this.maxConcurrency = maxConcurrency;
  }

  public setHandler(handler: (file: string) => Promise<void>): void {
    this.handler = handler;
  }

  public schedule(file: string): void {
    const existing = this.timers.get(file);
    if (existing) {
      clearTimeout(existing);
    }

    const timer = setTimeout(() => {
      this.timers.delete(file);
      this.enqueue(file);
    }, this.debounceMs);

    this.timers.set(file, timer);
  }

  private enqueue(file: string): void {
    if (this.inFlight.has(file)) {
      if (!this.queue.includes(file)) {
        this.queue.push(file);
      }
      return;
    }

    if (this.inFlight.size >= this.maxConcurrency) {
      if (!this.queue.includes(file)) {
        this.queue.push(file);
      }
      return;
    }

    this.dispatch(file);
  }

  private async dispatch(file: string): Promise<void> {
    if (!this.handler) return;
    this.inFlight.add(file);

    try {
      await this.handler(file);
    } finally {
      this.inFlight.delete(file);
      if (this.queue.length > 0) {
        const next = this.queue.shift();
        if (next) this.dispatch(next);
      }
    }
  }

  public cancelAll(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this.queue.length = 0;
  }
}
