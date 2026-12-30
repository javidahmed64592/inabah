import { Link } from "expo-router";
import { StyleSheet, Text } from "react-native";

import { countFasts, type Fasts } from "@/storage/fasts";
import { useSettings } from "@/storage/settings-provider";
import { useColors } from "@/theme/use-colors";

type Props = {
  /** Null until they are read. */
  fasts: Fasts | null;
};

/** How many fasts are left to make up, as a link to where they are counted. */
export function FastingLink({ fasts }: Props) {
  const colors = useColors();
  const { earlierFasts } = useSettings().settings;
  return (
    <Link href="/fasting" style={[styles.link, { color: colors.primary }]}>
      <Text>
        Fasts to make up
        {fasts != null && `: ${countFasts(fasts, earlierFasts).left}`}
      </Text>
    </Link>
  );
}

const styles = StyleSheet.create({
  link: {
    fontSize: 16,
    paddingVertical: 12,
  },
});
