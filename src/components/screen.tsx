import { use, type PropsWithChildren } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DetailPaneContext, useSplitLinks } from '@/navigation/split';
import { colors } from '@/theme';

// Only the outside edge of each pane touches a notch or side rail. Native
// headers and scroll views handle the vertical insets.
export function Screen({ children }: PropsWithChildren) {
  const split = useSplitLinks();
  const detail = use(DetailPaneContext);
  return (
    <SafeAreaView
      edges={split ? [detail ? 'right' : 'left'] : ['left', 'right']}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      {children}
    </SafeAreaView>
  );
}
