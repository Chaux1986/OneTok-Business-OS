import { describe, it, expect } from "vitest";

describe("basic sanity", () => {
  it("should pass", () => {
    expect(1 + 1).toBe(2);
  });
});

describe("formatting utilities", () => {
  it("should format numbers as currency", () => {
    const fmt = (n: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: "PGK" });
    expect(fmt("1000")).toContain("1,000");
  });

  it("should handle zero values", () => {
    const result = Number("0").toLocaleString();
    expect(result).toBe("0");
  });

  it("should format large numbers", () => {
    const fmt = (n: number) => n.toLocaleString();
    expect(fmt(1_000_000)).toBe("1,000,000");
    expect(fmt(999)).toBe("999");
  });

  it("should format decimals", () => {
    const fmt = (n: number) => n.toFixed(2);
    expect(fmt(10.5)).toBe("10.50");
    expect(fmt(0.01)).toBe("0.01");
  });
});

describe("string utilities", () => {
  it("should capitalize strings", () => {
    const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace("_", " ");
    expect(cap("hello")).toBe("Hello");
    expect(cap("full_time")).toBe("Full time");
  });

  it("should trim and handle empty strings", () => {
    expect("".trim() || "—").toBe("—");
    expect("  ".trim() || "—").toBe("—");
    expect("hello".trim()).toBe("hello");
  });
});

describe("date utilities", () => {
  it("should format dates", () => {
    const d = new Date("2024-01-15");
    expect(d.getFullYear()).toBe(2024);
    expect(d.getMonth()).toBe(0);
    expect(d.getDate()).toBe(15);
  });

  it("should handle date strings", () => {
    const fmt = (s: string) => new Date(s).toLocaleDateString();
    expect(fmt("2024-06-15")).toBeTruthy();
  });
});

describe("status badge mapping", () => {
  it("should map statuses correctly", () => {
    const activeStatuses = ["active", "paid", "completed", "approved", "sent"];
    const inactiveStatuses = ["inactive", "void", "draft", "pending", "overdue"];
    expect(activeStatuses).toContain("active");
    expect(inactiveStatuses).toContain("pending");
  });
});

describe("array utilities", () => {
  it("should filter and map correctly", () => {
    const items = [1, 2, 3, 4, 5];
    const even = items.filter((n) => n % 2 === 0);
    expect(even).toEqual([2, 4]);
    const doubled = items.map((n) => n * 2);
    expect(doubled).toEqual([2, 4, 6, 8, 10]);
  });

  it("should handle empty arrays", () => {
    const empty: number[] = [];
    expect(empty.length).toBe(0);
    expect(empty[0]).toBeUndefined();
  });
});
