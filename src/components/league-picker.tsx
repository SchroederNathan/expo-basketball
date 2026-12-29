import { Host, Picker } from '@expo/ui';
import { MenuView } from '@expo/ui/community/menu';
import { Image } from 'expo-image';
import { router, type NativeStackNavigationOptions } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Platform, View } from 'react-native';
import { HeaderIconButton } from '@/components/header-icon-button';
import { isLeague, LEAGUE_IDS, LEAGUES, type League } from '@/domain/league';

type LeaguePickerProps = {
  value: League;
  onChange: (league: League) => void;
};

function leagueLogo(league: League) {
  if (league === 'nba') return require('@/assets/leagues/nba.png');
  if (league === 'wnba') return require('@/assets/leagues/wnba.png');
  return null;
}

function LeaguePicker({ value, onChange }: LeaguePickerProps) {
  const source = leagueLogo(value);
  const icon = (
    <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      {source ? (
        <Image source={source} style={{ width: 28, height: 28 }} />
      ) : (
        <SymbolView name={{ android: 'sports_basketball', web: 'sports_basketball' }} size={24} tintColor="white" />
      )}
    </View>
  );
  if (Platform.OS === 'web') {
    return (
      <View style={{ overflow: 'hidden' }}>
        {icon}
        <Host style={{ position: 'absolute', opacity: 0, width: 44, height: 44 }}>
          <Picker testID="league" selectedValue={value} onValueChange={onChange} appearance="menu">
            {LEAGUE_IDS.map((league) => (
              <Picker.Item key={league} label={LEAGUES[league].label} value={league} />
            ))}
          </Picker>
        </Host>
      </View>
    );
  }
  return (
    <MenuView
      testID="league"
      actions={LEAGUE_IDS.map((league) => ({
        id: league,
        title: LEAGUES[league].label,
        state: league === value ? 'on' : 'off',
      }))}
      onPressAction={({ nativeEvent: { event } }) => {
        if (isLeague(event)) onChange(event);
      }}
    >
      {icon}
    </MenuView>
  );
}

const showNotifications = () => router.push('/notifications');

export function leagueHeaderOptions(props: LeaguePickerProps): NativeStackNavigationOptions {
  if (Platform.OS !== 'ios') {
    return {
      headerTitleAlign: 'center',
      headerLeft: () => <LeaguePicker {...props} />,
      headerRight: () => (
        <HeaderIconButton
          testID="notifications-open"
          icon={{ ios: 'bell', android: 'notifications' }}
          label="Notification preferences"
          onPress={showNotifications}
        />
      ),
    };
  }
  const source = leagueLogo(props.value);
  return {
    unstable_headerLeftItems: () => [{
      type: 'menu',
      identifier: 'league',
      label: '',
      accessibilityLabel: 'Choose league',
      icon: source ? { type: 'image', source, tinted: false } : { type: 'sfSymbol', name: 'basketball' },
      menu: {
        items: LEAGUE_IDS.map((league) => ({
          type: 'action',
          label: LEAGUES[league].label,
          state: league === props.value ? 'on' : 'off',
          onPress: () => props.onChange(league),
        })),
      },
    }],
    unstable_headerRightItems: () => [{
      type: 'button',
      identifier: 'notifications-open',
      accessibilityLabel: 'Notification preferences',
      label: '',
      icon: { type: 'sfSymbol', name: 'bell' },
      onPress: showNotifications,
    }],
  };
}
