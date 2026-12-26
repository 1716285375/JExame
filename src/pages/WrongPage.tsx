import { Solution } from '../content/Solution';
import { JapaneseText, Passage, QuestionFigure } from '../content/JapaneseText';
import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Trash2 } from 'lucide-react';
import { loadManifest, loadPaper, flatten, type FlatQuestion } from '../content/types';
import { Link } from '../app/router';
import { useProgress } from '../state/progress';

export function WrongPage() {
  const [items, setItems] = useState<FlatQuestion[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const answers = useProgress((s) => s.answers);
  const clearAll = useProgress((s) => s.clearAll);

  const wrongKeys = useMemo(
    () => new Set(Object.keys(answers).filter((key) => !answers[key].correct)),
    [answers],
  );

  useEffect(() => {
    let disposed = false;
    setItems([]);
    setError('');
    if (!wrongKeys.size) {
      setLoading(false);
      return;
    }
    setLoading(true);
    loadManifest()
      .then(async (m) => {
        if (disposed) return;
        const paperIds = new Set([...wrongKeys].map((k) => k.split('#')[0]));
        const loaded: FlatQuestion[] = [];
        for (const { id } of m.papers) {
          if (!paperIds.has(id)) continue;
          try {
            const paper = await loadPaper(id);
            if (disposed) return;
            const flat = flatten(paper);
            flat.forEach((q) => {
              if (wrongKeys.has(q.key)) loaded.push(q);
            });
          } catch {
            if (disposed) return;
          }
        }
        if (disposed) return;
        setItems(loaded);
        if (loaded.length < wrongKeys.size) {
          setError('有些错题的试卷不在当前题库中或加载失败。接入对应试卷后即可查看，作答记录仍保留。');
        }
      })
      .catch(() => { if (!disposed) setError('无法加载题库，请检查后重试。'); })
      .finally(() => !disposed && setLoading(false));
    return () => {
      disposed = true;
    };
  }, [wrongKeys]);

  return (
    <main id="main" className="page">
      <section style={{ paddingTop: 34 }}>
        <div className="section-heading">
          <div>
            <span className="eyebrow"><span className="tiny-line" />WRONG ANSWERS</span>
            <h2>错题本</h2>
          </div>
          <span className="muted">
            累计 {wrongKeys.size} 道错题
          </span>
        </div>

        {wrongKeys.size ? (
          <div style={{ marginBottom: 16 }}>
            <button className="button button-ghost" onClick={() => {
              if (window.confirm('将清空所有试卷的作答记录和错题。确定继续吗？')) clearAll();
            }}>
              <Trash2 size={15} />清空全部作答记录
            </button>
          </div>
        ) : null}

        {loading ? <div className="empty-state"><p className="muted">正在整理错题…</p></div> : null}

        {error && <p className="source-note" role="alert">{error}</p>}

        {!loading && !error && !items.length ? (
          <div className="empty-state">
            <h3>还没有错题</h3>
            <p>在题库中作答后，答错的题目会自动收录到这里。</p>
            <Link to="/" className="button button-primary" style={{ marginTop: 14 }}>去刷题</Link>
          </div>
        ) : null}

        {!loading && items.length ? (
          <div className="wrong-list">
            {items.map((q) => {
              const rec = answers[q.key];
              return (
                <article key={q.key} className="wrong-item">
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="pill">{q.paperId.toUpperCase().replace(/-/g, ' · ')}</span>
                    <span className="muted">{q.sectionName} · 問 {q.sourceNumber}</span>
                  </div>
                  <p className="q" lang="ja"><JapaneseText text={q.prompt} /></p>
                  {q.table && <Passage text={q.table} />}
                  {q.figure && <QuestionFigure figure={q.figure} />}
                  {rec ? <p className="line">你的选择：<b lang="ja" className={q.spellingVariants ? 'spelling-text' : undefined}>{rec.picked}. {q.options[rec.picked - 1] || '—'}</b></p> : null}
                  <p className="line">{q.solution?.caution ? '参考答案' : '正确答案'}：<b lang="ja" className={q.spellingVariants ? 'spelling-text' : undefined}>{q.answer ? `${q.answer}. ${q.options[q.answer - 1] ?? ''}` : '待补全'}</b></p>
                  <Solution question={q} picked={rec?.picked} review />
                  <Link to={`/exam/${q.paperId}?q=${q.number}`} className="button button-ghost" style={{ justifySelf: 'start' }}>
                    重做该题<ArrowUpRight size={15} />
                  </Link>
                </article>
              );
            })}
          </div>
        ) : null}
      </section>
    </main>
  );
}
