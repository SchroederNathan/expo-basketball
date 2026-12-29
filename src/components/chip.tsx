import { Pressable, Text } from 'react-native';
import { colors, radius } from '@/theme';

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  testID?: string;
};

export function Chip({ label, selected, onPress, testID }: ChipProps) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={{ top: 6, bottom: 6 }}
      style={({ pressed }) => ({
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 32,
        borderRadius: radius.full,
        backgroundColor: selected ? colors.text : colors.fill,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ fontSize: 12, fontWeight: '600', color: selected ? '#000000' : colors.textSecondary }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
