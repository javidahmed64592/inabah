import { Link } from "expo-router";
import { StyleSheet, Text } from "react-native";

import { Body, Screen } from "@/components/screen";
import { useColors } from "@/theme/use-colors";

export default function LearnToPrayScreen() {
  const colors = useColors();
  return (
    <Screen title="Learn to Pray">
      <Link href="/wudu" style={[styles.link, { color: colors.primary }]}>
        <Text>Wudu: the washing before prayer</Text>
      </Link>
      <Body>
        The positions and words of the prayer, step by step, will be here.
      </Body>
    </Screen>
  );
}

const styles = StyleSheet.create({
  link: {
    fontSize: 16,
    paddingVertical: 12,
  },
});
