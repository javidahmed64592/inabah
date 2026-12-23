import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";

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
  const scheme = useScheme();
  const [fontsLoaded, fontError] = useFonts(appFonts);
  const fontsSettled = fontsLoaded || fontError != null;
  const [storageSettled, setStorageSettled] = useState(false);
  const onStorageSettled = useCallback(() => setStorageSettled(true), []);

  // Keep the splash screen up until the Arabic font is ready, so Arabic text
  // never shows in a fallback font first, and the saved data is open. If the
  // font fails to load, carry on without it.
  useEffect(() => {
    if (fontsSettled && storageSettled) {
      SplashScreen.hideAsync();
    }
  }, [fontsSettled, storageSettled]);

  if (!fontsSettled) {
    return null;
  }

  return (
    <ThemeProvider value={navigationThemes[scheme]}>
      <StorageProvider onSettled={onStorageSettled}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="arabic-check"
            options={{ title: "Arabic text" }}
          />
          <Stack.Screen
            name="storage-check"
            options={{ title: "Saved data" }}
          />
        </Stack>
      </StorageProvider>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
