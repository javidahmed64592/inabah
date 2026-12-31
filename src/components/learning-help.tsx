import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { DraftLabel } from "@/components/draft-label";
import { PrayerLine } from "@/components/prayer-line";
import { findLine } from "@/content/prayers";
import type { Guide, Source } from "@/content/schema";
import { useColors } from "@/theme/use-colors";

/** The guide's own source, then any others its texts name, each once. */
function sourcesOf(guide: Guide): Source[] {
  const sources = [
    guide.source,
    ...guide.steps.flatMap(({ instruction }) => instruction.source ?? []),
  ];
  return sources.filter(
    (source, index) =>
      sources.findIndex((other) => other.url === source.url) === index,
  );
}

/**
 * What someone who doesn't know Al-Fatihah yet can say, with the words, then
 * where it comes from. The parts aren't numbered: they aren't done in order.
 */
export function LearningHelp({ guide }: { guide: Guide }) {
  const colors = useColors();
  // The words come from the guide's hadith, so they carry its grading.
  const grading = guide.steps
    .flatMap((step) => step.lines.map(({ line }) => findLine(line)))
    .find((line) => line.source.url === guide.source.url)?.grading;
  return (
    <>
      {guide.steps.map((step) => (
        <View
          key={step.id}
          style={[
            styles.part,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.advice}>
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: colors.text }]}
            >
              {step.title}
            </Text>
            <Text style={[styles.instruction, { color: colors.text }]}>
              {step.instruction.text}
            </Text>
            <DraftLabel status={step.instruction.status} />
          </View>
          {step.lines.map(({ line, ...use }) => (
            <View
              key={line}
              style={[styles.line, { borderTopColor: colors.border }]}
            >
              <PrayerLine line={findLine(line)} use={use} />
            </View>
          ))}
        </View>
      ))}
      <View>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: colors.text }]}
        >
          Sources
        </Text>
        {sourcesOf(guide).map((source) => (
          <Link
            key={source.url}
            href={source.url as `https://${string}`}
            style={[styles.link, { color: colors.primary }]}
          >
            <Text>
              {source.type === "hadith" ? source.reference : source.name}
              {source === guide.source &&
                grading != null &&
                ` (${grading.grade}, ${grading.by})`}
            </Text>
          </Link>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  part: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  advice: {
    gap: 8,
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    lineHeight: 26,
  },
  instruction: {
    fontSize: 16,
    lineHeight: 24,
  },
  line: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  link: {
    fontSize: 16,
    lineHeight: 24,
    paddingVertical: 12,
  },
});
