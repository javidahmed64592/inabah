import { cityLocation, nearestCity, searchCities } from "@/location/cities";
import list from "@/location/cities.json";
import { isKnownTimeZone, knownTimeZone } from "@/location/time-zones";

function first(query: string): string | undefined {
  const [city] = searchCities(query);
  return city && `${city.name}, ${city.country}`;
}

describe("the city list", () => {
  test("has details for every name, all of them usable", () => {
    const names = [
      ...list.plainNames.split("\n"),
      ...list.accentedNames.split("\n"),
    ];
    const details = list.details.split("\n");
    expect(details.length).toBeGreaterThan(60_000);
    expect(details).toHaveLength(names.length);

    const bad = details.filter((line, index) => {
      const [country, region, latitude, longitude, zone, population] =
        line.split(",");
      return !(
        names[index].split("|")[0] !== "" &&
        country in list.countries &&
        typeof list.regions[Number(region)] === "string" &&
        Math.abs(Number(latitude)) <= 90 &&
        Math.abs(Number(longitude)) <= 180 &&
        typeof list.timeZones[Number(zone)] === "string" &&
        Number(population) >= 0
      );
    });
    expect(bad).toEqual([]);
  });

  test("only has time zones that exist", () => {
    expect(list.timeZones.filter((zone) => !knownTimeZone(zone))).toEqual([]);
  });
});

describe("searchCities", () => {
  test("gives a city's place, coordinates and time zone", () => {
    expect(searchCities("Leeds")[0]).toEqual({
      id: expect.any(Number),
      name: "Leeds",
      region: "England",
      countryCode: "GB",
      country: "United Kingdom",
      latitude: expect.closeTo(53.8, 1),
      longitude: expect.closeTo(-1.55, 1),
      timeZone: "Europe/London",
    });
  });

  test.each([
    ["the start of a name", "birmingh", "Birmingham, United Kingdom"],
    ["capitals and spaces", "  LONDON ", "London, United Kingdom"],
    ["a name typed without its accents", "sao paulo", "São Paulo, Brazil"],
    ["a name typed with its accents", "São Paulo", "São Paulo, Brazil"],
    ["letters that aren't accents", "lodz", "Łódź, Poland"],
    ["a later word in the name", "delhi", "Delhi, India"],
    ["spaces for hyphens", "stoke on trent", "Stoke-on-Trent, United Kingdom"],
    ["another name for the city", "bombay", "Mumbai, India"],
    ["Makkah", "makkah", "Makkah, Saudi Arabia"],
    ["Mecca", "mecca", "Makkah, Saudi Arabia"],
    ["Medina", "medina", "Madinah, Saudi Arabia"],
    ["a country after a comma", "london, canada", "London, Canada"],
  ])("finds %s", (_, query, expected) => {
    expect(first(query)).toBe(expected);
  });

  test("tells apart cities with the same name by their region", () => {
    const regions = searchCities("Springfield").map((city) => city.region);
    expect(regions).toEqual(expect.arrayContaining(["Missouri", "Illinois"]));

    const [city] = searchCities("springfield, ill");
    expect(city).toMatchObject({ name: "Springfield", region: "Illinois" });
  });

  test("gives no more than the limit", () => {
    expect(searchCities("a")).toHaveLength(20);
    expect(searchCities("a", 5)).toHaveLength(5);
  });

  test.each(["", "   ", ",", "|", "zzzzqx", "(", "\\"])(
    "finds nothing for %j",
    (query) => {
      expect(searchCities(query)).toEqual([]);
    },
  );
});

describe("nearestCity", () => {
  test("finds the nearest city", () => {
    expect(nearestCity({ latitude: 53.96, longitude: -1.08 })?.name).toBe(
      "York",
    );
  });

  test("looks across the date line", () => {
    // Taveuni, Fiji, is close to longitude 180.
    const west = nearestCity({ latitude: -16.8, longitude: 179.99 }, 200);
    const east = nearestCity({ latitude: -16.8, longitude: -179.99 }, 200);
    expect(west?.countryCode).toBe("FJ");
    expect(east?.id).toBe(west?.id);
  });

  test("finds none in the middle of an ocean", () => {
    expect(nearestCity({ latitude: -45, longitude: -130 })).toBeNull();
  });
});

describe("cityLocation", () => {
  const RealFormat = Intl.DateTimeFormat;
  afterEach(() => {
    Intl.DateTimeFormat = RealFormat;
  });

  /** Makes this phone's time zone data too old for some zones. */
  function forgetTimeZones(...zones: string[]) {
    Intl.DateTimeFormat = function (
      locale?: string,
      options?: Intl.DateTimeFormatOptions,
    ) {
      if (zones.includes(options?.timeZone ?? "")) throw new RangeError();
      return new RealFormat(locale, options);
    } as unknown as typeof Intl.DateTimeFormat;
  }

  test("is the city, ready to save", () => {
    expect(cityLocation(searchCities("Leeds")[0])).toMatchObject({
      source: "city",
      city: "Leeds",
      region: "England",
      countryCode: "GB",
      timeZone: "Europe/London",
    });
  });

  test("uses a renamed time zone's old name on an older phone", () => {
    forgetTimeZones("Europe/Kyiv");
    const [kyiv] = searchCities("Kyiv");
    expect(kyiv.timeZone).toBe("Europe/Kyiv");
    expect(cityLocation(kyiv)?.timeZone).toBe("Europe/Kiev");
  });

  test("is null if the phone doesn't know the time zone", () => {
    forgetTimeZones("Europe/London");
    expect(isKnownTimeZone("Europe/London")).toBe(false);
    expect(cityLocation(searchCities("Leeds")[0])).toBeNull();
  });
});
