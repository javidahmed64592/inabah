import { useEffect, useRef, useState, type ReactNode } from "react";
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
import { MOVING_TIME, type Pace } from "@/practice/follow-along";
import { wordsShown, type HelpLevel } from "@/practice/help-levels";
import { useFollowAlong } from "@/practice/use-follow-along";
import { useColors } from "@/theme/use-colors";

import { PrayerLine } from "./prayer-line";
import { rakahName } from "./rakah-names";
import { StepProgress } from "./step-progress";
import { useReduceMotion } from "./use-reduce-motion";

// The figure takes at most this much of the screen's height, so that some of
// the words show under it.
const FIGURE_HEIGHT = 0.26;
const FIGURE_ASPECT = 400 / 290;

type Props = {
  prayer: Prayer;
  /** What chooses the prayer, above the figure. */
  picker?: ReactNode;
  /** The id of the step to start at. The first one if null or not a step. */
  initialStep: string | null;
  /** Called with the id of each step gone to, to keep the place. */
  onStepChange: (id: string) => void;
  /** How fast it plays. */
  pace: Pace;
  /** How much of the words to show. */
  help?: HelpLevel;
  /** The ids of the lines ticked as known. */
  known?: ReadonlySet<string>;
  /** Whether the screen is showing; if not, playing waits until it is. */
  isFocused?: boolean;
};

const noLines: ReadonlySet<string> = new Set();

/**
 * A prayer to practise, a step at a time: the figure in the step's position,
 * what to do and the words to say. The bar and the buttons stay in place at
 * the bottom, whatever the step. Play goes through it by itself, marking each
 * line in turn.
 */
export function PrayerPractice({
  prayer,
  picker,
  initialStep,
  onStepChange,
  pace,
  help = "all",
  known = noLines,
  isFocused = true,
}: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const scroll = useRef<ScrollViewInstance>(null);
  const { steps } = prayer;
  const {
    step: current,
    line: currentLine,
    repeat,
    playing,
    following,
    goTo,
    play,
    pause,
  } = useFollowAlong({
    steps,
    initialStep: Math.max(
      0,
      steps.findIndex((step) => step.id === initialStep),
    ),
    pace,
    isFocused,
    onStepChange: (index) => onStepChange(steps[index].id),
  });
  const step = steps[current];
  const reduceMotion = useReduceMotion();
  // The step whose hidden words were asked for. Leaving it hides them again,
  // and so does choosing how much to show.
  const [revealed, setRevealed] = useState<{
    step: number;
    help: HelpLevel;
  } | null>(null);
  if (
    revealed != null &&
    (revealed.step !== current || revealed.help !== help)
  ) {
    setRevealed(null);
  }
  // Where things are in the scrolling part, to bring the marked line to view.
  const view = useRef({ top: 0, height: 0 });
  const linesTop = useRef(0);
  const lineBoxes = useRef<{ top: number; height: number }[]>([]);

  // Each step starts at its top, not where the last one was scrolled to.
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [current]);

  // While it plays, bring a line that isn't all showing to the top. At the
  // start of a step, first give the figure time to move.
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(
      () => {
        const box = lineBoxes.current[currentLine];
        if (box == null) return;
        const top = linesTop.current + box.top;
        const { top: viewTop, height: viewHeight } = view.current;
        if (top < viewTop || top + box.height > viewTop + viewHeight) {
          scroll.current?.scrollTo({ y: top, animated: !reduceMotion });
        }
      },
      currentLine === 0 ? MOVING_TIME : 0,
    );
    return () => clearTimeout(timer);
  }, [playing, current, currentLine, reduceMotion]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.content}
        onLayout={({ nativeEvent }) => {
          view.current.height = nativeEvent.layout.height;
        }}
        onScroll={({ nativeEvent }) => {
          view.current.top = nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
      >
        <Text style={[styles.note, { color: colors.textMuted }]}>
          For practice outside prayer, not to use while praying.
        </Text>
        {picker}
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
            onLayout={({ nativeEvent }) => {
              linesTop.current = nativeEvent.layout.y;
            }}
            style={[
              styles.lines,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {step.lines.map(({ line, ...use }, index) => {
              const marked = following && index === currentLine;
              return (
                // A step can say the same line twice.
                <View
                  key={`${step.id}-${index}`}
                  testID={marked ? "marked-line" : undefined}
                  onLayout={({ nativeEvent }) => {
                    const { y, height: lineHeight } = nativeEvent.layout;
                    lineBoxes.current[index] = { top: y, height: lineHeight };
                  }}
                  style={[
                    index > 0 && {
                      borderTopColor: colors.border,
                      borderTopWidth: StyleSheet.hairlineWidth,
                    },
                    marked && { backgroundColor: colors.accentSurface },
                  ]}
                >
                  <PrayerLine
                    line={findLine(line)}
                    use={use}
                    shown={
                      revealed != null
                        ? "all"
                        : wordsShown(help, known.has(line))
                    }
                    onReveal={() => setRevealed({ step: current, help })}
                    saying={marked ? repeat + 1 : undefined}
                  />
                </View>
              );
            })}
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
            label={playing ? "Pause" : "Play"}
            filled
            onPress={playing ? pause : play}
          />
          <StepButton
            label="Next"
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
  disabled?: boolean;
  onPress: () => void;
};

/** Back, Play or Next. At the ends of the prayer it is greyed out, not taken away. */
function StepButton({
  label,
  filled,
  disabled = false,
  onPress,
}: StepButtonProps) {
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
        maxFontSizeMultiplier={1.6}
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
    overflow: "hidden",
  },
  controls: {
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 4,
    paddingHorizontal: 16,
  },
  buttons: {
    flexDirection: "row",
    gap: 8,
  },
  button: {
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 4,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
  },
});
