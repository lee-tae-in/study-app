"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, type ComponentProps, type MouseEvent, type ReactNode } from "react";

/**
 * 페이지를 넘길 때 넘어가는 '현재 장'. 화면마다 하나만 둔다.
 * 넘기는 동안 원래 내용은 숨겨 두고(그 아래로 새 장이 보이게), 경로가 바뀌면 숨김을 푼다.
 */
export function TurnSurface({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  useEffect(() => {
    ref.current?.removeAttribute("data-turning");
  }, [pathname]);
  return (
    <div ref={ref} data-turn-surface="" className={className}>
      {children}
    </div>
  );
}

type Direction = "forward" | "back";

/** 넘기는 장에 쓸 복제본: 같은 id가 두 번 생기지 않게 지운다. */
function cloneFor(el: HTMLElement): HTMLElement {
  const clone = el.cloneNode(true) as HTMLElement;
  clone.removeAttribute("data-turn-surface");
  clone.removeAttribute("data-turning");
  clone.removeAttribute("id");
  clone.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
  return clone;
}

function placeAt(el: HTMLElement, rect: DOMRect) {
  Object.assign(el.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
}

/** PC 양면으로 펼쳐져 있으면 왼쪽·오른쪽 장을 돌려준다. */
function spreadPages(surface: HTMLElement): { left: HTMLElement; right: HTMLElement } | null {
  if (getComputedStyle(surface).display !== "grid") return null;
  const left = surface.querySelector<HTMLElement>(":scope > .nb-left");
  const right = surface.querySelector<HTMLElement>(":scope > .nb-right");
  return left && right ? { left, right } : null;
}

/**
 * 현재 장을 복제해 넘기는 동안 navigate()로 새 장을 그 아래에 띄운다.
 * 양면으로 펼친 노트에서는 오른쪽 장만 가운데 스프링을 축으로 왼쪽으로 넘어간다.
 */
export function turnPage(navigate: () => void, direction: Direction = "forward"): void {
  const surface = document.querySelector<HTMLElement>("[data-turn-surface]");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!surface || reduce || typeof surface.animate !== "function") {
    navigate();
    return;
  }

  const spread = direction === "forward" ? spreadPages(surface) : null;
  const source = spread ? spread.right : surface;

  const stage = document.createElement("div");
  stage.className = "turn-stage";
  stage.setAttribute("aria-hidden", "true");

  // 양면: 넘어가는 동안 왼쪽 장은 그대로 있다가, 넘어온 장에 덮인다
  if (spread) {
    const still = document.createElement("div");
    still.className = "turn-still";
    placeAt(still, spread.left.getBoundingClientRect());
    still.append(cloneFor(spread.left));
    stage.append(still);
  }

  const leaf = document.createElement("div");
  leaf.className = "turn-leaf";
  placeAt(leaf, source.getBoundingClientRect());
  leaf.style.transformOrigin = direction === "forward" ? "0 50%" : "100% 50%";

  const front = document.createElement("div");
  front.className = "turn-face";
  if (!spread) {
    // 표지(소개 화면)처럼 배경이 body에 있는 장도 그대로 보이게 매트 배경을 깐다
    const bodyStyle = getComputedStyle(document.body);
    front.style.backgroundColor = bodyStyle.backgroundColor;
    front.style.backgroundImage = bodyStyle.backgroundImage;
    front.style.backgroundSize = bodyStyle.backgroundSize;
  }
  const frontShade = document.createElement("div");
  frontShade.className = "turn-shade";
  front.append(cloneFor(source), frontShade);

  const back = document.createElement("div");
  back.className = "turn-face back paper";
  const backShade = document.createElement("div");
  backShade.className = "turn-shade";
  back.append(backShade);

  leaf.append(front, back);
  stage.append(leaf);
  document.body.append(stage);

  surface.setAttribute("data-turning", "");
  navigate();

  const timing: KeyframeAnimationOptions = { duration: spread ? 850 : 950, easing: "cubic-bezier(.55,0,.25,1)", fill: "forwards" };
  const angle = direction === "forward" ? -180 : 180;
  frontShade.animate([{ opacity: 0 }, { opacity: 0.6, offset: 0.5 }, { opacity: 0.6 }], timing);
  backShade.animate([{ opacity: 0.6 }, { opacity: 0.6, offset: 0.5 }, { opacity: 0 }], timing);
  leaf
    .animate([{ transform: "rotateY(0deg)" }, { transform: `rotateY(${angle}deg)` }], timing)
    .finished.then(() => (spread ? stage.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: "forwards" }).finished : undefined))
    .catch(() => undefined)
    .finally(() => stage.remove());

  // 경로가 바뀌지 않는 경우(오류 등)에도 원래 내용이 계속 숨어 있지 않게
  window.setTimeout(() => surface.removeAttribute("data-turning"), 3000);
}

type TurnLinkProps = Omit<ComponentProps<typeof Link>, "href" | "onClick"> & {
  href: string;
  direction?: Direction;
};

/** 누르면 노트 한 장이 넘어가며 이동하는 링크. 새 탭 열기(Ctrl/⌘ 클릭)는 그대로 둔다. */
export function TurnLink({ href, direction = "forward", children, ...rest }: TurnLinkProps) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    router.prefetch(href);
  }, [router, href]);

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    if (pathname === href) return;
    turnPage(() => router.push(href), direction);
  }

  return (
    <Link href={href} onClick={handleClick} {...rest}>
      {children}
    </Link>
  );
}
