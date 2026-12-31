import { ScrollView } from "react-native";

import { PrayerPractice } from "@/components/prayer-practice";
import { Body } from "@/components/screen";
import { findPrayer } from "@/content/prayers";
import { useSettings } from "@/storage/settings-provider";

/** The two-rakah prayer of the chosen school of law, to practise. */
export default function PracticeScreen() {
  const { settings, changeSetting } = useSettings();
  const prayer = findPrayer(settings.school, "two-rakah");
  if (prayer == null) {
    return (
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <Body>There is no prayer guide for this school of law yet.</Body>
      </ScrollView>
    );
  }
  return (
    <PrayerPractice
      prayer={prayer}
      initialStep={settings.practiceStep}
      onStepChange={(id) => {
        // If the place can't be saved, practice carries on without it.
        changeSetting("practiceStep", id).catch(() => {});
      }}
    />
  );
}
