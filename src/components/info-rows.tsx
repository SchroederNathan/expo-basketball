import { StyleSheet, Text, View } from 'react-native';
import { colors, space } from '@/theme';

type Line = { readonly label: string; readonly value: string };

export function InfoRows({ lines }: { lines: readonly Line[] }) {
  return (
    <>
      {lines.map((line, index) => (
        <View
          key={`${index}-${line.label}`}
          accessible
          accessibilityLabel={`${line.label}: ${line.value}`}
          style={styles.row}
        >
          <Text style={styles.label}>{line.label}</Text>
          <Text selectable style={styles.value}>{line.value}</Text>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: space.md,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  label: {
    width: 96,
    color: colors.textTertiary,
    fontSize: 13,
    fontWeight: '500',
  },
  value: {
    flex: 1,
    color: colors.foreground,
    fontSize: 13,
    fontWeight: '500',
  },
});
