"use client";

import { useState, type FormEvent } from "react";
import { TurnLink } from "@/components/PageTurn";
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
const labelClass = "grid gap-1.5";
const labelText = "hand text-2xl leading-none";
const errorClass = "text-sm text-red-pen";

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
    <div className="grid gap-12">
      <section>
        <h1 className="hand flex h-[var(--top)] items-end pb-1 text-4xl leading-none sm:text-5xl">공부 노트로 퀴즈 만들기</h1>
        <p className="mt-2 text-graphite/80">공부한 내용을 붙여 넣으면 AI가 4지선다 문제로 바꿔 줘요.</p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 grid gap-6">
          <label className={labelClass}>
            <span className={labelText}>과목</span>
            <input
              className="field sm:max-w-sm"
              placeholder="예: 생명과학"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              aria-invalid={Boolean(errors.subject)}
            />
            {errors.subject && <span className={errorClass} role="alert">{errors.subject}</span>}
          </label>

          <label className={labelClass}>
            <span className="flex items-end justify-between gap-3">
              <span className={labelText}>공부한 내용</span>
              <span className={`text-sm ${noteOver ? "text-red-pen" : "text-graphite/55"}`}>
                {note.length.toLocaleString()} / {NOTE_MAX_LENGTH.toLocaleString()}자
              </span>
            </span>
            <textarea
              className="field field-lined"
              rows={9}
              placeholder="노트 내용을 붙여 넣으세요."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-invalid={Boolean(errors.note) || noteOver}
            />
            {errors.note && <span className={errorClass} role="alert">{errors.note}</span>}
          </label>

          <label className={labelClass}>
            <span className={labelText}>문항 수</span>
            <select className="field sm:w-40" value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {COUNTS.map((n) => (
                <option key={n} value={n}>
                  {n}문항
                </option>
              ))}
            </select>
            {errors.count && <span className={errorClass} role="alert">{errors.count}</span>}
          </label>

          {requestError && (
            <p className="rounded-md border-2 border-dashed border-red-pen/50 bg-white/70 px-4 py-3 text-sm text-red-pen" role="alert">
              {requestError}
            </p>
          )}

          <div>
            <button type="submit" disabled={loading} className="btn btn-main w-full disabled:cursor-wait sm:w-auto">
              {loading ? "AI가 문제를 만들고 있어요…" : "퀴즈 만들기"}
            </button>
          </div>
        </form>
      </section>

      {result && (
        <section className="grid gap-6" aria-live="polite">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="hand text-4xl leading-none">
              {result.subject} 문제 {result.questions.length}개
            </h2>
            <div className="flex items-center gap-4">
              {saveState === "saved" && (
                <TurnLink href="/history" className="text-ink underline underline-offset-4">
                  기록 보러 가기
                </TurnLink>
              )}
              <button type="button" onClick={handleSave} disabled={saveState !== "idle"} className="btn btn-ink px-5 py-2 text-base">
                {saveState === "saving" ? "저장 중…" : saveState === "saved" ? "저장됨 ✓" : "저장"}
              </button>
            </div>
          </div>
          {saveError && <p className={errorClass} role="alert">{saveError}</p>}
          <p className="-mt-3 text-sm text-graphite/60">보기를 눌러 풀어 보세요. 정답과 해설이 나와요.</p>
          {result.questions.map((q, i) => (
            <QuestionCard key={`${q.question}-${i}`} question={q} index={i} />
          ))}
        </section>
      )}
    </div>
  );
}
