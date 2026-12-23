import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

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

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Keep the splash screen up until the Arabic font is ready, so Arabic text
  // never shows in a fallback font first. If the font fails to load, carry on.
  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ThemeProvider value={navigationThemes[scheme]}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="arabic-check" options={{ title: "Arabic text" }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
