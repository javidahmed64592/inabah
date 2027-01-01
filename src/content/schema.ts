// The shape of the content files in this folder. The TypeScript types come
// from these schemas, so the types and the checks can't drift apart.
//
// zod is a development dependency: the app imports only the types from here
// (`import type`), and the content is checked in CI, not on the phone.

import { z } from "zod";

import { schools } from "./schools";

/** Where something was taken from. */
export const sourceSchema = z.strictObject({
  /** What kind of source: a hadith needs a grading. */
  type: z.enum(["quran", "hadith", "scholarly"]),
  /** The source's name, such as "Tanzil Quran Text (Uthmani, Version 1.1)". */
  name: z.string().trim().min(1),
  /** Where anyone can see the source. */
  url: z.url({ protocol: /^https$/ }),
  /** Where in the source, such as "2:255" or "Sahih al-Bukhari 757". */
  reference: z.string().trim().min(1),
});
export type Source = z.infer<typeof sourceSchema>;

/** A hadith's grading, and who graded it. */
export const gradingSchema = z.strictObject({
  grade: z.string().trim().min(1),
  by: z.string().trim().min(1),
});
export type Grading = z.infer<typeof gradingSchema>;

/**
 * Whether a text has been checked. Only the owner sets `reviewed`, after a
 * named reviewer approves it, so `reviewed` says who and when.
 */
export const reviewStatuses = ["draft", "reviewed"] as const;
export type ReviewStatus = (typeof reviewStatuses)[number];

/**
 * A text that can be wrong on its own, with its own review status: the
 * Arabic may be approved while its transliteration is still a draft.
 */
export const reviewedTextSchema = z
  .strictObject({
    text: z.string().trim().min(1),
    status: z.enum(reviewStatuses),
    /** The reviewer who approved it, when `reviewed`. */
    reviewedBy: z.string().trim().min(1).optional(),
    /** When they approved it, as YYYY-MM-DD, when `reviewed`. */
    reviewedOn: z.iso.date().optional(),
    /** Where this text comes from, if not from its item's source. */
    source: sourceSchema.optional(),
  })
  .superRefine((value, context) => {
    if (value.status === "reviewed") {
      for (const field of ["reviewedBy", "reviewedOn"] as const) {
        if (value[field] == null) {
          context.addIssue({
            code: "custom",
            path: [field],
            message: "a reviewed text needs reviewedBy and reviewedOn",
          });
        }
      }
    } else if (value.reviewedBy != null || value.reviewedOn != null) {
      context.addIssue({
        code: "custom",
        path: ["status"],
        message: "a draft has no reviewedBy or reviewedOn",
      });
    }
  });
export type ReviewedText = z.infer<typeof reviewedTextSchema>;

const idSchema = z
  .string()
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    "an id is lowercase letters and numbers, joined by hyphens",
  );

/** Words said in the prayer or a guide: a Qur'an passage, a dua or a dhikr. */
export const lineSchema = z
  .strictObject({
    id: idSchema,
    arabic: reviewedTextSchema,
    transliteration: reviewedTextSchema,
    /** The meaning in English. */
    meaning: reviewedTextSchema,
    /** Where the Arabic comes from. */
    source: sourceSchema,
    /** Needed when the source is a hadith. */
    grading: gradingSchema.optional(),
  })
  .superRefine((line, context) => {
    if (line.source.type === "hadith" && line.grading == null) {
      context.addIssue({
        code: "custom",
        path: ["grading"],
        message: "a line from a hadith needs its grading",
      });
    }
    if (line.source.type !== "hadith" && line.grading != null) {
      context.addIssue({
        code: "custom",
        path: ["grading"],
        message: "only a line from a hadith has a grading",
      });
    }
  });
export type Line = z.infer<typeof lineSchema>;

/** A file of lines. */
export const linesFileSchema = z.array(lineSchema);

/** A line said in a step, how many times, and when. */
export const lineUseSchema = z.strictObject({
  line: idSchema,
  /** How many times it is said; once if not given. */
  repeat: z.int().min(1).optional(),
  /** When it is said, such as "as you bow". */
  cue: reviewedTextSchema.optional(),
});
export type LineUse = z.infer<typeof lineUseSchema>;

/**
 * The positions of the prayer. Plain `standing` has the arms at the sides.
 * Each has a drawing (`PrayerFigure`).
 */
export const positions = [
  "standing-hands-raised",
  "standing-hands-folded",
  "standing",
  "bowing",
  "prostrating",
  "sitting",
  "sitting-head-right",
  "sitting-head-left",
] as const;
export type Position = (typeof positions)[number];

/** One step of a part of a prayer. */
export const partStepSchema = z.strictObject({
  id: idSchema,
  position: z.enum(positions),
  title: z.string().trim().min(1),
  instruction: reviewedTextSchema,
  lines: z.array(lineUseSchema),
});
export type PartStep = z.infer<typeof partStepSchema>;

/**
 * Steps that prayers share, such as bowing and prostrating. Each is written
 * once, however many rakahs and prayers it is in.
 */
export const prayerPartSchema = z.strictObject({
  id: idSchema,
  /** Where the way of praying comes from. */
  source: sourceSchema,
  steps: z.array(partStepSchema).min(1),
});
export type PrayerPart = z.infer<typeof prayerPartSchema>;

/** A part of a prayer, and the rakah it is in. */
export const partUseSchema = z.strictObject({
  part: idSchema,
  /** From 1, or `closing` after the last rakah. */
  rakah: z.union([z.int().min(1), z.literal("closing")]),
});
export type PartUse = z.infer<typeof partUseSchema>;

/** A prayer, as an ordered list of parts. */
export const prayerSchema = z.strictObject({
  id: idSchema,
  title: z.string().trim().min(1),
  /** Where its number of rakahs comes from. */
  source: sourceSchema,
  parts: z.array(partUseSchema).min(1),
});
export type PrayerOutline = z.infer<typeof prayerSchema>;

/** A step in its place in a prayer. */
export type PrayerStep = PartStep & Pick<PartUse, "rakah">;

/** A prayer with its parts put together; see `prayerSteps()`. */
export type Prayer = Omit<PrayerOutline, "parts"> & { steps: PrayerStep[] };

/** A file of one school's prayers. */
export const prayersFileSchema = z.strictObject({
  school: z.enum(schools),
  /** What the prayers are put together from. */
  parts: z.array(prayerPartSchema),
  prayers: z.array(prayerSchema),
});
export type PrayersFile = z.infer<typeof prayersFileSchema>;

/** One step of a guide. */
export const guideStepSchema = z.strictObject({
  id: idSchema,
  title: z.string().trim().min(1),
  instruction: reviewedTextSchema,
  /** How many times it is done, if the guide gives a number. */
  times: z.int().min(1).optional(),
  lines: z.array(lineUseSchema),
});
export type GuideStep = z.infer<typeof guideStepSchema>;

/** A guide to something done around the prayer, such as wudu. */
export const guideSchema = z.strictObject({
  id: idSchema,
  title: z.string().trim().min(1),
  source: sourceSchema,
  steps: z.array(guideStepSchema).min(1),
});
export type Guide = z.infer<typeof guideSchema>;

/** A file of one school's guides. */
export const guidesFileSchema = z.strictObject({
  school: z.enum(schools),
  guides: z.array(guideSchema),
});
export type GuidesFile = z.infer<typeof guidesFileSchema>;

/**
 * The full text of the Qur'an, or a translation of it, made from its source
 * file by scripts/build-quran.js. `verbatim` means that it is copied from a
 * public, trusted source, and that a test shows it matches exactly, so it
 * needs no named reviewer. Only these files can have it: a text written for
 * this app is a `draft` until it is reviewed.
 */
export const quranTextSchema = z.strictObject({
  status: z.literal("verbatim"),
  /** The source file's own notice, line by line, kept as its terms ask. */
  notice: z.array(z.string()).min(1),
  /** The verses of each surah, in order. */
  surahs: z
    .array(z.array(z.string().trim().min(1)).min(1))
    .length(114)
    .refine((surahs) => surahs.flat().length === 6236, "not 6,236 verses"),
});
export type QuranText = z.infer<typeof quranTextSchema>;

const quranSourceSchema = z.strictObject({
  name: z.string().trim().min(1),
  version: z.string().trim().min(1),
  url: z.url({ protocol: /^https$/ }),
  /** What the app shows to credit it, with any notice its terms ask for. */
  credit: z.string().trim().min(1),
});

/** Where the Qur'an's text and translation come from. */
export const quranSourcesSchema = z.strictObject({
  arabic: quranSourceSchema,
  translation: quranSourceSchema,
});
