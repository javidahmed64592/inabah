import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";

import type { CalendarDate } from "@/prayer-times/calculate";
import {
  dateKey,
  getFasts,
  setFast,
  type FastKind,
  type Fasts,
} from "@/storage/fasts";
import { useDb } from "@/storage/storage-provider";

/** The recorded fasts, null until they are read, and a function to record or clear one. */
export function useFasts() {
  const db = useDb();
  const [fasts, setFasts] = useState<Fasts | null>(null);

  useEffect(() => {
    let cancelled = false;
    getFasts(db).then(
      (saved) => {
        if (!cancelled) setFasts(saved);
      },
      () => {
        if (!cancelled) {
          Alert.alert(
            "Fasts not shown",
            "Inabah couldn't read your saved fasts. Nothing has been deleted.",
          );
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [db]);

  const recordFast = useCallback(
    async (date: CalendarDate, kind: FastKind | null) => {
      try {
        await setFast(db, date, kind);
      } catch {
        Alert.alert(
          "Fast not saved",
          "Inabah couldn't save that. Please try again.",
        );
        return;
      }
      setFasts((current) => {
        const changed = new Map(current);
        if (kind == null) changed.delete(dateKey(date));
        else changed.set(dateKey(date), kind);
        return changed;
      });
    },
    [db],
  );

  return { fasts, recordFast };
}
