import { describe, expect, test } from "bun:test";
import { RenewalScheduler } from "../modules/subscriptions/services/renewal-scheduler.service.js";
import type { BillingEngineService } from "../modules/subscriptions/services/billing-engine.service.js";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makeLogger() {
  const calls: Array<{ level: string; message: string; meta?: Record<string, unknown> }> = [];
  const logger = {
    info: (message: string, meta?: Record<string, unknown>) => calls.push({ level: "info", message, meta }),
    warn: (message: string, meta?: Record<string, unknown>) => calls.push({ level: "warn", message, meta }),
    error: (message: string, meta?: Record<string, unknown>) => calls.push({ level: "error", message, meta }),
  };
  return { calls, logger };
}

const resultFixture = (overrides: Record<string, unknown> = {}) => ({
  processed: 1,
  results: [{ subscriptionId: "s1", companyId: "c1", success: true, invoiceId: "inv-1" }],
  ...overrides,
});

describe("RenewalScheduler", () => {
  test("runNow invokes the engine and logs a completed pass", async () => {
    let calls = 0;
    const engine = {
      processDueRenewals: async () => {
        calls += 1;
        return resultFixture();
      },
    } as unknown as BillingEngineService;
    const { calls: logCalls, logger } = makeLogger();

    const scheduler = new RenewalScheduler({ engine, enabled: true, logger });
    const result = await scheduler.runNow();

    expect(calls).toBe(1);
    expect(result?.processed).toBe(1);
    expect(result?.results[0]?.success).toBe(true);
    expect(logCalls.some((c) => c.level === "info" && c.message === "Billing renewal pass complete")).toBe(true);
  });

  test("runNow logs individual failures without throwing", async () => {
    const engine = {
      processDueRenewals: async () =>
        resultFixture({
          results: [
            { subscriptionId: "s1", companyId: "c1", success: false, error: "no plan" },
          ],
        }),
    } as unknown as BillingEngineService;
    const { calls: logCalls, logger } = makeLogger();

    const scheduler = new RenewalScheduler({ engine, logger });
    const result = await scheduler.runNow();

    expect(result?.processed).toBe(1);
    expect(logCalls.some((c) => c.level === "info" && c.meta?.failed === 1)).toBe(true);
    expect(logCalls.some((c) => c.level === "error" && c.message.includes("subscription s1") && c.meta?.error === "no plan")).toBe(true);
  });

  test("runNow swallows engine exceptions and returns null", async () => {
    const engine = {
      processDueRenewals: async () => {
        throw new Error("db down");
      },
    } as unknown as BillingEngineService;
    const { calls: logCalls, logger } = makeLogger();

    const scheduler = new RenewalScheduler({ engine, logger });
    const result = await scheduler.runNow();

    expect(result).toBeNull();
    expect(logCalls.some((c) => c.level === "error" && c.message === "Billing renewal pass failed" && c.meta?.error === "db down")).toBe(true);
  });

  test("runNow skips when a previous run is still in progress", async () => {
    const gate = deferred<ReturnType<typeof resultFixture>>();
    let calls = 0;
    const engine = {
      processDueRenewals: async () => {
        calls += 1;
        return gate.promise;
      },
    } as unknown as BillingEngineService;
    const { calls: logCalls, logger } = makeLogger();

    const scheduler = new RenewalScheduler({ engine, logger });
    const first = scheduler.runNow();
    const second = await scheduler.runNow();

    expect(second).toBeNull();
    expect(calls).toBe(1);
    expect(logCalls.some((c) => c.level === "warn" && c.message.includes("skipped"))).toBe(true);

    gate.resolve(resultFixture());
    await first;
  });

  test("start schedules periodic passes and stop halts them", async () => {
    let calls = 0;
    const engine = {
      processDueRenewals: async () => {
        calls += 1;
        return resultFixture();
      },
    } as unknown as BillingEngineService;
    const logger = makeLogger().logger;

    const scheduler = new RenewalScheduler({ engine, intervalMs: 15, enabled: true, logger });
    scheduler.start();
    await Bun.sleep(80);
    expect(calls).toBeGreaterThanOrEqual(2);

    scheduler.stop();
    const afterStop = calls;
    await Bun.sleep(60);
    expect(calls).toBe(afterStop);
  });

  test("start does not schedule when disabled", async () => {
    let calls = 0;
    const engine = {
      processDueRenewals: async () => {
        calls += 1;
        return resultFixture();
      },
    } as unknown as BillingEngineService;

    const scheduler = new RenewalScheduler({ engine, intervalMs: 15, enabled: false });
    scheduler.start();
    await Bun.sleep(50);
    expect(calls).toBe(0);
  });
});
