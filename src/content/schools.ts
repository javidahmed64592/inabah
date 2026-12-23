/** The schools of law, in the order the app offers them. */
export const schools = ["hanafi"] as const;
export type School = (typeof schools)[number];
