import { deleteQuestion, updateQuestion } from "@/lib/db";
import { fail, ok, readJson } from "@/lib/http";
import { questionSchema } from "@/lib/schema";

export const runtime = "nodejs";

type Context = { params: Promise<{ id: string }> };

/** PATCH /api/questions/:id — 문항 수정 (보기 4개·정답 규칙 동일하게 검증) */
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  const parsed = questionSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "수정할 내용을 확인해 주세요.", 400);
  }
  const updated = await updateQuestion(id, parsed.data);
  if (!updated) return fail("문항을 찾을 수 없어요.", 404);
  return ok(updated);
}

/** DELETE /api/questions/:id — 문항 삭제 */
export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!(await deleteQuestion(id))) return fail("문항을 찾을 수 없어요.", 404);
  return ok({ id });
}
