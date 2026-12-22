/** 문제를 다 풀면 빨간 도장으로 점수를 찍는다. */
export default function ScoreStamp({ score, total }: { score: number; total: number }) {
  const ratio = total ? score / total : 0;
  const word = ratio === 1 ? "참 잘했어요" : ratio >= 0.6 ? "잘했어요" : "다시 풀어 봐요";
  return (
    <div role="status">
      <span className="sr-only">
        {total}문제 중 {score}개 맞혔어요. {word}
      </span>
      <div className="score-stamp" aria-hidden="true">
        <b>
          {score}/{total}
        </b>
        <small>{word}</small>
      </div>
    </div>
  );
}
