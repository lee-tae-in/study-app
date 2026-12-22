"use client";

import { useState } from "react";
import { questionSchema, type Question } from "@/lib/schema";

type Props = {
  initial: Question;
  onSave: (question: Question) => Promise<void>;
  onCancel: () => void;
};

const inputClass = "field";

/** 문항 수정 폼: 저장 전에 보기 4개·중복 없음·정답 선택 규칙을 검사한다. */
export default function QuestionEditor({ initial, onSave, onCancel }: Props) {
  const [draft, setDraft] = useState<Question>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function setChoice(i: number, value: string) {
    setDraft((d) => ({ ...d, choices: d.choices.map((c, j) => (j === i ? value : c)) }));
  }

  async function handleSave() {
    const parsed = questionSchema.safeParse(draft);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "입력값을 확인해 주세요.");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSave(parsed.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "저장하지 못했어요.");
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-4 rounded-md border-2 border-dashed border-ink/40 bg-white/60 p-4 sm:p-5">
      <label className="grid gap-1">
        <span className="hand text-2xl leading-none">문제</span>
        <textarea
          className={inputClass}
          rows={2}
          value={draft.question}
          onChange={(e) => setDraft({ ...draft, question: e.target.value })}
        />
      </label>

      <fieldset className="grid gap-2">
        <legend className="mb-1"><span className="hand text-2xl leading-none">보기</span> <span className="text-sm text-graphite/60">(정답에 체크)</span></legend>
        {draft.choices.map((choice, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              type="radio"
              className="h-4 w-4 accent-ink"
              name="answer"
              aria-label={`${i + 1}번을 정답으로`}
              checked={draft.answerIndex === i}
              onChange={() => setDraft({ ...draft, answerIndex: i })}
            />
            <input
              className={inputClass}
              aria-label={`보기 ${i + 1}`}
              value={choice}
              onChange={(e) => setChoice(i, e.target.value)}
            />
          </div>
        ))}
      </fieldset>

      <label className="grid gap-1">
        <span className="hand text-2xl leading-none">해설</span>
        <textarea
          className={inputClass}
          rows={2}
          value={draft.explanation}
          onChange={(e) => setDraft({ ...draft, explanation: e.target.value })}
        />
      </label>

      {error && <p className="text-sm text-red-pen" role="alert">{error}</p>}

      <div className="flex items-center justify-end gap-3">
        <button type="button" onClick={onCancel} disabled={saving} className="btn-pencil">
          취소
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="btn btn-ink px-4 py-1.5 text-base"
        >
          {saving ? "저장 중…" : "수정 저장"}
        </button>
      </div>
    </div>
  );
}
