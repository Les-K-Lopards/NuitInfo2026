/** How a gateway call ended. */
export type AuditOutcome = 'live' | 'cache' | 'repaired' | 'fallback' | 'mock' | 'error';

export interface AuditEvent {
  at: number;
  feature: string;
  outcome: AuditOutcome;
}

export type AuditSink = (feature: string, outcome: AuditOutcome) => void;

/**
 * Bounded audit trail of the LLM gateway. It never stores prompts, answers or visitor text:
 * only which feature was called and how the call ended (privacy by design).
 */
export class AuditLog {
  private readonly events: AuditEvent[] = [];
  private readonly capacity: number;
  private readonly now: () => number;

  constructor(capacity = 500, now: () => number = Date.now) {
    this.capacity = Math.max(1, capacity);
    this.now = now;
  }

  readonly record: AuditSink = (feature, outcome) => {
    this.events.push({ at: this.now(), feature, outcome });
    if (this.events.length > this.capacity) {
      this.events.shift();
    }
  };

  recent(limit = 20): AuditEvent[] {
    return this.events.slice(-limit);
  }

  /** Counts per feature and outcome, e.g. `{ explain: { live: 3, cache: 1 } }`. */
  summary(): Record<string, Partial<Record<AuditOutcome, number>>> {
    const counts: Record<string, Partial<Record<AuditOutcome, number>>> = {};
    for (const { feature, outcome } of this.events) {
      const perFeature = counts[feature] ?? {};
      perFeature[outcome] = (perFeature[outcome] ?? 0) + 1;
      counts[feature] = perFeature;
    }
    return counts;
  }
}

/** Process-wide audit log, shown (as counts only) by `GET /api/ai/status`. */
export const auditLog = new AuditLog();
