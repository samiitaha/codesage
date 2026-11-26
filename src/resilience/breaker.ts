import { Errors, Result, err } from '../errors/types.js';

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface CircuitBreakerOptions {
  failureThreshold?: number; // consecutive failures before tripping
  resetTimeoutMs?: number;   // time before attempting half-open
  timeoutMs?: number;        // per-call timeout
}

export class CircuitBreaker {
  private state: CircuitState = 'CLOSED';
  private failureCount = 0;
  private nextAttempt: number = 0;
  private readonly failureThreshold: number;
  private readonly resetTimeoutMs: number;

  constructor(options: CircuitBreakerOptions = {}) {
    this.failureThreshold = options.failureThreshold ?? 3;
    this.resetTimeoutMs = options.resetTimeoutMs ?? 25000;
  }

  public getState(): CircuitState {
    if (this.state === 'OPEN' && Date.now() >= this.nextAttempt) {
      this.state = 'HALF_OPEN';
    }
    return this.state;
  }

  public recordSuccess(): void {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }

  public recordFailure(): void {
    this.failureCount++;
    if (this.failureCount >= this.failureThreshold) {
      this.state = 'OPEN';
      this.nextAttempt = Date.now() + this.resetTimeoutMs;
    }
  }

  public async execute<T>(fn: () => Promise<Result<T>>): Promise<Result<T>> {
    const currentState = this.getState();
    if (currentState === 'OPEN') {
      return err(Errors.circuitOpen(new Date(this.nextAttempt)));
    }

    try {
      const res = await fn();
      if (res.isOk()) {
        this.recordSuccess();
      } else {
        if (res.error.retryable) {
          this.recordFailure();
        }
      }
      return res;
    } catch (e: any) {
      this.recordFailure();
      return err(Errors.network(e?.message ?? 'Circuit execution failure'));
    }
  }
}
