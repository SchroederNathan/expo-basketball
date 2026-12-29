import { StyleSheet, Text, View } from 'react-native';
import type { PeriodChip, Play } from '@/api/schemas';
import { TeamLogo } from '@/components/team-logo';
import { colors, layout, space, typography } from '@/theme';
import { GameFilter, GameFilters } from './game-filters';

type PeriodChipsProps = {
  chips: readonly PeriodChip[];
  selected: number | null;
  onSelect: (period: number | null) => void;
};

export function PeriodChips({ chips, selected, onSelect }: PeriodChipsProps) {
  return (
    <View style={styles.chips}>
      <GameFilters>
        {chips.map((chip) => (
          <GameFilter
            key={chip.period ?? 'all'}
            label={chip.label}
            testID={`period-${chip.period ?? 'all'}`}
            selected={chip.period === selected}
            onPress={() => onSelect(chip.period)}
          />
        ))}
      </GameFilters>
    </View>
  );
}

export function PlayRow({ play }: { play: Play }) {
  if (play.kind === 'divider') {
    return (
      <View style={styles.divider} accessible accessibilityRole="header" accessibilityLabel={play.text}>
        <View style={styles.rule} />
        <Text style={[typography.label, { flexShrink: 1, textAlign: 'center' }]}>{play.text}</Text>
        <View style={styles.rule} />
      </View>
    );
  }
  const spoken = [
    play.clock,
    play.text,
    play.badge,
    play.assist,
    play.scoring ? `score ${play.awayScore} to ${play.homeScore}` : '',
  ].filter(Boolean);
  return (
    <View style={styles.play} testID={`play-${play.id}`} accessible accessibilityLabel={spoken.join(', ')}>
      {play.highlight ? <View style={styles.highlight} /> : null}
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.clock}>
        {play.clock}
      </Text>
      <View style={styles.logo}>
        {play.logo ? <TeamLogo uri={play.logo} abbr="" size={20} /> : null}
      </View>
      <View style={styles.body}>
        <View style={styles.description}>
          <Text style={[styles.text, play.scoring && styles.scoring]}>{play.text}</Text>
          {play.badge ? <Text style={styles.badge}>{play.badge}</Text> : null}
        </View>
        {play.assist ? <Text style={typography.caption}>{play.assist}</Text> : null}
      </View>
      <Text style={styles.score} maxFontSizeMultiplier={1.25}>
        <Text style={play.scoredBy === 'away' && styles.strong}>{play.awayScore}</Text>
        <Text style={{ color: colors.textMuted }}>–</Text>
        <Text style={play.scoredBy === 'home' && styles.strong}>{play.homeScore}</Text>
      </Text>
    </View>
  );
}

const rule = 'rgba(255, 255, 255, 0.08)';

const styles = StyleSheet.create({
  chips: { paddingHorizontal: layout.screenPadding, paddingBottom: space.lg },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: layout.screenPadding,
    minHeight: 40,
  },
  rule: { flex: 1, height: 1, backgroundColor: rule },
  play: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: layout.screenPadding,
    minHeight: 52,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: rule,
  },
  highlight: {
    position: 'absolute',
    left: -layout.screenPadding,
    top: space.md,
    bottom: space.md,
    width: 3,
    borderRadius: 2,
    backgroundColor: colors.live,
  },
  clock: {
    ...typography.footnote,
    width: 36,
    textAlign: 'center',
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  logo: { width: 20, height: 20 },
  body: { flex: 1, gap: space.xxs },
  description: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  text: { flexShrink: 1, fontSize: 14, color: colors.textTertiary, fontWeight: '500' },
  scoring: { color: colors.text, fontWeight: '600' },
  badge: {
    color: colors.live,
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: `${colors.live}26`,
  },
  score: {
    minWidth: 56,
    textAlign: 'right',
    fontSize: 14,
    color: colors.textTertiary,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  strong: { color: colors.text, fontWeight: '700' },
});
