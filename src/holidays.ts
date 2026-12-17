import { toEC, toGC, hijriToGregorian, getHijriYear } from "./conversions.js";
import {
    confirmedIslamicHolidays,
    holidayInfo,
    HolidayTags,
    keyToTewsakMap,
    movableHolidays,
} from "./constants.js";
import { isEthiopianLeapYear, validateNumericInputs } from "./utils.js";
import {
    InvalidInputTypeError,
} from "./errors/errorHandler.js";
import { getMovableHoliday } from "./bahireHasab.js";
import type { Holiday, Lang, EthiopianDate } from './types.js';

interface FixedHoliday {
    month: number;
    day: number;
    tags: string[];
    /** First and last Ethiopian year (inclusive) the holiday was observed, if limited. */
    years?: [number, number];
}

interface IslamicOccurrence {
    gregorian: { year: number; month: number; day: number };
    ethiopian: EthiopianDate;
    /** True when the date is one Ethiopia actually observed (confirmedIslamicHolidays). */
    confirmed: boolean;
}

const fixedHolidays: Record<string, FixedHoliday> = {
    enkutatash: {
        month: 1,
        day: 1,
        tags: [HolidayTags.PUBLIC, HolidayTags.CULTURAL],
    },
    meskel: {
        month: 1,
        day: 17,
        tags: [HolidayTags.PUBLIC, HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
    },
    beherbehereseb: {
        month: 3,
        day: 29,
        tags: [HolidayTags.STATE, HolidayTags.MEMORIAL],
    },
    gena: {
        month: 4,
        day: 29,
        tags: [HolidayTags.PUBLIC, HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
    },
    timket: {
        month: 5,
        day: 11,
        tags: [HolidayTags.PUBLIC, HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
    },
    martyrsDay: {
        month: 6,
        day: 12,
        tags: [HolidayTags.STATE, HolidayTags.MEMORIAL],
    },
    adwa: { month: 6, day: 23, tags: [HolidayTags.PUBLIC, HolidayTags.STATE] },
    labour: { month: 8, day: 23, tags: [HolidayTags.PUBLIC, HolidayTags.STATE] },
    patriots: {
        month: 8,
        day: 27,
        tags: [HolidayTags.PUBLIC, HolidayTags.STATE],
    },
    // Ginbot 20 (May 28). A public holiday from 1992 until Proclamation
    // No. 1334/2024, so only Ethiopian years 1984-2016 have it.
    dergDownfall: {
        month: 9,
        day: 20,
        tags: [HolidayTags.PUBLIC, HolidayTags.STATE],
        years: [1984, 2016],
    },
};

// Genna stays on Julian December 25 (Gregorian January 7). After a leap year
// (Pagume 6), the new year starts a day later, so Genna moves to Tahsas 28.
function fixedHolidayDay(holidayKey: string, ethYear: number, rules: FixedHoliday): number {
    if (holidayKey === "gena" && isEthiopianLeapYear(ethYear - 1)) {
        return rules.day - 1;
    }
    return rules.day;
}

const ONE_DAY_MS = 86400000;

/** Hijri month and day of each Islamic holiday. */
const islamicHijriDates: Record<string, [number, number]> = {
    moulid: [3, 12],
    eidFitr: [10, 1],
    eidAdha: [12, 10],
};

// Same Islamic calendar as islamicFormatter, read in UTC so that UTC-midnight
// dates map to the right Gregorian day in every time zone.
const islamicUtcFormatter = new Intl.DateTimeFormat('en-TN-u-ca-islamic', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
});

function utcDate(year: number, month: number, day: number): Date {
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    return date;
}

function toGregorianParts(date: Date): { year: number; month: number; day: number } {
    return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

function parseIsoDate(iso: string): Date {
    const [year, month, day] = iso.split('-').map(Number);
    return utcDate(year, month, day);
}

const confirmedIslamicDates: Record<string, Date[]> = Object.fromEntries(
    Object.entries(confirmedIslamicHolidays).map(([key, dates]) => [key, dates.map(parseIsoDate)])
);

/**
 * Calculated (Intl Islamic calendar) Gregorian dates of the Islamic holidays
 * between start and end (inclusive), grouped by holiday key.
 */
function calculatedIslamicDates(start: Date, end: Date): Record<string, Date[]> {
    const found: Record<string, Date[]> = { moulid: [], eidFitr: [], eidAdha: [] };
    for (let t = start.getTime(); t <= end.getTime(); t += ONE_DAY_MS) {
        const date = new Date(t);
        let hMonth = 0;
        let hDay = 0;
        for (const { type, value } of islamicUtcFormatter.formatToParts(date)) {
            if (type === 'month') hMonth = parseInt(value, 10);
            else if (type === 'day') hDay = parseInt(value, 10);
        }
        for (const [key, [month, day]] of Object.entries(islamicHijriDates)) {
            if (hMonth === month && hDay === day) found[key].push(date);
        }
    }
    return found;
}

const islamicOccurrencesCache = new Map<number, Record<string, IslamicOccurrence[]>>();

/**
 * Finds every occurrence of each Islamic holiday in an Ethiopian year.
 *
 * Dates come from the Intl Islamic calendar. When Ethiopia's observed date for
 * an occurrence is known (confirmedIslamicHolidays, within 3 days of the
 * calculated one), it replaces the calculated date; otherwise the occurrence
 * is unconfirmed and its holiday gets the "estimated" tag.
 */
function islamicOccurrencesForYear(ethiopianYear: number): Record<string, IslamicOccurrence[]> {
    const cached = islamicOccurrencesCache.get(ethiopianYear);
    if (cached) return cached;

    // Search a few days past the year's edges: a confirmed date can move an
    // occurrence across the Ethiopian new year.
    const yearStart = toGC(ethiopianYear, 1, 1);
    const nextYearStart = toGC(ethiopianYear + 1, 1, 1);
    const start = new Date(utcDate(yearStart.year, yearStart.month, yearStart.day).getTime() - 5 * ONE_DAY_MS);
    const end = new Date(utcDate(nextYearStart.year, nextYearStart.month, nextYearStart.day).getTime() + 4 * ONE_DAY_MS);

    const calculated = calculatedIslamicDates(start, end);
    const result: Record<string, IslamicOccurrence[]> = {};
    for (const [key, dates] of Object.entries(calculated)) {
        const confirmed = confirmedIslamicDates[key] || [];
        result[key] = [];
        for (const date of dates) {
            const observed = confirmed.find(
                (c) => Math.abs(Math.round((c.getTime() - date.getTime()) / ONE_DAY_MS)) <= 3
            );
            const gregorian = toGregorianParts(observed ?? date);
            const ethiopian = toEC(gregorian.year, gregorian.month, gregorian.day);
            if (ethiopian.year === ethiopianYear) {
                result[key].push({ gregorian, ethiopian, confirmed: observed !== undefined });
            }
        }
    }
    islamicOccurrencesCache.set(ethiopianYear, result);
    return result;
}

function findAllIslamicOccurrences(ethiopianYear: number, holidayKey: string): IslamicOccurrence[] {
    // Copies, so callers can't change the cached values.
    return (islamicOccurrencesForYear(ethiopianYear)[holidayKey] || []).map((o) => ({
        gregorian: { ...o.gregorian },
        ethiopian: { ...o.ethiopian },
        confirmed: o.confirmed,
    }));
}

function islamicHoliday(key: string, data: IslamicOccurrence, lang: Lang): Holiday {
    const info = holidayInfo[key];
    const tags = [...movableHolidays[key].tags];
    if (!data.confirmed) tags.push(HolidayTags.ESTIMATED);
    return {
        key,
        tags,
        movable: true,
        name: info?.name?.[lang] || info?.name?.english,
        description: info?.description?.[lang] || info?.description?.english,
        ethiopian: data.ethiopian,
        gregorian: data.gregorian,
    };
}

/**
 * Finds the start and end dates of a specific Hijri month that falls within an Ethiopian year.
 * @param {number} ethiopianYear - The Ethiopian year.
 * @param {number} hijriMonth - The Hijri month to find (e.g., 9 for Ramadan).
 * @returns {Array<{start: Kenat, end: Kenat}>} An array of start/end date ranges.
 */
export function findHijriMonthRanges(ethiopianYear: number, hijriMonth: number): { start: EthiopianDate; end: EthiopianDate }[] {
    const startGregorianYear = toGC(ethiopianYear, 1, 1).year;
    const endGregorianYear = toGC(ethiopianYear, 13, 5).year;
    const ranges: { start: EthiopianDate; end: EthiopianDate }[] = [];

    const findRangeInGregorianYear = (gYear: number) => {
        const hijriYearAtStart = getHijriYear(new Date(gYear, 0, 1))!;
        const hijriYearsToCheck = [
            hijriYearAtStart - 1,
            hijriYearAtStart,
            hijriYearAtStart + 1,
        ];

        for (const hYear of hijriYearsToCheck) {
            const startDateGregorian = hijriToGregorian(hYear, hijriMonth, 1, gYear);
            if (!startDateGregorian) continue;

            const nextMonth = hijriMonth === 12 ? 1 : hijriMonth + 1;
            const nextYear = hijriMonth === 12 ? hYear + 1 : hYear;
            let endDateGregorian: Date;

            const endDateCandidate =
                hijriToGregorian(nextYear, nextMonth, 1, gYear) ||
                hijriToGregorian(nextYear, nextMonth, 1, gYear + 1);
            if (endDateCandidate) {
                endDateGregorian = new Date(endDateCandidate.getTime() - 86400000);
            } else {
                continue;
            }

            const startEC = toEC(
                startDateGregorian.getFullYear(),
                startDateGregorian.getMonth() + 1,
                startDateGregorian.getDate()
            );
            const endEC = toEC(
                endDateGregorian.getFullYear(),
                endDateGregorian.getMonth() + 1,
                endDateGregorian.getDate()
            );

            if (startEC.year === ethiopianYear || endEC.year === ethiopianYear) {
                ranges.push({
                    start: startEC,
                    end: endEC,
                });
            }
        }
    };

    findRangeInGregorianYear(startGregorianYear);
    if (startGregorianYear !== endGregorianYear) {
        findRangeInGregorianYear(endGregorianYear);
    }

    const uniqueRanges = Array.from(new Map(ranges.map(item => [`${item.start.year}/${item.start.month}/${item.start.day}`, item])).values());
    return uniqueRanges;
}

const getAllMoulidDates = (year: number) => findAllIslamicOccurrences(year, "moulid");
const getAllEidFitrDates = (year: number) => findAllIslamicOccurrences(year, "eidFitr");
const getAllEidAdhaDates = (year: number) => findAllIslamicOccurrences(year, "eidAdha");

export function getHoliday(holidayKey: string, ethYear: number, options: { lang?: Lang } = {}): Holiday | null {
    validateNumericInputs("getHoliday", { ethYear });
    const { lang = "amharic" } = options;

    const info = holidayInfo[holidayKey];
    if (!info) return null;

    const name = info?.name?.[lang] || info?.name?.english;
    const description = info?.description?.[lang] || info?.description?.english;

    if (fixedHolidays[holidayKey]) {
        const rules = fixedHolidays[holidayKey];
        if (rules.years && (ethYear < rules.years[0] || ethYear > rules.years[1])) {
            return null;
        }
        return {
            key: holidayKey,
            tags: rules.tags,
            movable: false,
            name,
            description,
            ethiopian: { year: ethYear, month: rules.month, day: fixedHolidayDay(holidayKey, ethYear, rules) },
        };
    }

    const tewsakKey = keyToTewsakMap[holidayKey];
    if (tewsakKey) {
        const date = getMovableHoliday(tewsakKey, ethYear);
        return {
            key: holidayKey,
            tags: movableHolidays[holidayKey].tags,
            movable: true,
            name,
            description,
            ethiopian: date,
            gregorian: toGC(date.year, date.month, date.day),
        };
    }

    let muslimDateData: IslamicOccurrence | undefined;
    if (holidayKey === "eidFitr") muslimDateData = getAllEidFitrDates(ethYear)[0];
    else if (holidayKey === "eidAdha")
        muslimDateData = getAllEidAdhaDates(ethYear)[0];
    else if (holidayKey === "moulid")
        muslimDateData = getAllMoulidDates(ethYear)[0];

    if (muslimDateData) {
        return islamicHoliday(holidayKey, muslimDateData, lang);
    }

    return null;
}

export function getHolidaysInMonth(ethYear: number, ethMonth: number, options: { lang?: Lang; filter?: string | string[] | null } = {}): Holiday[] {
    validateNumericInputs("getHolidaysInMonth", { ethYear, ethMonth });
    if (ethMonth < 1 || ethMonth > 13) {
        throw new InvalidInputTypeError(
            "getHolidaysInMonth",
            "ethMonth",
            "number between 1 and 13",
            ethMonth
        );
    }
    const { lang = "amharic", filter = null } = options;

    const allHolidaysForMonth: Holiday[] = [];
    const allHolidayKeys = Object.keys(holidayInfo);

    allHolidayKeys.forEach((key) => {
        const holiday = getHoliday(key, ethYear, { lang });
        if (holiday && holiday.ethiopian.month === ethMonth) {
            allHolidaysForMonth.push(holiday);
        }
    });

    // Handle cases where Islamic holidays occur twice
    const muslimHolidays = [
        ...getAllMoulidDates(ethYear).map((d) => ({ ...d, key: "moulid" })),
        ...getAllEidFitrDates(ethYear).map((d) => ({ ...d, key: "eidFitr" })),
        ...getAllEidAdhaDates(ethYear).map((d) => ({ ...d, key: "eidAdha" })),
    ];

    muslimHolidays.forEach((data) => {
        if (data.ethiopian.month === ethMonth) {
            const holidayObj = islamicHoliday(data.key, data, lang);
            // Avoid duplicates from the getHoliday call
            if (
                !allHolidaysForMonth.some(
                    (h) =>
                        JSON.stringify(h.ethiopian) === JSON.stringify(holidayObj.ethiopian)
                )
            ) {
                allHolidaysForMonth.push(holidayObj);
            }
        }
    });

    const filterTags = filter
        ? Array.isArray(filter)
            ? filter
            : [filter]
        : null;

    const finalHolidays = filterTags
        ? allHolidaysForMonth.filter((holiday) =>
            holiday.tags.some((tag) => filterTags.includes(tag))
        )
        : allHolidaysForMonth;

    finalHolidays.sort((a, b) => a.ethiopian.day - b.ethiopian.day);
    return finalHolidays;
}

export function getHolidaysForYear(ethYear: number, options: { lang?: Lang; filter?: string | string[] | null } = {}): Holiday[] {
    validateNumericInputs("getHolidaysForYear", { ethYear });
    const { lang = "amharic", filter = null } = options;

    const allHolidaysForYear: Holiday[] = [];

    // Process all fixed and Christian movable holidays
    const singleOccurrenceKeys = Object.keys(fixedHolidays).concat(
        Object.keys(keyToTewsakMap)
    );
    singleOccurrenceKeys.forEach((key) => {
        const holiday = getHoliday(key, ethYear, { lang });
        if (holiday) {
            allHolidaysForYear.push(holiday);
        }
    });

    // Process all occurrences of Islamic holidays
    const addMuslimHolidays = (key: string, dateArray: IslamicOccurrence[]) => {
        dateArray.forEach((data) => {
            allHolidaysForYear.push(islamicHoliday(key, data, lang));
        });
    };

    addMuslimHolidays("moulid", getAllMoulidDates(ethYear));
    addMuslimHolidays("eidFitr", getAllEidFitrDates(ethYear));
    addMuslimHolidays("eidAdha", getAllEidAdhaDates(ethYear));

    const filterTags = filter
        ? Array.isArray(filter)
            ? filter
            : [filter]
        : null;

    const finalHolidays = filterTags
        ? allHolidaysForYear.filter((holiday) =>
            holiday.tags.some((tag) => filterTags.includes(tag))
        )
        : allHolidaysForYear;

    finalHolidays.sort((a, b) => {
        if (a.ethiopian.month !== b.ethiopian.month) {
            return a.ethiopian.month - b.ethiopian.month;
        }
        return a.ethiopian.day - b.ethiopian.day;
    });

    return finalHolidays;
}
