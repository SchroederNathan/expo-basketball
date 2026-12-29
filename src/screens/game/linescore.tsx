import { StyleSheet, Text, View } from 'react-native';
import type { GameSide, Linescore as LinescoreData } from '@/api/schemas';
import { colors, space, typography } from '@/theme';

type LinescoreProps = {
  linescore: LinescoreData;
  away: GameSide;
  home: GameSide;
};

const fit = { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.65 } as const;

function Row({ side, scores, labels }: { side: GameSide; scores: string[]; labels: string[] }) {
  const values = labels.map((label, index) => `${label} ${scores[index] ?? 'not played'}`);
  const emphasis = { color: side.leading ? colors.text : colors.textTertiary };
  return (
    <View
      accessible
      accessibilityLabel={`${side.name}: ${values.join(', ')}, total ${side.score || 'none'}`}
      style={styles.row}
    >
      <Text {...fit} style={[styles.value, styles.team, emphasis]}>{side.abbr}</Text>
      {labels.map((label, index) => {
        const score = scores[index] || '–';
        return (
          <Text key={label} {...fit} style={[styles.period, styles.cell, score === '–' && { color: colors.textMuted }]}>
            {score}
          </Text>
        );
      })}
      <Text {...fit} style={[styles.value, styles.total, emphasis]}>{side.score}</Text>
    </View>
  );
}

export function Linescore({ linescore, away, home }: LinescoreProps) {
  return (
    <View testID="linescore" style={styles.table}>
      <View
        style={[styles.row, { minHeight: 16 }]}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <View style={styles.team} />
        {linescore.labels.map((label) => (
          <Text key={label} {...fit} style={[typography.label, styles.cell]}>{label}</Text>
        ))}
        <Text {...fit} style={[typography.label, styles.total]}>T</Text>
      </View>
      <Row side={away} scores={linescore.away} labels={linescore.labels} />
      <Row side={home} scores={linescore.home} labels={linescore.labels} />
    </View>
  );
}

const styles = StyleSheet.create({
  table: { paddingHorizontal: space.xl, paddingTop: 18, gap: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xxs, minHeight: 22 },
  team: { width: 58 },
  total: { width: 42, textAlign: 'right' },
  cell: { flex: 1, textAlign: 'right' },
  value: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  period: { fontSize: 15, fontWeight: '500', color: colors.textSecondary, fontVariant: ['tabular-nums'] },
});
