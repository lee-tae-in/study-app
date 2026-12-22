"use client";

import { useState } from "react";
import { questionSchema, type Question } from "@/lib/schema";

type Props = {
  initial: Question;
  onSave: (question: Question) => Promise<void>;
  onCancel: () => void;
};

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200";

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
    <div className="grid gap-3 rounded-2xl border-2 border-indigo-200 bg-white p-5 shadow-sm">
      <label className="grid gap-1 text-sm font-medium">
        문제
        <textarea
          className={inputClass}
          rows={2}
          value={draft.question}
          onChange={(e) => setDraft({ ...draft, question: e.target.value })}
        />
      </label>

      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">보기 (정답에 체크)</legend>
        {draft.choices.map((choice, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              type="radio"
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

      <label className="grid gap-1 text-sm font-medium">
        해설
        <textarea
          className={inputClass}
          rows={2}
          value={draft.explanation}
          onChange={(e) => setDraft({ ...draft, explanation: e.target.value })}
        />
      </label>

      {error && <p className="text-sm text-rose-600" role="alert">{error}</p>}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} disabled={saving} className="rounded-lg px-4 py-2 text-sm text-slate-600 hover:bg-slate-100">
          취소
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving ? "저장 중…" : "수정 저장"}
        </button>
      </div>
    </div>
  );
}
