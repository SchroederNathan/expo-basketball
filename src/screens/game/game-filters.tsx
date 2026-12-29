import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TeamLogo } from '@/components/team-logo';
import { colors, radius, space } from '@/theme';

type FilterProps = {
  label: string;
  logo?: string;
  selected: boolean;
  onPress: () => void;
  testID: string;
};

// Unlike the fixed-width stat picker, game filters wrap to accommodate
// long team names, narrow detail panes, and extra periods.
export function GameFilters({ children }: PropsWithChildren) {
  return <View style={styles.filters}>{children}</View>;
}

export function GameFilter({ label, logo, selected, onPress, testID }: FilterProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      testID={testID}
      onPress={onPress}
      hitSlop={{ top: 6, bottom: 6 }}
      style={({ pressed }) => [
        styles.chip,
        logo ? styles.team : null,
        selected && { backgroundColor: colors.text },
        pressed && { opacity: 0.6 },
      ]}
    >
      {logo ? <TeamLogo uri={logo} size={18} abbr="" /> : null}
      <Text style={[styles.label, selected && styles.selected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
    minHeight: 32,
    paddingHorizontal: 14,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  team: { paddingLeft: space.sm, paddingRight: space.md },
  label: { flexShrink: 1, fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  selected: { color: '#000000', fontWeight: '700' },
});
