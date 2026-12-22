import { listQuestions, saveQuestions } from "@/lib/db";
import { fail, ok, readJson } from "@/lib/http";
import { saveInputSchema, sortOrderSchema } from "@/lib/schema";

export const runtime = "nodejs";

/** GET /api/questions?subject=과목&order=newest|oldest — 과목별 문항 조회 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const subject = params.get("subject")?.trim();
  if (!subject) return fail("과목을 골라 주세요.", 400);

  const order = sortOrderSchema.safeParse(params.get("order") ?? undefined);
  if (!order.success) return fail("정렬 방식이 올바르지 않아요.", 400);

  return ok(await listQuestions(subject, order.data));
}

/** POST /api/questions — 문항 묶음 저장 */
export async function POST(request: Request) {
  const parsed = saveInputSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "저장할 내용을 확인해 주세요.", 400);
  }
  const saved = await saveQuestions(parsed.data.subject, parsed.data.questions);
  return ok(saved, 201);
}
