import { createContext, use, useLayoutEffect, useState, type ReactNode } from 'react';
import type { GameRef } from '@/domain/ids';
import type { PeriodChoice } from '@/domain/plays';

export type Section = 'box' | 'plays' | 'standings';

type Selection = {
  section: Section;
  periodChoice: PeriodChoice;
  boxSide: number;
  standingsGroup: string | null;
};

const initial: Selection = {
  section: 'box',
  periodChoice: { kind: 'latest' },
  boxSide: 0,
  standingsGroup: null,
};

type SavedSelection = { key: string; split: boolean; selection: Selection };
const GameSelection = createContext<{
  saved: SavedSelection | null;
  save: (next: SavedSelection) => void;
} | null>(null);

// Each tab remembers its last focused game while the router moves it between
// the stack and the pane. Ordinary pushes still start with a fresh box score.
export function GameSelectionProvider({ children }: { children: ReactNode }) {
  const [saved, save] = useState<SavedSelection | null>(null);
  return <GameSelection value={{ saved, save }}>{children}</GameSelection>;
}

export function useGameSelection(ref: GameRef, split: boolean, focused: boolean) {
  const key = `${ref.league}:${ref.id}`;
  const { saved, save } = use(GameSelection) ?? {};
  const [selection, setSelection] = useState(() =>
    saved?.key === key && saved.split !== split ? saved.selection : initial,
  );
  useLayoutEffect(() => {
    if (focused) save?.({ key, split, selection });
  }, [focused, key, split, selection, save]);
  function update(change: Partial<Selection>) {
    setSelection((current) => ({ ...current, ...change }));
  }
  return { ...selection, update };
}
