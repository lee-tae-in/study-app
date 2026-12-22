/** AI가 문제를 만드는 동안 연필이 줄마다 글씨를 써 내려가는 로딩 표시. */
export default function PencilLoader() {
  return (
    <div className="pencil-loader" role="status">
      <span className="sr-only">AI가 문제를 만들고 있어요.</span>
      <div aria-hidden="true">
        <span className="pl-line" />
        <span className="pl-line" />
        <span className="pl-line" />
        <span className="pl-line" />
        <div className="pl-pencil">
          <svg viewBox="0 0 80 14" preserveAspectRatio="none">
            <path d="M0 7 L14 1 L14 13 Z" fill="#f2c79b" />
            <path d="M0 7 L5 4.9 L5 9.1 Z" fill="#2f343b" />
            <rect x="14" y="1" width="52" height="12" fill="#ffd43b" />
            <rect x="14" y="1" width="52" height="4" fill="#ffe885" />
            <rect x="14" y="9" width="52" height="4" fill="#f0b90b" />
            <rect x="66" y="1" width="6" height="12" fill="#b9c1cb" />
            <rect x="72" y="1" width="8" height="12" rx="2" fill="#f08ca0" />
          </svg>
        </div>
      </div>
      <p className="nb-text hand mt-[var(--rule)] text-2xl text-graphite/70">AI가 노트를 읽고 문제를 쓰고 있어요…</p>
    </div>
  );
}
