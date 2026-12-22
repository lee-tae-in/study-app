import { z } from "zod";

export const NOTE_MAX_LENGTH = 2000;
export const SUBJECT_MAX_LENGTH = 50;
export const MIN_COUNT = 3;
export const MAX_COUNT = 5;
export const CHOICE_COUNT = 4;

const countMessage = `문항 수는 ${MIN_COUNT}~${MAX_COUNT} 사이로 골라 주세요.`;

const subjectField = z
  .string({ error: "과목을 입력해 주세요." })
  .trim()
  .min(1, "과목을 입력해 주세요.")
  .max(SUBJECT_MAX_LENGTH, `과목은 ${SUBJECT_MAX_LENGTH}자 이내로 입력해 주세요.`);

/** 기능 1 입력: 과목, 공부한 내용, 문항 수 */
export const quizInputSchema = z.object({
  subject: subjectField,
  note: z
    .string({ error: "공부한 내용을 입력해 주세요." })
    .trim()
    .min(1, "공부한 내용을 입력해 주세요.")
    .max(NOTE_MAX_LENGTH, `공부한 내용은 ${NOTE_MAX_LENGTH.toLocaleString()}자 이내로 입력해 주세요.`),
  count: z
    .number({ error: countMessage })
    .int(countMessage)
    .min(MIN_COUNT, countMessage)
    .max(MAX_COUNT, countMessage),
});
export type QuizInput = z.infer<typeof quizInputSchema>;

/** 문항 한 개: 보기 정확히 4개, 중복 없음, 정답은 보기 번호 0~3 */
export const questionSchema = z.object({
  question: z.string().trim().min(1, "문제를 입력해 주세요."),
  choices: z
    .array(z.string().trim().min(1, "보기를 모두 입력해 주세요."))
    .length(CHOICE_COUNT, `보기는 정확히 ${CHOICE_COUNT}개여야 해요.`)
    .refine((choices) => new Set(choices).size === choices.length, "보기끼리 겹치면 안 돼요."),
  answerIndex: z
    .number()
    .int()
    .min(0, "정답을 보기 중에서 골라 주세요.")
    .max(CHOICE_COUNT - 1, "정답을 보기 중에서 골라 주세요."),
  explanation: z.string().trim().min(1, "해설을 입력해 주세요."),
});
export type Question = z.infer<typeof questionSchema>;

/** DB에 저장된 문항 */
export type StoredQuestion = Question & {
  id: string;
  subject: string;
  createdAt: string;
};

export type SubjectSummary = { subject: string; count: number };

export type SortOrder = "newest" | "oldest";
export const sortOrderSchema = z.enum(["newest", "oldest"]).default("newest");

/** 기능 2 저장 입력: 문항 묶음 + 과목 이름 */
export const saveInputSchema = z.object({
  subject: subjectField,
  questions: z
    .array(questionSchema)
    .min(1, "저장할 문항이 없어요.")
    .max(MAX_COUNT, `한 번에 ${MAX_COUNT}개까지 저장할 수 있어요.`),
});
export type SaveInput = z.infer<typeof saveInputSchema>;

/**
 * AI 응답 형식(structured outputs용). 제약을 느슨하게 두고,
 * 실제 규칙 검증은 validateQuizOutput에서 한다.
 */
export const aiOutputSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string(),
      choices: z.array(z.string()),
      answerIndex: z.number().int(),
      explanation: z.string(),
    }),
  ),
});

export type QuizValidationResult =
  | { ok: true; questions: Question[] }
  | { ok: false; reason: string };

/** AI 응답이 완료 기준(문항 수, 보기 4개, 정답 포함)을 지키는지 검사한다. */
export function validateQuizOutput(raw: unknown, expectedCount: number): QuizValidationResult {
  const parsed = z.object({ questions: z.array(questionSchema) }).safeParse(raw);
  if (!parsed.success) {
    return { ok: false, reason: parsed.error.issues[0]?.message ?? "형식이 올바르지 않아요." };
  }
  if (parsed.data.questions.length !== expectedCount) {
    return {
      ok: false,
      reason: `문항 수가 ${expectedCount}개가 아니라 ${parsed.data.questions.length}개예요.`,
    };
  }
  return { ok: true, questions: parsed.data.questions };
}

/** 보기 순서를 무작위로 섞고 answerIndex를 함께 갱신한다. */
export function shuffleChoices(question: Question, random: () => number = Math.random): Question {
  const order = question.choices.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return {
    ...question,
    choices: order.map((i) => question.choices[i]),
    answerIndex: order.indexOf(question.answerIndex),
  };
}

/** zod 오류를 칸별 첫 메시지로 바꾼다. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in result)) result[key] = issue.message;
  }
  return result;
}
