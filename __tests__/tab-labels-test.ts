import { tabLabels } from "@/components/tab-labels";

// The phone the threshold was measured on: 411dp wide.
const WIDTH = 411;

describe("tabLabels", () => {
  test.each([1, 1.3, 1.7])("uses the full labels at font scale %s", (scale) => {
    expect(tabLabels(WIDTH, scale, 3)).toEqual({
      learnToPray: "Learn to Pray",
      prayerTimes: "Prayer Times",
      qibla: "Qibla",
    });
  });

  test.each([1.8, 2])(
    "shortens Learn to Pray and Prayer Times at font scale %s",
    (scale) => {
      expect(tabLabels(WIDTH, scale, 3)).toEqual({
        learnToPray: "Learn",
        prayerTimes: "Times",
        qibla: "Qibla",
      });
    },
  );

  test("shortens them sooner on a narrower screen", () => {
    expect(tabLabels(320, 1.5, 3).learnToPray).toBe("Learn");
  });

  test("keeps the full labels for longer with fewer tabs", () => {
    expect(tabLabels(WIDTH, 2, 2).prayerTimes).toBe("Prayer Times");
  });
});
