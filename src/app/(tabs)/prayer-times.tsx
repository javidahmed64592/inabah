import { LocationLink } from "@/components/location-link";
import { Body, Screen } from "@/components/screen";

export default function PrayerTimesScreen() {
  return (
    <Screen title="Prayer Times">
      <Body>
        The times of the five daily prayers for where you are will be here.
      </Body>
      <LocationLink />
    </Screen>
  );
}
