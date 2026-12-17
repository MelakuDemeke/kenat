/**
 * Islamic observances for Muslim mode: notable days and nights, Ramadan's start
 * and end, the first ten days of Dhul Hijjah, and Sunnah (voluntary) fast days.
 *
 * Hijri dates come from the Umm al-Qura calendar (hijri.ts), shifted by the
 * optional `hijriAdjustment` (-2..2). Days tied to an Eid (end of Ramadan, six
 * days of Shawwal, Day of Arafah, first ten of Dhul Hijjah) follow the Eid date
 * Kenat reports, so they use Ethiopia's observed Eid when it is known.
 */
import { toEC, toGC } from './conversions.js';
import { gregorianToHijri, gregorianToOrdinal, ordinalToGregorian, validateHijriAdjustment } from './hijri.js';
import { findAllIslamicOccurrences } from './holidays.js';
import { islamicObservanceInfo, HolidayTags } from './constants.js';
import { getEthiopianDaysInMonth, validateNumericInputs } from './utils.js';
import type { IslamicObservance, IslamicObservanceKind, Lang } from './types.js';

const OBSERVANCE = [HolidayTags.MUSLIM, HolidayTags.RELIGIOUS, HolidayTags.OBSERVANCE];
const SUNNAH = [HolidayTags.MUSLIM, HolidayTags.RELIGIOUS, HolidayTags.SUNNAH_FAST];
const BOTH = [HolidayTags.MUSLIM, HolidayTags.RELIGIOUS, HolidayTags.OBSERVANCE, HolidayTags.SUNNAH_FAST];

/** "hijriMonth-hijriDay" -> [key, kind, tags] */
const BY_HIJRI_DATE: Record<string, [string, IslamicObservanceKind, string[]]> = {
    '1-1': ['islamicNewYear', 'day', OBSERVANCE],
    '1-9': ['tasua', 'fast', SUNNAH],
    '1-10': ['ashura', 'day', BOTH],
    '7-27': ['israMiraj', 'night', OBSERVANCE],
    '8-15': ['midShaban', 'night', OBSERVANCE],
    '9-1': ['ramadanStart', 'start', OBSERVANCE],
    '9-27': ['laylatAlQadr', 'night', OBSERVANCE],
};

/**
 * Gregorian ordinals of an Eid for Ethiopian years firstYear..lastYear. A
 * calculated (unconfirmed) date moves with the Hijri adjustment.
 */
function eidOrdinals(key: string, firstYear: number, lastYear: number, adjustment: number): number[] {
    const ordinals = new Set<number>();
    for (let year = firstYear; year <= lastYear; year++) {
        for (const occurrence of findAllIslamicOccurrences(year, key)) {
            let ordinal = gregorianToOrdinal(occurrence.gregorian);
            if (!occurrence.confirmed) ordinal -= adjustment;
            ordinals.add(ordinal);
        }
    }
    return [...ordinals].sort((a, b) => a - b);
}

/**
 * Islamic observances in an Ethiopian year, or in one month of it.
 *
 * @param {number} ethYear - Ethiopian year.
 * @param {number} [ethMonth] - Ethiopian month (1-13). All months if omitted.
 * @param {{ lang?: Lang, hijriAdjustment?: number }} [options] - `lang` ('amharic' default, or 'english')
 *   for names and descriptions; `hijriAdjustment` (-2..2, default 0), see hijri.ts.
 * @returns {IslamicObservance[]} Sorted by date, then key. Each has `key`, `kind` ('day', 'night',
 *   'fast', 'start' or 'end'), `name`, `description`, `tags`, `ethiopian`, `gregorian` and `hijri`.
 *   Sunnah fast days carry the 'sunnah-fast' tag; notable days, nights and period markers carry
 *   'observance'.
 */
export function getIslamicObservances(
    ethYear: number,
    ethMonth?: number | null,
    options: { lang?: Lang; hijriAdjustment?: number } = {},
): IslamicObservance[] {
    validateNumericInputs('getIslamicObservances', { ethYear });
    const { lang = 'amharic', hijriAdjustment = 0 } = options;
    let start: number;
    let end: number;
    if (ethMonth === undefined || ethMonth === null) {
        start = gregorianToOrdinal(toGC(ethYear, 1, 1));
        end = gregorianToOrdinal(toGC(ethYear + 1, 1, 1)) - 1;
    } else {
        validateNumericInputs('getIslamicObservances', { ethMonth });
        start = gregorianToOrdinal(toGC(ethYear, ethMonth, 1));
        end = start + getEthiopianDaysInMonth(ethYear, ethMonth) - 1;
    }
    validateHijriAdjustment(hijriAdjustment);

    const found = new Map<string, { ordinal: number; entry: IslamicObservance }>();

    const add = (key: string, kind: IslamicObservanceKind, tags: string[], ordinal: number) => {
        if (ordinal < start || ordinal > end) return;
        const info = islamicObservanceInfo[key];
        const gregorian = ordinalToGregorian(ordinal);
        found.set(`${ordinal}|${key}`, {
            ordinal,
            entry: {
                key,
                kind,
                name: info.name[lang] || info.name.english,
                description: info.description[lang] || info.description.english,
                tags: [...tags],
                ethiopian: toEC(gregorian.year, gregorian.month, gregorian.day),
                gregorian,
                hijri: gregorianToHijri(gregorian, hijriAdjustment),
            },
        });
    };

    // Days that depend on an Eid follow Kenat's Eid dates.
    const noSunnahFast = new Set<number>();
    for (const eid of eidOrdinals('eidFitr', ethYear - 1, ethYear + 1, hijriAdjustment)) {
        add('ramadanEnd', 'end', OBSERVANCE, eid - 1);
        add('shawwalSixStart', 'start', SUNNAH, eid + 1);
        add('shawwalSixEnd', 'end', SUNNAH, eid + 6);
        noSunnahFast.add(eid);
    }
    for (const eid of eidOrdinals('eidAdha', ethYear - 1, ethYear + 1, hijriAdjustment)) {
        add('dhulHijjahStart', 'start', OBSERVANCE, eid - 9);
        add('arafah', 'day', BOTH, eid - 1);
        add('dhulHijjahEnd', 'end', OBSERVANCE, eid);
        // Eid al-Adha and the three days of Tashriq are not fast days.
        for (let i = 0; i < 4; i++) noSunnahFast.add(eid + i);
    }

    for (let day = start; day <= end; day++) {
        const h = gregorianToHijri(ordinalToGregorian(day), hijriAdjustment);
        const fixed = BY_HIJRI_DATE[`${h.month}-${h.day}`];
        if (fixed) add(fixed[0], fixed[1], fixed[2], day);
        // Ramadan is an obligatory fast, so Sunnah fasts are not marked in it.
        if (h.month !== 9 && !noSunnahFast.has(day)) {
            if (h.day === 13 || h.day === 14 || h.day === 15) add('ayyamAlBid', 'fast', SUNNAH, day);
            // Ordinal 1 (0001-01-01) is a Monday, so (ordinal - 1) % 7 is 0 on Mondays, 3 on Thursdays.
            const weekday = (day - 1) % 7;
            if (weekday === 0 || weekday === 3) add('mondayThursdayFast', 'fast', SUNNAH, day);
        }
    }

    return [...found.values()]
        .sort((a, b) => a.ordinal - b.ordinal || (a.entry.key < b.entry.key ? -1 : a.entry.key > b.entry.key ? 1 : 0))
        .map((v) => v.entry);
}
