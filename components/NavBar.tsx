"use client";

import { usePathname } from "next/navigation";
import { TurnLink } from "@/components/PageTurn";

const TABS = [
  { href: "/quiz", label: "퀴즈 만들기", color: "bg-highlight" },
  { href: "/history", label: "나의 학습 기록", color: "bg-[#a9dcc6]" },
];

/** 노트 위쪽에 붙은 색인 탭. 지금 보고 있는 탭은 종이와 이어져 보인다. */
export default function NavBar() {
  const pathname = usePathname();
  return (
    <nav aria-label="노트 탭" className="absolute -top-11 right-3 z-0 flex gap-1.5 sm:-top-10 sm:right-8">
      {TABS.map((tab) => {
        const active = pathname === tab.href;
        return (
          <TurnLink
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`hand rounded-t-lg px-4 pb-5 text-xl sm:pb-4 leading-none text-graphite no-underline shadow-[0_-2px_6px_rgba(0,0,0,0.12)] transition-transform focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-highlight sm:text-2xl ${
              active ? "bg-paper pt-3" : `${tab.color} translate-y-1.5 pt-2.5 hover:translate-y-0.5`
            }`}
          >
            {tab.label}
          </TurnLink>
        );
      })}
    </nav>
  );
}
