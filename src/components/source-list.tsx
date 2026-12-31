import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { sourceNotices } from "@/components/credits";
import type { Source } from "@/content/schema";
import type { ListedSource, SourcesAndReview } from "@/content/sources";
import { useColors } from "@/theme/use-colors";

const sections: { type: Source["type"]; title: string }[] = [
  { type: "quran", title: "Qur'an" },
  { type: "hadith", title: "Hadith" },
  { type: "scholarly", title: "Answers by scholars" },
];

/** How much of the content is reviewed, then every source it names. */
export function SourceList({ content }: { content: SourcesAndReview }) {
  const colors = useColors();
  const { sources, progress, reviewers } = content;
  const noneReviewed = progress.every(({ reviewed }) => reviewed === 0);
  const box = [
    styles.box,
    { backgroundColor: colors.surface, borderColor: colors.border },
  ];
  const text = [styles.text, { color: colors.text }];
  const divider = (index: number) =>
    index > 0 && {
      borderTopColor: colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
    };
  return (
    <>
      <Heading>What has been reviewed</Heading>
      <Text style={text}>
        {noneReviewed
          ? "No religious teacher or scholar has reviewed these texts yet. Until one has, each is marked as a draft."
          : `Reviewed by ${reviewers.join(", ")}. A text not reviewed yet is marked as a draft.`}
      </Text>
      <View style={box}>
        {progress.map(({ title, reviewed, total }, index) => (
          <View key={title} accessible style={[styles.row, divider(index)]}>
            <Text style={text}>{title}</Text>
            <Text style={[styles.text, { color: colors.textMuted }]}>
              {reviewed} of {total} reviewed
            </Text>
          </View>
        ))}
      </View>
      <Text style={text}>
        The transliteration, the instructions and the English meaning of
        everything except the Qur&apos;an were written for this app.
      </Text>
      {sections.map(({ type, title }) => {
        const listed = sources.filter(({ source }) => source.type === type);
        return (
          listed.length > 0 && (
            <View key={type} style={styles.section}>
              <Heading>{title}</Heading>
              <View style={box}>
                {listed.map((item, index) => (
                  <View key={item.source.url} style={divider(index)}>
                    <SourceItem item={item} />
                  </View>
                ))}
              </View>
            </View>
          )
        );
      })}
    </>
  );
}

function Heading({ children }: { children: string }) {
  const colors = useColors();
  return (
    <Text
      accessibilityRole="header"
      style={[styles.heading, { color: colors.text }]}
    >
      {children}
    </Text>
  );
}

/** A link to the source, then what it is, its grading and where it's used. */
function SourceItem({ item }: { item: ListedSource }) {
  const colors = useColors();
  const { source, grading, usedIn } = item;
  const isHadith = source.type === "hadith";
  const details = [
    isHadith && source.name,
    // A Qur'an source's reference is only the first verse used from it.
    source.type === "scholarly" &&
      !source.name.includes(source.reference) &&
      source.reference,
    grading != null && `Graded ${grading.grade} by ${grading.by}`,
    usedIn.length > 0 && `Used in: ${usedIn.join(", ")}`,
    sourceNotices[source.url],
  ].filter((detail) => typeof detail === "string");
  return (
    <View style={styles.source}>
      <Link
        href={source.url as `https://${string}`}
        style={[styles.link, { color: colors.primary }]}
      >
        <Text>{isHadith ? source.reference : source.name}</Text>
      </Link>
      {details.map((detail) => (
        <Text key={detail} style={[styles.detail, { color: colors.textMuted }]}>
          {detail}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    fontSize: 20,
    fontWeight: "600",
    lineHeight: 28,
    marginTop: 8,
  },
  text: {
    fontSize: 16,
    lineHeight: 24,
  },
  section: {
    gap: 12,
  },
  box: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  // The count goes under the title when a large font leaves no room for it.
  row: {
    columnGap: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  source: {
    gap: 4,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  link: {
    fontSize: 16,
    fontWeight: "600",
    lineHeight: 24,
    paddingBottom: 4,
    paddingTop: 12,
  },
  detail: {
    fontSize: 14,
    lineHeight: 20,
  },
});
