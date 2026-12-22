"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TurnLink } from "@/components/PageTurn";
import QuestionCard from "@/components/QuestionCard";
import QuestionEditor from "@/components/QuestionEditor";
import { api, errorMessage } from "@/lib/api-client";
import type { Question, SortOrder, StoredQuestion, SubjectSummary } from "@/lib/schema";

const dateFormat = new Intl.DateTimeFormat("ko-KR", { dateStyle: "medium", timeStyle: "short" });

export default function HistoryPage() {
  const [subjects, setSubjects] = useState<SubjectSummary[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [order, setOrder] = useState<SortOrder>("newest");
  const [questions, setQuestions] = useState<StoredQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const rightRef = useRef<HTMLElement>(null);

  const loadSubjects = useCallback(async () => {
    try {
      setSubjects(await api<SubjectSummary[]>("/api/subjects"));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    void loadSubjects();
  }, [loadSubjects]);

  useEffect(() => {
    if (!selected) return;
    let ignore = false;
    setLoadingQuestions(true);
    setError(null);
    const params = new URLSearchParams({ subject: selected, order });
    api<StoredQuestion[]>(`/api/questions?${params}`)
      .then((data) => {
        if (!ignore) setQuestions(data);
      })
      .catch((e: unknown) => {
        if (!ignore) setError(errorMessage(e));
      })
      .finally(() => {
        if (!ignore) setLoadingQuestions(false);
      });
    return () => {
      ignore = true;
    };
  }, [selected, order]);

  function selectSubject(subject: string) {
    setEditingId(null);
    setQuestions([]);
    setSelected(subject);
    // 한 장으로 이어지는 화면에서는 고른 과목의 문제로 내려 준다
    if (!window.matchMedia("(min-width: 1024px)").matches) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      requestAnimationFrame(() => rightRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("정말 삭제할까요? 되돌릴 수 없어요.")) return;
    try {
      await api<{ id: string }>(`/api/questions/${id}`, { method: "DELETE" });
      const remaining = questions.filter((q) => q.id !== id);
      setQuestions(remaining);
      if (remaining.length === 0) setSelected(null);
      await loadSubjects();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function handleUpdate(id: string, question: Question) {
    const updated = await api<StoredQuestion>(`/api/questions/${id}`, {
      method: "PATCH",
      body: JSON.stringify(question),
    });
    setQuestions((list) => list.map((q) => (q.id === id ? updated : q)));
    setEditingId(null);
  }

  return (
    <>
      <section className="paper nb-page nb-left" aria-labelledby="history-title">
        <h1 id="history-title" className="nb-title">나의 학습 기록</h1>
        <p className="nb-text text-graphite/80">저장한 문항을 과목별로 다시 풀어 보세요.</p>

        {error && (
          <p className="nb-alert mt-[var(--rule)]" role="alert">
            {error}
          </p>
        )}

        <div aria-label="과목 목록" role="group" className="mt-[var(--rule)]">
          {subjects === null ? (
            <p className="nb-text text-graphite/60">불러오는 중…</p>
          ) : subjects.length === 0 ? (
            <div className="border-2 border-dashed border-graphite/25 bg-paper/70 px-6 py-[var(--rule)] text-center">
              <p className="hand m-0 text-3xl leading-[var(--rule)]">아직 저장한 문항이 없어요</p>
              <p className="nb-text text-graphite/70">퀴즈를 만들고 저장하면 여기에 과목별로 모여요.</p>
              <TurnLink href="/quiz" className="btn btn-main mt-4">
                퀴즈 만들기
              </TurnLink>
            </div>
          ) : (
            <>
              <p className="nb-label">과목</p>
              <div className="flex flex-wrap gap-x-3">
                {subjects.map((s, i) => (
                  <button
                    key={s.subject}
                    type="button"
                    onClick={() => selectSubject(s.subject)}
                    aria-pressed={selected === s.subject}
                    className={`hand my-[5px] h-[calc(var(--rule)-10px)] px-4 text-2xl leading-none shadow-[0_6px_10px_-6px_rgba(0,0,0,0.45)] transition-transform focus-visible:outline-2 focus-visible:outline-ink ${
                      i % 2 ? "rotate-1" : "-rotate-1"
                    } ${selected === s.subject ? "bg-postit -translate-y-0.5 ring-2 ring-graphite/70" : "bg-white hover:-translate-y-0.5"}`}
                  >
                    {s.subject} <span className="text-lg text-graphite/60">({s.count})</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      <section
        ref={rightRef}
        className={`paper nb-page nb-right scroll-mt-6 ${selected ? "" : "max-lg:hidden"}`}
        aria-label={selected ? `${selected} 문항` : "문항"}
      >
        {selected ? (
          <>
            <div className="nb-title flex-wrap justify-between gap-x-4 gap-y-2">
              <h2>
                <span className="marker">{selected}</span>
              </h2>
              <div className="flex gap-2 font-body" role="group" aria-label="정렬">
                {(["newest", "oldest"] as const).map((value) => (
                  <button key={value} type="button" onClick={() => setOrder(value)} aria-pressed={order === value} className="btn-pencil">
                    {value === "newest" ? "최신순" : "오래된 순"}
                  </button>
                ))}
              </div>
            </div>

            {loadingQuestions && questions.length === 0 ? (
              <p className="nb-text text-graphite/60">불러오는 중…</p>
            ) : (
              questions.map((q, i) =>
                editingId === q.id ? (
                  <div key={q.id} className="pt-[var(--rule)]">
                    <QuestionEditor initial={q} onSave={(updated) => handleUpdate(q.id, updated)} onCancel={() => setEditingId(null)} />
                  </div>
                ) : (
                  <QuestionCard
                    key={`${q.id}-${q.question}-${q.answerIndex}`}
                    question={q}
                    index={i}
                    meta={`만든 날짜: ${dateFormat.format(new Date(q.createdAt))}`}
                    actions={
                      <>
                        <button type="button" onClick={() => setEditingId(q.id)} className="btn-pencil py-0.5 text-sm">
                          수정
                        </button>
                        <button type="button" onClick={() => handleDelete(q.id)} className="btn-pencil danger py-0.5 text-sm">
                          삭제
                        </button>
                      </>
                    }
                  />
                ),
              )
            )}
          </>
        ) : (
          <>
            <h2 className="nb-title text-graphite/40">과목을 골라 주세요</h2>
            <p className="nb-text text-graphite/60">← 왼쪽 장에서 과목을 누르면 저장한 문제가 이 장에 펼쳐져요.</p>
          </>
        )}
      </section>
    </>
  );
}
