import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

/**
 * Whether the phone is set to reduce motion. Reanimated's own hook only knows
 * what the setting was when the app started; this follows it as it changes.
 */
export function useReduceMotion(): boolean {
  const [reduced, setReduced] = useState(useReducedMotion());

  useEffect(() => {
    let current = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (current) setReduced(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduced,
    );
    return () => {
      current = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
