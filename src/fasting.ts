import { getBahireHasab } from './bahireHasab.js';
import { findHijriMonthRanges } from './holidays.js';
import { addDays, diffInDays } from './dayArithmetic.js';
import { confirmedIslamicHolidays, fastingInfo, FastingKeys } from './constants.js';
import { toEC, toGC } from './conversions.js';
import { getWeekday, getEthiopianDaysInMonth, isEthiopianLeapYear, validateNumericInputs, validateEthiopianDateObject } from './utils.js';
import type { EthiopianDate, Lang, DateRange } from './types.js';

/** Days from Fasika to the first and last day of each part of Great Lent. */
const lentParts: Record<string, [number, number]> = {
    [FastingKeys.TSOME_HIRKAL]: [-55, -48],
    [FastingKeys.TSOME_ARBA]: [-47, -8],
    [FastingKeys.HIMAMAT]: [-7, -1],
};

/**
 * Calculates the start and end dates of a specific fasting period for a given year.
 * @param {string} fastKey - One of FastingKeys (e.g. 'ABIY_TSOME', 'TSOME_HIRKAL', 'TSOME_ARBA', 'HIMAMAT', 'TSOME_HAWARYAT',
 *   'TSOME_NEBIYAT', 'GAHAD', 'GAHAD_GENNA', 'NINEVEH', 'FILSETA', 'TSOME_TSIGE', 'RAMADAN').
 * @param {number} ethiopianYear - The Ethiopian year.
 * @returns {{start: object, end: object}|null} An object with start and end PLAIN date objects.
 */
export function getFastingPeriod(fastKey: string, ethiopianYear: number): DateRange | null {
    const bh = getBahireHasab(ethiopianYear);

    switch (fastKey) {
        case FastingKeys.ABIY_TSOME: {
            const start = bh.movableFeasts.abiyTsome?.ethiopian;
            const fasika = bh.movableFeasts.fasika?.ethiopian;
            if (start && fasika) {
                // The 55-day Lent runs through the Saturday before Fasika.
                return { start, end: addDays(fasika, -1) };
            }
            return null;
        }

        case FastingKeys.TSOME_HAWARYAT: {
            const start = bh.movableFeasts.tsomeHawaryat?.ethiopian;
            const end: EthiopianDate = { year: ethiopianYear, month: 11, day: 4 };
            if (start) {
                return { start, end };
            }
            return null;
        }

        case FastingKeys.NINEVEH: {
            const start = bh.movableFeasts.nineveh?.ethiopian;
            if (start) {
                const end = addDays(start, 2);
                return { start, end };
            }
            return null;
        }

        case FastingKeys.TSOME_NEBIYAT: {
            const start: EthiopianDate = { year: ethiopianYear, month: 3, day: 15 };
            // Ends on the eve of Genna, which falls on Tahsas 28 (not 29) in the
            // year after a leap year, so the fast then ends on Tahsas 27.
            const endDay = isEthiopianLeapYear(ethiopianYear - 1) ? 27 : 28;
            const end: EthiopianDate = { year: ethiopianYear, month: 4, day: endDay };
            return { start, end };
        }

        case FastingKeys.FILSETA: {
            // Nehase 1 to Nehase 15; the Feast of the Assumption is Nehase 16.
            const start: EthiopianDate = { year: ethiopianYear, month: 12, day: 1 };
            const end: EthiopianDate = { year: ethiopianYear, month: 12, day: 15 };
            return { start, end };
        }

        case FastingKeys.TSOME_HIRKAL:
        case FastingKeys.TSOME_ARBA:
        case FastingKeys.HIMAMAT: {
            // Great Lent's 55 days: Tsome Hirkal (8), Tsome Arba (40), Himamat (7).
            const fasika = bh.movableFeasts.fasika?.ethiopian;
            if (!fasika) return null;
            const [first, last] = lentParts[fastKey];
            return { start: addDays(fasika, first), end: addDays(fasika, last) };
        }

        case FastingKeys.TSOME_TSIGE: {
            // Optional fast, Meskerem 26 to Hidar 6.
            return {
                start: { year: ethiopianYear, month: 1, day: 26 },
                end: { year: ethiopianYear, month: 3, day: 6 },
            };
        }

        case FastingKeys.RAMADAN: {
            const ranges = findHijriMonthRanges(ethiopianYear, 9);
            return ranges.length > 0 ? alignRamadanEndWithConfirmedEid(ranges[0]) : null;
        }

        case FastingKeys.GAHAD: {
            // The eve of Timket (Tir 11), kept as a fast day every year.
            return {
                start: { year: ethiopianYear, month: 5, day: 10 },
                end: { year: ethiopianYear, month: 5, day: 10 },
            };
        }

        case FastingKeys.GAHAD_GENNA: {
            // The eve of Genna, every year (also the last day of Tsome Nebiyat).
            const day = gennaDay(ethiopianYear) - 1;
            return {
                start: { year: ethiopianYear, month: 4, day },
                end: { year: ethiopianYear, month: 4, day },
            };
        }

        default:
            return null;
    }
}


const ONE_DAY_MS = 86400000;

function utcTime({ year, month, day }: { year: number; month: number; day: number }): number {
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    return date.getTime();
}

/**
 * Ramadan ends the day before Eid al-Fitr. If Ethiopia's observed Eid date is
 * known (and within 3 days of the calculated one), end the fast the day before it.
 */
function alignRamadanEndWithConfirmedEid(period: DateRange): DateRange {
    const end = toGC(period.end.year, period.end.month, period.end.day);
    const calculatedEid = utcTime(end) + ONE_DAY_MS;
    for (const iso of confirmedIslamicHolidays.eidFitr || []) {
        const [y, m, d] = iso.split('-').map(Number);
        const eid = utcTime({ year: y, month: m, day: d });
        if (Math.abs(Math.round((eid - calculatedEid) / ONE_DAY_MS)) <= 3) {
            const last = new Date(eid - ONE_DAY_MS);
            return {
                start: period.start,
                end: toEC(last.getUTCFullYear(), last.getUTCMonth() + 1, last.getUTCDate()),
            };
        }
    }
    return period;
}

/** Genna is Tahsas 29, or Tahsas 28 in the year after a leap year. */
function gennaDay(year: number): number {
    return isEthiopianLeapYear(year - 1) ? 28 : 29;
}

/**
 * Genna, Timket (Tir 11) and Meskel (Meskerem 17) are feasts: when they fall on
 * a Wednesday or Friday, the weekly fast is not kept that day.
 */
function isFeastThatCancelsWeeklyFast({ year, month, day }: EthiopianDate): boolean {
    return (month === 4 && day === gennaDay(year))
        || (month === 5 && day === 11)
        || (month === 1 && day === 17);
}

/**
 * Returns fasting information (names, descriptions, period) for a given fast and year.
 * @param {string} fastKey - One of FastingKeys
 * @param {number} ethiopianYear
 * @param {{lang?: 'amharic'|'english'}} options
 * @returns {{ key: string, name: string, description: string, period: { start: object, end: object } } | null}
 */
export function getFastingInfo(fastKey: string, ethiopianYear: number, options: { lang?: Lang } = {}) {
    validateNumericInputs('getFastingInfo', { ethiopianYear });
    const { lang = 'amharic' } = options;
    const info = fastingInfo[fastKey];
    if (!info) return null;

    const name = info?.name?.[lang] || info?.name?.english;
    const description = info?.description?.[lang] || info?.description?.english;
    // TSOME_DIHENET is a weekly fast (Wed/Fri) with an exception; it doesn't have a single contiguous period.
    if (fastKey === FastingKeys.TSOME_DIHENET) {
        return {
            key: fastKey,
            name,
            description,
            tags: info.tags,
            period: null,
        };
    }

    const period = getFastingPeriod(fastKey, ethiopianYear);
    if (!period) return null;

    return {
        key: fastKey,
        name,
        description,
        tags: info.tags,
        period,
    };
}

/**
 * Checks if a given Ethiopian date is an Orthodox weekly fasting day (Tsome Dihnet).
 * Rules:
 * - Fasting occurs every Wednesday and Friday.
 * - Exception: for the 50 days after Easter (Fasika) up to and including Pentecost (Paraclete),
 *   Wednesdays and Fridays are NOT considered fasting days.
 * - Exception: Genna, Timket and Meskel are not fasting days when they fall on a Wednesday or Friday.
 *
 * @param {{year:number, month:number, day:number}} etDate - Ethiopian date object.
 * @returns {boolean} true if it's a fasting day, false otherwise.
 */
function isTsomeDihnetFastDay(etDate: EthiopianDate): boolean {
    validateEthiopianDateObject(etDate, 'isTsomeDihnetFastDay', 'etDate');

    const weekday = getWeekday(etDate); // 0=Sun ... 6=Sat
    const isWedOrFri = (weekday === 3 || weekday === 5);
    if (!isWedOrFri) return false;

    // Genna, Timket and Meskel are feasts: when they fall on a Wednesday or
    // Friday the weekly fast is not kept that day.
    if (isFeastThatCancelsWeeklyFast(etDate)) return false;

    // Get Easter (Fasika) for the year and apply 50-day exception window
    const bh = getBahireHasab(etDate.year);
    const fasika = bh?.movableFeasts?.fasika?.ethiopian;
    const paraclete = bh?.movableFeasts?.paraclete?.ethiopian;
    if (!fasika || !paraclete) {
        // If for some reason we cannot compute the window, default to standard Wed/Fri fasting.
        return true;
    }

    const daysFromEaster = diffInDays(etDate, fasika);
    const inPentecostSeason = daysFromEaster >= 1 && diffInDays(etDate, paraclete) <= 0;
    return !inPentecostSeason;
}

// (no export) private helper only

/**
 * Return an array of day numbers in the given Ethiopian month that belong to a fasting period.
 * For TSOME_DIHENET, it returns all Wednesdays and Fridays excluding the 50-day period after Easter (through Pentecost)
 * and Genna/Timket/Meskel.
 * For fixed/range fasts, it returns the days intersecting the fast period.
 *
 * @param {string} fastKey - One of FastingKeys
 * @param {number} year - Ethiopian year
 * @param {number} month - Ethiopian month (1-13)
 * @returns {number[]}
 */
export function getFastingDays(fastKey: string, year: number, month: number): number[] {
    validateNumericInputs('getFastingDays', { year, month });
    const daysInMonth = getEthiopianDaysInMonth(year, month);

    if (fastKey === FastingKeys.TSOME_DIHENET) {
        const out: number[] = [];
        for (let d = 1; d <= daysInMonth; d++) {
            if (isTsomeDihnetFastDay({ year, month, day: d })) out.push(d);
        }
        return out;
    }

    // For other fasts: compute period and intersect with the month
    const period = getFastingPeriod(fastKey, year);
    if (!period) return [];

    const startYearMonth = { y: period.start.year, m: period.start.month };
    const endYearMonth = { y: period.end.year, m: period.end.month };

    // If the month is completely outside, return []
    const before = (year < startYearMonth.y) || (year === startYearMonth.y && month < startYearMonth.m);
    const after = (year > endYearMonth.y) || (year === endYearMonth.y && month > endYearMonth.m);
    if (before || after) return [];

    const startDay = (year === period.start.year && month === period.start.month) ? period.start.day : 1;
    const endDay = (year === period.end.year && month === period.end.month) ? period.end.day : daysInMonth;
    const result: number[] = [];
    for (let d = startDay; d <= endDay; d++) result.push(d);
    return result;
}
