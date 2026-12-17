/**
 * Hijri (Islamic) calendar support based on the Umm al-Qura calendar.
 *
 * The same month table is embedded in every Kenat port, so all of them show the
 * same Hijri date for a given day. It covers 1 Muharram 1343 AH (1 August 1924)
 * to the end of 1500 AH (October 2077). Outside that range the tabular
 * (arithmetic) Islamic calendar is used.
 *
 * The real start of a Hijri month depends on moon sighting and can differ from
 * Umm al-Qura by a day or two locally. Every function takes an optional
 * `adjustment` (-2..2): the number of days to shift the Hijri calendar by. With
 * `adjustment = -1` the Hijri date shown for a day is the previous day's Umm
 * al-Qura date (the month starts one day later).
 */
import { InvalidInputTypeError, KenatError } from './errors/errorHandler.js';
import { toEC, toGC } from './conversions.js';
import type { EthiopianDate, GregorianDate, HijriDate } from './types.js';

export const UMM_AL_QURA_FIRST_YEAR = 1343;
export const UMM_AL_QURA_LAST_YEAR = 1500;

/**
 * One digit per month from Muharram 1343 to Dhu al-Hijjah 1500: month length - 28
 * (so 1 = 29 days, 2 = 30 days; a few early months are 28 or 31 days long).
 * The first month starts on 1 August 1924.
 */
const UMM_AL_QURA_MONTH_LENGTHS = [
    '212212220222112121212121212131202212112212211221112212212211212121221130212121222032121211212212',
    '212121112212212121212121212212122112121212212121212121212212112121221121212121212122221211211221',
    '222121121121212121212122212121212121212121212121212121212122212121202221212121212122212121212121',
    '212121212121212121212122212121221221212121212121212112121222121212112122121212121212212121221122',
    '212121211221121122212121211212122122212121212121121212121212212121212121212212112121212212211212',
    '121221212121212121212121212211212221221121212122112121212122122121212121212121212122212121221211',
    '212121212122112121212122212111212122212121211221212212112121212221211212121221212121212121221212',
    '121212121221221211212122121212112121222121211212122212121121122122212112112212212121212121212212',
    '121212121212212121211212212212121121212221212112121221221211211221222121121122122122112112122212',
    '121211212212212121211212212122121211212122212121121212212212121121222212112111222212211211122212',
    '212121121212212212112121212212122121121212212212112121221221211211222122121121122122122112121212',
    '122121212112122212121211212212212121121212212211212121212212121212121212212211212112212221121121',
    '212221212112121222121211212122122121121212122121212121212122121221121212122212112112122212211211',
    '212221212121121221221212112121221221212112121221221211212121222121121212122211212121122212121212',
    '112212122121211212122212121121122122212112112212221211211221221212121122121221212121212121212212',
    '121121221221212112121222121211211222212121121212212212112121212212121212112212212211211221212221',
    '121121221221212121121221212212112121221221211212121222121121121222122112112122122211211212212212',
    '121121212212122112121212122122121121212212212112112212221211211221221221121122121222112121212122',
    '121212112122122121211212122212121121212212212112121212212122112121212212211212112212221121121212',
    '221212112121222121211212122122112121212122121212121212121221221121121222',
].join('');

/** Hijri month names in English, Amharic and Arabic (index 0 = Muharram). */
export const HIJRI_MONTH_NAMES: Readonly<Record<'english' | 'amharic' | 'arabic', readonly string[]>> = Object.freeze({
    english: [
        'Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani", 'Jumada al-Ula', 'Jumada al-Akhirah',
        'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qa'dah", 'Dhu al-Hijjah',
    ],
    amharic: [
        'ሙሐረም', 'ሰፈር', 'ረቢዑል አወል', 'ረቢዑል አኺር', 'ጁማደል ኡላ', 'ጁማደል አኺራ',
        'ረጀብ', 'ሻዕባን', 'ረመዳን', 'ሸዋል', 'ዙልቂዕዳ', 'ዙልሒጃ',
    ],
    arabic: [
        'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
        'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة',
    ],
});

// Day numbers below are proleptic Gregorian ordinals (1 = 0001-01-01), as in
// the other ports; JDN = ordinal + 1721425.
const ORDINAL_TO_JDN = 1721425;
const UNIX_EPOCH_ORDINAL = 719163; // ordinal of 1970-01-01
const ONE_DAY_MS = 86400000;

/** Proleptic Gregorian ordinal of a Gregorian date. */
export function gregorianToOrdinal({ year, month, day }: GregorianDate): number {
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    return Math.round(date.getTime() / ONE_DAY_MS) + UNIX_EPOCH_ORDINAL;
}

/** Gregorian date of a proleptic Gregorian ordinal. */
export function ordinalToGregorian(ordinal: number): GregorianDate {
    const date = new Date((ordinal - UNIX_EPOCH_ORDINAL) * ONE_DAY_MS);
    return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

// Ordinal of the first day of each Umm al-Qura month, plus the day after the last.
const MONTH_STARTS: number[] = (() => {
    const starts: number[] = [];
    let ordinal = gregorianToOrdinal({ year: 1924, month: 8, day: 1 });
    for (const digit of UMM_AL_QURA_MONTH_LENGTHS) {
        starts.push(ordinal);
        ordinal += 28 + Number(digit);
    }
    starts.push(ordinal);
    return starts;
})();
const FIRST_ORDINAL = MONTH_STARTS[0];
const END_ORDINAL = MONTH_STARTS[MONTH_STARTS.length - 1]; // exclusive

// Tabular (civil) Islamic calendar, used outside the Umm al-Qura range.
const TABULAR_EPOCH = 1948440; // JDN of 1 Muharram 1 AH (16 July 622, Julian)

function tabularToJdn(year: number, month: number, day: number): number {
    return day + Math.floor((59 * (month - 1) + 1) / 2) + 354 * (year - 1)
        + Math.floor((3 + 11 * year) / 30) + TABULAR_EPOCH - 1;
}

function tabularFromJdn(jdn: number): HijriDate {
    const year = Math.floor((30 * (jdn - TABULAR_EPOCH) + 10646) / 10631);
    let month = Math.min(12, Math.ceil(((jdn - 29 - tabularToJdn(year, 1, 1)) * 2) / 59) + 1);
    month = Math.max(1, month);
    const day = jdn - tabularToJdn(year, month, 1) + 1;
    return { year, month, day };
}

function validateAdjustment(adjustment: unknown): asserts adjustment is number {
    if (typeof adjustment !== 'number' || !Number.isInteger(adjustment) || adjustment < -2 || adjustment > 2) {
        throw new InvalidInputTypeError('hijri', 'adjustment', 'integer from -2 to 2', adjustment);
    }
}

/** Validates a Hijri day adjustment (an integer from -2 to 2). @internal */
export function validateHijriAdjustment(adjustment: unknown): asserts adjustment is number {
    validateAdjustment(adjustment);
}

function inUmmAlQuraRange(year: number): boolean {
    return year >= UMM_AL_QURA_FIRST_YEAR && year <= UMM_AL_QURA_LAST_YEAR;
}

/**
 * Number of days (29 or 30) in a Hijri month.
 * @param {number} year - Hijri year.
 * @param {number} month - Hijri month (1-12).
 */
export function hijriMonthLength(year: number, month: number): number {
    if (inUmmAlQuraRange(year)) {
        return 28 + Number(UMM_AL_QURA_MONTH_LENGTHS[(year - UMM_AL_QURA_FIRST_YEAR) * 12 + month - 1]);
    }
    const [nextYear, nextMonth] = month === 12 ? [year + 1, 1] : [year, month + 1];
    return tabularToJdn(nextYear, nextMonth, 1) - tabularToJdn(year, month, 1);
}

function hijriFromOrdinal(ordinal: number): HijriDate {
    if (ordinal >= FIRST_ORDINAL && ordinal < END_ORDINAL) {
        let lo = 0;
        let hi = MONTH_STARTS.length - 2;
        while (lo < hi) { // last month start <= ordinal
            const mid = Math.floor((lo + hi + 1) / 2);
            if (MONTH_STARTS[mid] <= ordinal) lo = mid;
            else hi = mid - 1;
        }
        return {
            year: UMM_AL_QURA_FIRST_YEAR + Math.floor(lo / 12),
            month: (lo % 12) + 1,
            day: ordinal - MONTH_STARTS[lo] + 1,
        };
    }
    return tabularFromJdn(ordinal + ORDINAL_TO_JDN);
}

function ordinalFromHijri(year: number, month: number, day: number): number {
    if (inUmmAlQuraRange(year)) {
        return MONTH_STARTS[(year - UMM_AL_QURA_FIRST_YEAR) * 12 + month - 1] + day - 1;
    }
    return tabularToJdn(year, month, day) - ORDINAL_TO_JDN;
}

/**
 * Hijri (Umm al-Qura) date of a Gregorian date.
 *
 * @param {GregorianDate | Date} date - A `{ year, month, day }` Gregorian date, or a JS Date (its local calendar day).
 * @param {number} [adjustment=0] - Days to shift the Hijri calendar by (-2..2).
 * @returns {HijriDate}
 * @throws {InvalidInputTypeError} If the adjustment is not an integer from -2 to 2.
 */
export function gregorianToHijri(date: GregorianDate | Date, adjustment: number = 0): HijriDate {
    validateAdjustment(adjustment);
    const g: GregorianDate = date instanceof Date
        ? { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate() }
        : date;
    return hijriFromOrdinal(gregorianToOrdinal(g) + adjustment);
}

/**
 * Gregorian date of a Hijri (Umm al-Qura) date.
 *
 * @param {number} year - Hijri year.
 * @param {number} month - Hijri month (1-12).
 * @param {number} day - Hijri day (1-29/30).
 * @param {number} [adjustment=0] - Days to shift the Hijri calendar by (-2..2).
 * @returns {GregorianDate}
 * @throws {InvalidInputTypeError} If an input is not an integer or the adjustment is out of range.
 * @throws {KenatError} If the Hijri date does not exist.
 */
export function hijriToGregorian(year: number, month: number, day: number, adjustment: number = 0): GregorianDate {
    validateAdjustment(adjustment);
    for (const [name, value] of Object.entries({ year, month, day })) {
        if (typeof value !== 'number' || !Number.isInteger(value)) {
            throw new InvalidInputTypeError('hijriToGregorian', name, 'integer', value);
        }
    }
    if (year < 1 || month < 1 || month > 12 || day < 1 || day > hijriMonthLength(year, month)) {
        throw new KenatError(`Invalid Hijri date: ${year}/${month}/${day}`);
    }
    return ordinalToGregorian(ordinalFromHijri(year, month, day) - adjustment);
}

/**
 * Hijri date of an Ethiopian date.
 * @returns {HijriDate} e.g. `toHijri(2019, 4, 8)` → `{ year: 1448, month: 7, day: 8 }`
 */
export function toHijri(ethYear: number, ethMonth: number, ethDay: number, adjustment: number = 0): HijriDate {
    return gregorianToHijri(toGC(ethYear, ethMonth, ethDay), adjustment);
}

/**
 * Ethiopian date of a Hijri date.
 * @returns {EthiopianDate} e.g. `fromHijri(1447, 9, 1)` → `{ year: 2018, month: 6, day: 11 }`
 */
export function fromHijri(hYear: number, hMonth: number, hDay: number, adjustment: number = 0): EthiopianDate {
    const g = hijriToGregorian(hYear, hMonth, hDay, adjustment);
    return toEC(g.year, g.month, g.day);
}

/** Name of a Hijri month (1-12) in English, Amharic or Arabic (English for other languages). */
export function hijriMonthName(month: number, lang: string = 'english'): string {
    const names = (HIJRI_MONTH_NAMES as Record<string, readonly string[]>)[lang] || HIJRI_MONTH_NAMES.english;
    return names[month - 1];
}

/** Formats a Hijri date, e.g. '1 Ramadan 1447 AH', 'ረመዳን 1 1447' or '1 رمضان 1447 هـ'. */
export function formatHijri(hijri: HijriDate, lang: string = 'english'): string {
    const name = hijriMonthName(hijri.month, lang);
    if (lang === 'amharic') return `${name} ${hijri.day} ${hijri.year}`;
    if (lang === 'arabic') return `${hijri.day} ${name} ${hijri.year} هـ`;
    return `${hijri.day} ${name} ${hijri.year} AH`;
}
