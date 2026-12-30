import {
  addMonths,
  formatDateRange,
  formatDateShort,
  monthOf,
  weekOf,
} from "@/prayer-times/dates";

const date = (year: number, month: number, day: number) => ({
  year,
  month,
  day,
});

test("a week starts on the day asked for", () => {
  const tuesday = date(2026, 12, 29);
  const fromMonday = weekOf(tuesday, 1);
  expect(fromMonday).toHaveLength(7);
  expect(fromMonday[0]).toEqual(date(2026, 12, 28));
  expect(fromMonday[6]).toEqual(date(2027, 1, 3));
  expect(weekOf(tuesday, 0)[0]).toEqual(date(2026, 12, 27));
  expect(weekOf(tuesday, 6)[0]).toEqual(date(2026, 12, 26));
  expect(weekOf(date(2026, 12, 27), 1)[0]).toEqual(date(2026, 12, 21));
});

test("a month has all its days", () => {
  expect(monthOf(date(2027, 2, 8))).toHaveLength(28);
  expect(monthOf(date(2028, 2, 8)).at(-1)).toEqual(date(2028, 2, 29));
});

test("moving by months keeps to the month", () => {
  expect(addMonths(date(2027, 1, 31), 1)).toEqual(date(2027, 2, 28));
  expect(addMonths(date(2026, 12, 5), 1)).toEqual(date(2027, 1, 5));
  expect(addMonths(date(2027, 1, 5), -1)).toEqual(date(2026, 12, 5));
});

test("dates in words", () => {
  expect(formatDateShort(date(2027, 2, 8))).toBe("Mon 8");
  expect(formatDateRange(date(2027, 2, 8), date(2027, 2, 14))).toBe(
    "8 to 14 Feb 2027",
  );
  expect(formatDateRange(date(2027, 3, 29), date(2027, 4, 4))).toBe(
    "29 Mar to 4 Apr 2027",
  );
  expect(formatDateRange(date(2026, 12, 28), date(2027, 1, 3))).toBe(
    "28 Dec 2026 to 3 Jan 2027",
  );
});
