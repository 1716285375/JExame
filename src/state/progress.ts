import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// The old question numbers no longer match the rebuilt library.
try {
  window.localStorage.removeItem('jexame-progress-v1');
} catch {
  // Allow practice even when the browser blocks local storage.
}

export interface AnswerRecord {
  picked: number;
  correct: boolean;
  at: number;
}

interface ProgressState {
  answers: Record<string, AnswerRecord>;
  record: (key: string, picked: number, correct: boolean) => void;
  resetPaper: (keys: string[]) => void;
  clearAll: () => void;
}

export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      answers: {},
      record: (key, picked, correct) =>
        set((s) => ({ answers: { ...s.answers, [key]: { picked, correct, at: Date.now() } } })),
      resetPaper: (keys) =>
        set((s) => {
          const next = { ...s.answers };
          keys.forEach((k) => delete next[k]);
          return { answers: next };
        }),
      clearAll: () => set({ answers: {} }),
    }),
    { name: 'jexame-progress-v2' },
  ),
);

export interface PaperStat {
  answered: number;
  correct: number;
  wrong: number;
}

export function statOf(keys: string[], answers: Record<string, AnswerRecord>): PaperStat {
  let answered = 0;
  let correct = 0;
  keys.forEach((k) => {
    const a = answers[k];
    if (!a) return;
    answered += 1;
    if (a.correct) correct += 1;
  });
  return { answered, correct, wrong: answered - correct };
}
