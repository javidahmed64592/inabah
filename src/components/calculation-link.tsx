import { Link } from "expo-router";
import { StyleSheet, Text } from "react-native";

import { useColors } from "@/theme/use-colors";

/** A link to the screen for choosing how prayer times and Hijri dates are worked out. */
export function CalculationLink() {
  const colors = useColors();
  return (
    <Link href="/calculation" style={[styles.link, { color: colors.primary }]}>
      <Text>Change times and Hijri dates</Text>
    </Link>
  );
}

const styles = StyleSheet.create({
  link: {
    fontSize: 16,
    paddingVertical: 12,
  },
});
