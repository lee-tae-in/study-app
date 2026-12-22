import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Question } from "@/lib/schema";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "study-app-test-"));
process.env.DATABASE_PATH = path.join(dir, "test.db");

const db = await import("@/lib/db");

const q = (text: string): Question => ({
  question: text,
  choices: ["가", "나", "다", "라"],
  answerIndex: 1,
  explanation: "해설",
});

beforeAll(() => {
  db.saveQuestions("생물", [q("생물1"), q("생물2")]);
});

afterAll(() => {
  db.closeDb();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("기능 2 저장·조회 (완료 기준)", () => {
  it("1. 저장한 기록은 연결을 다시 열어도(새로고침·재시작) 남아 있다", () => {
    db.closeDb();
    const list = db.listQuestions("생물", "newest");
    expect(list.map((x) => x.question)).toEqual(["생물1", "생물2"]);
    expect(list[0].choices).toEqual(["가", "나", "다", "라"]);
    expect(list[0].answerIndex).toBe(1);
  });

  it("2. 과목을 고르면 그 과목 문항만 보인다", async () => {
    db.saveQuestions("화학", [q("화학1")]);
    expect(db.listQuestions("화학", "newest").map((x) => x.question)).toEqual(["화학1"]);
    expect(db.listQuestions("생물", "newest").every((x) => x.subject === "생물")).toBe(true);
    expect(db.listSubjects().map((s) => s.subject).sort()).toEqual(["생물", "화학"]);
  });

  it("만든 날짜 순 정렬: 최신순·오래된 순, 묶음 안 순서는 유지", async () => {
    await new Promise((r) => setTimeout(r, 5));
    db.saveQuestions("생물", [q("생물3"), q("생물4")]);
    expect(db.listQuestions("생물", "newest").map((x) => x.question)).toEqual(["생물3", "생물4", "생물1", "생물2"]);
    expect(db.listQuestions("생물", "oldest").map((x) => x.question)).toEqual(["생물1", "생물2", "생물3", "생물4"]);
  });

  it("3. 삭제한 문항은 다시 나타나지 않는다", () => {
    const target = db.listQuestions("생물", "newest")[0];
    expect(db.deleteQuestion(target.id)).toBe(true);
    db.closeDb();
    expect(db.listQuestions("생물", "newest").some((x) => x.id === target.id)).toBe(false);
    expect(db.deleteQuestion(target.id)).toBe(false);
  });

  it("마지막 문항을 지우면 과목도 목록에서 사라진다", () => {
    const [only] = db.listQuestions("화학", "newest");
    db.deleteQuestion(only.id);
    expect(db.listSubjects().some((s) => s.subject === "화학")).toBe(false);
  });

  it("수정하면 내용이 바뀌고, 없는 id는 null", () => {
    const [first] = db.listQuestions("생물", "oldest");
    const updated = db.updateQuestion(first.id, { ...q("수정됨"), answerIndex: 3 });
    expect(updated?.question).toBe("수정됨");
    expect(updated?.answerIndex).toBe(3);
    expect(updated?.createdAt).toBe(first.createdAt);
    expect(db.updateQuestion("없는-id", q("x"))).toBeNull();
  });
});
