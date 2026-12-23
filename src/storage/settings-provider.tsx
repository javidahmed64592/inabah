import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Appearance } from "react-native";

import {
  defaultSettings,
  getSettings,
  setSetting,
  type SettingKey,
  type Settings,
} from "./settings";
import { useDb } from "./storage-provider";

type SettingsContextValue = {
  settings: Settings;
  /** Saves a setting; every screen sees the new value straight away. */
  changeSetting: <K extends SettingKey>(
    key: K,
    value: Settings[K],
  ) => Promise<void>;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

/**
 * Makes the app light or dark, or follow the system. The native parts of the
 * app (such as the tab bar) follow too, and `useColorScheme()` returns it.
 */
function applyTheme(theme: Settings["theme"]) {
  Appearance.setColorScheme(theme === "system" ? "auto" : theme);
}

type Props = {
  children: ReactNode;
  /** Called once the settings are loaded and applied. */
  onLoaded?: () => void;
};

/**
 * Loads the saved settings before showing the app, so it never shows in the
 * wrong theme first, and shares them with every screen. Goes inside
 * `StorageProvider`.
 */
export function SettingsProvider({ children, onLoaded }: Props) {
  const db = useDb();
  const [settings, setSettings] = useState<Settings | null>(null);
  const loaded = settings != null;

  useEffect(() => {
    let cancelled = false;
    // If the settings can't be read, carry on with the defaults rather than
    // stop the whole app.
    getSettings(db)
      .catch(() => defaultSettings)
      .then((saved) => {
        if (cancelled) return;
        applyTheme(saved.theme);
        setSettings(saved);
      });
    return () => {
      cancelled = true;
    };
  }, [db]);

  useEffect(() => {
    if (loaded) onLoaded?.();
  }, [loaded, onLoaded]);

  const changeSetting = useCallback(
    async <K extends SettingKey>(key: K, value: Settings[K]) => {
      await setSetting(db, key, value);
      if (key === "theme") applyTheme(value as Settings["theme"]);
      setSettings((current) => ({
        ...(current ?? defaultSettings),
        [key]: value,
      }));
    },
    [db],
  );

  const value = useMemo(
    () => (settings == null ? null : { settings, changeSetting }),
    [settings, changeSetting],
  );

  if (value == null) return null;
  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

/** The saved settings, and a function to change one. */
export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext);
  if (value == null) {
    throw new Error("useSettings must be used inside <SettingsProvider>.");
  }
  return value;
}
