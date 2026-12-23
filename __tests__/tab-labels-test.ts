import { tabLabels } from "@/components/tab-labels";

// The phone the threshold was measured on: 411dp wide.
const WIDTH = 411;

describe("tabLabels", () => {
  test.each([1, 1.15, 1.3])(
    "uses the full labels at font scale %s",
    (scale) => {
      expect(tabLabels(WIDTH, scale)).toEqual({
        learnToPray: "Learn to Pray",
        prayerTimes: "Prayer Times",
        qibla: "Qibla",
        settings: "Settings",
      });
    },
  );

  test.each([1.4, 1.7, 2])(
    "shortens Learn to Pray and Prayer Times at font scale %s",
    (scale) => {
      expect(tabLabels(WIDTH, scale)).toEqual({
        learnToPray: "Learn",
        prayerTimes: "Times",
        qibla: "Qibla",
        settings: "Settings",
      });
    },
  );

  test("shortens them sooner on a narrower screen", () => {
    expect(tabLabels(320, 1.15).learnToPray).toBe("Learn");
  });
});
