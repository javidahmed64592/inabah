import * as Location from "expo-location";

import { findPhoneLocation, TIMEOUT_IN_MS } from "@/location/phone-location";
import * as timeZones from "@/location/time-zones";

jest.mock("expo-location", () => ({
  Accuracy: { Low: 2 },
  getCurrentPositionAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
  hasServicesEnabledAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
}));

const phone = jest.mocked(Location);
const leeds = { coords: { latitude: 53.79648, longitude: -1.54785 } };

function allow(granted: boolean, canAskAgain = true) {
  phone.requestForegroundPermissionsAsync.mockResolvedValue({
    granted,
    canAskAgain,
  } as Location.LocationPermissionResponse);
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.spyOn(timeZones, "phoneTimeZone").mockReturnValue("Europe/London");
  allow(true);
  phone.hasServicesEnabledAsync.mockResolvedValue(true);
  phone.getLastKnownPositionAsync.mockResolvedValue(null);
  phone.getCurrentPositionAsync.mockResolvedValue(
    leeds as Location.LocationObject,
  );
});

afterEach(() => {
  jest.useRealTimers();
});

describe("findPhoneLocation", () => {
  test("gives a rough position and the nearest city, worked out offline", async () => {
    expect(await findPhoneLocation()).toEqual({
      status: "found",
      location: {
        source: "phone",
        latitude: 53.8,
        longitude: -1.55,
        timeZone: "Europe/London",
        city: "Leeds",
        region: "England",
        countryCode: "GB",
        country: "United Kingdom",
      },
    });
  });

  test("uses a recent position rather than waiting for a new one", async () => {
    phone.getLastKnownPositionAsync.mockResolvedValue(
      leeds as Location.LocationObject,
    );
    expect((await findPhoneLocation()).status).toBe("found");
    expect(phone.getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  test("keeps the phone's time zone, or the city's if it has none", async () => {
    jest.mocked(timeZones.phoneTimeZone).mockReturnValue("Asia/Karachi");
    expect(await findPhoneLocation()).toMatchObject({
      location: { timeZone: "Asia/Karachi" },
    });

    jest.mocked(timeZones.phoneTimeZone).mockReturnValue(null);
    expect(await findPhoneLocation()).toMatchObject({
      location: { timeZone: "Europe/London" },
    });
  });

  test("works far from any city", async () => {
    phone.getCurrentPositionAsync.mockResolvedValue({
      coords: { latitude: -45, longitude: -130 },
    } as Location.LocationObject);
    expect(await findPhoneLocation()).toMatchObject({
      status: "found",
      location: { latitude: -45, longitude: -130, city: null, country: null },
    });
  });

  test.each([true, false])(
    "says permission was refused, never asking where the phone is (can ask again: %s)",
    async (canAskAgain) => {
      allow(false, canAskAgain);
      expect(await findPhoneLocation()).toEqual({
        status: "refused",
        canAskAgain,
      });
      expect(phone.getLastKnownPositionAsync).not.toHaveBeenCalled();
      expect(phone.getCurrentPositionAsync).not.toHaveBeenCalled();
    },
  );

  test("says when location is off for the whole phone", async () => {
    phone.hasServicesEnabledAsync.mockResolvedValue(false);
    expect(await findPhoneLocation()).toEqual({ status: "off" });
  });

  test("says when the phone can't tell where it is", async () => {
    phone.getCurrentPositionAsync.mockRejectedValue(new Error("no signal"));
    expect(await findPhoneLocation()).toEqual({ status: "unavailable" });
  });

  test("gives up after a while", async () => {
    jest.useFakeTimers();
    phone.getCurrentPositionAsync.mockReturnValue(new Promise(() => {}));
    const result = findPhoneLocation();
    await jest.advanceTimersByTimeAsync(TIMEOUT_IN_MS);
    expect(await result).toEqual({ status: "unavailable" });
  });
});
