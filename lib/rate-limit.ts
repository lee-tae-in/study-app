/** 메모리 기반 간단 요청 제한 (서버 재시작 시 초기화됨) */
const hits = new Map<string, number[]>();

export const QUIZ_LIMIT = 5;
export const QUIZ_WINDOW_MS = 60_000;

export function checkRateLimit(
  key: string,
  limit: number = QUIZ_LIMIT,
  windowMs: number = QUIZ_WINDOW_MS,
  now: number = Date.now(),
): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export function clientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") ?? "local";
}

export function resetRateLimit(): void {
  hits.clear();
}
