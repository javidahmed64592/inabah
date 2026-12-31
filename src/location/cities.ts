import type { SavedLocation } from "./saved-location";
import { knownTimeZone } from "./time-zones";

export type City = {
  /** Its place in the list, which can change when the list is updated. */
  id: number;
  name: string;
  /** A state, province or similar; empty if the list has none. */
  region: string;
  countryCode: string;
  country: string;
  latitude: number;
  longitude: number;
  timeZone: string;
};

export type Coordinates = { latitude: number; longitude: number };

/**
 * The shape of cities.json, made by scripts/build-city-list.js. Names and
 * details have a line for each city, in the same order: those without
 * accents, then those with them, each from the largest to the smallest.
 */
type CityList = {
  countries: Record<string, string>;
  regions: string[];
  timeZones: string[];
  /** A city's name, then its other names, separated by `|`. */
  plainNames: string;
  accentedNames: string;
  /** Country code, region, latitude, longitude, time zone, population. */
  details: string;
};

type LoadedList = CityList & {
  names: string[];
  /** `names` as `fold` leaves them, with a `|` before each. */
  searchNames: string[];
  detailLines: string[];
};

let loaded: LoadedList | null = null;

/** Reads the list the first time it's needed: most launches don't need it. */
function cityList(): LoadedList {
  if (loaded == null) {
    const list = require("./cities.json") as CityList;
    const names = `${list.plainNames}\n${list.accentedNames}`;
    loaded = {
      ...list,
      names: names.split("\n"),
      // Folding it all at once is much quicker than a line at a time.
      searchNames: fold(names)
        .split("\n")
        .map((line) => `|${line}`),
      detailLines: list.details.split("\n"),
    };
  }
  return loaded;
}

const letters: Record<string, string> = {
  æ: "ae",
  ð: "d",
  ø: "o",
  þ: "th",
  ß: "ss",
  đ: "d",
  ħ: "h",
  ı: "i",
  ł: "l",
  œ: "oe",
  ə: "a",
};

/**
 * Text as it is compared: small letters with no accents, apostrophes or full
 * stops, and spaces for hyphens, so "sao paulo" finds São Paulo.
 */
function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[æðøþßđħıłœə]/g, (letter) => letters[letter])
    .replace(/['’‘ʻʼʾʿ`.]/g, "")
    .replace(/[-‐–]/g, " ");
}

function cityAt(list: LoadedList, id: number): City {
  const [countryCode, region, latitude, longitude, timeZone] =
    list.detailLines[id].split(",");
  return {
    id,
    name: list.names[id].split("|", 1)[0],
    region: list.regions[Number(region)],
    countryCode,
    country: list.countries[countryCode] ?? countryCode,
    latitude: Number(latitude),
    longitude: Number(longitude),
    timeZone: list.timeZones[Number(timeZone)],
  };
}

function populationAt(list: LoadedList, id: number): number {
  const line = list.detailLines[id];
  return Number(line.slice(line.lastIndexOf(",") + 1));
}

/** How well a city's names match, 0 being best, or null if they don't. */
function rank(names: string, name: string): number | null {
  const start = names.indexOf(`|${name}`);
  if (start === -1) return names.includes(` ${name}`) ? 3 : null;
  const isWhole = (at: number) => {
    const end = at + 1 + name.length;
    return end === names.length || names[end] === "|";
  };
  for (let at = start; at !== -1; at = names.indexOf(`|${name}`, at + 1)) {
    if (isWhole(at)) return 0;
  }
  return start === 0 ? 1 : 2;
}

/**
 * Cities whose name, or another name for them, has a word that starts with
 * what was typed: whole names first, then the largest. Other names count as
 * much as the main one, so "Mecca" finds Makkah before a town in California. A region or country
 * can follow a comma, as in "Springfield, Illinois". Works offline: what is
 * typed never leaves the phone.
 */
export function searchCities(query: string, limit = 20): City[] {
  const [name, ...places] = fold(query)
    .split(",")
    .map((part) => part.trim().replace(/[\s|]+/g, " "));
  if (!/[a-z0-9]/.test(name)) return [];

  const list = cityList();
  const matches: { id: number; rank: number; population: number }[] = [];
  list.searchNames.forEach((names, id) => {
    const found = rank(names, name);
    if (found != null) {
      matches.push({ id, rank: found, population: populationAt(list, id) });
    }
  });
  matches.sort((a, b) => a.rank - b.rank || b.population - a.population);

  const wanted = places.filter((place) => place !== "");
  const cities: City[] = [];
  for (const { id } of matches) {
    if (cities.length === limit) break;
    const city = cityAt(list, id);
    const parts = [city.region, city.country, city.countryCode].map(fold);
    if (wanted.every((place) => parts.some((part) => part.startsWith(place)))) {
      cities.push(city);
    }
  }
  return cities;
}

const radians = Math.PI / 180;

export function distanceInKm(a: Coordinates, b: Coordinates): number {
  const halfLatitude = ((b.latitude - a.latitude) * radians) / 2;
  const halfLongitude = ((b.longitude - a.longitude) * radians) / 2;
  const h =
    Math.sin(halfLatitude) ** 2 +
    Math.cos(a.latitude * radians) *
      Math.cos(b.latitude * radians) *
      Math.sin(halfLongitude) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The nearest city in the list, or null if none is within `maxKm`. */
export function nearestCity(from: Coordinates, maxKm = 100): City | null {
  const list = cityList();
  // A degree of latitude is about 111 km, so most cities can be passed over
  // without working out how far away they are.
  const maxDegrees = maxKm / 110;
  let nearest: number | null = null;
  let nearestKm = maxKm;
  list.detailLines.forEach((line, id) => {
    const [, , latitude, longitude] = line.split(",", 4);
    const to = { latitude: Number(latitude), longitude: Number(longitude) };
    if (Math.abs(to.latitude - from.latitude) > maxDegrees) return;
    const km = distanceInKm(from, to);
    if (km <= nearestKm) {
      nearest = id;
      nearestKm = km;
    }
  });
  return nearest == null ? null : cityAt(list, nearest);
}

/**
 * A city as a location to save, or null if this phone doesn't know its time
 * zone, and so couldn't show its times.
 */
export function cityLocation(city: City): SavedLocation | null {
  const timeZone = knownTimeZone(city.timeZone);
  if (timeZone == null) return null;
  return {
    source: "city",
    latitude: city.latitude,
    longitude: city.longitude,
    timeZone,
    city: city.name,
    region: city.region || null,
    countryCode: city.countryCode,
    country: city.country,
  };
}
