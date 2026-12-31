import {
  describeTurn,
  FACING_UNTIL,
  FACING_WITHIN,
  isFacing,
  isNearKaaba,
  nextDialAngle,
  qiblaBearing,
  shortestTurn,
} from "@/qibla/direction";

describe("qiblaBearing", () => {
  test.each([
    ["London", 51.5074, -0.1278, 118.99],
    ["New York", 40.7128, -74.006, 58.48],
    ["Dhaka", 23.8103, 90.4125, 277.57],
  ])("from %s", (_, latitude, longitude, bearing) => {
    expect(qiblaBearing({ latitude, longitude })).toBeCloseTo(bearing, 1);
  });

  test("points at the Kaaba from each side of it", () => {
    const kaaba = { latitude: 21.4225, longitude: 39.8262 };
    const from = (north: number, east: number) =>
      qiblaBearing({
        latitude: kaaba.latitude + north,
        longitude: kaaba.longitude + east,
      });
    expect(from(1, 0)).toBeCloseTo(180, 0);
    expect(shortestTurn(from(-1, 0), 0)).toBeCloseTo(0, 0);
    expect(Math.abs(from(0, 1) - 270)).toBeLessThan(1);
    expect(Math.abs(from(0, -1) - 90)).toBeLessThan(1);
  });
});

test.each([
  ["Makkah", 21.43, 39.83, true],
  ["Jeddah", 21.54, 39.17, false],
  ["London", 51.51, -0.13, false],
])("%s is near the Kaaba: %s", (_, latitude, longitude, near) => {
  expect(isNearKaaba({ latitude, longitude })).toBe(near);
});

describe("turning", () => {
  test.each([
    [0, 119, 119],
    [350, 10, 20],
    [10, 350, -20],
    [0, 278, -82],
    [0, 180, 180],
    [90, 90, 0],
    [-10, 370, 20],
  ])("from %i° to %i° is %i°", (from, to, turn) => {
    expect(shortestTurn(from, to)).toBe(turn);
  });

  test("the dial goes the short way round past north, both ways", () => {
    let angle = 0;
    for (const heading of [350, 358, 4, 12]) {
      const next = nextDialAngle(angle, heading);
      expect(Math.abs(next - angle)).toBeLessThanOrEqual(10);
      angle = next;
    }
    expect(angle).toBe(-12);
    for (const heading of [4, 358, 350]) {
      const next = nextDialAngle(angle, heading);
      expect(Math.abs(next - angle)).toBeLessThanOrEqual(8);
      angle = next;
    }
    expect(angle).toBe(10);
  });

  test("says which way to turn", () => {
    expect(describeTurn(118.99)).toBe("right 119°");
    expect(describeTurn(-82.4)).toBe("left 82°");
  });
});

test("facing lasts a little past where it starts, so it doesn't flicker", () => {
  expect(isFacing(FACING_WITHIN, false)).toBe(true);
  expect(isFacing(-FACING_WITHIN - 1, false)).toBe(false);
  expect(isFacing(-FACING_WITHIN - 1, true)).toBe(true);
  expect(isFacing(FACING_UNTIL + 1, true)).toBe(false);
});
