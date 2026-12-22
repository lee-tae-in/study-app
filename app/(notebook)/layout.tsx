import type { ReactNode } from "react";
import NavBar from "@/components/NavBar";
import { TurnLink, TurnSurface } from "@/components/PageTurn";

const RINGS = Array.from({ length: 14 }, (_, i) => i);

/** 퀴즈 만들기·학습 기록 공통: 커팅 매트 위에 펼친 스프링 노트 한 장 */
export default function NotebookLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
      <header className="flex items-center py-5">
        <TurnLink
          href="/"
          direction="back"
          className="hand flex items-center gap-2 text-3xl leading-none text-mat-ink no-underline focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-highlight"
        >
          <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
            <path d="M6 26l2-7L21 6l5 5-13 13z" fill="#ffe066" stroke="#1f2a24" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M6 26l2-7 5 5z" fill="#f2c79b" stroke="#1f2a24" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M6 26l1-3 2 2z" fill="#1f2a24" />
          </svg>
          공부 노트 퀴즈
        </TurnLink>
      </header>

      <div className="relative mt-12">
        <NavBar />
        <TurnSurface className="paper relative z-10 min-h-[70vh] rounded-r-xl rounded-l-sm pb-12 pl-[calc(var(--margin)+1.25rem)] pr-5 shadow-[3px_3px_0_#dfe5ed,6px_6px_0_#cbd3df,0_30px_50px_-25px_rgba(0,0,0,0.6)] sm:pr-10">
          <div aria-hidden="true" className="pointer-events-none absolute -left-3.5 top-6 bottom-6 flex flex-col justify-between">
            {RINGS.map((i) => (
              <i key={i} className="block h-3 w-8 rounded-full border-[3px] border-[#8a94a1] border-t-[#c3cad3] shadow-[0_2px_2px_rgba(0,0,0,0.2)]" />
            ))}
          </div>
          {children}
        </TurnSurface>
      </div>
    </div>
  );
}
