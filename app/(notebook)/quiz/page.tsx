"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { TurnLink } from "@/components/PageTurn";
import PencilLoader from "@/components/PencilLoader";
import QuestionCard from "@/components/QuestionCard";
import ScoreStamp from "@/components/ScoreStamp";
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
const SPREAD = "(min-width: 1024px)";

/** 왼쪽 장: 노트 입력 / 오른쪽 장: AI가 만든 문제 (좁은 화면에서는 위아래로 이어진다) */
export default function QuizPage() {
  const [subject, setSubject] = useState("");
  const [note, setNote] = useState("");
  const [count, setCount] = useState(MIN_COUNT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [answers, setAnswers] = useState<Record<number, boolean>>({});
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const rightRef = useRef<HTMLElement>(null);

  // 한 장으로 이어지는 화면에서는 문제가 나오는 곳으로 내려 준다
  useEffect(() => {
    if ((!loading && !result) || window.matchMedia(SPREAD).matches) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rightRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, [loading, result]);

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
      setAnswers({});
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

  function handleAnswer(index: number, correct: boolean | null) {
    setAnswers((prev) => {
      const next = { ...prev };
      if (correct === null) delete next[index];
      else next[index] = correct;
      return next;
    });
  }

  const noteOver = note.length > NOTE_MAX_LENGTH;
  const answeredAll = result !== null && Object.keys(answers).length === result.questions.length;
  const score = Object.values(answers).filter(Boolean).length;

  return (
    <>
      <section className="paper nb-page nb-left" aria-labelledby="quiz-title">
        <h1 id="quiz-title" className="nb-title">공부 노트로 퀴즈 만들기</h1>
        <p className="nb-text text-graphite/80">공부한 내용을 붙여 넣으면 AI가 4지선다 문제로 바꿔 줘요.</p>

        <form onSubmit={handleSubmit} noValidate className="mt-[var(--rule)]">
          <label className="nb-field">
            <span className="nb-label">과목</span>
            <input
              className="nb-input sm:max-w-sm"
              placeholder="예: 생명과학"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              aria-invalid={Boolean(errors.subject)}
            />
            {errors.subject && <span className="nb-error" role="alert">{errors.subject}</span>}
          </label>

          <label className="nb-field">
            <span className="nb-label">
              공부한 내용
              <small className={noteOver ? "!text-red-pen" : undefined}>
                {note.length.toLocaleString()} / {NOTE_MAX_LENGTH.toLocaleString()}자
              </small>
            </span>
            <textarea
              className="nb-textarea"
              placeholder="노트 내용을 붙여 넣으세요."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-invalid={Boolean(errors.note) || noteOver}
            />
            {errors.note && <span className="nb-error" role="alert">{errors.note}</span>}
          </label>

          <div className="nb-field" role="radiogroup" aria-labelledby="count-label">
            <span id="count-label" className="nb-label">문항 수</span>
            <div className="nb-counts">
              {COUNTS.map((n) => (
                <label key={n} className="nb-count">
                  <input type="radio" name="count" value={n} checked={count === n} onChange={() => setCount(n)} />
                  <span>{n}</span>
                </label>
              ))}
              <span className="text-graphite/70">문항</span>
            </div>
            {errors.count && <span className="nb-error" role="alert">{errors.count}</span>}
          </div>

          {requestError && (
            <p className="nb-alert" role="alert">
              {requestError}
            </p>
          )}

          <div className="nb-actions">
            <button type="submit" disabled={loading} className="btn btn-main w-full disabled:cursor-wait sm:w-auto">
              {loading ? "문제를 만들고 있어요…" : "퀴즈 만들기"}
            </button>
          </div>
        </form>
      </section>

      <section
        ref={rightRef}
        className={`paper nb-page nb-right scroll-mt-6 ${result || loading ? "" : "max-lg:hidden"}`}
        aria-label="만든 문제"
        aria-busy={loading}
      >
        {loading ? (
          <>
            <h2 className="nb-title">문제 쓰는 중</h2>
            <PencilLoader />
          </>
        ) : result ? (
          <>
            <div className="nb-title flex-wrap justify-between gap-x-4 gap-y-2">
              <h2>
                {result.subject} 문제 {result.questions.length}개
              </h2>
              <div className="flex items-center gap-4 font-body text-base">
                {saveState === "saved" && (
                  <TurnLink href="/history" className="text-ink underline underline-offset-4">
                    기록 보러 가기
                  </TurnLink>
                )}
                <button type="button" onClick={handleSave} disabled={saveState !== "idle"} className="btn btn-ink px-5 py-1.5 text-base">
                  {saveState === "saving" ? "저장 중…" : saveState === "saved" ? "저장됨 ✓" : "저장"}
                </button>
              </div>
            </div>
            {saveError ? (
              <p className="nb-text text-sm text-red-pen" role="alert">{saveError}</p>
            ) : (
              <p className="nb-text text-sm text-graphite/60">보기를 눌러 풀어 보세요. 다 풀면 점수 도장을 찍어 줘요.</p>
            )}
            {result.questions.map((q, i) => (
              <QuestionCard key={`${q.question}-${i}`} question={q} index={i} onAnswer={(c) => handleAnswer(i, c)} />
            ))}
            {answeredAll && <ScoreStamp score={score} total={result.questions.length} />}
          </>
        ) : (
          <EmptyRightPage />
        )}
      </section>
    </>
  );
}

/** PC 양면에서 아직 문제가 없을 때 오른쪽 장: 연하게 비친 빈 시험지 */
function EmptyRightPage() {
  return (
    <>
      <h2 className="nb-title text-graphite/40">여기에 문제가 써져요</h2>
      <p className="nb-text text-graphite/60">← 왼쪽 장에 노트를 쓰고 &quot;퀴즈 만들기&quot;를 누르세요.</p>
      <div aria-hidden="true" className="pt-[var(--rule)] text-graphite/20">
        {[0, 1].map((n) => (
          <div key={n} className="pb-[var(--rule)]">
            <div className="flex h-[var(--rule)] items-center gap-3">
              <span className="hand text-3xl leading-none">{n + 1}.</span>
              <span className="h-2 w-3/4 rounded-full bg-current" />
            </div>
            {["w-1/3", "w-1/2", "w-2/5", "w-1/3"].map((w, i) => (
              <div key={i} className="flex h-[var(--rule)] items-center gap-3 pl-3">
                <span>{"①②③④"[i]}</span>
                <span className={`h-1.5 rounded-full bg-current ${w}`} />
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
