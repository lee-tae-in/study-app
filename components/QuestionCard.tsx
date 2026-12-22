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

/**
 * 문제 풀기 모드 카드: 정답을 숨겼다가, 보기를 누르면 빨간 펜으로 채점한다.
 * 정답 보기에는 동그라미, 고른 오답에는 빗금을 긋고 해설을 보여 준다.
 */
export default function QuestionCard({ question, index, meta, actions }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const answered = selected !== null;
  const correct = selected === question.answerIndex;

  function choiceClass(i: number): string {
    if (!answered) return "hover:bg-highlight/45";
    if (i === question.answerIndex) return "font-semibold text-graphite";
    if (i === selected) return "text-graphite/70 line-through decoration-red-pen decoration-2";
    return "text-graphite/40";
  }

  return (
    <article className="border-t-2 border-dashed border-graphite/20 pt-6">
      <div className="mb-3 flex items-start justify-between gap-3">
        <h3 className="text-lg leading-relaxed">
          <span className="hand mr-2 text-3xl leading-none text-ink">{index + 1}.</span>
          {question.question}
        </h3>
        {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
      </div>

      <ol className="grid gap-1.5">
        {question.choices.map((choice, i) => (
          <li key={i}>
            <button
              type="button"
              disabled={answered}
              onClick={() => setSelected(i)}
              aria-pressed={selected === i}
              className={`relative flex w-full items-start gap-2 rounded-md px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-ink disabled:cursor-default ${choiceClass(i)}`}
            >
              <span>{LABELS[i]}</span>
              <span className="relative">
                {choice}
                {answered && i === question.answerIndex && <span aria-hidden="true" className="pen-circle" />}
              </span>
              {answered && i === selected && !correct && (
                <span aria-hidden="true" className="red-pen ml-1 text-2xl leading-none">✗</span>
              )}
            </button>
          </li>
        ))}
      </ol>

      {answered && (
        <div role="status" className="mt-3 pl-3">
          <p className="red-pen text-3xl leading-tight">
            {correct ? "정답!" : `아쉬워요, 정답은 ${LABELS[question.answerIndex]}번`}
          </p>
          <p className="mt-1 leading-relaxed text-graphite/85">{question.explanation}</p>
          <button type="button" onClick={() => setSelected(null)} className="btn-pencil mt-3">
            다시 풀기
          </button>
        </div>
      )}

      {meta && <div className="mt-3 pl-3 text-xs text-graphite/50">{meta}</div>}
    </article>
  );
}
