import { Link, type Href } from "expo-router";
import { Pressable, StyleSheet, Text } from "react-native";

import { Screen } from "@/components/screen";
import { useColors } from "@/theme/use-colors";

export default function LearnToPrayScreen() {
  return (
    <Screen title="Learn to Pray">
      <GuideLink
        href="/practice"
        title="Practise the prayer"
        description="The five daily prayers, step by step: the positions and the words."
      />
      <GuideLink
        href="/words"
        title="Words of the prayer"
        description="Every line in one list, to tick once you know it."
      />
      <GuideLink
        href="/still-learning"
        title="Still learning Al-Fatihah?"
        description="What you can say in prayer until you know it."
      />
      <GuideLink
        href="/wudu"
        title="Wudu"
        description="The washing before prayer."
      />
      <GuideLink
        href="/sources"
        title="Sources and review"
        description="Where the texts come from, and what has been reviewed."
      />
    </Screen>
  );
}

type GuideLinkProps = { href: Href; title: string; description: string };

function GuideLink({ href, title, description }: GuideLinkProps) {
  const colors = useColors();
  return (
    <Link href={href} asChild>
      <Pressable
        style={StyleSheet.flatten([
          styles.link,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ])}
      >
        <Text style={[styles.title, { color: colors.primary }]}>{title}</Text>
        <Text style={[styles.description, { color: colors.textMuted }]}>
          {description}
        </Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  link: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
    padding: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    lineHeight: 28,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
  },
});
