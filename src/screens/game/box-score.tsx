import { StyleSheet, Text, View } from 'react-native';
import type { BoxPlayer, BoxStats, BoxTeam, GameDetail } from '@/api/schemas';
import { Notice } from '@/components/notice';
import { RowLink } from '@/components/row-link';
import type { League } from '@/domain/league';
import { playerHref } from '@/navigation/hrefs';
import { colors, layout, space, typography } from '@/theme';
import { GameFilter, GameFilters } from './game-filters';
import { GameLeaders } from './leaders';

type Stat = { key: keyof BoxStats; label: string; spoken: string };

const STAT_ROWS: readonly Stat[][] = [
  [
    { key: 'min', label: 'MIN', spoken: 'minutes' },
    { key: 'pts', label: 'PTS', spoken: 'points' },
    { key: 'reb', label: 'REB', spoken: 'rebounds' },
    { key: 'ast', label: 'AST', spoken: 'assists' },
  ],
  [
    { key: 'fg', label: 'FG', spoken: 'field goals' },
    { key: 'tp', label: '3PT', spoken: 'threes' },
    { key: 'pm', label: '+/-', spoken: 'plus minus' },
    { key: 'ft', label: 'FT', spoken: 'free throws' },
  ],
  [
    { key: 'stl', label: 'STL', spoken: 'steals' },
    { key: 'blk', label: 'BLK', spoken: 'blocks' },
    { key: 'to', label: 'TO', spoken: 'turnovers' },
    { key: 'pf', label: 'PF', spoken: 'fouls' },
  ],
];

const stats = STAT_ROWS.flat();

function spokenStats(row: BoxStats): string {
  return stats.filter(({ key }) => row[key] !== '')
    .map(({ key, spoken }) => `${row[key]} ${spoken}`)
    .join(', ');
}

function playerLabel(player: BoxPlayer): string {
  const role = [player.position, player.onCourt ? 'on the court' : ''].filter(Boolean).join(', ');
  const line = player.didNotPlay ? `did not play${player.note ? `, ${player.note}` : ''}` : spokenStats(player);
  return [player.fullName || player.name, role, line].filter(Boolean).join(', ');
}

export type BoxItem =
  | { kind: 'heading'; key: 'starters' | 'bench' }
  | { kind: 'player'; key: string; player: BoxPlayer }
  | { kind: 'totals'; key: 'totals'; totals: BoxStats };

// Feed individual player grids into the game's existing virtualized list.
export function boxRows(team: BoxTeam | undefined): BoxItem[] {
  if (!team?.starters.length) return [];
  return [
    { kind: 'heading', key: 'starters' },
    ...team.starters.map((player): BoxItem => ({ kind: 'player', key: `s-${player.id}`, player })),
    { kind: 'heading', key: 'bench' },
    ...team.bench.map((player): BoxItem => ({ kind: 'player', key: `b-${player.id}`, player })),
    { kind: 'totals', key: 'totals', totals: team.totals },
  ];
}

type BoxHeaderProps = {
  detail: GameDetail;
  team: BoxTeam | undefined;
  onSelect: (index: number) => void;
};

export function BoxHeader({ detail, team, onSelect }: BoxHeaderProps) {
  return (
    <View style={styles.header}>
      <GameLeaders league={detail.game.league} leaders={detail.leaders} />
      {team ? (
        <GameFilters>
          {detail.box.map((option, index) => (
            <GameFilter
              key={option.id ?? index}
              label={option.name || option.abbr}
              logo={option.logo}
              selected={option === team}
              onPress={() => onSelect(index)}
              testID={index === 0 ? 'box-away' : 'box-home'}
            />
          ))}
        </GameFilters>
      ) : null}
      {!team?.starters.length ? (
        <View testID="box-empty">
          <Notice title="The box score fills in at tip-off." />
        </View>
      ) : null}
    </View>
  );
}

function StatGrid({ row }: { row: BoxStats }) {
  return (
    <View style={styles.grid}>
      {STAT_ROWS.map((line) => (
        <View key={line[0].key} style={styles.line}>
          {line.map(({ key, label }) => (
            <View key={key} style={styles.cell}>
              <Text style={typography.label}>{label}</Text>
              <Text style={styles.value}>{row[key]}</Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

export function BoxRow({ item, league }: { item: BoxItem; league: League }) {
  if (item.kind === 'heading') {
    return (
      <Text accessibilityRole="header" style={[typography.label, styles.heading]}>
        {item.key}
      </Text>
    );
  }
  if (item.kind === 'totals') {
    return (
      <View accessible accessibilityLabel={`Team totals, ${spokenStats(item.totals)}`} style={styles.row}>
        <View style={styles.nameRow}>
          <Text style={[styles.name, { fontWeight: '700', color: colors.foreground }]}>Team</Text>
        </View>
        <StatGrid row={item.totals} />
      </View>
    );
  }
  const { player } = item;
  return (
    <RowLink
      href={playerHref({ league, id: player.id })}
      testID={`box-player-${player.id}`}
      accessibilityLabel={playerLabel(player)}
      style={styles.row}
    >
      <View style={styles.nameRow}>
        <View style={[styles.dot, player.onCourt && { backgroundColor: colors.live }]} />
        <Text style={[styles.name, player.didNotPlay && { color: colors.textTertiary }]}>{player.name}</Text>
        <Text style={styles.position}>{player.position}</Text>
      </View>
      {player.didNotPlay ? (
        <Text style={typography.footnote}>{player.note || 'Did not play'}</Text>
      ) : (
        <StatGrid row={player} />
      )}
    </RowLink>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: layout.screenPadding, gap: space.xl },
  heading: { paddingHorizontal: layout.screenPadding, paddingTop: space.xl },
  row: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 0,
    paddingHorizontal: 0,
    marginHorizontal: layout.screenPadding,
    marginTop: space.md,
    paddingBottom: 11,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40 },
  name: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  position: { fontSize: 12, color: colors.textTertiary },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
  grid: { gap: space.sm },
  line: { flexDirection: 'row', gap: space.sm },
  cell: { flex: 1, gap: space.xxs },
  value: { fontSize: 13, fontWeight: '500', color: colors.textSecondary, fontVariant: ['tabular-nums'] },
});
