import { describe, expect, it } from "vitest";
import {
  fieldErrors,
  questionSchema,
  quizInputSchema,
  shuffleChoices,
  validateQuizOutput,
  type Question,
} from "@/lib/schema";

const q = (over: Partial<Question> = {}): Question => ({
  question: "광합성이 일어나는 곳은?",
  choices: ["엽록체", "미토콘드리아", "핵", "리보솜"],
  answerIndex: 0,
  explanation: "광합성은 엽록체에서 일어난다.",
  ...over,
});

describe("기능 1 입력 검증 (완료 기준 1)", () => {
  it("과목·내용이 비면 칸별 오류를 낸다", () => {
    const r = quizInputSchema.safeParse({ subject: "  ", note: "", count: 3 });
    expect(r.success).toBe(false);
    if (!r.success) {
      const errors = fieldErrors(r.error);
      expect(errors.subject).toBe("과목을 입력해 주세요.");
      expect(errors.note).toBe("공부한 내용을 입력해 주세요.");
    }
  });

  it("2,000자를 넘으면 거절한다", () => {
    const r = quizInputSchema.safeParse({ subject: "생물", note: "가".repeat(2001), count: 3 });
    expect(r.success).toBe(false);
  });

  it("2,000자는 허용한다", () => {
    expect(quizInputSchema.safeParse({ subject: "생물", note: "가".repeat(2000), count: 3 }).success).toBe(true);
  });

  it.each([2, 6, 3.5])("문항 수 %s는 거절한다", (count) => {
    expect(quizInputSchema.safeParse({ subject: "생물", note: "노트", count }).success).toBe(false);
  });

  it.each([3, 4, 5])("문항 수 %s는 허용한다", (count) => {
    expect(quizInputSchema.safeParse({ subject: "생물", note: "노트", count }).success).toBe(true);
  });
});

describe("AI 응답 검증 (완료 기준 2·3)", () => {
  it("규칙을 지킨 응답은 통과한다", () => {
    const r = validateQuizOutput({ questions: [q(), q(), q()] }, 3);
    expect(r.ok).toBe(true);
  });

  it("문항 수가 다르면 실패한다", () => {
    const r = validateQuizOutput({ questions: [q(), q()] }, 3);
    expect(r.ok).toBe(false);
  });

  it("보기가 4개가 아니면 실패한다", () => {
    const r = validateQuizOutput({ questions: [q({ choices: ["a", "b", "c"] })] }, 1);
    expect(r.ok).toBe(false);
  });

  it("정답 번호가 보기 범위를 벗어나면 실패한다", () => {
    expect(validateQuizOutput({ questions: [q({ answerIndex: 4 })] }, 1).ok).toBe(false);
    expect(validateQuizOutput({ questions: [q({ answerIndex: -1 })] }, 1).ok).toBe(false);
  });

  it("보기가 겹치면 실패한다", () => {
    expect(validateQuizOutput({ questions: [q({ choices: ["a", "a", "b", "c"] })] }, 1).ok).toBe(false);
  });

  it("형식이 깨진 응답(null)은 실패한다", () => {
    expect(validateQuizOutput(null, 3).ok).toBe(false);
  });
});

describe("정답 위치 섞기", () => {
  it("섞은 뒤에도 정답 보기 내용이 그대로다", () => {
    for (let seed = 0; seed < 50; seed++) {
      const original = q({ answerIndex: seed % 4 });
      const shuffled = shuffleChoices(original);
      expect(shuffled.choices.slice().sort()).toEqual(original.choices.slice().sort());
      expect(shuffled.choices[shuffled.answerIndex]).toBe(original.choices[original.answerIndex]);
      expect(questionSchema.safeParse(shuffled).success).toBe(true);
    }
  });

  it("정답 위치가 한곳에 몰리지 않는다", () => {
    const positions = new Set(Array.from({ length: 100 }, () => shuffleChoices(q()).answerIndex));
    expect(positions.size).toBe(4);
  });
});
