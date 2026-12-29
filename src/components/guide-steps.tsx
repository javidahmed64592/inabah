import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { DraftLabel } from "@/components/draft-label";
import type { Guide } from "@/content/schema";
import { useColors } from "@/theme/use-colors";

/** How many times a step is done, in words. */
export function describeTimes(times: number | undefined): string {
  if (times == null) return "No number given";
  if (times === 1) return "Once";
  return `${times} times`;
}

/** A guide's steps in order, each with its count, then the guide's source. */
export function GuideSteps({ guide }: { guide: Guide }) {
  const colors = useColors();
  return (
    <>
      <View
        style={[
          styles.steps,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        {guide.steps.map((step, index) => (
          <View
            key={step.id}
            accessible
            style={[
              styles.step,
              index > 0 && {
                borderTopColor: colors.border,
                borderTopWidth: StyleSheet.hairlineWidth,
              },
            ]}
          >
            {/* The count goes under the title when a large font leaves no
                room for it alongside. */}
            <View style={styles.heading}>
              <Text style={[styles.title, { color: colors.text }]}>
                {index + 1}. {step.title}
              </Text>
              <Text
                style={
                  step.times == null
                    ? [styles.noTimes, { color: colors.textMuted }]
                    : [styles.times, { color: colors.primary }]
                }
              >
                {describeTimes(step.times)}
              </Text>
            </View>
            <Text style={[styles.instruction, { color: colors.text }]}>
              {step.instruction.text}
            </Text>
            <DraftLabel status={step.instruction.status} />
          </View>
        ))}
      </View>
      <View>
        <Text style={[styles.source, { color: colors.textMuted }]}>
          Source: {guide.source.name}
        </Text>
        <Link
          href={guide.source.url as `https://${string}`}
          style={[styles.link, { color: colors.primary }]}
        >
          <Text>Read {guide.source.reference}</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  steps: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  step: {
    gap: 8,
    padding: 16,
  },
  heading: {
    alignItems: "baseline",
    columnGap: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  title: {
    flexShrink: 1,
    fontSize: 18,
    fontWeight: "600",
    lineHeight: 26,
  },
  times: {
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 24,
  },
  noTimes: {
    fontSize: 14,
    lineHeight: 24,
  },
  instruction: {
    fontSize: 16,
    lineHeight: 24,
  },
  source: {
    fontSize: 14,
    lineHeight: 20,
  },
  link: {
    fontSize: 16,
    paddingVertical: 12,
  },
});
