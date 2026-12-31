import { LocationLink } from "@/components/location-link";
import { MosqueFinder } from "@/components/mosque-finder";
import { PrayerTimesViews } from "@/components/prayer-times-views";
import { Body, Screen } from "@/components/screen";
import { resolvePrayerTimeSettings } from "@/prayer-times/saved-settings";
import { useSettings } from "@/storage/settings-provider";

export default function PrayerTimesScreen() {
  const { location, prayerTimes, hijriShift } = useSettings().settings;
  return (
    <Screen title="Prayer Times">
      {location == null && (
        <Body>
          Prayer times depend on where you are, so choose a place first.
        </Body>
      )}
      <LocationLink />
      {location == null ? (
        <MosqueFinder />
      ) : (
        <PrayerTimesViews
          location={location}
          settings={resolvePrayerTimeSettings(
            prayerTimes,
            location.countryCode,
          )}
          hijriShift={hijriShift}
        />
      )}
    </Screen>
  );
}
