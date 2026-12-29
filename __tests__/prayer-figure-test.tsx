import { act, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";

import {
  MOVE_DURATION,
  PrayerFigure,
  positionLabels,
} from "@/components/prayer-figure";
import {
  figurePaths,
  joints,
  poses,
  type FigurePaths,
} from "@/components/prayer-figure-poses";
import { contentFiles } from "@/content";
import { positions, prayersFileSchema, type Position } from "@/content/schema";

// The real Path turns its props into native ones, which hides the animated
// props that Reanimated leaves for tests; a View keeps them.
jest.mock("react-native-svg", () => ({
  __esModule: true,
  ...jest.requireActual("react-native-svg"),
  Path: jest.requireActual("react-native").View,
}));

const parts = Object.keys(figurePaths(poses.standing)) as (keyof FigurePaths)[];

/** The whole figure as it is drawn now. */
function drawn(): FigurePaths {
  return Object.fromEntries(
    parts.map((part) => {
      const { props } = screen.getByTestId(`figure-${part}`);
      return [part, props.jestAnimatedProps.value.d];
    }),
  ) as FigurePaths;
}

/** Sets the phone's reduced-motion setting; the result changes it later. */
function mockReduceMotion(enabled: boolean) {
  let listener: ((enabled: boolean) => void) | undefined;
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(enabled);
  jest.spyOn(AccessibilityInfo, "addEventListener").mockImplementation(((
    event: string,
    handler: (enabled: boolean) => void,
  ) => {
    if (event === "reduceMotionChanged") listener = handler;
    return { remove: () => {} };
  }) as never);
  return (value: boolean) => act(async () => listener?.(value));
}

const advance = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

const move = (position: Position) =>
  screen.rerender(<PrayerFigure position={position} />);

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("the drawings", () => {
  test("every position the content can name has its own drawing and label", () => {
    expect(Object.keys(joints).sort()).toEqual([...positions].sort());
    expect(Object.keys(positionLabels).sort()).toEqual([...positions].sort());

    const drawings = positions.map((p) =>
      JSON.stringify(figurePaths(poses[p])),
    );
    expect(new Set(drawings).size).toBe(positions.length);
    expect(new Set(Object.values(positionLabels)).size).toBe(positions.length);
  });

  test("every position named in the content files has a drawing", () => {
    for (const file of Object.values(contentFiles.prayers)) {
      for (const prayer of prayersFileSchema.parse(file).prayers) {
        for (const step of prayer.steps) {
          expect(joints).toHaveProperty([step.position]);
        }
      }
    }
  });

  test.each(positions)("%s is drawn with its limbs at its joints", (p) => {
    const { thigh, hand, neck } = figurePaths(poses[p]);
    const at = ([x, y]: readonly [number, number]) => `${x} ${y}`;

    expect(thigh).toBe(`M${at(joints[p].knee)}L${at(joints[p].hip)}`);
    expect(neck).toBe(`M${at(joints[p].shoulder)}L${at(joints[p].head)}`);
    expect(hand).toMatch(new RegExp(`^M${at(joints[p].hand)}L`));
  });

  test("hands are folded below the navel, as Hanafi men fold them", () => {
    const { shoulder, hip, hand } = joints["standing-hands-folded"];
    // The navel is about three quarters of the way from shoulder to hip.
    const navel = shoulder[1] + (hip[1] - shoulder[1]) * 0.75;

    expect(hand[1]).toBeGreaterThan(navel);
  });
});

describe("<PrayerFigure />", () => {
  test.each(positions)("%s has a screen-reader label", async (position) => {
    mockReduceMotion(false);
    await render(<PrayerFigure position={position} />);

    expect(
      screen.getByRole("image", { name: positionLabels[position] }),
    ).toBeOnTheScreen();
    expect(drawn()).toEqual(figurePaths(poses[position]));
  });

  test("moves smoothly to a new position", async () => {
    mockReduceMotion(false);
    await render(<PrayerFigure position="standing" />);

    await move("bowing");
    await advance(MOVE_DURATION / 2);
    const partWay = drawn().torso;
    expect(partWay).not.toBe(figurePaths(poses.standing).torso);
    expect(partWay).not.toBe(figurePaths(poses.bowing).torso);

    await advance(MOVE_DURATION);
    expect(drawn()).toEqual(figurePaths(poses.bowing));
  });

  test("a new position part way through a move ends in the new one", async () => {
    mockReduceMotion(false);
    await render(<PrayerFigure position="standing" />);

    await move("bowing");
    await advance(MOVE_DURATION / 2);
    await move("prostrating");
    await advance(MOVE_DURATION + 100);

    expect(drawn()).toEqual(figurePaths(poses.prostrating));
  });

  test("switches straight away when the phone reduces motion", async () => {
    mockReduceMotion(true);
    await render(<PrayerFigure position="standing" />);

    await move("bowing");
    // One frame, far less than a move takes.
    await advance(17);

    expect(drawn()).toEqual(figurePaths(poses.bowing));
  });

  test("follows the reduced-motion setting when it changes", async () => {
    const setReduceMotion = mockReduceMotion(false);
    await render(<PrayerFigure position="standing" />);

    await setReduceMotion(true);
    await move("bowing");
    await advance(17);

    expect(drawn()).toEqual(figurePaths(poses.bowing));
  });
});
