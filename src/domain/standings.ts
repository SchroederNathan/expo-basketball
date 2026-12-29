type Group = { readonly id: string; readonly name: string; readonly fullName: string };

type Table<G extends Group> = {
  readonly conferences: readonly G[];
  readonly divisions: readonly G[];
};

export type StandingsView =
  | { readonly kind: 'conference'; readonly key: string; readonly groupId: string; readonly label: string }
  | { readonly kind: 'divisions'; readonly key: 'divisions'; readonly label: string };

// The compact names are the labels used in the conference picker.
export function groupLabel(group: Pick<Group, 'name' | 'fullName'>): string {
  return group.name.trim() || group.fullName.replace(/\s+(Conference|Division)$/i, '').trim();
}

export function standingsViews<G extends Group>(table: Table<G>): StandingsView[] {
  const views: StandingsView[] = table.conferences.map((group) => ({
    kind: 'conference',
    key: `conference:${group.id}`,
    groupId: group.id,
    label: groupLabel(group),
  }));
  if (table.divisions.length > 0) views.push({ kind: 'divisions', key: 'divisions', label: 'Divisions' });
  return views;
}

export function resolveView(views: readonly StandingsView[], key: string | null): StandingsView | null {
  const match = key === null
    ? views.find((view) => view.label === 'West')
    : views.find((view) => view.key === key);
  return match ?? views[0] ?? null;
}

export function groupsForView<G extends Group>(table: Table<G>, view: StandingsView): readonly G[] {
  switch (view.kind) {
    case 'divisions':
      return table.divisions;
    case 'conference':
      return table.conferences.filter((group) => group.id === view.groupId);
    default: {
      const exhaustive: never = view;
      return exhaustive;
    }
  }
}
