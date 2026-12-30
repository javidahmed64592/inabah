import { useRouter } from "expo-router";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { cityLocation, searchCities, type City } from "@/location/cities";
import {
  findPhoneLocation,
  type PhoneLocationResult,
} from "@/location/phone-location";
import type { SavedLocation } from "@/location/saved-location";
import { useSettings } from "@/storage/settings-provider";
import { useColors } from "@/theme/use-colors";

const LINE_HEIGHT = 24;

type Problem = { message: string; openSettings?: boolean };

/** What to say when the phone's location can't be used. */
function phoneProblem(
  result: Exclude<PhoneLocationResult, { status: "found" }>,
): Problem {
  switch (result.status) {
    case "refused":
      return result.canAskAgain
        ? {
            message:
              "Inabah doesn't have permission to use your location. Search for your city instead.",
          }
        : {
            message:
              "Inabah doesn't have permission to use your location. Allow it in settings, or search for your city.",
            openSettings: true,
          };
    case "off":
      return {
        message:
          "Location is turned off on your phone. Turn it on and try again, or search for your city.",
      };
    case "unavailable":
      return {
        message:
          "Your phone couldn't find where it is. Try again, or search for your city.",
      };
  }
}

/** Chooses where prayer times are for: the phone's location or a city. */
export default function LocationScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const router = useRouter();
  const { changeSetting } = useSettings();
  const [query, setQuery] = useState("");
  const [locating, setLocating] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  // Whether a location is still wanted: not once one is chosen, or the
  // screen is closed, while the phone is looking for where it is.
  const choosing = useRef(true);

  useEffect(() => {
    choosing.current = true;
    return () => {
      choosing.current = false;
    };
  }, []);

  // Typing stays quick on a slow phone: the results catch up after it.
  const searched = useDeferredValue(query);
  const cities = useMemo(() => searchCities(searched), [searched]);

  async function save(location: SavedLocation) {
    choosing.current = false;
    try {
      await changeSetting("location", location);
    } catch {
      choosing.current = true;
      setProblem({
        message: "Inabah couldn't save that location. Please try again.",
      });
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace("/prayer-times");
  }

  async function locate() {
    setProblem(null);
    setLocating(true);
    const result = await findPhoneLocation();
    if (!choosing.current) return;
    setLocating(false);
    if (result.status === "found") await save(result.location);
    else setProblem(phoneProblem(result));
  }

  async function pick(city: City) {
    setProblem(null);
    const location = cityLocation(city);
    if (location == null) {
      setProblem({
        message: `Your phone doesn't know the time zone of ${city.name}. Pick another city nearby, or update your phone.`,
      });
      return;
    }
    await save(location);
  }

  const muted = [styles.text, { color: colors.textMuted }];

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.content,
        { paddingBottom: insets.bottom + 20 },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      {/* A problem takes the place of the introduction, in room kept for the
          longest message, so nothing below moves when there is one. */}
      <View style={{ minHeight: 3 * LINE_HEIGHT * fontScale }}>
        {problem == null ? (
          <Text style={muted}>
            Prayer times and the Qibla depend on where you are. Your location
            stays on your phone.
          </Text>
        ) : (
          <Text
            accessibilityRole="alert"
            style={[styles.text, { color: colors.mat }]}
          >
            {problem.message}
          </Text>
        )}
      </View>
      <View style={styles.buttons}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: locating, disabled: locating }}
          disabled={locating}
          onPress={() => void locate()}
          style={[styles.button, { borderColor: colors.primary }]}
        >
          {locating && <ActivityIndicator color={colors.primary} />}
          <Text style={[styles.text, { color: colors.primary }]}>
            {locating ? "Finding your location…" : "Use my location"}
          </Text>
        </Pressable>
        {problem?.openSettings && (
          <Pressable
            accessibilityRole="button"
            onPress={() => Linking.openSettings()}
            style={styles.textButton}
          >
            <Text style={[styles.text, { color: colors.primary }]}>
              Open settings
            </Text>
          </Pressable>
        )}
      </View>
      <Text
        accessibilityRole="header"
        style={[styles.heading, { color: colors.text }]}
      >
        Search for a city
      </Text>
      <Text style={[styles.place, { color: colors.textMuted }]}>
        City data from GeoNames (geonames.org), CC BY 4.0. The search works
        offline.
      </Text>
      <TextInput
        accessibilityLabel="City"
        autoCapitalize="words"
        autoComplete="off"
        autoCorrect={false}
        onChangeText={setQuery}
        placeholder="City or town"
        placeholderTextColor={colors.textMuted}
        returnKeyType="search"
        style={[
          styles.input,
          {
            backgroundColor: colors.surface,
            borderColor: colors.textMuted,
            color: colors.text,
          },
        ]}
        value={query}
      />
      {cities.length > 0 && (
        <View
          style={[
            styles.results,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {cities.map((city, index) => (
            <Pressable
              key={city.id}
              accessibilityRole="button"
              android_ripple={{ color: colors.border }}
              onPress={() => pick(city)}
              style={[
                styles.result,
                index > 0 && {
                  borderTopColor: colors.border,
                  borderTopWidth: StyleSheet.hairlineWidth,
                },
              ]}
            >
              <Text style={[styles.text, { color: colors.text }]}>
                {city.name}
              </Text>
              <Text style={[styles.place, { color: colors.textMuted }]}>
                {[city.region, city.country].filter(Boolean).join(", ")}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      {searched.trim() !== "" && cities.length === 0 && (
        <Text style={muted}>
          No cities found. Check the spelling, or try a larger town nearby.
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 12,
    padding: 20,
  },
  heading: {
    fontSize: 18,
    fontWeight: "600",
    marginTop: 12,
  },
  text: {
    fontSize: 16,
    lineHeight: LINE_HEIGHT,
  },
  place: {
    fontSize: 14,
    lineHeight: 20,
  },
  buttons: {
    flexDirection: "row",
    gap: 12,
  },
  button: {
    alignItems: "center",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  textButton: {
    flexShrink: 1,
    justifyContent: "center",
    minHeight: 48,
  },
  input: {
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  results: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  result: {
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
});
