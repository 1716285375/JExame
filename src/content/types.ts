export type Level = 'N1' | 'N2' | 'N3' | 'N4' | 'N5';

export const kindNames = { vocab: '文字・語彙', grammar: '文法', reading: '読解' } as const;
export type Kind = keyof typeof kindNames;

export interface Solution {
  meaning?: string;
  reason?: string;
  notes?: Record<number, string>;
  order?: number[];
  excerpt?: string;
  caution?: string;
}

export interface Question {
  sourceNumber: number;
  note?: string;
  instruction?: string;
  table?: string;
  figure?: 'apples' | 'desk' | 'rooms';
  solution?: Solution;
  spellingVariants?: boolean;
  number: number;
  prompt: string;
  options: string[];
  answer: number | null;
  passage: number;
  complete: boolean;
}

export interface Section {
  id: number;
  name: string;
  instruction: string;
  kind: Kind;
  passages: string[];
  questions: Question[];
  translations?: string[];
}

export interface Paper {
  id: string;
  level: Level;
  year: number;
  month: number;
  title: string;
  notice?: string;
  edition?: string;
  source: string;
  sections: Section[];
}

export interface PaperMeta {
  id: string;
  level: Level;
  year: number;
  month: number;
  title: string;
  notice?: string;
  edition?: string;
  questions: number;
  complete: number;
  sections: number;
  vocab: number;
  grammar: number;
  reading: number;
}

export interface Manifest {
  levels: Level[];
  papers: PaperMeta[];
  totalQuestions: number;
}

export interface FlatQuestion extends Question {
  key: string;
  paperId: string;
  sectionIndex: number;
  sectionId: number;
  sectionName: string;
  instruction: string;
  kind: Kind;
  passageText: string;
  translation: string;
}

const BASE = import.meta.env.BASE_URL;

export async function loadManifest(): Promise<Manifest> {
  const res = await fetch(`${BASE}content/manifest.json`);
  // With no local pack, a static host may return its SPA fallback instead of a 404.
  if (res.status === 404 || (res.ok && res.headers.get('content-type')?.includes('text/html'))) {
    return { levels: [], papers: [], totalQuestions: 0 };
  }
  if (!res.ok) throw new Error('题库清单加载失败');
  const data: Manifest = await res.json().catch(() => null);
  if (!Array.isArray(data?.papers) || data.papers.some((paper) => !paper?.id || !paper.level)) {
    throw new Error('题库清单格式有误，请检查 manifest.json。');
  }
  return data;
}

const cache = new Map<string, Paper>();

export async function loadPaper(id: string): Promise<Paper> {
  if (!/^n[1-5]-20\d{2}-(?:00|07|12)$/.test(id)) throw new Error('试卷编号无效。');
  const hit = cache.get(id);
  if (hit) return hit;
  const res = await fetch(`${BASE}content/papers/${id}.json`);
  if (!res.ok || res.headers.get('content-type')?.includes('text/html')) {
    throw new Error('未找到这份试卷，请检查本地题库。');
  }
  const paper: Paper = await res.json().catch(() => null);
  if (paper?.id !== id || !Array.isArray(paper.sections) || !paper.sections.length ||
      paper.sections.some((s) => !Array.isArray(s?.passages) || !Array.isArray(s.questions) ||
        !s.questions.length || s.questions.some((q) => !Array.isArray(q?.options) || q.options.length !== 4))) {
    throw new Error('试卷内容不完整，请检查题库文件。');
  }
  cache.set(id, paper);
  return paper;
}

export function flatten(paper: Paper): FlatQuestion[] {
  const list: FlatQuestion[] = [];
  paper.sections.forEach((section, sectionIndex) => {
    section.questions.forEach((q) => {
      list.push({
        ...q,
        key: `${paper.id}#${q.number}`,
        paperId: paper.id,
        sectionIndex,
        sectionId: section.id,
        sectionName: section.name,
        instruction: q.instruction || section.instruction,
        kind: section.kind,
        passageText: q.passage >= 0 ? section.passages[q.passage] ?? '' : '',
        translation: section.translations?.[q.passage] ?? '',
      });
    });
  });
  return list.sort((a, b) => a.number - b.number);
}
