import { Fragment, useEffect, useRef, useState } from 'react';
import type { Question } from './types';

const descriptions = {
  apples: '箱の中のりんご',
  desk: '机といす、身の回りの物の位置',
  rooms: '家具の配置が異なる四つの部屋。左上は図1、右上は図2、左下は図3、右下は図4。',
};

export function QuestionFigure({ figure }: { figure: NonNullable<Question['figure']> }) {
  const src = `${import.meta.env.BASE_URL}content/figures/${figure}.png`;
  return (
    <a className="question-figure" data-figure={figure} href={src} target="_blank" rel="noreferrer" title="在新标签页放大插图">
      <img src={src} alt={descriptions[figure]} lang="ja" />
      <span>放大插图 ↗</span>
    </a>
  );
}

export function JapaneseText({ text }: { text: string }) {
  return <>{text.split(/__([^_\n]+)__/g).map((part, i) =>
    i % 2 ? <u key={i}>{part}</u> : part
  )}</>;
}

// Tab-separated cells from the printed notices stay selectable and searchable.
export function Passage({ text }: { text: string }) {
  const blocks: string[][] = [];
  text.split('\n').forEach((line) => {
    const last = blocks.at(-1);
    if (last && last[0].includes('\t') === line.includes('\t')) last.push(line);
    else blocks.push([line]);
  });
  return (
    <div className="passage-text" lang="ja">
      {blocks.map((lines, i) => lines[0].includes('\t') ? (
        <TextTable key={i} lines={lines} />
      ) : <Fragment key={i}><JapaneseText text={lines.join('\n')} /></Fragment>)}
    </div>
  );
}

function TextTable({ lines }: { lines: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setScrollable(node.scrollWidth > node.clientWidth));
    observer.observe(node);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="table-block">
      {scrollable && <div className="table-hint" lang="zh-CN">左右滑动查看完整表格 ↔</div>}
      <div ref={ref} className="passage-table" tabIndex={scrollable ? 0 : undefined}>
        <table><tbody>
          {lines.map((line, row) => (
            <tr key={row}>{line.split('\t').map((cell, col) =>
              <td key={col}><JapaneseText text={cell} /></td>
            )}</tr>
          ))}
        </tbody></table>
      </div>
    </div>
  );
}