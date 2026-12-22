"use client";

import { useCallback, useEffect, useState } from "react";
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
    <div className="grid gap-6">
      <div>
        <h1 className="mb-1 text-2xl font-bold">나의 학습 기록</h1>
        <p className="text-slate-600">저장한 문항을 과목별로 다시 풀어 보세요.</p>
      </div>

      {error && (
        <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700" role="alert">
          {error}
        </p>
      )}

      <section aria-label="과목 목록">
        {subjects === null ? (
          <p className="text-slate-500">불러오는 중…</p>
        ) : subjects.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-slate-500">
            아직 저장한 문항이 없어요. 퀴즈를 만들고 저장해 보세요.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {subjects.map((s) => (
              <button
                key={s.subject}
                type="button"
                onClick={() => selectSubject(s.subject)}
                aria-pressed={selected === s.subject}
                className={`rounded-full border px-4 py-1.5 text-sm ${
                  selected === s.subject
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:border-indigo-400"
                }`}
              >
                {s.subject} <span className="opacity-70">({s.count})</span>
              </button>
            ))}
          </div>
        )}
      </section>

      {selected && (
        <section className="grid gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">{selected}</h2>
            <div className="flex rounded-lg border border-slate-300 bg-white p-0.5 text-sm" role="group" aria-label="정렬">
              {(["newest", "oldest"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setOrder(value)}
                  aria-pressed={order === value}
                  className={`rounded-md px-3 py-1 ${order === value ? "bg-indigo-600 text-white" : "text-slate-600"}`}
                >
                  {value === "newest" ? "최신순" : "오래된 순"}
                </button>
              ))}
            </div>
          </div>

          {loadingQuestions && questions.length === 0 ? (
            <p className="text-slate-500">불러오는 중…</p>
          ) : (
            questions.map((q, i) =>
              editingId === q.id ? (
                <QuestionEditor
                  key={q.id}
                  initial={q}
                  onSave={(updated) => handleUpdate(q.id, updated)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <QuestionCard
                  key={`${q.id}-${q.question}-${q.answerIndex}`}
                  question={q}
                  index={i}
                  meta={`만든 날짜: ${dateFormat.format(new Date(q.createdAt))}`}
                  actions={
                    <>
                      <button
                        type="button"
                        onClick={() => setEditingId(q.id)}
                        className="rounded-lg border border-slate-300 px-3 py-1 text-xs text-slate-700 hover:bg-slate-100"
                      >
                        수정
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(q.id)}
                        className="rounded-lg border border-rose-300 px-3 py-1 text-xs text-rose-700 hover:bg-rose-50"
                      >
                        삭제
                      </button>
                    </>
                  }
                />
              ),
            )
          )}
        </section>
      )}
    </div>
  );
}
