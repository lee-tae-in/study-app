import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Question, SortOrder, StoredQuestion, SubjectSummary } from "./schema";

// 서버 전용 모듈: 화면(클라이언트) 코드에서 import하지 않는다.

const globalForDb = globalThis as unknown as { studyDb?: DatabaseSync };

function dbPath(): string {
  return process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "study.db");
}

function getDb(): DatabaseSync {
  if (globalForDb.studyDb) return globalForDb.studyDb;
  const file = dbPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS questions (
      id           TEXT PRIMARY KEY,
      subject      TEXT NOT NULL,
      question     TEXT NOT NULL,
      choices      TEXT NOT NULL,
      answer_index INTEGER NOT NULL CHECK (answer_index BETWEEN 0 AND 3),
      explanation  TEXT NOT NULL,
      created_at   TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_questions_subject_created
      ON questions (subject, created_at);
  `);
  globalForDb.studyDb = db;
  return db;
}

/** 테스트용: 연결을 닫고 다음 호출 때 다시 연다. */
export function closeDb(): void {
  globalForDb.studyDb?.close();
  globalForDb.studyDb = undefined;
}

type Row = Record<string, unknown>;

function toStored(row: Row): StoredQuestion {
  const choices: unknown = JSON.parse(String(row.choices));
  return {
    id: String(row.id),
    subject: String(row.subject),
    question: String(row.question),
    choices: Array.isArray(choices) ? choices.map(String) : [],
    answerIndex: Number(row.answer_index),
    explanation: String(row.explanation),
    createdAt: String(row.created_at),
  };
}

/** 문항 묶음을 한 번에 저장한다. 같은 묶음은 같은 만든 날짜를 가진다. */
export function saveQuestions(subject: string, questions: Question[]): StoredQuestion[] {
  const db = getDb();
  const createdAt = new Date().toISOString();
  const insert = db.prepare(
    `INSERT INTO questions (id, subject, question, choices, answer_index, explanation, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );
  const saved: StoredQuestion[] = [];
  db.exec("BEGIN");
  try {
    for (const q of questions) {
      const id = randomUUID();
      insert.run(id, subject, q.question, JSON.stringify(q.choices), q.answerIndex, q.explanation, createdAt);
      saved.push({ ...q, id, subject, createdAt });
    }
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return saved;
}

export function listSubjects(): SubjectSummary[] {
  const rows = getDb()
    .prepare(
      `SELECT subject, COUNT(*) AS count, MAX(created_at) AS latest
       FROM questions GROUP BY subject ORDER BY latest DESC`,
    )
    .all() as Row[];
  return rows.map((r) => ({ subject: String(r.subject), count: Number(r.count) }));
}

/** 과목 하나의 문항을 만든 날짜 순으로. 같은 묶음 안에서는 만든 순서를 유지한다. */
export function listQuestions(subject: string, order: SortOrder): StoredQuestion[] {
  const direction = order === "oldest" ? "ASC" : "DESC";
  const rows = getDb()
    .prepare(
      `SELECT * FROM questions WHERE subject = ?
       ORDER BY created_at ${direction}, rowid ASC`,
    )
    .all(subject) as Row[];
  return rows.map(toStored);
}

export function updateQuestion(id: string, q: Question): StoredQuestion | null {
  const db = getDb();
  const result = db
    .prepare(
      `UPDATE questions SET question = ?, choices = ?, answer_index = ?, explanation = ? WHERE id = ?`,
    )
    .run(q.question, JSON.stringify(q.choices), q.answerIndex, q.explanation, id);
  if (Number(result.changes) === 0) return null;
  const row = db.prepare(`SELECT * FROM questions WHERE id = ?`).get(id) as Row | undefined;
  return row ? toStored(row) : null;
}

export function deleteQuestion(id: string): boolean {
  const result = getDb().prepare(`DELETE FROM questions WHERE id = ?`).run(id);
  return Number(result.changes) > 0;
}
