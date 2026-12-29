import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
  type CalculationParameters,
} from "adhan";

import {
  defaultPrayerTimeSettings,
  timeNames,
  type PrayerTimeSettings,
  type TimeName,
} from "./settings";

/** A date on the calendar, in no particular time zone. Months are 1 to 12. */
export type CalendarDate = { year: number; month: number; day: number };

export type Location = {
  latitude: number;
  longitude: number;
  /** The location's IANA time zone, such as `Europe/London`. */
  timeZone: string;
};

/**
 * The moment of each time, to the minute. Show them in the location's time
 * zone, not the phone's. Isha can be after midnight, on the next date. A time
 * is null when it doesn't happen that day: inside the polar circles, the sun
 * may not rise or set.
 */
export type DayTimes = Record<TimeName, Date | null>;

const dayInMs = 24 * 60 * 60 * 1000;

// Making a formatter is slow, and a month of times needs one for each day.
const dateFormatters = new Map<string, Intl.DateTimeFormat>();

/** The date at a moment in a time zone. Throws if the time zone is unknown. */
export function dateInTimeZone(moment: Date, timeZone: string): CalendarDate {
  // Uses format, not formatToParts, which Hermes doesn't list as supported.
  let formatter = dateFormatters.get(timeZone);
  if (formatter == null) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
    dateFormatters.set(timeZone, formatter);
  }
  const text = formatter.format(moment);
  const [month, day, year] = (text.match(/\d+/g) ?? []).map(Number);
  return { year, month, day };
}

/**
 * The prayer times and sunrise for a date at a location, worked out on the
 * phone. The phone's own time zone makes no difference.
 */
export function calculatePrayerTimes(
  location: Location,
  date: CalendarDate,
  settings: PrayerTimeSettings = defaultPrayerTimeSettings,
): DayTimes {
  checkLocation(location);
  checkDate(date);

  const coordinates = new Coordinates(location.latitude, location.longitude);
  const parameters = toParameters(settings, location.latitude);

  // adhan picks the day from the longitude. Where the time zone is on the
  // other side of the date line from it (Samoa, Tonga, Kiribati), that is a
  // day out, so ask again for the day whose noon is on the date wanted.
  let times = timesFor(coordinates, date, 0, parameters);
  const noonDate = dateInTimeZone(times.dhuhr, location.timeZone);
  const daysOut = Math.round((toUtc(date) - toUtc(noonDate)) / dayInMs);
  if (daysOut !== 0) {
    times = timesFor(coordinates, date, daysOut, parameters);
  }

  const result = Object.fromEntries(
    timeNames.map((name) => [name, validOrNull(times[name])]),
  ) as DayTimes;

  // When the sun stays down all day there are no shadows to time Asr by, but
  // adhan can still give a time for it.
  if (result.sunrise === null && isWinter(location.latitude, date)) {
    result.asr = null;
  }
  return result;
}

function timesFor(
  coordinates: Coordinates,
  { year, month, day }: CalendarDate,
  daysLater: number,
  parameters: CalculationParameters,
): PrayerTimes {
  // adhan reads the date from the phone's local year, month and day. Noon
  // exists on every date, unlike midnight, which some clock changes skip.
  const localNoon = new Date(year, month - 1, day + daysLater, 12);
  return new PrayerTimes(coordinates, localNoon, parameters);
}

function toParameters(
  settings: PrayerTimeSettings,
  latitude: number,
): CalculationParameters {
  const parameters = CalculationMethod[settings.method]();
  parameters.madhab = settings.asr === "hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  parameters.highLatitudeRule = toHighLatitudeRule(settings, latitude);
  parameters.adjustments = {
    ...parameters.adjustments,
    ...settings.adjustments,
  };
  return parameters;
}

function toHighLatitudeRule(
  { highLatitudeRule }: PrayerTimeSettings,
  latitude: number,
) {
  switch (highLatitudeRule) {
    case "automatic":
      // adhan only checks for the far north, so give it the distance from the
      // equator to cover the far south too.
      return HighLatitudeRule.recommended(
        new Coordinates(Math.abs(latitude), 0),
      );
    case "middleOfTheNight":
      return HighLatitudeRule.MiddleOfTheNight;
    case "seventhOfTheNight":
      return HighLatitudeRule.SeventhOfTheNight;
    case "twilightAngle":
      return HighLatitudeRule.TwilightAngle;
  }
}

function checkLocation({ latitude, longitude }: Location) {
  // Written so that NaN fails too. The message leaves out the coordinates,
  // which say where someone is.
  if (!(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180)) {
    throw new RangeError("The location's coordinates are out of range.");
  }
}

function checkDate(date: CalendarDate) {
  const { year, month, day } = date;
  const parsed = new Date(toUtc(date));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new RangeError(`${year}-${month}-${day} isn't a date.`);
  }
}

function toUtc({ year, month, day }: CalendarDate): number {
  return Date.UTC(year, month - 1, day);
}

/** Whether a date is in the half of the year when the sun is lower. */
function isWinter(latitude: number, { month }: CalendarDate): boolean {
  const northernWinter = month <= 3 || month >= 10;
  return latitude > 0 ? northernWinter : !northernWinter;
}

function validOrNull(time: Date): Date | null {
  return Number.isNaN(time.getTime()) ? null : time;
}
