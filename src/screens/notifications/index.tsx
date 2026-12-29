import { Stack, useRouter } from 'expo-router';
import { Pressable, ScrollView, Text } from 'react-native';
import { Notice } from '@/components/notice';
import { Screen } from '@/components/screen';
import { useNotificationCenter } from '@/notifications/center';
import { usePreferredLeague } from '@/state/preferences';
import { colors, layout, space, typography } from '@/theme';

// The service only accepts APNs tokens. Other platforms can open this route
// from the bell or a link, but have no notification settings to edit.
export function NotificationsScreen() {
  const router = useRouter();
  const league = usePreferredLeague();
  const { view } = useNotificationCenter(league);
  return (
    <Screen>
      <Stack.Screen
        options={{
          title: 'Notifications',
          headerRight: () => (
            <Pressable
              testID="notifications-close"
              accessibilityRole="button"
              onPress={() => router.canGoBack() ? router.back() : router.replace('/')}
              style={{ justifyContent: 'center', minHeight: layout.minTouch, paddingHorizontal: space.sm }}
            >
              <Text style={[typography.headline, { color: colors.accent }]}>Done</Text>
            </Pressable>
          ),
        }}
      />
      <ScrollView testID="notifications-scroll" contentInsetAdjustmentBehavior="automatic">
        {view.kind === 'unsupported' ? <Notice title={view.message} /> : null}
      </ScrollView>
    </Screen>
  );
}
