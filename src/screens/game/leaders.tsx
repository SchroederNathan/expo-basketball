import { StyleSheet, Text, View } from 'react-native';
import type { GameLeader } from '@/api/schemas';
import { Headshot } from '@/components/headshot';
import { RowLink } from '@/components/row-link';
import type { League } from '@/domain/league';
import { playerHref } from '@/navigation/hrefs';
import { colors, radius, space, typography } from '@/theme';

export function GameLeaders({ league, leaders }: { league: League; leaders: readonly GameLeader[] }) {
  if (leaders.length === 0) return null;
  return (
    <View style={styles.row}>
      {leaders.map((leader) => (
        <RowLink
          key={leader.id}
          href={playerHref({ league, id: leader.id })}
          testID={`leader-${leader.id}`}
          accessibilityLabel={`${leader.name}, ${leader.line}`}
          style={styles.tile}
        >
          <View style={{ borderRadius: 20, backgroundColor: `${leader.accent}59` }}>
            <Headshot uri={leader.headshot} name={leader.name} size={40} />
          </View>
          <View style={styles.text}>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.name}>
              {leader.name}
            </Text>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.line}>
              {leader.line}
            </Text>
          </View>
        </RowLink>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flexBasis: 146,
    flexGrow: 1,
    gap: space.sm,
    paddingHorizontal: 9,
    paddingVertical: 9,
    borderRadius: radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  text: { flex: 1, gap: space.xxs },
  name: { color: colors.foreground, fontSize: 13, fontWeight: '600' },
  line: { ...typography.caption, fontVariant: ['tabular-nums'] },
});
