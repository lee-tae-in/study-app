import type { ReactNode } from "react";
import NavBar from "@/components/NavBar";
import { TurnLink, TurnSurface } from "@/components/PageTurn";

const ring = (n: number) => Array.from({ length: n }, (_, i) => i);
const RING = "block rounded-full border-[3px] border-[#8a94a1] shadow-[0_2px_2px_rgba(0,0,0,0.2)]";

/**
 * 퀴즈 만들기·학습 기록 공통: 커팅 매트 위에 펼친 스프링 노트.
 * 각 화면은 왼쪽 장(.nb-left)과 오른쪽 장(.nb-right)을 그린다.
 * 휴대폰: 위쪽 스프링 수첩 / 태블릿: 왼쪽 스프링 한 장 / PC: 가운데 스프링 양면.
 * 스프링은 넘어가는 장(TurnSurface) 밖, 장 넘김 무대(z-100)보다 위에 두어 넘기는 동안에도 제자리에 있다.
 */
export default function NotebookLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 sm:px-6 lg:max-w-6xl">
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

      <div className="relative mt-14 sm:mt-12">
        <NavBar />
        <TurnSurface className="notebook">{children}</TurnSurface>

        <div aria-hidden="true" className="pointer-events-none absolute inset-x-4 -top-3 z-[110] flex justify-between sm:hidden">
          {ring(11).map((i) => (
            <i key={i} className={`${RING} h-6 w-3 border-r-[#c3cad3]`} />
          ))}
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -left-3.5 top-6 bottom-6 z-[110] hidden flex-col justify-between sm:flex lg:hidden">
          {ring(14).map((i) => (
            <i key={i} className={`${RING} h-3 w-8 border-t-[#c3cad3]`} />
          ))}
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-6 bottom-6 z-[110] hidden -translate-x-1/2 flex-col justify-between lg:flex">
          {ring(16).map((i) => (
            <i key={i} className={`${RING} h-3.5 w-11 border-t-[#c3cad3]`} />
          ))}
        </div>
      </div>
    </div>
  );
}
