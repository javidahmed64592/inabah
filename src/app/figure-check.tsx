import { Redirect } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChoiceList, type Choice } from "@/components/choice-list";
import { PrayerFigure, positionLabels } from "@/components/prayer-figure";
import type { Position } from "@/content/schema";
import { useColors } from "@/theme/use-colors";

const choices = Object.entries(positionLabels).map(([value, label]) => ({
  value,
  label,
})) as Choice<Position>[];

// For developers: shows the prayer figure in each position, to check it is
// recognisable and moves smoothly on a real phone. Only in development builds.
export default function FigureCheckScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [position, setPosition] = useState<Position>("standing-hands-raised");
  if (!__DEV__) {
    return <Redirect href="/" />;
  }
  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 20 },
      ]}
    >
      <PrayerFigure position={position} />
      <ChoiceList
        title="Position"
        choices={choices}
        selected={position}
        onSelect={setPosition}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    padding: 20,
  },
});
