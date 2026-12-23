import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/theme/use-colors";

import type { Db } from "./db";
import { openAppDatabase } from "./open";

type State =
  | { status: "opening" }
  | { status: "ready"; db: Db }
  | { status: "failed"; error: unknown };

const StorageContext = createContext<Db | null>(null);

type Props = {
  children: ReactNode;
  /**
   * Called if the database can't be opened, when the app shows the error
   * instead of its screens.
   */
  onFailed?: () => void;
  /** Opens the database; tests pass their own. */
  open?: () => Promise<Db>;
};

/**
 * Opens the database before showing the app. If it can't be opened, for
 * example because a migration failed, the app says so instead: the saved
 * data is left as it was, never deleted or replaced.
 */
export function StorageProvider({
  children,
  onFailed,
  open = openAppDatabase,
}: Props) {
  const [state, setState] = useState<State>({ status: "opening" });

  useEffect(() => {
    let cancelled = false;
    open().then(
      (db) => {
        if (!cancelled) setState({ status: "ready", db });
      },
      (error: unknown) => {
        if (!cancelled) setState({ status: "failed", error });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (state.status === "failed") onFailed?.();
  }, [state.status, onFailed]);

  if (state.status === "opening") return null;
  if (state.status === "failed") return <StorageError error={state.error} />;
  return (
    <StorageContext.Provider value={state.db}>
      {children}
    </StorageContext.Provider>
  );
}

/** The app's database, for the functions in `src/storage/`. */
export function useDb(): Db {
  const db = useContext(StorageContext);
  if (db == null) {
    throw new Error("useDb must be used inside <StorageProvider>.");
  }
  return db;
}

function StorageError({ error }: { error: unknown }) {
  const colors = useColors();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: colors.text }]}
      >
        Inabah couldn&apos;t open your saved data
      </Text>
      <Text style={[styles.body, { color: colors.textMuted }]}>
        Nothing has been deleted. Closing and opening the app again may help. If
        it keeps happening, updating the app should fix it.
      </Text>
      {__DEV__ && (
        <Text style={[styles.body, { color: colors.mat }]}>
          {error instanceof Error ? error.message : String(error)}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 12,
    justifyContent: "center",
    padding: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: "600",
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
});
