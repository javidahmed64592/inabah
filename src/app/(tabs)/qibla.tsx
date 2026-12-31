import { LocationLink } from "@/components/location-link";
import { QiblaCompass } from "@/components/qibla-compass";
import { Body, Screen } from "@/components/screen";
import { useSettings } from "@/storage/settings-provider";

export default function QiblaScreen() {
  const { location } = useSettings().settings;
  return (
    <Screen title="Qibla">
      {location == null && (
        <Body>
          The direction of the Kaaba depends on where you are, so choose a place
          first.
        </Body>
      )}
      <LocationLink />
      {location != null && <QiblaCompass location={location} />}
    </Screen>
  );
}
