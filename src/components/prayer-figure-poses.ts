// The prayer figure's geometry: where its joints are in each position, and the
// shapes drawn from them. The figure is seen from its right side, facing the
// right of the picture, in a 400 by 290 drawing.

import type { Position } from "@/content/schema";

type Point = readonly [x: number, y: number];

/** Where each joint is, and which way the head is turned. */
type Joints = {
  toe: Point;
  ankle: Point;
  knee: Point;
  hip: Point;
  shoulder: Point;
  head: Point;
  elbow: Point;
  hand: Point;
  /** From -1, turned left (away from us), to 1, turned right (towards us). */
  turn: number;
};

const standing: Omit<Joints, "elbow" | "hand"> = {
  toe: [222, 257],
  ankle: [199, 253],
  knee: [202, 203],
  hip: [199, 152],
  shoulder: [200, 92],
  head: [204, 54],
  turn: 0,
};

const sitting: Joints = {
  toe: [160, 257],
  ankle: [180, 250],
  knee: [236, 248],
  hip: [184, 226],
  shoulder: [190, 166],
  head: [194, 128],
  elbow: [203, 205],
  hand: [227, 227],
  turn: 0,
};

/** Every position in the content has its joints here. */
export const joints: Record<Position, Joints> = {
  "standing-hands-raised": { ...standing, elbow: [224, 114], hand: [225, 68] },
  "standing-hands-folded": { ...standing, elbow: [197, 130], hand: [223, 151] },
  standing: { ...standing, elbow: [199, 130], hand: [206, 164] },
  bowing: {
    toe: [202, 257],
    ankle: [180, 253],
    knee: [177, 204],
    hip: [170, 154],
    shoulder: [230, 152],
    head: [268, 154],
    elbow: [210, 181],
    hand: [184, 203],
    turn: 0,
  },
  prostrating: {
    toe: [134, 258],
    ankle: [126, 239],
    knee: [180, 249],
    hip: [170, 199],
    shoulder: [226, 219],
    head: [254, 245],
    elbow: [212, 240],
    hand: [250, 257],
    turn: 0,
  },
  sitting,
  "sitting-head-right": { ...sitting, turn: 1 },
  "sitting-head-left": { ...sitting, turn: -1 },
};

/**
 * A pose as a flat list of numbers, which is what gets animated: the ankle's
 * place, each limb's angle and length, then the head's turn. Moving angles
 * rather than joints makes the limbs swing, instead of shrinking on the way.
 */
export type Pose = number[];

function limb([x1, y1]: Point, [x2, y2]: Point): [number, number] {
  return [Math.atan2(y2 - y1, x2 - x1), Math.hypot(x2 - x1, y2 - y1)];
}

export function toPose(j: Joints): Pose {
  return [
    ...j.ankle,
    ...limb(j.ankle, j.toe),
    ...limb(j.ankle, j.knee),
    ...limb(j.knee, j.hip),
    ...limb(j.hip, j.shoulder),
    ...limb(j.shoulder, j.head),
    ...limb(j.shoulder, j.elbow),
    ...limb(j.elbow, j.hand),
    j.turn,
  ];
}

export const poses = Object.fromEntries(
  Object.entries(joints).map(([position, j]) => [position, toPose(j)]),
) as Record<Position, Pose>;

const HEAD_RADIUS = 17;

/** The figure's shapes, as SVG path data. Runs on the UI thread. */
export type FigurePaths = {
  foot: string;
  shin: string;
  thigh: string;
  torso: string;
  neck: string;
  head: string;
  face: string;
  cap: string;
  arm: string;
  hand: string;
};

export function figurePaths(pose: Pose): FigurePaths {
  "worklet";
  const end = (x: number, y: number, i: number, scale = 1) => [
    x + Math.cos(pose[i]) * pose[i + 1] * scale,
    y + Math.sin(pose[i]) * pose[i + 1] * scale,
  ];
  // Short decimals keep the strings small; a tenth of a unit can't be seen.
  const at = (x: number, y: number) =>
    `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`;
  const line = (x1: number, y1: number, x2: number, y2: number) =>
    `M${at(x1, y1)}L${at(x2, y2)}`;

  const [ankleX, ankleY] = pose;
  const [toeX, toeY] = end(ankleX, ankleY, 2);
  // The clothes stop just above the ankle.
  const [hemX, hemY] = end(ankleX, ankleY, 4, 0.3);
  const [kneeX, kneeY] = end(ankleX, ankleY, 4);
  const [hipX, hipY] = end(kneeX, kneeY, 6);
  const [shoulderX, shoulderY] = end(hipX, hipY, 8);
  const [collarX, collarY] = end(hipX, hipY, 8, 0.92);
  const [headX, headY] = end(shoulderX, shoulderY, 10);
  const [elbowX, elbowY] = end(shoulderX, shoulderY, 12);
  const [handX, handY] = end(elbowX, elbowY, 14);

  // The head's own directions: up through the crown, and forward to the face.
  const upX = Math.cos(pose[10]);
  const upY = Math.sin(pose[10]);
  const r = HEAD_RADIUS;
  const crownX = headX + upX * r;
  const crownY = headY + upY * r;
  const chinX = headX - upX * r;
  const chinY = headY - upY * r;

  // The face is the front half of the head, seen from the side: its edge runs
  // from crown to chin as a curve that bulges back as the head turns towards
  // us, and forward, until the face is out of sight, as it turns away.
  const degrees = (pose[10] * 180) / Math.PI + 90;
  const bulge = Math.max(0.1, Math.abs(pose[16]) * r * 0.86);
  const edge = `A${at(bulge, r)} ${Math.round(degrees)} 0 ${pose[16] > 0 ? 1 : 0} ${at(crownX, crownY)}`;

  const capX = headX + upX * 11;
  const capY = headY + upY * 11;

  return {
    foot: line(ankleX, ankleY, toeX, toeY),
    shin: line(hemX, hemY, kneeX, kneeY),
    thigh: line(kneeX, kneeY, hipX, hipY),
    torso: line(hipX, hipY, collarX, collarY),
    neck: line(shoulderX, shoulderY, headX, headY),
    head: `M${at(crownX, crownY)}A${r} ${r} 0 0 1 ${at(chinX, chinY)}A${r} ${r} 0 0 1 ${at(crownX, crownY)}Z`,
    face: `M${at(crownX, crownY)}A${r} ${r} 0 0 1 ${at(chinX, chinY)}${edge}Z`,
    // Half of a circle on the crown, a little larger than the head.
    cap: `M${at(capX - -upY * 14, capY - upX * 14)}A14 9 ${Math.round(degrees)} 0 1 ${at(capX + -upY * 14, capY + upX * 14)}Z`,
    arm: `M${at(collarX, collarY)}L${at(elbowX, elbowY)}L${at(handX, handY)}`,
    // A line this short is drawn as a dot, by its round ends.
    hand: line(handX, handY, handX + 0.1, handY),
  };
}
