import type { Metadata } from "next";
import { Gowun_Dodum, Nanum_Pen_Script } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// 한글 글꼴은 preload 대상 subset이 없어 preload를 끈다 (글꼴 파일은 빌드 때 받아 함께 배포된다)
const gowun = Gowun_Dodum({ weight: "400", variable: "--font-gowun", display: "swap", preload: false });
const nanumPen = Nanum_Pen_Script({ weight: "400", variable: "--font-nanum-pen", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "공부 노트 퀴즈",
  description: "공부 노트를 붙여 넣으면 AI가 4지선다 문제로 바꿔 줘요. 무료이고 로그인 없이 바로 쓸 수 있어요.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" className={`${gowun.variable} ${nanumPen.variable}`}>
      <body>{children}</body>
    </html>
  );
}
