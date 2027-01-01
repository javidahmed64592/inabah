import { NativeTabs } from "expo-router/native-tabs";
import { useWindowDimensions } from "react-native";

import { tabLabels } from "@/components/tab-labels";
import { hasLearnToPray } from "@/release";
import { useColors } from "@/theme/use-colors";

// Android's tab bar holds at most five tabs. Labels always show, because
// icons alone are hard to read for someone new to the app, and get shorter
// when a large system font size would cut them off. Settings isn't a tab: the
// gear in each tab's header opens it (`src/components/app-header.tsx`).
export default function TabLayout() {
  const colors = useColors();
  const { width, fontScale } = useWindowDimensions();
  const labels = tabLabels(width, fontScale, hasLearnToPray ? 3 : 2);
  return (
    <NativeTabs
      backgroundColor={colors.surface}
      iconColor={{ default: colors.textMuted, selected: colors.primary }}
      indicatorColor={colors.background}
      labelVisibilityMode="labeled"
      labelStyle={{
        default: { color: colors.textMuted },
        selected: { color: colors.primary },
      }}
      rippleColor={colors.border}
    >
      {hasLearnToPray && (
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Label>
            {labels.learnToPray}
          </NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon md="self_improvement" />
        </NativeTabs.Trigger>
      )}
      <NativeTabs.Trigger name="prayer-times">
        <NativeTabs.Trigger.Label>
          {labels.prayerTimes}
        </NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="schedule" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="qibla">
        <NativeTabs.Trigger.Label>{labels.qibla}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon md="explore" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
