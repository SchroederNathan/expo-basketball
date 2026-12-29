import { useHeaderHeight } from 'expo-router/react-navigation';
import { use } from 'react';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DetailPaneContext } from './split';

// Only an iOS stack supplies the transparent header's inset to the scroll view.
// The split pane draws its own header over the content on every platform.
export function useDetailInsets() {
  const split = use(DetailPaneContext) !== null;
  const headerHeight = useHeaderHeight();
  const { bottom } = useSafeAreaInsets();
  const automatic = Platform.OS === 'ios' && !split;
  return {
    split,
    // With automatic insets the scroll offset starts at -headerHeight.
    insetTop: automatic ? headerHeight : 0,
    paddingTop: automatic ? 0 : headerHeight,
    paddingBottom: Platform.OS === 'ios' && split ? bottom : 0,
    contentInsetAdjustmentBehavior: automatic ? 'automatic' : 'never',
  } as const;
}
