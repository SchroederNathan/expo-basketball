import { Host } from '@expo/ui';
import {
  Button,
  DatePicker,
  Form,
  HStack,
  Image,
  Label,
  LabeledContent,
  List,
  NavigationDestination,
  NavigationLink,
  NavigationStack,
  Picker,
  ProgressView,
  Section,
  Spacer,
  Text,
  Toggle,
  Toolbar,
  ToolbarItem,
  useNativeState,
  VStack,
} from '@expo/ui/swift-ui';
import {
  accessibilityAddTraits,
  buttonStyle,
  disabled,
  font,
  foregroundStyle,
  navigationBarTitleDisplayMode,
  navigationTitle,
  searchable,
  tag,
} from '@expo/ui/swift-ui/modifiers';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking } from 'react-native';
import { parseYmd } from '@/domain/dates';
import { isGameId } from '@/domain/ids';
import type { League } from '@/domain/league';
import { gameHref, scoresHref } from '@/navigation/hrefs';
import { useNotificationCenter } from '@/notifications/center';
import type { NotificationCenter, TeamChoices } from '@/notifications/center.types';
import {
  applyDraft,
  clockFromLocalDate,
  clockToLocalDate,
  deliveryStatusLabel,
  EMPTY_DRAFT,
  isDraftEmpty,
  preferenceFor,
  type ClockTime,
  type DeliveryRecord,
  type LeaguePatch,
  type PreferenceDraft,
  type SchedulePatch,
} from '@/notifications/model';
import { acknowledgeOpen } from '@/notifications/service';
import { useCalendar } from '@/state/calendar';
import { usePreferredLeague } from '@/state/preferences';
import { colors } from '@/theme';

const leagueNames: Record<League, string> = {
  nba: 'NBA',
  wnba: 'WNBA',
  'mens-college-basketball': 'Men’s college basketball',
  'womens-college-basketball': 'Women’s college basketball',
};

const deliveryTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

// Undoing an edit should disable Save and leave that field alone on the server.
function edited<T extends object>(original: T, current: Partial<T> | undefined, patch: Partial<T>) {
  const next = { ...current, ...patch };
  for (const key of Object.keys(next) as (keyof T)[]) {
    if (next[key] === original[key]) delete next[key];
  }
  return next;
}

function AlertTime({ label, testID, value, onChange }: {
  label: string;
  testID: string;
  value: ClockTime;
  onChange: (time: ClockTime) => void;
}) {
  return (
    <DatePicker
      title={label}
      testID={testID}
      selection={clockToLocalDate(value)}
      displayedComponents={['hourAndMinute']}
      onDateChange={(date) => {
        const next = clockFromLocalDate(date);
        if (next !== null) onChange(next);
      }}
    />
  );
}

function FavoriteTeamPicker({ choices, selected, onSelect, onRetry }: {
  choices: TeamChoices;
  selected: string;
  onSelect: (id: string) => void;
  onRetry: () => void;
}) {
  const search = useNativeState('');
  const [filter, setFilter] = useState('');
  const teams = choices.kind === 'ready' ? choices.teams : [];
  const query = filter.trim().toLocaleLowerCase();
  const matches = teams.filter((team) => team.name.toLocaleLowerCase().includes(query));
  const option = (id: string, name: string) => (
    <Button
      key={id}
      onPress={() => onSelect(id)}
      modifiers={id === selected ? [accessibilityAddTraits(['isSelected'])] : []}
    >
      <HStack>
        <Text modifiers={[foregroundStyle('primary')]}>{name}</Text>
        <Spacer />
        {id === selected ? <Image systemName="checkmark" modifiers={[font({ textStyle: 'body' })]} /> : null}
      </HStack>
    </Button>
  );
  return (
    <List
      modifiers={[
        navigationTitle('Favorite team'),
        navigationBarTitleDisplayMode('inline'),
        searchable(search, { prompt: 'Find a team', onChange: setFilter }),
      ]}
    >
      {option('', 'No favorite team')}
      {choices.kind === 'loading' ? (
        <ProgressView><Text>Loading teams</Text></ProgressView>
      ) : teams.length === 0 ? (
        <>
          <Text modifiers={[font({ textStyle: 'footnote' }), foregroundStyle('secondary')]}>
            The team list is unavailable. Try again when connected.
          </Text>
          {choices.kind === 'failed' ? <Button label="Try again" onPress={onRetry} /> : null}
        </>
      ) : matches.length === 0 ? (
        <Text modifiers={[foregroundStyle('secondary')]}>No matching teams.</Text>
      ) : (
        matches.map((team) => option(team.id, team.name))
      )}
    </List>
  );
}

function RecentUpdates({ league, records }: { league: League; records: readonly DeliveryRecord[] }) {
  const router = useRouter();
  const shown = records.flatMap((record) => {
    const status = deliveryStatusLabel(record.status);
    return record.league === league && status && record.title ? [{ record, status }] : [];
  });
  if (shown.length === 0) return null;

  const open = (record: DeliveryRecord) => {
    void acknowledgeOpen(record.id);
    router.dismissTo(isGameId(record.gameId)
      ? gameHref({ league, id: record.gameId })
      : scoresHref({ league, date: parseYmd(record.date) }));
  };

  return (
    <Section title="Recent updates">
      {shown.map(({ record, status }) => (
        <Button
          key={record.id}
          testID={`notification-history-${record.id}`}
          onPress={() => open(record)}
          modifiers={[buttonStyle('plain')]}
        >
          <VStack alignment="leading" spacing={4}>
            <Text modifiers={[font({ textStyle: 'headline' })]}>{record.title}</Text>
            <Text modifiers={[font({ textStyle: 'subheadline' })]}>{record.body}</Text>
            <Text modifiers={[font({ textStyle: 'caption' }), foregroundStyle('secondary')]}>
              {[record.createdAt > 0 ? deliveryTime.format(record.createdAt) : '', status].filter(Boolean).join(' · ')}
            </Text>
          </VStack>
        </Button>
      ))}
    </Section>
  );
}

function NotificationStatus({ center }: { center: NotificationCenter }) {
  const { view, enabling, enableError } = center;
  if (view.kind === 'unsupported') {
    return (
      <Section>
        <Label systemImage="bell.slash" title={view.message} />
      </Section>
    );
  }
  if (view.kind === 'loading') {
    return (
      <ProgressView testID="notifications-loading">
        <Text>Loading saved preferences</Text>
      </ProgressView>
    );
  }
  if (view.kind === 'error') {
    return (
      <Section>
        <Text testID="notifications-error">{view.message}</Text>
        <Button testID="notifications-retry" label="Try again" onPress={center.retry} />
      </Section>
    );
  }
  if (view.permission === 'denied') {
    return (
      <Section>
        <Text>Notifications are off in iOS Settings.</Text>
        <Button testID="notifications-settings" label="Open Settings" onPress={() => void Linking.openSettings()} />
      </Section>
    );
  }
  if (view.permission !== 'notDetermined' && view.account.kind === 'registered' && !enableError) return null;
  return (
    <Section footer={enableError ? <Text testID="notification-permission-message">{enableError}</Text> : null}>
      <Button
        testID="notifications-enable"
        label={enabling ? 'Enabling notifications…' : 'Allow notifications'}
        onPress={center.enable}
        modifiers={[disabled(enabling)]}
      />
    </Section>
  );
}

const categories = [
  ['recap', 'Daily league recap'],
  ['tipoffs', 'Tip-off alerts'],
  ['finals', 'Selected final scores'],
  ['performances', 'Standout performances'],
] as const;

const times = [
  ['recapTime', 'recap-time', 'Daily recap at'],
  ['quietStart', 'quiet-start', 'Quiet hours start'],
  ['quietEnd', 'quiet-end', 'Quiet hours end'],
] as const;

export function NotificationsScreen() {
  const router = useRouter();
  const league = usePreferredLeague();
  const { zone } = useCalendar();
  const center = useNotificationCenter(league);
  const { view, saving, saveError } = center;
  const account = view.kind === 'ready' && view.account.kind === 'registered' ? view.account : null;
  const original = account?.preferences.preferences;
  const [path, setPath] = useState<string[]>([]);
  const [draft, setDraft] = useState<PreferenceDraft>(EMPTY_DRAFT);
  const [saved, setSaved] = useState(false);
  const bundle = original ? applyDraft(original, draft, zone) : null;
  const preference = bundle ? preferenceFor(bundle, league) : null;
  const favorite = preference?.favoriteTeamId ?? '';
  const teams = account?.teams;
  const favoriteName = teams?.kind === 'ready' ? teams.teams.find((item) => item.id === favorite)?.name : null;
  const dirty = !isDraftEmpty(draft);

  const updateLeague = (patch: LeaguePatch) => {
    if (!original || saving) return;
    setSaved(false);
    setDraft((current) => ({
      ...current,
      leagues: { [league]: edited(preferenceFor(original, league), current.leagues[league], patch) },
    }));
  };
  const updateSchedule = (patch: SchedulePatch) => {
    if (!original || saving) return;
    setSaved(false);
    setDraft((current) => ({ ...current, schedule: edited(original, current.schedule, patch) }));
  };
  const save = async () => {
    if (!dirty || saving) return;
    if (await center.save(draft)) {
      setDraft(EMPTY_DRAFT);
      setSaved(true);
    }
  };
  const done = () => router.canGoBack() ? router.back() : router.replace('/');

  return (
    <Host colorScheme="dark" seedColor={colors.accent} style={{ flex: 1 }}>
      <NavigationStack path={path} onPathChange={setPath}>
        <Toolbar modifiers={[navigationTitle('Notifications'), navigationBarTitleDisplayMode('inline')]}>
          <Form testID="notifications-scroll">
            <NotificationStatus center={center} />
            {account && bundle && preference ? (
              <>
                <Section title={leagueNames[league]} modifiers={[disabled(saving)]}>
                  <Toggle
                    testID="notifications-league"
                    label="Updates for this league"
                    isOn={preference.enabled}
                    onIsOnChange={(enabled) => updateLeague({ enabled })}
                  />
                  <NavigationLink testID="notifications-favorite" value="favorite">
                    <LabeledContent label="Favorite team">
                      <Text>{favoriteName ?? (favorite ? `Team ${favorite}` : 'None')}</Text>
                    </LabeledContent>
                  </NavigationLink>
                  {favorite ? (
                    <Picker
                      testID="notifications-scope"
                      label="League coverage"
                      selection={preference.scope}
                      onSelectionChange={(scope) => updateLeague({ scope })}
                    >
                      <Text modifiers={[tag('league')]}>League and favorite team</Text>
                      <Text modifiers={[tag('team')]}>Favorite team only</Text>
                    </Picker>
                  ) : null}
                </Section>
                <Section modifiers={[disabled(saving)]}>
                  {categories.map(([key, label]) => (
                    <Toggle
                      key={key}
                      testID={`notifications-${key}`}
                      label={label}
                      isOn={preference[key]}
                      onIsOnChange={(value) => updateLeague({ [key]: value })}
                    />
                  ))}
                </Section>
                <Section
                  title="Delivery for all leagues"
                  footer={<Text>Times use your device’s time zone.</Text>}
                  modifiers={[disabled(saving)]}
                >
                  {times.map(([key, id, label]) => (
                    <AlertTime
                      key={key}
                      testID={`notifications-${id}`}
                      label={label}
                      value={bundle[key]}
                      onChange={(time) => updateSchedule({ [key]: time })}
                    />
                  ))}
                </Section>
                <Section
                  footer={saveError && dirty ? (
                    <Text testID="notifications-save-result" modifiers={[foregroundStyle('red')]}>{saveError}</Text>
                  ) : saved ? (
                    <Text testID="notifications-save-result" modifiers={[foregroundStyle('green')]}>Preferences saved.</Text>
                  ) : null}
                >
                  <Button testID="notifications-save" onPress={() => void save()} modifiers={[disabled(!dirty || saving)]}>
                    <HStack>
                      <Text>Save preferences</Text>
                      {saving ? <><Spacer /><ProgressView testID="notifications-saving" /></> : null}
                    </HStack>
                  </Button>
                </Section>
                <RecentUpdates league={league} records={account.history} />
              </>
            ) : null}
          </Form>
          <Toolbar.Content>
            <ToolbarItem placement="confirmationAction">
              <Button testID="notifications-close" label="Done" onPress={done} />
            </ToolbarItem>
          </Toolbar.Content>
        </Toolbar>
        {teams ? (
          <NavigationDestination value="favorite">
            <FavoriteTeamPicker
              choices={teams}
              selected={favorite}
              onSelect={(favoriteTeamId) => {
                updateLeague(favoriteTeamId ? { favoriteTeamId } : { favoriteTeamId, scope: 'league' });
                setPath([]);
              }}
              onRetry={center.retry}
            />
          </NavigationDestination>
        ) : null}
      </NavigationStack>
    </Host>
  );
}
