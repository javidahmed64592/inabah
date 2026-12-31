import { act, render, screen, fireEvent } from "@testing-library/react-native";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { AppState, type AppStateStatus } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { PrayerPractice } from "@/components/prayer-practice";
import { findLine, findPrayer } from "@/content/prayers";
import type { Line, PrayerStep } from "@/content/schema";
import {
  MIN_TIME,
  nextPlace,
  sayingTime,
  timedSpeaker,
  type Pace,
  type Place,
} from "@/practice/follow-along";

jest.mock("expo-keep-awake", () => ({
  activateKeepAwakeAsync: jest.fn(async () => {}),
  deactivateKeepAwake: jest.fn(async () => {}),
}));

const prayer = findPrayer("hanafi", "two-rakah")!;
const { steps } = prayer;

const lineOf = (length: number) =>
  ({ transliteration: { text: "a".repeat(length) } }) as Line;

/** Every place in the prayer, in order. */
const places: Place[] = [];
for (
  let place: Place | null = { step: 0, line: 0, repeat: 0 };
  place != null;
  place = nextPlace(steps, place)
) {
  places.push(place);
}

const timeAt = ({ step, line, repeat }: Place, pace: Pace) =>
  sayingTime({
    line: findLine(steps[step].lines[line].line),
    startsStep: line === 0 && repeat === 0,
    pace,
  });

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

describe("the timing", () => {
  test("goes through every line of every step, as often as it is said", () => {
    expect(places).toEqual(
      steps.flatMap(({ lines }, step) =>
        lines.flatMap(({ repeat = 1 }, line) =>
          Array.from({ length: repeat }, (_, n) => ({ step, line, repeat: n })),
        ),
      ),
    );
  });

  test("passes through a step with no words", () => {
    const quiet = [{ lines: [] }, { lines: [{}] }] as unknown as PrayerStep[];

    expect(nextPlace(quiet, { step: 0, line: 0, repeat: 0 })).toEqual({
      step: 1,
      line: 0,
      repeat: 0,
    });
    expect(sayingTime({ line: null, startsStep: false, pace: "slow" })).toBe(
      MIN_TIME,
    );
  });

  test.each([
    ["slow", 40, false, 5400],
    ["steady", 40, false, 3400],
    ["slow", 40, true, 6300],
    ["slow", 5, false, 2200],
    ["steady", 5, true, 3100],
  ] as const)(
    "at a %s pace, %i characters (first of a step: %s) take %i ms",
    (pace, length, startsStep, time) => {
      const saying = { line: lineOf(length), startsStep, pace };
      expect(sayingTime(saying)).toBe(time);

      const onDone = jest.fn();
      timedSpeaker(saying, onDone);
      jest.advanceTimersByTime(time - 1);
      expect(onDone).not.toHaveBeenCalled();
      jest.advanceTimersByTime(1);
      expect(onDone).toHaveBeenCalledTimes(1);
    },
  );

  test("says nothing more once stopped", () => {
    const onDone = jest.fn();
    timedSpeaker({ line: null, startsStep: true, pace: "slow" }, onDone)();
    jest.advanceTimersByTime(60_000);
    expect(onDone).not.toHaveBeenCalled();
  });
});

describe("playing", () => {
  const onStepChange = jest.fn();
  const practice = (
    pace: Pace,
    initialStep: string | null,
    isFocused = true,
  ) => (
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 392, height: 820 },
        insets: { top: 0, bottom: 0, left: 0, right: 0 },
      }}
    >
      <PrayerPractice
        prayer={prayer}
        initialStep={initialStep}
        onStepChange={onStepChange}
        pace={pace}
        isFocused={isFocused}
      />
    </SafeAreaProvider>
  );
  const open = (pace: Pace = "slow", initialStep: string | null = null) =>
    render(practice(pace, initialStep));
  const tap = (name: string | RegExp) =>
    fireEvent.press(screen.getByRole("button", { name }));
  const wait = (ms: number) =>
    act(async () => {
      jest.advanceTimersByTime(ms);
    });

  /** Checks the step showing, and the line marked in it, if any. */
  function expectAt(step: number, line: number | null) {
    expect(
      screen.getByText(new RegExp(`, step ${step + 1} of ${steps.length}$`)),
    ).toBeOnTheScreen();
    if (line == null) {
      expect(screen.queryByTestId("marked-line")).toBeNull();
    } else {
      expect(screen.getByTestId("marked-line")).toHaveTextContent(
        findLine(steps[step].lines[line].line).transliteration.text,
        { exact: false },
      );
    }
  }

  /** The place `n` sayings after the first of a step. */
  const from = (step: number, n = 0) =>
    places[places.findIndex((place) => place.step === step) + n];

  test("plays the whole prayer without a touch, then stops", async () => {
    await open("steady");
    expectAt(0, null);

    await tap("Play");
    for (const place of places) {
      expectAt(place.step, place.line);
      const time = timeAt(place, "steady");
      await wait(time - 1);
      expectAt(place.step, place.line);
      await wait(1);
    }

    expectAt(steps.length - 1, null);
    expect(screen.getByRole("button", { name: "Play" })).toBeOnTheScreen();
    expect(onStepChange.mock.calls.map(([id]) => id)).toEqual(
      steps.slice(1).map((step) => step.id),
    );
    expect(deactivateKeepAwake).toHaveBeenCalledTimes(1);

    // Playing again starts from the beginning.
    await tap("Play");
    expectAt(0, 0);
  });

  test("counts the repeats, keeping the room of the words it replaces", async () => {
    await open("slow", "rakah-1-bow");
    await tap("Play");
    expect(screen.getByText("Say 3 times")).toBeOnTheScreen();
    await wait(timeAt(from(4), "slow"));

    for (const count of ["1 of 3", "2 of 3", "3 of 3"]) {
      expect(screen.getByText(count)).toBeOnTheScreen();
      expect(screen.getByText("Say 3 times")).toHaveStyle({ opacity: 0 });
      await wait(timeAt(from(4, 1), "slow"));
    }
    expectAt(5, 0);
  });

  test("Pause stays on the line, and Play says it again", async () => {
    await open();
    await tap("Play");
    await wait(timeAt(from(0), "slow"));
    await tap("Pause");
    await wait(600_000);
    expectAt(1, 0);

    await tap("Play");
    await wait(timeAt(from(1), "slow") - 1);
    expectAt(1, 0);
    await wait(1);
    expectAt(1, 1);
  });

  test("the screen stays awake only while it plays", async () => {
    await open();
    expect(activateKeepAwakeAsync).not.toHaveBeenCalled();
    await tap("Play");
    await wait(timeAt(from(0), "slow"));
    expect(activateKeepAwakeAsync).toHaveBeenCalledTimes(1);
    expect(deactivateKeepAwake).not.toHaveBeenCalled();
    await tap("Pause");
    expect(deactivateKeepAwake).toHaveBeenCalledTimes(1);
  });

  test("leaving the app pauses it", async () => {
    const addListener = jest.mocked(AppState.addEventListener);
    await open();
    await tap("Play");
    const change = addListener.mock.calls.at(-1)![1] as (
      state: AppStateStatus,
    ) => void;

    await act(async () => change("background"));
    await act(async () => change("active"));
    await wait(600_000);

    expectAt(0, 0);
    expect(screen.getByRole("button", { name: "Play" })).toBeOnTheScreen();
    expect(deactivateKeepAwake).toHaveBeenCalledTimes(1);
  });

  test("leaving the screen stops it", async () => {
    const { unmount } = await open();
    await tap("Play");
    await unmount();
    await wait(600_000);
    expect(onStepChange).not.toHaveBeenCalled();
    expect(deactivateKeepAwake).toHaveBeenCalledTimes(1);
  });

  test("a new pace takes effect on the line being said", async () => {
    const id = "rakah-1-opening";
    const { rerender } = await open("slow", id);
    await tap("Play");
    await wait(1000);
    await rerender(practice("steady", id));
    expectAt(1, 0);
    const steady = timeAt(from(1), "steady");
    expect(steady).toBeLessThan(timeAt(from(1), "slow") - 1000);
    await wait(steady - 1);
    expectAt(1, 0);
    await wait(1);
    expectAt(1, 1);
  });

  test("waits while another screen is over it, such as Options", async () => {
    const { rerender } = await open();
    await tap("Play");
    await rerender(practice("slow", null, false));
    await wait(600_000);
    expectAt(0, 0);
    expect(deactivateKeepAwake).toHaveBeenCalledTimes(1);

    await rerender(practice("slow", null));
    await wait(timeAt(from(0), "slow"));
    expectAt(1, 0);
  });

  test("goes on from a step chosen by hand while playing", async () => {
    await open();
    await tap("Play");
    await tap("Next");
    expectAt(1, 0);
    await tap(/^Step 5,/);
    expectAt(4, 0);
    await wait(timeAt(from(4), "slow"));
    expectAt(4, 1);

    // Paused, a step chosen by hand has no line marked.
    await tap("Pause");
    await tap("Back");
    expectAt(3, null);
  });
});
