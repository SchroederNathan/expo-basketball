import { useLayoutEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import { longDateLabel, weekdayLabel, type Ymd } from '@/domain/dates';
import { useReducedMotion } from '@/state/reduced-motion';
import { colors } from '@/theme';

type DateStripProps = {
  dates: readonly Ymd[];
  selectedIndex: number;
  position: SharedValue<number>;
  today: Ymd;
  width: number;
  onSelect: (date: Ymd) => void;
  onCalendar?: () => void;
};

function DateFace({ date, today, index, position, reduced }: {
  date: Ymd;
  today: Ymd;
  index: number;
  position: SharedValue<number>;
  reduced: boolean;
}) {
  const face = useAnimatedStyle(() => {
    const distance = Math.abs(position.get() - index);
    return {
      opacity: interpolate(distance, [0, 1, 2], [1, 0.5, 0.3], Extrapolation.CLAMP),
      transform: [{ scale: reduced ? 1 : interpolate(distance, [0, 1, 2], [1, 0.82, 0.68], Extrapolation.CLAMP) }],
    };
  });
  return (
    <Animated.View style={[styles.face, face]}>
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={styles.weekday}>
        {date === today ? 'TODAY' : weekdayLabel(date)}
      </Text>
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1} style={styles.day}>
        {Number(date.slice(6))}
      </Text>
    </Animated.View>
  );
}

// Follow the scoreboard on the UI thread. Scrolling the strip itself only
// browses dates, so the selected game day stays put until the user taps.
export function DateStrip({ dates, selectedIndex, position, today, width, onSelect, onCalendar }: DateStripProps) {
  const reduced = useReducedMotion();
  const strip = useAnimatedRef<Animated.ScrollView>();
  const viewport = Math.min(250, Math.max(120, width - 136));
  const slot = viewport / (viewport >= 175 ? 5 : 3);

  useLayoutEffect(() => {
    strip.current?.scrollTo({ x: selectedIndex * slot, animated: false });
  }, [selectedIndex, slot, strip]);

  useAnimatedReaction(
    () => position.get(),
    (page) => scrollTo(strip, page * slot, 0, false),
    [slot],
  );

  return (
    <View testID="score-dates" style={{ width: viewport, height: 44 }}>
      <Animated.ScrollView
        testID="date-strip"
        ref={strip}
        horizontal
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingHorizontal: (viewport - slot) / 2 }}
        contentOffset={{ x: selectedIndex * slot, y: 0 }}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        scrollsToTop={false}
      >
        {dates.map((date, index) => (
          <Pressable
            key={date}
            testID={`day-${date}`}
            onPress={() => {
              if (index === selectedIndex) {
                strip.current?.scrollTo({ x: index * slot, animated: !reduced });
              } else {
                onSelect(date);
              }
            }}
            onLongPress={onCalendar}
            accessibilityRole="button"
            accessibilityState={{ selected: index === selectedIndex }}
            accessibilityLabel={`${date === today ? 'Today, ' : ''}${longDateLabel(date)}`}
            accessibilityHint={onCalendar ? 'Long press to open the calendar' : undefined}
            style={({ pressed }) => ({ width: slot, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
          >
            <DateFace date={date} today={today} index={index} position={position} reduced={reduced} />
          </Pressable>
        ))}
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  face: { alignItems: 'center' },
  weekday: { color: colors.foreground, fontSize: 10, fontWeight: '600' },
  day: { color: colors.foreground, fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
