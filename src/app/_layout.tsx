import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";

import { PrayerNotifications } from "@/components/prayer-notifications";
import { hasLearnToPray } from "@/release";
import { SettingsProvider } from "@/storage/settings-provider";
import { StorageProvider } from "@/storage/storage-provider";
import { colors } from "@/theme/colors";
import { appFonts } from "@/theme/fonts";
import { useScheme } from "@/theme/use-colors";

SplashScreen.preventAutoHideAsync();

const navigationThemes = {
  light: {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: colors.light.background,
      border: colors.light.border,
      card: colors.light.surface,
      primary: colors.light.primary,
      text: colors.light.text,
    },
  },
  dark: {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      background: colors.dark.background,
      border: colors.dark.border,
      card: colors.dark.surface,
      primary: colors.dark.primary,
      text: colors.dark.text,
    },
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  const fontsSettled = fontsLoaded || fontError != null;
  const [dataSettled, setDataSettled] = useState(false);
  const onDataSettled = useCallback(() => setDataSettled(true), []);

  // Keep the splash screen up until the Arabic font is ready, so Arabic text
  // never shows in a fallback font first, and the saved settings are applied,
  // so the app never shows in the wrong theme first. If the font fails to
  // load, carry on without it; if the saved data can't be opened, show why.
  useEffect(() => {
    if (fontsSettled && dataSettled) {
      SplashScreen.hideAsync();
    }
  }, [fontsSettled, dataSettled]);

  if (!fontsSettled) {
    return null;
  }

  return (
    <>
      <StorageProvider onFailed={onDataSettled}>
        <SettingsProvider onLoaded={onDataSettled}>
          <Navigation />
        </SettingsProvider>
      </StorageProvider>
      <StatusBar style="auto" />
    </>
  );
}

function Navigation() {
  const scheme = useScheme();
  return (
    <ThemeProvider value={navigationThemes[scheme]}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ title: "Settings" }} />
        <Stack.Screen
          name="calculation"
          options={{ title: "Times and Hijri dates" }}
        />
        <Stack.Screen name="fasting" options={{ title: "Fasts to make up" }} />
        <Stack.Screen
          name="notifications"
          options={{ title: "Prayer notifications" }}
        />
        <Stack.Screen name="location" options={{ title: "Location" }} />
        <Stack.Protected guard={hasLearnToPray}>
          <Stack.Screen
            name="practice"
            options={{ title: "Practise the prayer" }}
          />
          <Stack.Screen
            name="practice-options"
            options={{ title: "Practice options" }}
          />
          <Stack.Screen
            name="words"
            options={{ title: "Words of the prayer" }}
          />
          <Stack.Screen
            name="still-learning"
            options={{ title: "Still learning Al-Fatihah?" }}
          />
          <Stack.Screen name="wudu" options={{ title: "Wudu" }} />
          <Stack.Screen
            name="sources"
            options={{ title: "Sources and review" }}
          />
          <Stack.Screen
            name="arabic-check"
            options={{ title: "Arabic text" }}
          />
          <Stack.Screen
            name="storage-check"
            options={{ title: "Saved data" }}
          />
          <Stack.Screen
            name="figure-check"
            options={{ title: "Prayer figure" }}
          />
        </Stack.Protected>
      </Stack>
      <PrayerNotifications />
    </ThemeProvider>
  );
}
