"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import QuestionCard from "@/components/QuestionCard";
import { api, errorMessage } from "@/lib/api-client";
import {
  fieldErrors,
  MAX_COUNT,
  MIN_COUNT,
  NOTE_MAX_LENGTH,
  quizInputSchema,
  type Question,
  type StoredQuestion,
} from "@/lib/schema";

type QuizResult = { subject: string; questions: Question[] };
type SaveState = "idle" | "saving" | "saved";

const COUNTS = Array.from({ length: MAX_COUNT - MIN_COUNT + 1 }, (_, i) => MIN_COUNT + i);
const inputClass =
  "w-full rounded-lg border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200";

export default function QuizPage() {
  const [subject, setSubject] = useState("");
  const [note, setNote] = useState("");
  const [count, setCount] = useState(MIN_COUNT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = quizInputSchema.safeParse({ subject, note, count });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setRequestError(null);
    setLoading(true);
    try {
      const data = await api<QuizResult>("/api/quiz", { method: "POST", body: JSON.stringify(parsed.data) });
      setResult(data);
      setSaveState("idle");
      setSaveError(null);
    } catch (error) {
      setRequestError(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    if (!result || saveState !== "idle") return; // 중복 저장 방지
    setSaveState("saving");
    setSaveError(null);
    try {
      await api<StoredQuestion[]>("/api/questions", { method: "POST", body: JSON.stringify(result) });
      setSaveState("saved");
    } catch (error) {
      setSaveError(errorMessage(error));
      setSaveState("idle");
    }
  }

  const noteOver = note.length > NOTE_MAX_LENGTH;

  return (
    <div className="grid gap-8">
      <section>
        <h1 className="mb-1 text-2xl font-bold">공부 노트 → AI 퀴즈</h1>
        <p className="mb-6 text-slate-600">공부한 내용을 붙여 넣으면 4지선다 문제로 바꿔 드려요.</p>

        <form onSubmit={handleSubmit} noValidate className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <label className="grid gap-1 text-sm font-medium">
            과목
            <input
              className={`${inputClass} ${errors.subject ? "border-rose-400" : "border-slate-300"}`}
              placeholder="예: 생명과학"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              aria-invalid={Boolean(errors.subject)}
            />
            {errors.subject && <span className="text-rose-600" role="alert">{errors.subject}</span>}
          </label>

          <label className="grid gap-1 text-sm font-medium">
            <span className="flex justify-between">
              공부한 내용
              <span className={noteOver ? "text-rose-600" : "font-normal text-slate-400"}>
                {note.length.toLocaleString()} / {NOTE_MAX_LENGTH.toLocaleString()}자
              </span>
            </span>
            <textarea
              className={`${inputClass} ${errors.note || noteOver ? "border-rose-400" : "border-slate-300"}`}
              rows={9}
              placeholder="노트 내용을 붙여 넣으세요."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-invalid={Boolean(errors.note)}
            />
            {errors.note && <span className="text-rose-600" role="alert">{errors.note}</span>}
          </label>

          <label className="grid gap-1 text-sm font-medium">
            문항 수
            <select
              className={`${inputClass} border-slate-300 sm:w-40`}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            >
              {COUNTS.map((n) => (
                <option key={n} value={n}>
                  {n}문항
                </option>
              ))}
            </select>
            {errors.count && <span className="text-rose-600" role="alert">{errors.count}</span>}
          </label>

          {requestError && (
            <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">
              {requestError}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60"
          >
            {loading ? "AI가 문제를 만들고 있어요…" : "퀴즈 만들기"}
          </button>
        </form>
      </section>

      {result && (
        <section className="grid gap-4" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">
              {result.subject} · {result.questions.length}문항
            </h2>
            <div className="flex items-center gap-3">
              {saveState === "saved" && (
                <Link href="/history" className="text-sm text-indigo-700 underline underline-offset-2">
                  기록 보러 가기
                </Link>
              )}
              <button
                type="button"
                onClick={handleSave}
                disabled={saveState !== "idle"}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-600"
              >
                {saveState === "saving" ? "저장 중…" : saveState === "saved" ? "저장됨 ✓" : "저장"}
              </button>
            </div>
          </div>
          {saveError && <p className="text-sm text-rose-600" role="alert">{saveError}</p>}
          <p className="text-sm text-slate-500">보기를 눌러 풀어 보세요. 정답과 해설이 나와요.</p>
          {result.questions.map((q, i) => (
            <QuestionCard key={`${q.question}-${i}`} question={q} index={i} />
          ))}
        </section>
      )}
    </div>
  );
}
