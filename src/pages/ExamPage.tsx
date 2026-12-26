import { Solution } from '../content/Solution';
import { JapaneseText, Passage, QuestionFigure } from '../content/JapaneseText';
import { kindNames } from '../content/types';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, XCircle, HelpCircle, BookOpen, ListChecks } from 'lucide-react';
import { flatten, loadPaper, type FlatQuestion, type Paper } from '../content/types';
import { Link } from '../app/router';
import { statOf, useProgress } from '../state/progress';

function useQueryNumber(fallback: number) {
  const [num, setNum] = useState(() => {
    const raw = new URLSearchParams(window.location.search).get('q');
    const n = raw ? Number(raw) : NaN;
    return Number.isFinite(n) ? n : fallback;
  });
  useEffect(() => {
    const onPop = () => {
      const raw = new URLSearchParams(window.location.search).get('q');
      const n = raw ? Number(raw) : NaN;
      setNum(Number.isFinite(n) ? n : fallback);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [fallback]);
  return [num, setNum] as const;
}

export function ExamPage({ paperId }: { paperId: string }) {
  const [paper, setPaper] = useState<Paper | null>(null);
  const [error, setError] = useState('');
  const [current, setCurrent] = useQueryNumber(0);
  const answers = useProgress((s) => s.answers);
  const record = useProgress((s) => s.record);

  useEffect(() => {
    let disposed = false;
    setPaper(null);
    setError('');
    loadPaper(paperId)
      .then((p) => {
        if (!disposed) setPaper(p);
      })
      .catch((e) => {
        if (!disposed) setError(e instanceof Error ? e.message : '试卷加载失败');
      });
    return () => {
      disposed = true;
    };
  }, [paperId]);

  const questions = useMemo(() => (paper ? flatten(paper) : []), [paper]);
  const index = useMemo(() => {
    if (!questions.length) return 0;
    const found = questions.findIndex((q) => q.number === current);
    return found >= 0 ? found : 0;
  }, [questions, current]);
  const question: FlatQuestion | undefined = questions[index];
  const keys = useMemo(() => questions.map((q) => q.key), [questions]);
  const stat = statOf(keys, answers);

  const setIndex = (i: number) => {
    const target = questions[i];
    if (!target) return;
    setCurrent(target.number);
    window.scrollTo({ top: 0 });
    const url = `/exam/${paperId}?q=${target.number}`;
    window.history.replaceState({}, '', url);
  };

  if (error) {
    return (
      <main id="main" className="page">
        <div className="empty-state" role="alert">
          <h3>试卷加载失败</h3>
          <p>{error}</p>
          <Link to="/" className="button" style={{ marginTop: 14 }}>返回题库</Link>
        </div>
      </main>
    );
  }

  if (!paper || !question) {
    return (
      <main id="main" className="page">
        <div className="empty-state"><p className="muted">正在展开试卷…</p></div>
      </main>
    );
  }

  const rec = answers[question.key];
  const answered = !!rec;
  const correctIndex = question.answer ? question.answer - 1 : -1;
  const canJudge = question.complete && question.answer !== null && question.options.length === 4 && question.options.every((o) => o);

  const pick = (i: number) => {
    if (!canJudge) return;
    record(question.key, i + 1, i === correctIndex);
  };

  const total = questions.filter((q) => q.complete).length;
  const progressPct = total ? Math.round((stat.answered / total) * 100) : 0;

  return (
    <main id="main" className="page">
      <div className="workspace">
        <div className="workspace-main">
          <div className="question-header">
            <h1>
              <Link to="/" className="button button-ghost" style={{ padding: '6px 10px' }} aria-label="返回题库">
                <ArrowLeft size={16} />
              </Link>
              {paper.title}
              <span className="pill">JLPT {paper.level}</span>
            </h1>
            <span className="muted">
              {question.sectionName} · 第 {index + 1} / {questions.length} 题
            </span>
          </div>

          <div className="progress-bar" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
            <i style={{ width: `${progressPct}%` }} />
          </div>

          {paper.notice && <p className="source-note">{paper.notice}</p>}

          {question.passageText ? (
            <section className="passage-card">
              <h3>{question.kind === 'grammar' ? '语法填空' : '阅读材料'}</h3>
              <Passage key={question.passageText} text={question.passageText} />
            </section>
          ) : null}

          <section className="question-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="pill">問 {question.sourceNumber}</span>
              <span className="muted">{kindNames[question.kind]}</span>
              {!canJudge && <span className="pill">待补全</span>}
            </div>
            <p className="instruction" lang="ja">{question.instruction}</p>
            <p className="prompt" lang="ja"><JapaneseText text={question.prompt || '（原卷题干待补全）'} /></p>
            {question.table && <Passage key={question.key} text={question.table} />}
            {question.figure && <QuestionFigure figure={question.figure} />}
            <div className="options">
              {question.options.map((opt, i) => {
                const picked = rec?.picked === i + 1;
                let cls = 'option';
                if (answered && canJudge) {
                  if (i === correctIndex) cls += ' correct';
                  else if (picked) cls += ' wrong';
                } else if (picked) cls += ' picked';
                return (
                  <button key={i} className={cls} onClick={() => pick(i)} disabled={!canJudge} lang="ja">
                    <span className="num">{i + 1}</span>
                    <span className={question.spellingVariants ? 'spelling-text' : undefined}>
                      <JapaneseText text={opt || '（选项缺失）'} />
                    </span>
                  </button>
                );
              })}
            </div>

            {answered && canJudge ? (
              <div className={`judge ${rec.correct ? 'ok' : 'bad'}`} role="status">
                {question.solution?.caution ? (
                  <>
                    <HelpCircle size={18} />
                    {rec.correct ? '与参考答案一致' : `参考答案为 ${question.answer}`}，原资料有疑点，详见解析。
                  </>
                ) : (
                  <>
                    {rec.correct ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                    {rec.correct ? '回答正确' : `回答错误，正确答案是 ${question.answer}`}
                  </>
                )}
              </div>
            ) : null}
            {!canJudge ? (
              <div className="judge none">
                <HelpCircle size={18} />
                {question.note || '本题内容或答案待补全'}，暂不计分。
              </div>
            ) : null}

            <div className="nav-row">
              <div className="group">
                <button className="button" onClick={() => setIndex(Math.max(0, index - 1))} disabled={index === 0}>
                  <ArrowLeft size={16} />上一题
                </button>
                <button className="button" onClick={() => setIndex(Math.min(questions.length - 1, index + 1))} disabled={index === questions.length - 1}>
                  下一题<ArrowRight size={16} />
                </button>
              </div>
              <Link to={`/result/${paper.id}`} className="button button-primary">
                查看成绩
              </Link>
            </div>
          </section>

          <Solution question={question} picked={rec?.picked} />
        </div>

        <aside className="side-card" aria-label="答题卡">
          <h3>答题卡 · 已答 {stat.answered} / {total}</h3>
          {total < questions.length && <span className="muted">虚线标出的 {questions.length - total} 题不计分</span>}
          <div className="sheet">
            {questions.map((q, i) => {
              const r = answers[q.key];
              let cls = '';
              if (i === index) cls = 'current';
              else if (r) cls = r.correct ? 'done' : 'wrong';
              return (
                <button key={q.key} className={cls} title={q.complete ? q.sectionName : `待补全 · ${q.sectionName}`} data-incomplete={!q.complete || undefined} onClick={() => setIndex(i)} aria-label={`第 ${q.number} 题`}>
                  {q.number}
                </button>
              );
            })}
          </div>
          <div className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ListChecks size={14} />正确 {stat.correct} · 错误 {stat.wrong}
          </div>
          <button className="button button-ghost" onClick={() => useProgress.getState().resetPaper(keys)}>
            清空本卷作答
          </button>
          <Link to="/" className="button">
            <BookOpen size={15} />返回题库
          </Link>
        </aside>
      </div>
    </main>
  );
}