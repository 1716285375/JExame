import { JapaneseText } from '../content/JapaneseText';
import { kindNames } from '../content/types';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Search, RotateCcw } from 'lucide-react';
import { loadManifest, loadPaper, flatten, type Level, type Manifest, type PaperMeta, type FlatQuestion } from '../content/types';
import { Link } from '../app/router';
import { statOf, useProgress } from '../state/progress';

const LEVELS: Level[] = ['N1', 'N2', 'N3', 'N4', 'N5'];
const KIND_TABS = [
  { id: 'all', label: '全部题型' },
  { id: 'vocab', label: '文字·词汇' },
  { id: 'grammar', label: '语法' },
  { id: 'reading', label: '读解' },
] as const;

export function LibraryPage() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [error, setError] = useState('');
  const [level, setLevel] = useState<Level>('N1');
  const [year, setYear] = useState('all');
  const [kind, setKind] = useState<(typeof KIND_TABS)[number]['id']>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [questions, setQuestions] = useState<FlatQuestion[] | null>(null);
  const [loading, setLoading] = useState(false);
  const answers = useProgress((s) => s.answers);

  useEffect(() => {
    let disposed = false;
    loadManifest().then((data) => {
      if (disposed) return;
      setLevel(data.papers[0]?.level ?? 'N1');
      setManifest(data);
    }).catch((e) => {
      if (!disposed) setError(e instanceof Error ? e.message : '加载失败');
    });
    return () => { disposed = true; };
  }, []);

  const papersOfLevel = useMemo<PaperMeta[]>(
    () => (manifest?.papers ?? []).filter((p) => p.level === level),
    [manifest, level],
  );

  const years = useMemo(
    () => [...new Set(papersOfLevel.map((p) => p.year))].sort((a, b) => b - a),
    [papersOfLevel],
  );

  const available = useMemo(
    () => papersOfLevel.filter((p) => year === 'all' || String(p.year) === year),
    [papersOfLevel, year],
  );

  useEffect(() => {
    if (!available.length) {
      setSelectedId('');
      setQuestions(null);
      return;
    }
    if (!available.some((p) => p.id === selectedId)) {
      setSelectedId((available.find((p) => !p.notice && p.complete > 0) ?? available[0]).id);
    }
  }, [available, selectedId]);

  useEffect(() => {
    if (!selectedId) {
      setLoading(false);
      return;
    }
    let disposed = false;
    setLoading(true);
    setError('');
    setQuestions(null);
    loadPaper(selectedId)
      .then((paper) => {
        if (!disposed) setQuestions(flatten(paper));
      })
      .catch((e) => {
        if (!disposed) setError(e instanceof Error ? e.message : '试卷加载失败');
      })
      .finally(() => {
        if (!disposed) setLoading(false);
      });
    return () => {
      disposed = true;
    };
  }, [selectedId]);

  const selected = available.find((p) => p.id === selectedId);

  const filtered = useMemo(() => {
    if (!questions) return [];
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (kind !== 'all' && item.kind !== kind) return false;
      if (!q) return true;
      const hay = `${item.sourceNumber} ${item.sectionName} ${item.prompt} ${item.table ?? ''} ${item.options.join(' ')} ${item.passageText}`.replaceAll('__', '').toLowerCase();
      return hay.includes(q);
    });
  }, [questions, kind, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, { name: string; kind: string; items: FlatQuestion[] }>();
    filtered.forEach((item) => {
      const key = `${item.sectionIndex}`;
      if (!map.has(key)) map.set(key, { name: item.sectionName, kind: item.kind, items: [] });
      map.get(key)!.items.push(item);
    });
    return [...map.values()];
  }, [filtered]);

  const allKeys = useMemo(() => (questions ?? []).map((q) => q.key), [questions]);
  const stat = statOf(allKeys, answers);
  const firstUnanswered = useMemo(
    () => filtered.find((q) => q.complete && !answers[q.key]) ?? filtered.find((q) => q.complete) ?? filtered[0],
    [filtered, answers],
  );

  if (error && !manifest) {
    return (
      <main id="main" className="page">
        <div className="empty-state" role="alert">
          <h3>题库暂时无法打开</h3>
          <p>{error}</p>
          <button className="button" onClick={() => window.location.reload()}>重试</button>
        </div>
      </main>
    );
  }

  if (!manifest) {
    return <main id="main" className="page"><div className="empty-state" role="status">正在读取题库…</div></main>;
  }

  const empty = manifest.papers.length === 0;
  return (
    <main id="main" className="page">
      <section className="hero">
        <div>
          <span className="eyebrow"><span className="tiny-line" />READ CAREFULLY, ANSWER CONFIDENTLY</span>
          {empty ? <>
            <h1>JLPT 笔试练习<span className="period">。</span></h1>
            <p>支持 N1–N5 的文字、词汇、语法和读解。<br />接入本地题库后即可开始练习。</p>
            <div className="hero-actions">
              <button className="button button-primary" onClick={() => window.location.reload()}>
                <RotateCcw size={16} />重新加载题库
              </button>
              <Link to="/about" className="button">使用说明</Link>
            </div>
          </> : <>
            <h1>
              把每一道真题，<br />真正做明白<span className="period">。</span>
            </h1>
            <p>
              N1—N5 历年笔试真题，按文字·词汇、语法和读解分组。<br />
              题文可搜索、可复制，作答后即时判分。
            </p>
            <div className="hero-actions">
              {firstUnanswered ? (
                <Link to={`/exam/${firstUnanswered.paperId}?q=${firstUnanswered.number}`} className="button button-primary">
                  {!firstUnanswered.complete ? '浏览题目' : stat.answered ? '继续做题' : '开始刷题'}
                  <ArrowRight size={17} />
                </Link>
              ) : null}
              <Link to="/wrong" className="button">错题本</Link>
            </div>
          </>}
        </div>
        <div className="hero-paper" aria-hidden="true">
          <span className="paper-top">問題用紙 · 筆記試験</span>
          <div className="paper-grid">
            {Array.from({ length: 16 }, (_, i) => {
              const cls = i % 7 === 3 ? 'wrong' : i % 3 === 0 ? 'on' : '';
              return <i key={i} className={cls}>{i + 1}</i>;
            })}
          </div>
          <span className="paper-bottom">一題ずつ、着実に。</span>
          <span className="paper-seal">答</span>
        </div>
      </section>

      {empty ? (
        <section className="library-setup">
          <h2>还没有本地题库</h2>
          <p>把题库的 <code>manifest.json</code> 和 <code>papers/</code> 放进 <code>public/content/</code>，然后重新加载。</p>
          <p>如果手里是单个 JSON 文件，请按项目 README 中的步骤导入。</p>
        </section>
      ) : <section aria-label="真题题库">
        <div className="section-heading">
          <div>
            <span className="eyebrow">THE EXAM LIBRARY</span>
            <h2>真题题库</h2>
          </div>
          <span className="muted">
            {manifest.papers.length} 场考试 · {manifest.totalQuestions} 题 · {manifest.papers.reduce((n, p) => n + p.complete, 0)} 题可判分
          </span>
        </div>

        <div className="level-tabs" role="tablist" aria-label="级别">
          {LEVELS.map((lv) => {
            const count = manifest.papers.filter((p) => p.level === lv).length;
            return (
              <button
                key={lv}
                role="tab"
                aria-selected={level === lv}
                className={level === lv ? 'selected' : ''}
                onClick={() => {
                  setLevel(lv);
                  setYear('all');
                  setSearch('');
                }}
              >
                {lv}
                <span className="muted" style={{ marginLeft: 6 }}>{count}</span>
              </button>
            );
          })}
        </div>

        <div className="library-filter">
          <label className="search-box">
            <Search size={16} color="#706B94" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索题干、选项或文章内容…"
              aria-label="搜索题目"
            />
          </label>
          <select aria-label="年份" value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="all">全部年份</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>{y} 年</option>
            ))}
          </select>
          <select
            aria-label="题型"
            value={kind}
            onChange={(e) => setKind(e.target.value as (typeof KIND_TABS)[number]['id'])}
          >
            {KIND_TABS.map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>
        </div>

        {available.length ? (
          <div className="exam-chips" aria-label="考试场次">
            {available.map((p) => (
              <button
                key={p.id}
                aria-pressed={selectedId === p.id}
                className={selectedId === p.id ? 'selected' : ''}
                onClick={() => {
                  setSelectedId(p.id);
                  setSearch('');
                }}
              >
                {p.year === 2011 && !p.month ? '2010–2011' : p.year}
                <span>{p.month ? ` · ${String(p.month).padStart(2, '0')}` : ' 年'}</span>
                {p.edition && <span> · {p.edition}</span>}
              </button>
            ))}
          </div>
        ) : null}

        {selected ? (
          <div className="paper-heading">
            <h3>
              {selected.year === 2011 && !selected.month ? '2010–2011' : selected.year}
              <span className="sub">年 {selected.month ? `${selected.month} 月` : ''}</span>
              <span className="pill">JLPT {selected.level}</span>
            </h3>
            <span className="muted">
              共 {selected.questions} 题 · 可判分 {selected.complete} 题 · 已答 {stat.answered} · 正确 {stat.correct}
              {stat.answered ? ` · 正确率 ${Math.round((stat.correct / stat.answered) * 100)}%` : ''}
            </span>
          </div>
        ) : null}

        {selected?.notice && <p className="source-note">{selected.notice}</p>}
        {error && selected && <p className="source-note" role="alert">{error} 可切换到其他试卷。</p>}

        {loading ? <div className="empty-state"><p className="muted">正在展开试卷…</p></div> : null}

        {!loading && !available.length ? (
          <div className="empty-state">
            <h3>该级别暂无收录</h3>
            <p>换一个级别或年份看看。</p>
          </div>
        ) : null}

        {!loading && questions && !grouped.length ? (
          <div className="empty-state">
            <Search size={24} color="#706B94" />
            <h3>没有找到符合条件的题目</h3>
            <p>换一个关键词，或切换题型筛选。</p>
          </div>
        ) : null}

        {!loading && grouped.length ? (
          <div className="question-grid">
            {grouped.map((group, gi) => (
              <article key={gi} className="section-card">
                <div className="card-heading">
                  <span className="section-numeral">{String(group.name.replace(/\D/g, '') || gi + 1).padStart(2, '0')}</span>
                  <div>
                    <span className="eyebrow">{kindNames[group.items[0].kind]}</span>
                    <h4>{group.name}</h4>
                  </div>
                  <span className={`kind ${group.kind}`}>
                    {group.items.length} 题
                  </span>
                </div>
                <div className="question-links">
                  {group.items.map((item) => {
                    const rec = answers[item.key];
                    return (
                      <Link
                        key={item.key}
                        to={`/exam/${item.paperId}?q=${item.number}`}
                        className="question-link"
                      >
                        <span style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <span className="question-no">{String(item.sourceNumber).padStart(2, '0')}</span>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            <JapaneseText text={item.prompt || `原卷第 ${item.sourceNumber} 题`} />
                          </span>
                        </span>
                        <span className="question-link-meta">
                          <span className={`dot ${rec ? (rec.correct ? 'done' : 'wrong') : ''}`} />
                          {rec ? `选 ${rec.picked}` : !item.complete ? '待补全' : item.figure ? '看图作答' : item.table ? '读表作答' : '可作答'}
                          <ArrowUpRight size={14} />
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        ) : null}

        {selected && questions ? (
          <div className="content-notice">
            <span className="notice-dot" />
            <p>
              题文由原卷识别，可能有个别错字。标为「待补全」的题目不计分。
            </p>
            <button className="button button-ghost" onClick={() => useProgress.getState().resetPaper(allKeys)}>
              <RotateCcw size={14} />重做本卷
            </button>
          </div>
        ) : null}
      </section>}

      <footer className="library-footer">
        <span>JExame</span>
        <span>做透一道题，胜过刷十道。</span>
      </footer>
    </main>
  );
}