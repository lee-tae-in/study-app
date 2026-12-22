import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";

describe("AI 요청 횟수 제한", () => {
  beforeEach(() => resetRateLimit());

  it("1분에 5회까지 허용하고 6회째는 막는다", () => {
    const t = 1_000_000;
    for (let i = 0; i < 5; i++) expect(checkRateLimit("ip", 5, 60_000, t + i)).toBe(true);
    expect(checkRateLimit("ip", 5, 60_000, t + 10)).toBe(false);
  });

  it("1분이 지나면 다시 허용한다", () => {
    const t = 1_000_000;
    for (let i = 0; i < 5; i++) checkRateLimit("ip", 5, 60_000, t);
    expect(checkRateLimit("ip", 5, 60_000, t + 60_000)).toBe(true);
  });

  it("IP마다 따로 센다", () => {
    for (let i = 0; i < 5; i++) checkRateLimit("a");
    expect(checkRateLimit("b")).toBe(true);
  });
});
