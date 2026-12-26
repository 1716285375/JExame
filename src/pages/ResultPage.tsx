import { Solution } from '../content/Solution';
import { JapaneseText, Passage, QuestionFigure } from '../content/JapaneseText';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, RotateCcw, ArrowUpRight } from 'lucide-react';
import { flatten, loadPaper, type Paper } from '../content/types';
import { Link } from '../app/router';
import { statOf, useProgress } from '../state/progress';

export function ResultPage({ paperId }: { paperId: string }) {
  const [paper, setPaper] = useState<Paper | null>(null);
  const [error, setError] = useState('');
  const answers = useProgress((s) => s.answers);

  useEffect(() => {
    let disposed = false;
    loadPaper(paperId)
      .then((p) => !disposed && setPaper(p))
      .catch((e) => !disposed && setError(e instanceof Error ? e.message : '加载失败'));
    return () => {
      disposed = true;
    };
  }, [paperId]);

  const questions = useMemo(() => (paper ? flatten(paper) : []), [paper]);
  const keys = useMemo(() => questions.map((q) => q.key), [questions]);
  const stat = statOf(keys, answers);
  const wrong = useMemo(() => questions.filter((q) => answers[q.key] && !answers[q.key].correct), [questions, answers]);
  const resume = questions.find((q) => q.complete && !answers[q.key]) ?? questions.find((q) => q.complete);
  const rate = stat.answered ? Math.round((stat.correct / stat.answered) * 100) : 0;

  if (error) {
    return (
      <main id="main" className="page">
        <div className="empty-state" role="alert"><h3>加载失败</h3><p>{error}</p></div>
      </main>
    );
  }
  if (!paper) {
    return (
      <main id="main" className="page">
        <div className="empty-state"><p className="muted">正在统计成绩…</p></div>
      </main>
    );
  }

  return (
    <main id="main" className="page">
      <section className="result-hero">
        <div>
          <span className="eyebrow"><span className="tiny-line" />RESULT</span>
          <h1>{paper.title} · JLPT {paper.level}</h1>
        </div>
        <div className="stat-row">
          <div className="stat"><b>{stat.answered}</b><span>已作答</span></div>
          <div className="stat"><b>{stat.correct}</b><span>正确</span></div>
          <div className="stat"><b>{stat.wrong}</b><span>错误</span></div>
          <div className="stat"><b>{rate}%</b><span>正确率</span></div>
          <div className="stat"><b>{questions.length}</b><span>总题数</span></div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to={`/exam/${paper.id}?q=${resume?.number ?? 1}`} className="button button-primary">继续作答</Link>
          <button className="button" onClick={() => useProgress.getState().resetPaper(keys)}>
            <RotateCcw size={15} />重做本卷
          </button>
          <Link to="/" className="button"><ArrowLeft size={15} />返回题库</Link>
        </div>
      </section>

      <section style={{ marginTop: 30 }}>
        <div className="section-heading">
          <div>
            <span className="eyebrow">REVIEW</span>
            <h2>错题回顾</h2>
          </div>
          <span className="muted">{wrong.length} 道</span>
        </div>

        {wrong.length ? (
          <div className="wrong-list">
            {wrong.map((q) => {
              const rec = answers[q.key];
              return (
                <article key={q.key} className="wrong-item">
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <span className="pill">問 {q.sourceNumber}</span>
                    <span className="muted">{q.sectionName}</span>
                  </div>
                  <p className="q" lang="ja"><JapaneseText text={q.prompt} /></p>
                  {q.table && <Passage text={q.table} />}
                  {q.figure && <QuestionFigure figure={q.figure} />}
                  <p className="line">你的选择：<b lang="ja" className={q.spellingVariants ? 'spelling-text' : undefined}>{rec.picked}. {q.options[rec.picked - 1] || '—'}</b></p>
                  <p className="line">{q.solution?.caution ? '参考答案' : '正确答案'}：<b lang="ja" className={q.spellingVariants ? 'spelling-text' : undefined}>{q.answer ? `${q.answer}. ${q.options[q.answer - 1] ?? ''}` : '待补全'}</b></p>
                  <Solution question={q} picked={rec?.picked} review />
                  <Link to={`/exam/${paper.id}?q=${q.number}`} className="button button-ghost" style={{ justifySelf: 'start' }}>
                    回到该题<ArrowUpRight size={15} />
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <h3>{stat.answered ? '本卷暂无错题' : '还没有作答记录'}</h3>
            <p>{stat.answered ? '保持手感，再刷一场。' : '先去做几道题吧。'}</p>
          </div>
        )}
      </section>
    </main>
  );
}