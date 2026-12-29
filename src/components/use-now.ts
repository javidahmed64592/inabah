import { useEffect, useState } from "react";
import { AppState } from "react-native";

const MINUTE_IN_MS = 60_000;

/**
 * The time now, kept up to date: it changes as each minute starts, and when
 * the app is opened again, since timers stop while it is in the background.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      setNow(new Date());
      timer = setTimeout(update, MINUTE_IN_MS - (Date.now() % MINUTE_IN_MS));
    };
    timer = setTimeout(update, MINUTE_IN_MS - (Date.now() % MINUTE_IN_MS));
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") update();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, []);

  return now;
}
