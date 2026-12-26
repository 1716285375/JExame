import { Fragment, useState } from 'react';
import { AlertCircle, Check, ChevronDown, Languages, Lightbulb, X } from 'lucide-react';
import type { FlatQuestion } from './types';
import { JapaneseText } from './JapaneseText';

interface Props {
  question: FlatQuestion;
  picked?: number;
  review?: boolean;
}

function ExplanationText({ text }: { text: string }) {
  const lines = text.split('\n').flatMap((line) => {
    if (line.length < 118) return [line];
    return line.split(/(?<=。)(?=因此|所以|由此|首先|其次|但是|而|其他|另外|选项|根据|再看|这里|故选|[1-4][、.])/);
  });
  return <>{lines.filter(Boolean).map((line, i) => (
    <p key={i}>{line.split(/(「[^「」\n]{1,36}」|“[^“”\n]{1,24}”|『[^『』\n]{1,36}』)/g).map((part, j) =>
      j % 2 ? <strong key={j} className={part.length <= 10 ? 'short-term' : undefined}>{part}</strong> : part
    )}</p>
  ))}</>;
}

// Only restore blanks belonging to this question. Other blanks stay unanswered.
function clozeContext(q: FlatQuestion, answer: string) {
  const text = q.passageText;
  const tag = '【' + q.sourceNumber;
  const start = text.indexOf(tag);
  if (start < 0) return null;
  const single = tag + '】';
  const pair = answer.match(/^[aA](.+?)[bB](.+)$/);
  if (!text.includes(single) && !pair) return null;
  const end = pair ? text.indexOf(tag + '-B】') : start;
  if (end < start) return null;
  const left = Math.max(text.lastIndexOf('。', start), text.lastIndexOf('\n', start));
  const right = text.slice(end).search(/[。\n]/);
  const snippet = text.slice(Math.max(left + 1, start - 98), end + (right < 0 ? 100 : Math.min(right + 1, 110)));
  return snippet.split(/(【\d+(?:-[AB])?】)/g).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part === single) return <mark key={i}>{answer}</mark>;
    if (pair && part.startsWith(tag + '-')) return <mark key={i}>{pair[part.endsWith('A】') ? 1 : 2]}</mark>;
    return '（…）';
  });
}

function AnswerContext({ q, answer }: { q: FlatQuestion; answer: string }) {
  const order = q.solution?.order;
  const prompt = q.prompt;
  if (order) {
    const star = prompt.split('★')[0].split('＿＿').length - 1;
    const parts = prompt.split(/(?:＿＿|★)[　 ]*/);
    return (
      <div className="solution-order">
        <div className="sequence" aria-label="正确语序">
          {order.map((num, i) => <Fragment key={num}>
            {i > 0 && <span aria-hidden="true">→</span>}
            <b className={star === i ? 'star' : ''}>{star === i && '★ '}{num}</b>
          </Fragment>)}
        </div>
        <p lang="ja" className="solution-context">{parts.map((part, i) =>
          <Fragment key={i}>{part.trimEnd()}{i < 4 && (star === i
            ? <mark>{q.options[order[i] - 1]}</mark>
            : <b>{q.options[order[i] - 1]}</b>)}</Fragment>
        )}</p>
      </div>
    );
  }
  if (q.kind === 'reading' || q.solution?.caution) return null;
  if (q.passageText) {
    const context = clozeContext(q, answer);
    return context ? <p className="solution-context" lang="ja">{context}</p> : null;
  }
  const gaps = prompt.split('（　）');
  const fills = gaps.length > 2 ? answer.split('/') : [answer];
  if (gaps.length === fills.length + 1) {
    return <p className="solution-context" lang="ja">{gaps.map((part, i) =>
      <Fragment key={i}>{part}{i < fills.length && <mark>{fills[i]}</mark>}</Fragment>
    )}</p>;
  }
  const focus = prompt.split('__');
  if (focus.length !== 3) return null;
  if (q.sectionName.includes('漢字読み') || q.sectionName.includes('表記')) {
    const reading = q.sectionName.includes('漢字読み');
    return <p lang="ja" className="solution-context with-reading">{focus[0]}
      <mark><ruby>{reading ? focus[1] : answer}<rt>{reading ? answer : focus[1]}</rt></ruby></mark>
      {focus[2]}</p>;
  }
  return <p className="solution-context" lang="ja">{focus[0]}<mark>{focus[1]}</mark>{focus[2]}</p>;
}

function Choice({ q, num, wrong }: { q: FlatQuestion; num: number; wrong?: boolean }) {
  return (
    <div className={'solution-answer ' + (wrong ? 'miss' : 'hit')}>
      <span className="answer-label">
        {q.solution?.caution ? <AlertCircle size={16} /> : wrong ? <X size={15} /> : <Check size={16} />}
        {wrong ? '你的选择' : q.solution?.caution ? '参考答案' : '正确答案'}
      </span>
      <b className="answer-num">{num}</b>
      <span lang="ja" className={q.spellingVariants ? 'spelling-text' : undefined}>
        <JapaneseText text={q.options[num - 1]} />
      </span>
    </div>
  );
}

function SolutionBody({ question: q, picked }: Props) {
  if (!q.answer) return null;
  const { reason, meaning, notes, excerpt, caution } = q.solution ?? {};
  const longChoices = q.options.some((text) => text.length > 19);
  const entries = Object.entries(notes ?? {});
  return (
    <div className="reference-body solution-body">
      <div className={'answer-comparison' + (longChoices ? ' long-choices' : '')}>
        <Choice q={q} num={q.answer} />
        {picked && picked !== q.answer && <Choice q={q} num={picked} wrong />}
      </div>
      {caution && <div className="solution-caution"><AlertCircle size={17} />{caution}</div>}
      <div className="solution-example">
        <AnswerContext q={q} answer={q.options[q.answer - 1]} />
        {meaning && <div className="solution-meaning"><span>{q.kind === 'reading' ? '题意' : '句意'}</span>{meaning}</div>}
      </div>
      {reason && <div className="solution-point">
        <h4>解题要点</h4>
        <ExplanationText text={reason} />
      </div>}
      {excerpt && <div className="solution-evidence">
        <h4>原文定位</h4>
        <blockquote lang="ja"><JapaneseText text={excerpt} /></blockquote>
      </div>}
      {entries.length > 0 && <div className="solution-notes">
        <h4>{entries.length > 1 ? '选项辨析' : '选项说明'}</h4>
        <ol>
          {entries.map(([key, note]) => {
            const num = Number(key);
            const right = q.answer === num;
            const miss = !right && picked === num;
            return (
              <li key={num} value={num} className={right ? 'hit' : miss ? 'miss' : ''}>
                <b className="answer-num">{num}</b>
                <div className="note-detail">
                  <div className="note-term">
                    <span lang="ja" className={q.spellingVariants ? 'spelling-text' : undefined}>
                      <JapaneseText text={q.options[num - 1]} />
                    </span>
                    {(right || miss) && <small>{right ? (caution ? '参考' : '正解') : '你的选择'}</small>}
                  </div>
                  <div className="note-text"><ExplanationText text={note} /></div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>}
    </div>
  );
}

function SolutionCard(props: Props) {
  const { question: q, picked, review } = props;
  const [expanded, setExpanded] = useState(Boolean(picked && !review));
  return (
    <details className="reference solution" open={expanded} onToggle={(e) => setExpanded(e.currentTarget.open)}>
      <summary>
        <span className="reference-icon"><Lightbulb size={18} /></span>
        <span>答案解析</span>
        <span className="reference-number">第 {q.number} 题{q.sourceNumber !== q.number && ' · 問 ' + q.sourceNumber}</span>
        <ChevronDown className="reference-arrow" size={18} />
      </summary>
      {expanded && <SolutionBody {...props} />}
    </details>
  );
}

export function Solution(props: Props) {
  const { question: q, picked, review } = props;
  if (!q.complete || !q.answer) return null;
  return <>
    <SolutionCard {...props} key={q.key + '/' + picked} />
    {!review && q.translation && (
      <details className="reference translation" key={q.key}>
        <summary>
          <span className="reference-icon"><Languages size={18} /></span>
          <span>参考译文</span>
          <span className="reference-number">{q.kind === 'reading' ? '本篇阅读' : '本篇文章'}</span>
          <ChevronDown className="reference-arrow" size={18} />
        </summary>
        <div className="reference-body">{q.translation.split('\n').map((line, i) => <p key={i}>{line}</p>)}</div>
      </details>
    )}
  </>;
}