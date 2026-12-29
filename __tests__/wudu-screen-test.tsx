import { render, within } from "@testing-library/react-native";
import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

import { DRAFT_LABEL } from "@/components/draft-label";
import { describeTimes, GuideSteps } from "@/components/guide-steps";
import { findGuide } from "@/content/guides";
import type { Guide } from "@/content/schema";

jest.mock("@/storage/open", () => ({
  openAppDatabase: async () => {
    const { openNodeDb } = jest.requireActual("../test-utils/node-db");
    const { migrate } = jest.requireActual("@/storage/migrations");
    const db = openNodeDb();
    await migrate(db);
    return db;
  },
}));

const wudu = findGuide("hanafi", "wudu")!;

describe("the wudu screen", () => {
  test("opens from Learn to Pray", async () => {
    await renderRouter("./src/app", { initialUrl: "/" });

    await fireEvent.press(screen.getByText(/^Wudu/, { hidden: true }));

    expect(screen).toHavePathname("/wudu");
  });

  test("shows every step in order, with its count and draft label", async () => {
    await renderRouter("./src/app", { initialUrl: "/wudu" });

    const titles = screen.getAllByText(/^\d+\. /);
    const counts = [
      "3 times",
      "No number given",
      "3 times",
      "3 times",
      "Once",
      "3 times",
    ];
    expect(wudu.steps).toHaveLength(counts.length);
    expect(titles).toHaveLength(counts.length);
    wudu.steps.forEach((step, index) => {
      expect(titles[index]).toHaveTextContent(`${index + 1}. ${step.title}`);
      const shown = within(titles[index].parent!.parent!);
      expect(shown.getByText(counts[index])).toBeOnTheScreen();
      expect(shown.getByText(step.instruction.text)).toBeOnTheScreen();
      expect(shown.queryAllByText(DRAFT_LABEL)).toHaveLength(
        step.instruction.status === "draft" ? 1 : 0,
      );
    });
  });

  test("links to the source", async () => {
    await renderRouter("./src/app", { initialUrl: "/wudu" });

    expect(
      screen.getByRole("link", { name: "Read Sahih al-Bukhari 159" }),
    ).toHaveProp("href", "https://sunnah.com/bukhari:159");
  });

  // The screen doesn't show words to say. If the guide gains some, it must.
  test("leaves out nothing the guide says", () => {
    for (const step of wudu.steps) expect(step.lines).toEqual([]);
  });
});

test("a reviewed step has no draft label", async () => {
  const guide: Guide = {
    ...wudu,
    steps: [
      {
        id: "step",
        title: "(Title)",
        instruction: {
          text: "(Instruction)",
          status: "reviewed",
          reviewedBy: "(Reviewer)",
          reviewedOn: "2026-01-01",
        },
        lines: [],
      },
    ],
  };
  await render(<GuideSteps guide={guide} />);

  expect(screen.getByText("(Instruction)")).toBeOnTheScreen();
  expect(screen.queryByText(DRAFT_LABEL)).toBeNull();
});

test("describes how many times a step is done", () => {
  expect([undefined, 1, 2, 3].map(describeTimes)).toEqual([
    "No number given",
    "Once",
    "2 times",
    "3 times",
  ]);
});
