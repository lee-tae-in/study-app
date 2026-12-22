import { generateQuiz, QuizError } from "@/lib/ai";
import { fail, ok, readJson } from "@/lib/http";
import { checkRateLimit, clientKey } from "@/lib/rate-limit";
import { quizInputSchema } from "@/lib/schema";

export const runtime = "nodejs";

/** POST /api/quiz — 노트로 문항을 만든다(저장하지 않음). */
export async function POST(request: Request) {
  const parsed = quizInputSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return fail(parsed.error.issues[0]?.message ?? "입력값을 확인해 주세요.", 400);
  }

  if (!checkRateLimit(clientKey(request.headers))) {
    return fail("요청이 너무 잦아요. 잠시 후 다시 시도해 주세요.", 429);
  }

  try {
    const questions = await generateQuiz(parsed.data);
    return ok({ subject: parsed.data.subject, questions });
  } catch (error) {
    if (error instanceof QuizError) return fail(error.message, error.status);
    console.error("[quiz] 처리되지 않은 오류:", error);
    return fail("문제를 만드는 중 오류가 났어요. 다시 시도해 주세요.", 500);
  }
}
