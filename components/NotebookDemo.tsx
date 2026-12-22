"use client";

import { useEffect, useRef } from "react";

/**
 * 표지의 3D 노트 데모: 연필로 노트를 쓰고 → 장을 넘기면 뒷면에 4지선다 문제가 나오고 → 빨간 펜으로 채점.
 * 장 안의 내용은 애니메이션용이라 React가 아니라 DOM으로 직접 그린다(리렌더 없음).
 */

type Example = {
  subject: string;
  date: string;
  note: string[];
  q: string;
  choices: string[];
  answer: number;
  feedback: string;
};

const EXAMPLES: Example[] = [
  {
    subject: "생물", date: "12/22",
    note: ["광합성: 엽록체에서 일어남", "빛 + 이산화탄소 + 물", "→ 포도당 + 산소", "엽록소가 빛을 흡수함"],
    q: "광합성이 일어나는 세포 속 장소는?",
    choices: ["미토콘드리아", "엽록체", "핵", "리보솜"], answer: 1,
    feedback: "정답! 엽록체에서 일어나요",
  },
  {
    subject: "한국사", date: "12/23",
    note: ["고려 건국: 918년, 왕건", "수도는 개경", "불교를 국교로 삼음", "몽골 침입 → 강화도 천도"],
    q: "고려를 세운 사람은?",
    choices: ["궁예", "견훤", "왕건", "이성계"], answer: 2,
    feedback: "정답! 918년 왕건이 세웠어요",
  },
  {
    subject: "영어 단어", date: "12/24",
    note: ["abandon: 버리다", "abundant: 풍부한", "absorb: 흡수하다", "accurate: 정확한"],
    q: "abundant의 뜻으로 알맞은 것은?",
    choices: ["버리다", "흡수하다", "풍부한", "정확한"], answer: 2,
    feedback: "정답! abundant는 '풍부한'",
  },
];
const MARKS = ["①", "②", "③", "④"];

function esc(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c);
}

function introPage(): string {
  return (
    '<div class="inner"><div class="head"><span class="hw">기말고사 D-12</span></div>' +
    '<span class="line"><span class="hw">오늘 배운 거 정리하고</span></span>' +
    '<span class="line"><span class="hw">바로 문제로 풀어 보기!</span></span>' +
    '<span class="line"></span>' +
    '<span class="line"><span class="hw" style="color:#6b7480">오른쪽 장에 정리 →</span></span></div>'
  );
}
function blankPage(): string {
  return '<div class="inner"><div class="head"></div></div>';
}
function notePage(ex: Example, done: boolean): string {
  const cls = done ? " done" : "";
  let html =
    `<div class="inner"><div class="head"><span class="hw w${cls}">${esc(ex.subject)}</span>` +
    `<span class="hw date w${cls}">${esc(ex.date)}</span></div>`;
  for (const l of ex.note) html += `<span class="line"><span class="hw w${cls}">${esc(l)}</span></span>`;
  return html + "</div>";
}
function quizPage(ex: Example, done: boolean): string {
  let html =
    `<div class="inner"><div class="head"><span class="hw">${esc(ex.subject)} 문제</span><span class="stamp">AI 출제</span></div>` +
    `<p class="q">1. ${esc(ex.q)}</p><ol class="choices">`;
  ex.choices.forEach((c, i) => {
    html += `<li><span data-i="${i}">${MARKS[i]} ${esc(c)}</span></li>`;
  });
  return html + `</ol><span class="line feedback"><span class="hw red w${done ? " done" : ""}">${esc(ex.feedback)}</span></span></div>`;
}

/** 손으로 그린 듯한 동그라미 (한 바퀴 조금 넘게) */
function circlePath(cx: number, cy: number, rx: number, ry: number): string {
  const start = -2.5;
  const end = start + Math.PI * 2.15;
  let d = "";
  for (let t = start, n = 0; t <= end; t += 0.12, n++) {
    const wob = 1 + 0.04 * Math.sin(t * 3) + (t - start) * 0.012;
    d += `${n ? " L" : "M"}${(cx + Math.cos(t) * rx * wob).toFixed(1)} ${(cy + Math.sin(t) * ry * wob).toFixed(1)}`;
  }
  return d;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export default function NotebookDemo() {
  const bookRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const spiralRef = useRef<HTMLDivElement>(null);
  const pencilRef = useRef<HTMLDivElement>(null);
  const turnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const book = bookRef.current;
    const left = leftRef.current;
    const right = rightRef.current;
    const spiral = spiralRef.current;
    const pencil = pencilRef.current;
    const turn = turnRef.current;
    if (!book || !left || !right || !spiral || !pencil || !turn) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false;
    let busy = false;
    let index = 0;
    let pencilAt: { x: number; y: number } | null = null;

    function offsetIn(el: HTMLElement, ancestor: HTMLElement) {
      let x = 0;
      let y = 0;
      let node: HTMLElement | null = el;
      while (node && node !== ancestor) {
        x += node.offsetLeft;
        y += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
      }
      return { x, y };
    }
    function tip(el: HTMLElement, frac: number) {
      const p = offsetIn(el, book!);
      return { x: p.x + el.offsetWidth * frac, y: p.y + el.offsetHeight * 0.82 };
    }
    function pencilTf(p: { x: number; y: number }) {
      return `translate(${p.x - pencil!.offsetWidth / 2}px,${p.y - pencil!.offsetHeight}px) translateZ(3px) rotateX(-58deg) rotateZ(24deg)`;
    }
    function movePencil(to: { x: number; y: number }, ms: number) {
      const from = pencilAt ?? { x: to.x + 40, y: to.y - 30 };
      pencilAt = to;
      return pencil!.animate([{ transform: pencilTf(from) }, { transform: pencilTf(to) }], { duration: ms, easing: "ease-in-out", fill: "forwards" }).finished;
    }

    async function writeLine(el: HTMLElement, withPencil: boolean) {
      const dur = Math.max(450, (el.textContent ?? "").length * 80);
      const reveal = el.animate([{ clipPath: "inset(-40% 100% -40% 0)" }, { clipPath: "inset(-40% -3% -40% 0)" }], { duration: dur, easing: "linear", fill: "forwards" });
      if (withPencil) {
        pencil!.classList.add("writing");
        void movePencil(tip(el, 1), dur);
      }
      await reveal.finished;
      el.classList.add("done");
      reveal.cancel();
      pencil!.classList.remove("writing");
    }

    async function writePage(page: HTMLElement) {
      const lines = Array.from(page.querySelectorAll<HTMLElement>(".w:not(.done)"));
      pencil!.classList.add("on");
      for (let i = 0; i < lines.length; i++) {
        if (cancelled) return;
        await movePencil(tip(lines[i], 0), i === 0 ? 500 : 260);
        await writeLine(lines[i], true);
      }
      if (pencilAt) await movePencil({ x: pencilAt.x + 60, y: pencilAt.y + 40 }, 400);
      pencil!.classList.remove("on");
    }

    async function flip(frontHTML: string, backHTML: string) {
      const leaf = document.createElement("div");
      leaf.className = "leaf";
      leaf.innerHTML =
        `<div class="face front lp-paper">${frontHTML}<div class="shade"></div></div>` +
        `<div class="face back lp-paper">${backHTML}<div class="shade"></div></div>`;
      book!.insertBefore(leaf, spiral);
      right!.innerHTML = blankPage();
      const opts: KeyframeAnimationOptions = { duration: 1300, easing: "cubic-bezier(.55,0,.25,1)", fill: "forwards" };
      const shades = leaf.querySelectorAll<HTMLElement>(".shade");
      shades[0].animate([{ opacity: 0 }, { opacity: 0.6, offset: 0.5 }, { opacity: 0.6 }], opts);
      shades[1].animate([{ opacity: 0.6 }, { opacity: 0.6, offset: 0.5 }, { opacity: 0 }], opts);
      await leaf.animate([{ transform: "translateZ(2px) rotateY(0deg)" }, { transform: "translateZ(2px) rotateY(-180deg)" }], opts).finished;
      left!.innerHTML = backHTML;
      leaf.remove();
    }

    async function grade(page: HTMLElement, ex: Example, animate: boolean) {
      const target = page.querySelector<HTMLElement>(`[data-i="${ex.answer}"]`);
      if (!target) return;
      const p = offsetIn(target, page);
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "grade");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", circlePath(p.x + target.offsetWidth / 2, p.y + target.offsetHeight / 2, target.offsetWidth / 2 + 10, target.offsetHeight / 2 + 4));
      svg.appendChild(path);
      page.appendChild(svg);
      if (!animate) return;
      const len = path.getTotalLength();
      path.style.strokeDasharray = String(len);
      await path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 650, easing: "ease-out", fill: "forwards" }).finished;
      const fb = page.querySelector<HTMLElement>(".feedback .w");
      if (fb) await writeLine(fb, false);
    }

    async function play() {
      busy = true;
      turn!.disabled = true;
      const ex = EXAMPLES[index % EXAMPLES.length];
      right!.innerHTML = notePage(ex, false);
      await sleep(250);
      if (cancelled) return;
      await writePage(right!);
      await sleep(500);
      if (cancelled) return;
      await flip(right!.innerHTML, quizPage(ex, false));
      await sleep(200);
      if (cancelled) return;
      await grade(left!, ex, true);
      index++;
      busy = false;
      turn!.disabled = false;
    }

    function showStatic() {
      const ex = EXAMPLES[index % EXAMPLES.length];
      left!.innerHTML = notePage(ex, true);
      right!.innerHTML = quizPage(ex, true);
      void grade(right!, ex, false);
      index++;
    }

    function onTurn() {
      if (busy) return;
      if (reduce) showStatic();
      else void play();
    }
    turn.addEventListener("click", onTurn);

    // 마우스를 따라 노트가 살짝 기울어짐
    function onMove(e: PointerEvent) {
      const r = book!.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
      const dy = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
      book!.style.setProperty("--ry", `${(dx * 8).toFixed(2)}deg`);
      book!.style.setProperty("--rx", `${(26 - dy * 6).toFixed(2)}deg`);
    }
    const tilt = !reduce && window.matchMedia("(pointer: fine)").matches;
    if (tilt) window.addEventListener("pointermove", onMove);

    // 스크롤 위치에 따라 노트가 일어섰다 눕는다: 화면 아래에선 더 기울고, 위로 올라가면 평평해진다
    let scrollFrame = 0;
    function onScroll() {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        const r = book!.getBoundingClientRect();
        const vh = window.innerHeight;
        const p = Math.max(-1, Math.min(1, (vh / 2 - (r.top + r.height / 2)) / vh));
        book!.style.setProperty("--sp", p.toFixed(3));
      });
    }
    if (!reduce) {
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }

    left.innerHTML = introPage();
    right.innerHTML = blankPage();
    if (reduce) {
      showStatic();
      turn.disabled = false;
    } else {
      const fontsReady = document.fonts?.ready ?? Promise.resolve();
      void Promise.race([fontsReady, sleep(2500)])
        .then(() => sleep(500))
        .then(() => {
          if (!cancelled) void play();
        });
    }

    return () => {
      cancelled = true;
      turn.removeEventListener("click", onTurn);
      if (tilt) window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(scrollFrame);
    };
  }, []);

  return (
    <div className="stage">
      <p className="sr-only">
        예시 애니메이션: 연필로 노트를 쓰고 다음 장으로 넘기면, 그 노트로 만든 4지선다 문제가 나오고 빨간 펜으로 정답에 동그라미를 쳐요.
      </p>
      <div className="scene" aria-hidden="true">
        <div className="book" ref={bookRef}>
          <div className="page left lp-paper" ref={leftRef} />
          <div className="page right lp-paper" ref={rightRef} />
          <div className="spiral" ref={spiralRef}>
            {Array.from({ length: 13 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
          <div className="pencil" ref={pencilRef}>
            <svg viewBox="0 0 32 260" preserveAspectRatio="none">
              <rect x="4" y="0" width="24" height="26" rx="6" fill="#f08ca0" />
              <rect x="3" y="24" width="26" height="16" fill="#b9c1cb" />
              <rect x="3" y="28" width="26" height="2.5" fill="#8a94a1" />
              <rect x="3" y="34" width="26" height="2.5" fill="#8a94a1" />
              <rect x="3" y="40" width="26" height="170" fill="#ffd43b" />
              <rect x="3" y="40" width="8" height="170" fill="#ffe885" />
              <rect x="21" y="40" width="8" height="170" fill="#f0b90b" />
              <path d="M3 210 L29 210 L16 252 Z" fill="#f2c79b" />
              <path d="M11 236 L21 236 L16 252 Z" fill="#2f343b" />
            </svg>
          </div>
        </div>
      </div>
      <button className="btn btn-line turn" ref={turnRef} type="button" disabled>
        다음 장 넘기기
      </button>
    </div>
  );
}
