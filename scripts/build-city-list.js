// Makes src/location/cities.json, the list of cities the app searches
// offline, from GeoNames data (https://www.geonames.org, CC BY 4.0). Only
// needed to update the list: run it with `npm run build:cities`, which
// downloads about 40 MB, and commit the new file.
//
// The data comes from two packages that republish GeoNames' files, pinned to
// a version and checked against its hash, so everyone gets the same list. To
// update it, change both, and the date in THIRD_PARTY.md.
const { Buffer } = require("node:buffer");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const OUTPUT = path.join(__dirname, "..", "src", "location", "cities.json");

// Cities of 5,000 people and more, with time zones and other names.
const CITIES = {
  url: "https://files.pythonhosted.org/packages/56/f7/1ca0ac4ca0b7a0f21f6628094a0e4fbfb836508370e8e835294ca125536f/geonamescache-3.0.2.tar.gz",
  sha256: "1cc7007a7a14637f665c7bd7934dc5a04a973daf4d962d789651047aa1a00cb1",
};
// The names of regions, such as states and provinces.
const REGIONS = {
  url: "https://registry.npmjs.org/cities.json/-/cities.json-1.1.67.tgz",
  sha256: "212a63794a465757634675b023363f772d2b2321eb397ba9b93ad8fa2bbdcb5d",
};

/** Cities at least this big can also be found by their other names. */
const OTHER_NAMES_POPULATION = 100_000;

function withoutAccents(text) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function isAscii(text) {
  return /^[\x20-\x7e]*$/.test(text);
}

/**
 * A big city's other names in Latin letters, such as Bombay for Mumbai.
 * GeoNames also lists airport codes and rough transliterations, which are in
 * capitals and small letters: those are left out.
 */
function otherNames(city) {
  if (city.population < OTHER_NAMES_POPULATION) return [];
  const seen = new Set([withoutAccents(city.name).toLowerCase()]);
  return city.alternatenames.map(withoutAccents).filter((name) => {
    const key = name.toLowerCase();
    if (!/^[A-Z][A-Za-z' .-]+$/.test(name) || name === name.toUpperCase()) {
      return false;
    }
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Gives each different value a number, in the order they first appear. */
function numbered() {
  const numbers = new Map();
  return {
    numberOf(value) {
      if (!numbers.has(value)) numbers.set(value, numbers.size);
      return numbers.get(value);
    },
    values: () => [...numbers.keys()],
  };
}

/** Packs the cities into the shape src/location/cities.ts reads. */
function buildCityList(cities, countries, regions) {
  const regionNames = new Map(regions.map(({ code, name }) => [code, name]));
  const usedRegions = numbered();
  const timeZones = numbered();

  const rows = [...cities]
    .sort((a, b) => b.population - a.population || a.geonameid - b.geonameid)
    .map((city) => {
      const region =
        regionNames.get(`${city.countrycode}.${city.admin1code}`) ?? "";
      return {
        names: [city.name, ...otherNames(city)].join("|"),
        details: [
          city.countrycode,
          usedRegions.numberOf(region),
          city.latitude.toFixed(2),
          city.longitude.toFixed(2),
          timeZones.numberOf(city.timezone),
          city.population,
        ].join(","),
      };
    });

  // Text with any accent in it takes twice the space in the app, so names
  // without accents are kept apart.
  const plain = rows.filter(({ names }) => isAscii(names));
  const accented = rows.filter(({ names }) => !isAscii(names));
  const lines = (list, key) => list.map((row) => row[key]).join("\n");
  return {
    countries: Object.fromEntries(
      countries.map(({ iso, name }) => [iso, name]),
    ),
    regions: usedRegions.values(),
    timeZones: timeZones.values(),
    plainNames: lines(plain, "names"),
    accentedNames: lines(accented, "names"),
    details: lines([...plain, ...accented], "details"),
  };
}

async function download({ url, sha256 }, dir) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const data = Buffer.from(await response.arrayBuffer());
  const actual = createHash("sha256").update(data).digest("hex");
  if (actual !== sha256) throw new Error(`${url}: unexpected hash ${actual}`);
  const file = path.join(dir, path.basename(url));
  fs.writeFileSync(file, data);
  return file;
}

function readJson(archive, member) {
  const json = execFileSync("tar", ["-xzOf", archive, member], {
    maxBuffer: 200 * 1024 * 1024,
  });
  return JSON.parse(json.toString("utf8"));
}

async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "inabah-cities-"));
  try {
    const [cities, regions] = await Promise.all([
      download(CITIES, dir),
      download(REGIONS, dir),
    ]);
    const data = "geonamescache-3.0.2/geonamescache/data";
    const list = buildCityList(
      Object.values(readJson(cities, `${data}/cities5000.json`)),
      Object.values(readJson(cities, `${data}/countries.json`)),
      readJson(regions, "package/admin1.json"),
    );
    fs.writeFileSync(OUTPUT, `${JSON.stringify(list, null, 1)}\n`);
    console.log(`Wrote ${list.details.split("\n").length} cities.`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { buildCityList };
