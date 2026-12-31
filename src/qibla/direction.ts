import { Coordinates, Qibla } from "adhan";

import { distanceInKm } from "@/location/cities";

const KAABA = { latitude: 21.4225, longitude: 39.8262 };

/** Within this, a location that is a kilometre or more out matters. */
const NEAR_KAABA_IN_KM = 25;

/** How close to the Qibla counts as facing it, in degrees. */
export const FACING_WITHIN = 5;
/** How far the phone then has to turn away before it no longer counts. */
export const FACING_UNTIL = 8;

/**
 * The direction of the Kaaba from a place, in degrees clockwise from true
 * north: the shortest way over the earth's surface.
 */
export function qiblaBearing(place: {
  latitude: number;
  longitude: number;
}): number {
  return Qibla(new Coordinates(place.latitude, place.longitude));
}

/**
 * Whether a place is so close to the Kaaba that the direction can't be relied
 * on: saved locations are rounded to about a kilometre, or a city's centre.
 */
export function isNearKaaba(place: {
  latitude: number;
  longitude: number;
}): boolean {
  return distanceInKm(place, KAABA) <= NEAR_KAABA_IN_KM;
}

/**
 * The shortest turn from one direction to another, in degrees: above 0 to the
 * right (clockwise), below 0 to the left.
 */
export function shortestTurn(from: number, to: number): number {
  const turn = (((to - from) % 360) + 360) % 360;
  return turn > 180 ? turn - 360 : turn;
}

/**
 * The angle to turn the dial to so that `heading` is at its top. It carries on
 * from the angle the dial is at rather than staying within 0 to 360, so the
 * dial goes the short way round when the phone turns past north.
 */
export function nextDialAngle(current: number, heading: number): number {
  return current + shortestTurn(current, -heading);
}

/**
 * Whether the phone is facing the Qibla. Leaving takes a wider turn than
 * arriving, so an unsteady reading at the edge doesn't flicker.
 */
export function isFacing(turn: number, wasFacing: boolean): boolean {
  return Math.abs(turn) <= (wasFacing ? FACING_UNTIL : FACING_WITHIN);
}

/** A turn in words, such as "right 119°" or "left 82°". */
export function describeTurn(turn: number): string {
  return `${turn < 0 ? "left" : "right"} ${Math.round(Math.abs(turn))}°`;
}
