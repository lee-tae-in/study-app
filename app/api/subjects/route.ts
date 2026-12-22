import { listSubjects } from "@/lib/db";
import { ok } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/subjects — 저장된 과목 목록(문항 수 포함) */
export async function GET() {
  return ok(await listSubjects());
}
