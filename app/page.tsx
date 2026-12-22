import NotebookDemo from "@/components/NotebookDemo";
import { TurnLink, TurnSurface } from "@/components/PageTurn";
import "./landing.css";

/** 표지(소개) 화면. "시작하기"를 누르면 표지가 넘어가며 퀴즈 만들기 장이 나온다. */
export default function CoverPage() {
  return (
    <TurnSurface className="landing">
      <div className="wrap">
        <header className="top">
          <span className="brand">
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M6 26l2-7L21 6l5 5-13 13z" fill="#ffe066" stroke="#1f2a24" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M6 26l2-7 5 5z" fill="#f2c79b" stroke="#1f2a24" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M6 26l1-3 2 2z" fill="#1f2a24" />
            </svg>
            공부 노트 퀴즈
          </span>
          <TurnLink className="btn btn-main" href="/quiz">
            시작하기
          </TurnLink>
        </header>

        <main>
          <section className="hero">
            <div>
              <h1>
                내가 쓴 노트가
                <br />
                시험지가 돼요
              </h1>
              <p className="lead">
                공부한 내용을 붙여 넣으면 AI가 4지선다 문제로 바꿔 줘요. 바로 풀고, 채점하고, 과목별로 모아 뒀다가 시험 전에 다시 풀어요.
              </p>
              <div className="actions">
                <TurnLink className="btn btn-main" href="/quiz">
                  시작하기
                </TurnLink>
                <TurnLink className="btn btn-line" href="/history">
                  나의 학습 기록
                </TurnLink>
              </div>
              <p className="fine">무료이고 로그인이 필요 없어요. 노트는 2,000자까지, 한 번에 3~5문항을 만들 수 있어요.</p>
            </div>
            <NotebookDemo />
          </section>

          <section className="sheet lp-paper" aria-label="사용 방법과 기능">
            <div className="sheet-head">
              <p>공부 노트 퀴즈 사용법</p>
            </div>
            <div className="cols">
              <div>
                <h2>이렇게 써요</h2>
                <ol className="steps">
                  <li><strong>노트 붙여 넣기</strong>과목 이름과 공부한 내용을 적어요.</li>
                  <li><strong>문항 수 고르기</strong>3~5개 중에 고르고 &quot;퀴즈 만들기&quot;를 눌러요.</li>
                  <li><strong>풀고 채점하기</strong>보기를 누르면 빨간 펜으로 채점하고 해설이 나와요.</li>
                  <li><strong>저장하고 복습하기</strong>&quot;나의 학습 기록&quot;에서 과목별로 다시 풀어요.</li>
                </ol>
              </div>
              <div>
                <h2>이런 것도 돼요</h2>
                <ul className="feats">
                  <li><strong><span className="marker">노트에 있는 내용으로만</span></strong>노트에 없는 내용은 문제로 내지 않아요. 정답 위치도 골고루 섞여요.</li>
                  <li><strong><span className="marker">몇 번이고 다시 풀기</span></strong>&quot;다시 풀기&quot;를 누르면 처음 상태로 돌아가요.</li>
                  <li><strong><span className="marker">과목별로 정리</span></strong>최신순이나 오래된 순으로 보고, 문제를 고치거나 지울 수 있어요.</li>
                </ul>
              </div>
            </div>
          </section>

          <section className="postit" aria-labelledby="cta-title">
            <h2 id="cta-title">
              오늘 배운 거,
              <br />
              지금 시험 봐요
            </h2>
            <p>가입도 설치도 필요 없어요.</p>
            <TurnLink className="btn btn-ink" href="/quiz">
              시작하기
            </TurnLink>
          </section>
        </main>

        <footer>
          <span>AI가 만든 문제는 틀릴 수 있어요. 노트와 함께 확인하세요.</span>
          <a href="https://github.com/lee-tae-in/study-app">GitHub</a>
        </footer>
      </div>
    </TurnSurface>
  );
}
