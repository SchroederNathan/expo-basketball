import { Stack, useIsFocused, useLocalSearchParams, useNavigation, type NativeStackNavigationProp } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { Screen } from '@/components/screen';
import { leagueHeaderOptions } from '@/components/league-picker';
import { dayWindow, shortDateLabel, windowIndex, type Ymd } from '@/domain/dates';
import type { League } from '@/domain/league';
import { parseScoresParams } from '@/navigation/hrefs';
import { useCalendar } from '@/state/calendar';
import { setPreferredLeague, usePreferredLeague } from '@/state/preferences';
import { useReducedMotion } from '@/state/reduced-motion';
import { colors } from '@/theme';
import { CALENDAR_AVAILABLE, DateSheet } from './date-sheet';
import { DateStrip } from './date-strip';
import { DayPage } from './day-page';

// Pages cover the anchor day plus 30 days either side. A date outside that
// window moves the anchor, which rebuilds the pager around the new date.
const PAGER_RADIUS = 30;
const WEB_SETTLE_MS = 120;

type ScoresStack = { index: { league?: League; date?: Ymd } };

export function ScoresScreen() {
  const params = parseScoresParams(useLocalSearchParams());
  const navigation = useNavigation<NativeStackNavigationProp<ScoresStack, 'index'>>();
  const focused = useIsFocused();
  const preferred = usePreferredLeague();
  const league = params.league ?? preferred;
  const { zone, today } = useCalendar();
  // A newly mounted pager must start on the right day, even before the
  // retained Scores route can clear a date left over from another league.
  const [dateLeague, setDateLeague] = useState(league);
  const staleDate = params.league === null && params.date !== null && league !== dateLeague;
  const selected = staleDate ? today : params.date ?? today;
  const reducedMotion = useReducedMotion();
  const { width: windowWidth } = useWindowDimensions();
  const [pageWidth, setPageWidth] = useState<number | null>(null);
  const width = pageWidth ?? windowWidth;
  const [calendarOpen, setCalendarOpen] = useState(false);

  const [anchor, setAnchor] = useState(selected);
  if (windowIndex(anchor, selected, PAGER_RADIUS - 2) === null) setAnchor(selected);
  const dates = dayWindow(anchor, PAGER_RADIUS);
  const selectedIndex = windowIndex(anchor, selected, PAGER_RADIUS) ?? PAGER_RADIUS;

  const listRef = useRef<FlatList<Ymd>>(null);
  const pageIndex = useRef(selectedIndex);
  const dragging = useRef(false);
  const position = useSharedValue(selectedIndex);
  const followPage = useAnimatedScrollHandler((event) => {
    position.set(event.contentOffset.x / width);
  });
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Wait for Scores to regain focus before changing its URL. Explicit links
  // carry their own date, which must survive the switch.
  useEffect(() => {
    if (!focused) return;
    if (staleDate) {
      navigation.setParams({ date: undefined });
      return;
    }
    setDateLeague(league);
    if (params.league !== null) {
      setPreferredLeague(params.league);
      navigation.setParams({ league: undefined });
    }
  }, [focused, league, navigation, params.league, staleDate]);

  // A longer jump skips the pages between, so their scoreboards never load.
  useEffect(() => {
    if (!focused) return;
    const distance = Math.abs(pageIndex.current - selectedIndex);
    if (distance === 0 || reducedMotion || distance > 1) position.set(selectedIndex);
    pageIndex.current = selectedIndex;
    listRef.current?.scrollToIndex({ index: selectedIndex, animated: distance === 1 && !reducedMotion });
  }, [focused, width, selectedIndex, reducedMotion, position]);

  useEffect(
    () => () => {
      dragging.current = false;
      if (settleTimer.current !== null) clearTimeout(settleTimer.current);
    },
    [focused, league, anchor, width],
  );

  // Today has no date parameter, so the screen follows the calendar past midnight.
  const selectDate = (date: Ymd) => {
    setCalendarOpen(false);
    navigation.setParams({ date: date === today ? undefined : date });
  };

  const changeLeague = (next: League) => {
    setPreferredLeague(next);
    navigation.setParams({ league: undefined, date: undefined });
  };

  const settleAt = (offsetX: number) => {
    if (!focused) return;
    const index = Math.round(offsetX / width);
    const date = dates[index];
    if (date === undefined) return;
    pageIndex.current = index;
    if (date !== selected) selectDate(date);
  };

  // iOS can emit a final scroll event at offset zero when the old pager is
  // detached during rotation. Only a user swipe should change the route.
  const onMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!dragging.current) return;
    dragging.current = false;
    settleAt(event.nativeEvent.contentOffset.x);
  };

  // Web scroll views send no momentum events, so a short pause marks the settle.
  const onWebScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    position.set(offsetX / width);
    if (settleTimer.current !== null) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => settleAt(offsetX), WEB_SETTLE_MS);
  };

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: shortDateLabel(selected),
          headerTransparent: false,
          headerStyle: { backgroundColor: Platform.OS === 'ios' ? '#121212' : colors.background },
          headerShadowVisible: Platform.OS === 'ios',
          ...leagueHeaderOptions({ value: league, onChange: changeLeague }),
          headerTitle: () => (
            <DateStrip
              dates={dates}
              selectedIndex={selectedIndex}
              position={position}
              today={today}
              width={width}
              onSelect={selectDate}
              onCalendar={CALENDAR_AVAILABLE ? () => setCalendarOpen(true) : undefined}
            />
          ),
        }}
      />
      <Animated.FlatList
        testID="score-pager"
        accessibilityLabel="Daily scores"
        key={`${league}:${anchor}:${width}`}
        ref={listRef}
        style={{ flex: 1 }}
        onLayout={(event) => setPageWidth(event.nativeEvent.layout.width)}
        data={dates}
        keyExtractor={(date) => date}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        initialScrollIndex={selectedIndex}
        getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
        initialNumToRender={1}
        maxToRenderPerBatch={1}
        windowSize={5}
        onScrollBeginDrag={() => { dragging.current = true; }}
        onMomentumScrollEnd={onMomentumScrollEnd}
        onScroll={Platform.OS === 'web' ? onWebScroll : followPage}
        scrollEventThrottle={Platform.OS === 'web' ? 64 : 16}
        renderItem={({ item }) => (
          <DayPage league={league} date={item} zone={zone} visible={item === selected} width={width} />
        )}
      />
      <DateSheet
        visible={calendarOpen}
        value={selected}
        today={today}
        onSelect={selectDate}
        onDismiss={() => setCalendarOpen(false)}
      />
    </Screen>
  );
}
