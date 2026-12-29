import { LocationLink } from "@/components/location-link";
import { PrayerTimesDay } from "@/components/prayer-times-day";
import { Body, Screen } from "@/components/screen";
import { resolvePrayerTimeSettings } from "@/prayer-times/saved-settings";
import { useSettings } from "@/storage/settings-provider";

export default function PrayerTimesScreen() {
  const { location, prayerTimes } = useSettings().settings;
  return (
    <Screen title="Prayer Times">
      {location == null && (
        <Body>
          Prayer times depend on where you are, so choose a place first.
        </Body>
      )}
      <LocationLink />
      {location != null && (
        <PrayerTimesDay
          location={location}
          settings={resolvePrayerTimeSettings(
            prayerTimes,
            location.countryCode,
          )}
        />
      )}
    </Screen>
  );
}
