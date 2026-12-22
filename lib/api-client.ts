// 화면(클라이언트)에서 서버 API를 부르는 도우미. 응답 형식: 성공 { data } / 실패 { error }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new Error("서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.");
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = isRecord(body) && typeof body.error === "string" ? body.error : "요청을 처리하지 못했어요.";
    throw new Error(message);
  }
  if (isRecord(body) && "data" in body) return body.data as T;
  throw new Error("서버 응답 형식이 올바르지 않아요.");
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "알 수 없는 오류가 났어요.";
}
