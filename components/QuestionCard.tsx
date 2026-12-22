"use client";

import { useState, type ReactNode } from "react";
import type { Question } from "@/lib/schema";

const LABELS = ["①", "②", "③", "④"];

type Props = {
  question: Question;
  index: number;
  meta?: ReactNode;
  actions?: ReactNode;
};

/** 문제 풀기 모드 카드: 정답을 숨겼다가, 보기를 누르면 정답·오답과 해설을 보여 준다. */
export default function QuestionCard({ question, index, meta, actions }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const answered = selected !== null;
  const correct = selected === question.answerIndex;

  function choiceStyle(i: number): string {
    if (!answered) return "border-slate-200 bg-white hover:border-indigo-400 hover:bg-indigo-50";
    if (i === question.answerIndex) return "border-emerald-500 bg-emerald-50 text-emerald-900";
    if (i === selected) return "border-rose-500 bg-rose-50 text-rose-900";
    return "border-slate-200 bg-white text-slate-400";
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-3">
        <h3 className="font-semibold leading-relaxed">
          <span className="mr-2 text-indigo-600">Q{index + 1}.</span>
          {question.question}
        </h3>
        {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
      </div>

      <ol className="grid gap-2">
        {question.choices.map((choice, i) => (
          <li key={i}>
            <button
              type="button"
              disabled={answered}
              onClick={() => setSelected(i)}
              aria-pressed={selected === i}
              className={`flex w-full items-start gap-2 rounded-xl border px-4 py-2.5 text-left transition-colors disabled:cursor-default ${choiceStyle(i)}`}
            >
              <span className="font-medium">{LABELS[i]}</span>
              <span>{choice}</span>
            </button>
          </li>
        ))}
      </ol>

      {answered && (
        <div
          role="status"
          className={`mt-4 rounded-xl p-4 text-sm ${correct ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900"}`}
        >
          <p className="mb-1 font-semibold">
            {correct ? "정답이에요!" : `아쉬워요. 정답은 ${LABELS[question.answerIndex]}번이에요.`}
          </p>
          <p className="leading-relaxed text-slate-700">{question.explanation}</p>
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="mt-3 text-sm font-medium text-indigo-700 underline underline-offset-2"
          >
            다시 풀기
          </button>
        </div>
      )}

      {meta && <div className="mt-3 text-xs text-slate-400">{meta}</div>}
    </article>
  );
}
