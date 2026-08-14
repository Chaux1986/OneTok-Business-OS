import type { BillingEngineService } from "./billing-engine.service.js";

type RenewalPass = Awaited<ReturnType<BillingEngineService["processDueRenewals"]>>;

export interface RenewalSchedulerLogger {
  info(message: string, meta?: Record<string, unknown>): void;
  warn(message: string, meta?: Record<string, unknown>): void;
  error(message: string, meta?: Record<string, unknown>): void;
}

export interface RenewalSchedulerOptions {
  engine: BillingEngineService;
  intervalMs?: number;
  enabled?: boolean;
  logger?: RenewalSchedulerLogger;
}

export class RenewalScheduler {
  private readonly engine: BillingEngineService;
  private readonly intervalMs: number;
  private readonly enabled: boolean;
  private readonly logger: RenewalSchedulerLogger;
  private timer: ReturnType<typeof setInterval> | null = null;
  private running = false;

  constructor(options: RenewalSchedulerOptions) {
    this.engine = options.engine;
    this.intervalMs = options.intervalMs ?? 60_000;
    this.enabled = options.enabled ?? true;
    this.logger = options.logger ?? console;
  }

  start() {
    if (this.timer || !this.enabled) return;
    this.timer = setInterval(() => {
      void this.runNow();
    }, this.intervalMs);
    (this.timer as NodeJS.Timeout | null)?.unref?.();
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async runNow(): Promise<RenewalPass | null> {
    if (this.running) {
      this.logger.warn("Billing renewal pass skipped: previous run still in progress");
      return null;
    }

    this.running = true;
    try {
      const result = await this.engine.processDueRenewals();
      const failed = result.results.filter((item) => !item.success);
      if (result.processed > 0) {
        this.logger.info("Billing renewal pass complete", {
          processed: result.processed,
          failed: failed.length,
        });
        for (const item of failed) {
          this.logger.error(
            `Billing renewal failed for subscription ${item.subscriptionId}`,
            { companyId: item.companyId, error: item.error },
          );
        }
      }
      return result;
    } catch (error) {
      this.logger.error("Billing renewal pass failed", { error: (error as Error).message });
      return null;
    } finally {
      this.running = false;
    }
  }
}
