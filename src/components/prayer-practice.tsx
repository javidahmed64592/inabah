import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DraftLabel } from "@/components/draft-label";
import { PrayerFigure } from "@/components/prayer-figure";
import { findLine } from "@/content/prayers";
import type { Prayer } from "@/content/schema";
import { useColors } from "@/theme/use-colors";

import { PrayerLine } from "./prayer-line";
import { rakahName } from "./rakah-names";
import { StepProgress } from "./step-progress";

// The figure takes at most this much of the screen's height, so that some of
// the words show under it.
const FIGURE_HEIGHT = 0.26;
const FIGURE_ASPECT = 400 / 290;

type Props = {
  prayer: Prayer;
  /** The id of the step to start at. The first one if null or not a step. */
  initialStep: string | null;
  /** Called with the id of each step gone to, to keep the place. */
  onStepChange: (id: string) => void;
};

/**
 * A prayer to practise, a step at a time: the figure in the step's position,
 * what to do and the words to say. The bar and the buttons stay in place at
 * the bottom, whatever the step.
 */
export function PrayerPractice({ prayer, initialStep, onStepChange }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const scroll = useRef<ScrollViewInstance>(null);
  const { steps } = prayer;
  const [current, setCurrent] = useState(() =>
    Math.max(
      0,
      steps.findIndex((step) => step.id === initialStep),
    ),
  );
  const step = steps[current];

  // Each step starts at its top, not where the last one was scrolled to.
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [current]);

  function goTo(index: number) {
    if (index === current || steps[index] == null) return;
    setCurrent(index);
    onStepChange(steps[index].id);
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView ref={scroll} contentContainerStyle={styles.content}>
        <Text style={[styles.note, { color: colors.textMuted }]}>
          For practice outside prayer, not to use while praying.
        </Text>
        <View
          style={[
            styles.figure,
            { maxWidth: height * FIGURE_HEIGHT * FIGURE_ASPECT },
          ]}
        >
          <PrayerFigure position={step.position} />
        </View>
        <View style={styles.step}>
          <Text style={[styles.place, { color: colors.textMuted }]}>
            {rakahName(step.rakah)}, step {current + 1} of {steps.length}
          </Text>
          <Text
            accessibilityRole="header"
            accessibilityLiveRegion="polite"
            style={[styles.title, { color: colors.text }]}
          >
            {step.title}
          </Text>
          <Text style={[styles.instruction, { color: colors.text }]}>
            {step.instruction.text}
          </Text>
          <DraftLabel status={step.instruction.status} />
        </View>
        {step.lines.length > 0 && (
          <View
            style={[
              styles.lines,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {step.lines.map(({ line, ...use }, index) => (
              // A step can say the same line twice.
              <View
                key={`${step.id}-${index}`}
                style={
                  index > 0 && {
                    borderTopColor: colors.border,
                    borderTopWidth: StyleSheet.hairlineWidth,
                  }
                }
              >
                <PrayerLine line={findLine(line)} use={use} />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
      <View
        style={[
          styles.controls,
          {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            paddingBottom: insets.bottom + 12,
          },
        ]}
      >
        <StepProgress steps={steps} current={current} onSelect={goTo} />
        <View style={styles.buttons}>
          <StepButton
            label="Back"
            disabled={current === 0}
            onPress={() => goTo(current - 1)}
          />
          <StepButton
            label="Next"
            filled
            disabled={current === steps.length - 1}
            onPress={() => goTo(current + 1)}
          />
        </View>
      </View>
    </View>
  );
}

type StepButtonProps = {
  label: string;
  filled?: boolean;
  disabled: boolean;
  onPress: () => void;
};

/** Back or Next. At the ends of the prayer it is greyed out, not taken away. */
function StepButton({ label, filled, disabled, onPress }: StepButtonProps) {
  const colors = useColors();
  const isFilled = filled && !disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        {
          backgroundColor: isFilled ? colors.primary : colors.surface,
          borderColor: disabled ? colors.border : colors.primary,
        },
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          {
            color: disabled
              ? colors.textMuted
              : isFilled
                ? colors.background
                : colors.primary,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: 12,
    padding: 16,
  },
  note: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  figure: {
    alignSelf: "center",
    width: "100%",
  },
  step: {
    gap: 4,
  },
  place: {
    fontSize: 14,
    lineHeight: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "600",
    lineHeight: 32,
  },
  instruction: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 4,
  },
  lines: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  controls: {
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 4,
    paddingHorizontal: 16,
  },
  buttons: {
    flexDirection: "row",
    gap: 12,
  },
  button: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 12,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
