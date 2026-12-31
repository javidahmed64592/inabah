import { useCallback, useEffect, useState } from "react";
import { Alert } from "react-native";

import { getKnownLines, setLineKnown } from "@/storage/known-lines";
import { useDb } from "@/storage/storage-provider";

/** The ids of the lines ticked as known, null until they are read, and a function to tick or untick one. */
export function useKnownLines() {
  const db = useDb();
  const [known, setKnown] = useState<ReadonlySet<string> | null>(null);

  useEffect(() => {
    let cancelled = false;
    getKnownLines(db).then(
      (saved) => {
        if (!cancelled) setKnown(saved);
      },
      () => {
        if (cancelled) return;
        // The words can still be read without the ticks.
        setKnown(new Set());
        Alert.alert(
          "Ticks not shown",
          "Inabah couldn't read which lines you ticked. Nothing has been deleted.",
        );
      },
    );
    return () => {
      cancelled = true;
    };
  }, [db]);

  const changeKnown = useCallback(
    async (id: string, isKnown: boolean) => {
      try {
        await setLineKnown(db, id, isKnown);
      } catch {
        Alert.alert(
          "Tick not saved",
          "Inabah couldn't save that. Please try again.",
        );
        return;
      }
      setKnown((current) => {
        const changed = new Set(current);
        if (isKnown) changed.add(id);
        else changed.delete(id);
        return changed;
      });
    },
    [db],
  );

  return { known, changeKnown };
}
