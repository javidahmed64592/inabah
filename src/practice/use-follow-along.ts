import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useEffect, useEffectEvent, useState } from "react";
import { AppState } from "react-native";

import { findLine } from "@/content/prayers";
import type { PrayerStep } from "@/content/schema";

import {
  nextPlace,
  timedSpeaker,
  type Pace,
  type Place,
  type Speaker,
} from "./follow-along";

const KEEP_AWAKE_TAG = "follow-along";

type State = Place & {
  playing: boolean;
  /** Whether a line is marked: while playing, or paused part way. */
  following: boolean;
};

const beginning: State = {
  step: 0,
  line: 0,
  repeat: 0,
  playing: false,
  following: false,
};

type Options = {
  steps: PrayerStep[];
  /** The step to start at, from 0. Other steps given later start at the first. */
  initialStep: number;
  pace: Pace;
  /** Whether the screen is showing; if not, playing waits until it is. */
  isFocused?: boolean;
  /** Called with each step gone to, whether by playing or by hand. */
  onStepChange: (step: number) => void;
  /** What says the words; a clock unless given. */
  speaker?: Speaker;
};

/**
 * Where someone is in a prayer, and moving through it by itself. Leaving the
 * app pauses it, and the screen stays awake while it plays.
 */
export function useFollowAlong({
  steps,
  initialStep,
  pace,
  isFocused = true,
  onStepChange,
  speaker = timedSpeaker,
}: Options) {
  const [shownSteps, setShownSteps] = useState(steps);
  const [lastState, setState] = useState<State>({
    ...beginning,
    step: initialStep,
  });
  // Another prayer starts from its beginning. The last prayer's place isn't
  // used even once, since this one may be shorter.
  const state = steps === shownSteps ? lastState : beginning;
  if (steps !== shownSteps) {
    setShownSteps(steps);
    setState(beginning);
  }
  const { step, line, repeat, playing } = state;
  const running = playing && isFocused;

  function moveOn() {
    const next = nextPlace(steps, state);
    if (next == null) {
      setState({ ...state, playing: false, following: false });
      return;
    }
    setState({ ...state, ...next });
    if (next.step !== step) onStepChange(next.step);
  }
  const onSaid = useEffectEvent(moveOn);

  useEffect(() => {
    if (!running) return;
    const id = steps[step].lines[line]?.line;
    return speaker(
      {
        line: id == null ? null : findLine(id),
        startsStep: line === 0 && repeat === 0,
        pace,
      },
      () => onSaid(),
    );
  }, [steps, step, line, repeat, running, pace, speaker]);

  useEffect(() => {
    if (!running) return;
    // If the screen can't be kept awake, it still plays.
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    const subscription = AppState.addEventListener("change", (appState) => {
      if (appState !== "active") {
        setState((current) => ({ ...current, playing: false }));
      }
    });
    return () => {
      subscription.remove();
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [running]);

  /** Goes to a step. If it was playing, it plays on from there. */
  function goTo(index: number) {
    if (index === step || steps[index] == null) return;
    setState({
      step: index,
      line: 0,
      repeat: 0,
      playing,
      following: playing,
    });
    onStepChange(index);
  }

  function play() {
    // On the last step, with nothing paused part way: start again.
    if (step === steps.length - 1 && step > 0 && !state.following) {
      setState({ step: 0, line: 0, repeat: 0, playing: true, following: true });
      onStepChange(0);
    } else {
      setState({ ...state, playing: true, following: true });
    }
  }

  function pause() {
    setState({ ...state, playing: false });
  }

  return { ...state, goTo, play, pause };
}
