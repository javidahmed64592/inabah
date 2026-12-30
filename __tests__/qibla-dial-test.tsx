import { act, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";

import { QiblaDial, TURN_DURATION } from "@/components/qibla-dial";

function dialAngle(): number {
  const { props } = screen.getByTestId("qibla-dial");
  const [{ rotate }] = props.jestAnimatedStyle.value.transform;
  return parseFloat(rotate);
}

const advance = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

const dial = (heading: number | null) => (
  <QiblaDial bearing={119} heading={heading} facing={false} />
);

function mockReduceMotion(enabled: boolean) {
  jest
    .spyOn(AccessibilityInfo, "isReduceMotionEnabled")
    .mockResolvedValue(enabled);
}

beforeEach(() => {
  jest.useFakeTimers();
  mockReduceMotion(false);
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test("turns against the phone, smoothly and the short way past north", async () => {
  await render(dial(355));
  await advance(TURN_DURATION + 50);
  expect(dialAngle()).toBeCloseTo(5);

  await screen.rerender(dial(5));
  await advance(TURN_DURATION / 2);
  // Part of the way from 5 to -5, not round through 180.
  expect(dialAngle()).toBeLessThan(5);
  expect(dialAngle()).toBeGreaterThan(-5);
  await advance(TURN_DURATION);
  expect(dialAngle()).toBeCloseTo(-5);
});

test("turns straight away when the phone is set to reduce motion", async () => {
  mockReduceMotion(true);
  await render(dial(0));
  await advance(0);
  await screen.rerender(dial(90));
  await advance(20);
  expect(dialAngle()).toBeCloseTo(-90);
});

test("without a heading, north is at the top and there is no pointer", async () => {
  await render(dial(90));
  await advance(TURN_DURATION + 50);
  expect(screen.getByTestId("phone-pointer")).toBeOnTheScreen();

  await screen.rerender(dial(null));
  await advance(TURN_DURATION + 50);
  expect(dialAngle()).toBeCloseTo(0);
  expect(screen.queryByTestId("phone-pointer")).toBeNull();
});
