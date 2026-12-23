import { StyleSheet, Text, View } from "react-native";

import type { ReviewStatus } from "@/content/schema";
import { useColors } from "@/theme/use-colors";

export const DRAFT_LABEL = "Draft, not yet reviewed";

/**
 * Shows "Draft, not yet reviewed" next to content that hasn't been reviewed,
 * and nothing once it has. Development and test builds may contain drafts;
 * a public release can't (scripts/check-release-content.js).
 */
export function DraftLabel({ status }: { status: ReviewStatus }) {
  const colors = useColors();
  if (status !== "draft") return null;
  return (
    <View style={[styles.label, { borderColor: colors.accent }]}>
      <Text style={[styles.text, { color: colors.accent }]}>{DRAFT_LABEL}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    alignSelf: "flex-start",
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  text: {
    fontSize: 14,
    fontWeight: "600",
  },
});
