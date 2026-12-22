"use client";

import { useState, type ReactNode } from "react";
import type { Question } from "@/lib/schema";

const LABELS = ["①", "②", "③", "④"];

type Props = {
  question: Question;
  index: number;
  meta?: ReactNode;
  actions?: ReactNode;
  /** 풀면 맞았는지(true/false), "다시 풀기"를 누르면 null을 알려 준다. */
  onAnswer?: (correct: boolean | null) => void;
};

/**
 * 문제 풀기 모드 카드: 정답을 숨겼다가, 보기를 누르면 빨간 펜으로 채점한다.
 * 정답 보기에는 동그라미, 고른 오답에는 빗금을 긋고 해설을 보여 준다.
 * 모든 줄은 노트 줄 간격(--rule)에 맞춘다.
 */
export default function QuestionCard({ question, index, meta, actions, onAnswer }: Props) {
  const [selected, setSelected] = useState<number | null>(null);
  const answered = selected !== null;
  const correct = selected === question.answerIndex;

  function choose(i: number) {
    setSelected(i);
    onAnswer?.(i === question.answerIndex);
  }

  function reset() {
    setSelected(null);
    onAnswer?.(null);
  }

  function choiceClass(i: number): string {
    if (!answered) return "hover:bg-highlight/45";
    if (i === question.answerIndex) return "font-semibold text-graphite";
    if (i === selected) return "text-graphite/70 line-through decoration-red-pen decoration-2";
    return "text-graphite/40";
  }

  return (
    <article className="pt-[var(--rule)]">
      <div className="flex items-start justify-between gap-3">
        <h3 className="m-0 text-[1.05rem] font-normal leading-[var(--rule)]">
          <span className="hand mr-2 text-3xl leading-[0] text-ink">{index + 1}.</span>
          {question.question}
        </h3>
        {actions && <div className="flex h-[var(--rule)] shrink-0 items-center gap-2">{actions}</div>}
      </div>

      <ol>
        {question.choices.map((choice, i) => (
          <li key={i}>
            <button
              type="button"
              disabled={answered}
              onClick={() => choose(i)}
              aria-pressed={selected === i}
              className={`relative flex w-full items-start gap-2 rounded-md px-3 text-left leading-[var(--rule)] transition-colors focus-visible:outline-2 focus-visible:outline-ink disabled:cursor-default ${choiceClass(i)}`}
            >
              <span>{LABELS[i]}</span>
              <span className="relative">
                {choice}
                {answered && i === question.answerIndex && <span aria-hidden="true" className="pen-circle" />}
              </span>
              {answered && i === selected && !correct && (
                <span aria-hidden="true" className="red-pen ml-1 text-2xl leading-[0]">✗</span>
              )}
            </button>
          </li>
        ))}
      </ol>

      {answered && (
        <div role="status" className="pl-3">
          <p className="red-pen m-0 text-3xl leading-[var(--rule)]">
            {correct ? "정답!" : `아쉬워요, 정답은 ${LABELS[question.answerIndex]}번`}
          </p>
          <p className="m-0 leading-[var(--rule)] text-graphite/85">{question.explanation}</p>
          <div className="flex h-[var(--rule)] items-center">
            <button type="button" onClick={reset} className="btn-pencil py-0.5">
              다시 풀기
            </button>
          </div>
        </div>
      )}

      {meta && <div className="pl-3 text-xs leading-[var(--rule)] text-graphite/50">{meta}</div>}
    </article>
  );
}
