import { InvalidEthiopianDateError, InvalidGregorianDateError, KenatError } from './errors/errorHandler.js'
import { gregorianToHijri, hijriToGregorian as ummAlQuraToGregorian } from './hijri.js';
import { getGregorianDateOfEthiopianNewYear, validateNumericInputs } from './utils.js';
import { isEthiopianLeapYear } from './utils.js';
import type { EthiopianDate, GregorianDate } from './types.js';

/**
 * Converts an Ethiopian date to its corresponding Gregorian date.
 *
 * @param {number} ethYear - The Ethiopian year.
 * @param {number} ethMonth - The Ethiopian month (1-13).
 * @param {number} ethDay - The Ethiopian day of the month.
 * @returns {{ year: number, month: number, day: number }} The equivalent Gregorian date.
 * @throws {InvalidInputTypeError} If any input is not a number.
 * @throws {InvalidEthiopianDateError} If the provided Ethiopian date is invalid.
 */
export function toGC(ethYear: number, ethMonth: number, ethDay: number): GregorianDate {
  // 1. Validate input types first
  validateNumericInputs('toGC', { ethYear, ethMonth, ethDay });

  // 2. Validate date range
  if (ethMonth < 1 || ethMonth > 13) {
    throw new InvalidEthiopianDateError(ethYear, ethMonth, ethDay)
  }
  const maxDay = ethMonth === 13 ? (isEthiopianLeapYear(ethYear) ? 6 : 5) : 30
  if (ethDay < 1 || ethDay > maxDay) {
    throw new InvalidEthiopianDateError(ethYear, ethMonth, ethDay)
  }

  // 3. Perform conversion
  const newYear = getGregorianDateOfEthiopianNewYear(ethYear)
  const daysSinceNewYear = (ethMonth - 1) * 30 + ethDay - 1
  const date = new Date(0)
  date.setUTCFullYear(newYear.gregorianYear, newYear.month - 1, newYear.day + daysSinceNewYear)
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() }
}


/**
 * Converts a Gregorian date to the Ethiopian calendar (EC) date.
 *
 * @param {number} gYear - The Gregorian year (e.g., 2024).
 * @param {number} gMonth - The Gregorian month (1-12).
 * @param {number} gDay - The Gregorian day of the month (1-31).
 * @returns {{ year: number, month: number, day: number }} The corresponding Ethiopian calendar date.
 * @throws {InvalidInputTypeError} If any input is not a number.
 * @throws {InvalidGregorianDateError} If the input date is invalid or falls before the Ethiopian era (year 1).
 */
export function toEC(gYear: number, gMonth: number, gDay: number): EthiopianDate {
  // 1. Validate input types first
  validateNumericInputs('toEC', { gYear, gMonth, gDay });

  // 2. Validate the date. Any valid Gregorian date from the start of the
  //    Ethiopian era (Meskerem 1, year 1) onward works: the Ethiopian calendar
  //    repeats every four years, so there is no 1900-2100 limit.
  //    setUTCFullYear (unlike Date.UTC) does not map years 0-99 to 1900-1999.
  const inputDate = new Date(0)
  inputDate.setUTCFullYear(gYear, gMonth - 1, gDay)
  const isValidDate =
    inputDate.getUTCFullYear() === gYear &&
    inputDate.getUTCMonth() === gMonth - 1 &&
    inputDate.getUTCDate() === gDay

  if (!isValidDate || inputDate.getTime() < ethiopianEraStart().getTime()) {
    throw new InvalidGregorianDateError(gYear, gMonth, gDay)
  }

  // 3. Perform conversion
  const oneDay = 86400000
  const oneYear = 365 * oneDay
  const fourYears = 1461 * oneDay
  const baseDate = new Date(Date.UTC(1971, 8, 12))
  const diff = inputDate.getTime() - baseDate.getTime()
  const fourYearCycles = Math.floor(diff / fourYears)
  let remainingYears = Math.floor((diff - fourYearCycles * fourYears) / oneYear)

  if (remainingYears === 4) remainingYears = 3

  const remainingMonths = Math.floor(
    (diff - fourYearCycles * fourYears - remainingYears * oneYear) / (30 * oneDay)
  )

  const remainingDays = Math.floor(
    (diff - fourYearCycles * fourYears - remainingYears * oneYear - remainingMonths * 30 * oneDay) / oneDay
  )

  const ethYear = 1964 + fourYearCycles * 4 + remainingYears
  const month = remainingMonths + 1
  const day = remainingDays + 1

  return { year: ethYear, month, day }
}

let eraStart: Date | null = null

/** Gregorian date (UTC) of Meskerem 1, year 1: the first day toEC accepts. */
function ethiopianEraStart(): Date {
  if (!eraStart) {
    const { year, month, day } = toGC(1, 1, 1)
    eraStart = new Date(0)
    eraStart.setUTCFullYear(year, month - 1, day)
  }
  return eraStart
}

/**
 * Converts an Ethiopian date to a Gregorian Calendar JavaScript Date object (UTC).
 *
 * @param {number} ethYear - The Ethiopian year.
 * @param {number} ethMonth - The Ethiopian month (1-based).
 * @param {number} ethDay - The Ethiopian day.
 * @returns {Date} A JavaScript Date object representing the equivalent Gregorian date in UTC.
 */
export function toGCDate(ethYear: number, ethMonth: number, ethDay: number): Date {
  const { year, month, day } = toGC(ethYear, ethMonth, ethDay);
  return new Date(Date.UTC(year, month - 1, day));
}

/**
 * Converts a JavaScript Date object to the Ethiopian Calendar (EC) date representation.
 *
 * @param {Date} dateObj - The JavaScript Date object to convert.
 * @returns {*} The Ethiopian Calendar date, as returned by the `toEC` function.
 */
export function fromDateToEC(dateObj: Date): EthiopianDate {
  return toEC(
    dateObj.getFullYear(),
    dateObj.getMonth() + 1,
    dateObj.getDate()
  );
}

// muslim conversions

/**
 * Intl formatter for the runtime's ICU `islamic` calendar. Kept for backward
 * compatibility only: Kenat's Hijri dates and Islamic holidays come from the
 * Umm al-Qura table in `hijri.ts`, which gives the same answer on every runtime.
 */
export const islamicFormatter = new Intl.DateTimeFormat('en-TN-u-ca-islamic', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
});

/**
 * Get the Hijri (Umm al-Qura) year of a Gregorian date.
 * @param {Date} date - Uses the date's local calendar day.
 * @returns {number} hijri year
 */
export function getHijriYear(date: Date): number | null {
  return gregorianToHijri(date).year;
}

/**
 * Gregorian date of a Hijri (Umm al-Qura) date, if it falls in the given Gregorian year.
 * Kept for backward compatibility; see `hijriToGregorian` in hijri.ts (exported from the
 * package entry point) for the full API.
 *
 * @param {number} hYear - Hijri year (e.g., 1445)
 * @param {number} hMonth - Hijri month (1–12)
 * @param {number} hDay - Hijri day (1–30)
 * @param {number} gregorianYear - Target Gregorian year to restrict the result to
 * @returns {Date|null} Gregorian Date object (local midnight) or null if not found
 */
export function hijriToGregorian(hYear: number, hMonth: number, hDay: number, gregorianYear: number): Date | null {
  let g: GregorianDate;
  try {
    g = ummAlQuraToGregorian(hYear, hMonth, hDay);
  } catch (e) {
    if (e instanceof KenatError) return null;
    throw e;
  }
  return g.year === gregorianYear ? new Date(g.year, g.month - 1, g.day) : null;
}
