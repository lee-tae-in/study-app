import { NextResponse } from "next/server";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

/** 요청 본문을 JSON으로 읽는다. 실패하면 null. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}
