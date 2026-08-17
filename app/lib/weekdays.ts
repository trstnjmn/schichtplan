export const WEEKDAYS_DISPLAY: readonly string[] = [
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag",
  "Sonntag",
];

export const WEEKDAYS_DATE_MAPPING: readonly string[] = [
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag",
  "Sonntag",
];

export const GET_DAY_TO_INDEX: { [key: number]: number } = {
  0: 6, // Sonntag
  1: 0, // Montag
  2: 1, // Dienstag
  3: 2, // Mittwoch
  4: 3, // Donnerstag
  5: 4, // Freitag
  6: 5, // Samstag
};
