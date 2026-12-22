import { createClient, type Client, type Row } from "@libsql/client";
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Question, SortOrder, StoredQuestion, SubjectSummary } from "./schema";

// 서버 전용 모듈: 화면(클라이언트) 코드에서 import하지 않는다.
// 배포(Vercel): TURSO_DATABASE_URL(libsql://...)과 TURSO_AUTH_TOKEN으로 Turso에 저장한다.
// 로컬: 둘 다 없으면 DATABASE_PATH 또는 data/study.db 파일에 저장한다.

type DbState = { client: Client; ready: Promise<void> };
const globalForDb = globalThis as unknown as { studyDb?: DbState };

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS questions (
     id           TEXT PRIMARY KEY,
     subject      TEXT NOT NULL,
     question     TEXT NOT NULL,
     choices      TEXT NOT NULL,
     answer_index INTEGER NOT NULL CHECK (answer_index BETWEEN 0 AND 3),
     explanation  TEXT NOT NULL,
     created_at   TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS idx_questions_subject_created
     ON questions (subject, created_at)`,
];

function localFileUrl(): string {
  const file = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "study.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // 현재 폴더 기준 상대 경로를 쓰면 Windows 드라이브 문자·한글 경로도 그대로 열린다.
  const relative = path.relative(process.cwd(), file).split(path.sep).join("/");
  return `file:${relative || file}`;
}

function state(): DbState {
  if (globalForDb.studyDb) return globalForDb.studyDb;
  const remoteUrl = process.env.TURSO_DATABASE_URL;
  if (!remoteUrl && process.env.VERCEL) {
    throw new Error("TURSO_DATABASE_URL이 설정되지 않았어요. Vercel 환경변수를 확인해 주세요.");
  }
  const client = createClient(
    remoteUrl
      ? { url: remoteUrl, authToken: process.env.TURSO_AUTH_TOKEN }
      : { url: localFileUrl() },
  );
  const ready = client.batch(SCHEMA, "write").then(() => undefined);
  // 테이블 만들기에 실패하면 다음 요청에서 다시 시도한다.
  ready.catch(() => {
    if (globalForDb.studyDb?.client === client) globalForDb.studyDb = undefined;
  });
  globalForDb.studyDb = { client, ready };
  return globalForDb.studyDb;
}

async function db(): Promise<Client> {
  const s = state();
  await s.ready;
  return s.client;
}

/** 테스트용: 연결을 닫고 다음 호출 때 다시 연다. */
export function closeDb(): void {
  globalForDb.studyDb?.client.close();
  globalForDb.studyDb = undefined;
}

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

/** 문항 묶음을 한 트랜잭션으로 저장한다. 같은 묶음은 같은 만든 날짜를 가진다. */
export async function saveQuestions(subject: string, questions: Question[]): Promise<StoredQuestion[]> {
  const client = await db();
  const createdAt = new Date().toISOString();
  const saved = questions.map((q) => ({ ...q, id: randomUUID(), subject, createdAt }));
  await client.batch(
    saved.map((q) => ({
      sql: `INSERT INTO questions (id, subject, question, choices, answer_index, explanation, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [q.id, subject, q.question, JSON.stringify(q.choices), q.answerIndex, q.explanation, createdAt],
    })),
    "write",
  );
  return saved;
}

export async function listSubjects(): Promise<SubjectSummary[]> {
  const result = await (await db()).execute(
    `SELECT subject, COUNT(*) AS count, MAX(created_at) AS latest
     FROM questions GROUP BY subject ORDER BY latest DESC`,
  );
  return result.rows.map((r) => ({ subject: String(r.subject), count: Number(r.count) }));
}

/** 과목 하나의 문항을 만든 날짜 순으로. 같은 묶음 안에서는 만든 순서를 유지한다. */
export async function listQuestions(subject: string, order: SortOrder): Promise<StoredQuestion[]> {
  const direction = order === "oldest" ? "ASC" : "DESC";
  const result = await (await db()).execute({
    sql: `SELECT * FROM questions WHERE subject = ?
          ORDER BY created_at ${direction}, rowid ASC`,
    args: [subject],
  });
  return result.rows.map(toStored);
}

export async function updateQuestion(id: string, q: Question): Promise<StoredQuestion | null> {
  const client = await db();
  const result = await client.execute({
    sql: `UPDATE questions SET question = ?, choices = ?, answer_index = ?, explanation = ? WHERE id = ?`,
    args: [q.question, JSON.stringify(q.choices), q.answerIndex, q.explanation, id],
  });
  if (result.rowsAffected === 0) return null;
  const row = await client.execute({ sql: `SELECT * FROM questions WHERE id = ?`, args: [id] });
  return row.rows[0] ? toStored(row.rows[0]) : null;
}

export async function deleteQuestion(id: string): Promise<boolean> {
  const result = await (await db()).execute({ sql: `DELETE FROM questions WHERE id = ?`, args: [id] });
  return result.rowsAffected > 0;
}
