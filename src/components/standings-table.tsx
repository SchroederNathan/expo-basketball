import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { StandingRow } from '@/api/schemas';
import type { League } from '@/domain/league';
import { teamHref } from '@/navigation/hrefs';
import { colors, layout, space, typography } from '@/theme';
import { RowLink } from './row-link';
import { TeamLogo } from './team-logo';

type StandingsSection = {
  readonly key: string;
  readonly title: string;
  readonly rows: readonly StandingRow[];
};

const MAX_CELL_SCALE = 1.25;
const NAME_LINE_HEIGHT = 18;

const columns = [
  { field: 'record', label: 'W–L', accessibilityName: 'record', width: 46 },
  { field: 'pct', label: 'PCT', accessibilityName: 'win percentage', width: 44 },
  { field: 'gb', label: 'GB', accessibilityName: 'games back', width: 36 },
  { field: 'streak', label: 'STRK', accessibilityName: 'streak', width: 42 },
] as const;

function rowLabel(row: StandingRow): string {
  const values = columns.map(({ field, accessibilityName }) => row[field] ? `${accessibilityName} ${row[field]}` : '');
  return [`${row.rank}. ${row.name}`, row.live ? 'playing now' : '', ...values].filter(Boolean).join(', ');
}

function Columns({ row }: { row?: StandingRow }) {
  return columns.map(({ field, label, width }) => (
    <Text
      key={field}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.75}
      maxFontSizeMultiplier={MAX_CELL_SCALE}
      style={[
        row ? styles.value : styles.heading,
        { width, textAlign: 'right', flexShrink: 1 },
        field === 'record' && styles.strong,
      ]}
    >
      {row ? row[field] : label}
    </Text>
  ));
}

// Measure the name in its available space. The wider table after unfolding
// gets another chance to show the full name instead of the abbreviation.
function TeamName({ row }: { row: StandingRow }) {
  const [short, setShort] = useState(false);
  return (
    <Text
      numberOfLines={short ? 1 : 2}
      adjustsFontSizeToFit={short}
      maxFontSizeMultiplier={MAX_CELL_SCALE}
      onLayout={({ nativeEvent }) => {
        if (row.abbr && nativeEvent.layout.height > Math.ceil(NAME_LINE_HEIGHT * MAX_CELL_SCALE)) setShort(true);
      }}
      style={[styles.value, styles.strong, { flexShrink: 1, lineHeight: NAME_LINE_HEIGHT }]}
    >
      {short ? row.abbr : row.name || row.abbr}
    </Text>
  );
}

export function StandingsTable({ league, sections }: { league: League; sections: readonly StandingsSection[] }) {
  const [width, setWidth] = useState(0);
  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {sections.map((section) => (
        <View key={section.key}>
          {section.title ? (
            <Text accessibilityRole="header" style={[typography.headline, styles.division]}>{section.title}</Text>
          ) : null}
          <View
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden
            style={[styles.row, styles.headerRow]}
          >
            <Text maxFontSizeMultiplier={MAX_CELL_SCALE} style={[styles.heading, { flex: 1, paddingLeft: 22 }]}>
              TEAM
            </Text>
            <Columns />
          </View>
          {section.rows.map((row) => (
            <RowLink
              key={row.teamId}
              href={teamHref({ league, id: row.teamId })}
              testID={`standing-${row.teamId}`}
              accessibilityLabel={rowLabel(row)}
              style={[styles.row, row.highlight && { backgroundColor: colors.fill }]}
            >
              <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.value, styles.rank]}>
                {row.rank}
              </Text>
              <TeamLogo uri={row.logo} abbr={row.abbr} size={22} />
              <View style={styles.team}>
                <TeamName key={`${width}-${row.live}`} row={row} />
                {row.live ? <View style={styles.liveDot} /> : null}
              </View>
              <Columns row={row} />
            </RowLink>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  division: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: space.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    gap: 3,
    paddingHorizontal: space.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  headerRow: {
    minHeight: 28,
  },
  heading: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textTertiary,
  },
  value: {
    fontSize: 14,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  strong: {
    fontWeight: '600',
  },
  rank: {
    width: 20,
    textAlign: 'center',
    color: colors.textTertiary,
  },
  team: {
    flex: 1,
    minWidth: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingLeft: space.xs,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.live,
  },
});
