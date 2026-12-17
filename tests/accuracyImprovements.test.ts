/** Tests for confirmed Islamic dates, year-limited holidays and fasting exceptions. */
import { toEC, toGC } from '../src/conversions.js';
import { getHoliday, getHolidaysForYear, getHolidaysInMonth } from '../src/holidays.js';
import { getFastingPeriod, getFastingDays, getFastingInfo } from '../src/fasting.js';
import { HolidayTags, FastingKeys, HolidayNames, confirmedIslamicHolidays } from '../src/constants.js';
import { getWeekday } from '../src/utils.js';
import { Kenat } from '../src/Kenat.js';
import * as kenatIndex from '../src/index.js';
import type { GregorianDate } from '../src/types.js';

const ISLAMIC_KEYS = ['eidFitr', 'eidAdha', 'moulid'];

const iso = (g: GregorianDate): string =>
    `${g.year}-${String(g.month).padStart(2, '0')}-${String(g.day).padStart(2, '0')}`;
const parseIso = (s: string): [number, number, number] => s.split('-').map(Number) as [number, number, number];

const yearsWhere = (month: number, day: number, weekdays: number[], from = 1990, to = 2060): number[] => {
    const out: number[] = [];
    for (let y = from; y < to; y++) {
        if (weekdays.includes(getWeekday({ year: y, month, day }))) out.push(y);
    }
    return out;
};

// --- Islamic holidays -------------------------------------------------------

describe('confirmed Islamic holiday dates', () => {
    test('confirmedIslamicHolidays is exported from the package entry point', () => {
        expect(kenatIndex.confirmedIslamicHolidays).toBe(confirmedIslamicHolidays);
        expect(kenatIndex.HolidayTags.ESTIMATED).toBe('estimated');
    });

    test.each(ISLAMIC_KEYS)('every confirmed %s date is used and not estimated', (key) => {
        for (const date of confirmedIslamicHolidays[key]) {
            const ethYear = toEC(...parseIso(date)).year;
            const matches = getHolidaysForYear(ethYear, { lang: 'english' }).filter((h) => h.key === key);
            const confirmed = matches.find((h) => iso(h.gregorian!) === date);
            expect([key, date, Boolean(confirmed)]).toEqual([key, date, true]);
            expect(confirmed!.tags).not.toContain(HolidayTags.ESTIMATED);
        }
    });

    test('unconfirmed Islamic dates are tagged estimated', () => {
        // Ethiopian year 2022 (September 2029 - September 2030) is outside the confirmed table.
        const all = getHolidaysForYear(2022, { lang: 'english' });
        const islamic = all.filter((h) => ISLAMIC_KEYS.includes(h.key));
        expect(islamic.length).toBeGreaterThan(0);
        islamic.forEach((h) => expect(h.tags).toContain(HolidayTags.ESTIMATED));
        // Christian and state holidays are never estimated.
        all.filter((h) => !ISLAMIC_KEYS.includes(h.key))
            .forEach((h) => expect(h.tags).not.toContain(HolidayTags.ESTIMATED));
    });

    test('the estimated filter returns only Islamic holidays', () => {
        const keys = getHolidaysForYear(2022, { filter: HolidayTags.ESTIMATED }).map((h) => h.key);
        expect(keys.length).toBeGreaterThan(0);
        keys.forEach((k) => expect(ISLAMIC_KEYS).toContain(k));
    });

    test('estimated tag does not leak into the shared movable holiday tags', () => {
        getHolidaysForYear(2022);
        expect(getHoliday('eidFitr', 2016)!.tags).not.toContain(HolidayTags.ESTIMATED);
        expect(getHoliday('eidFitr', 2022)!.tags).toEqual(
            [HolidayTags.PUBLIC, HolidayTags.RELIGIOUS, HolidayTags.MUSLIM, HolidayTags.ESTIMATED]
        );
    });

    test('single lookup, month list and isHoliday use the confirmed date', () => {
        // Eid al-Fitr 2016 E.C. was observed on 10 April 2024 (Miazia 2).
        const holiday = getHoliday('eidFitr', 2016)!;
        expect(iso(holiday.gregorian!)).toBe('2024-04-10');
        expect(getHolidaysInMonth(2016, 8).filter((h) => h.key === 'eidFitr').map((h) => h.ethiopian.day)).toEqual([2]);
        expect(new Kenat('2016/8/2').isHoliday().map((h) => h.key)).toContain('eidFitr');
        expect(new Kenat('2016/8/1').isHoliday().map((h) => h.key)).not.toContain('eidFitr');
    });

    test('Ramadan 2016 E.C. ends the day before the confirmed Eid al-Fitr', () => {
        const period = getFastingPeriod(FastingKeys.RAMADAN, 2016)!;
        expect(toGC(period.end.year, period.end.month, period.end.day)).toEqual({ year: 2024, month: 4, day: 9 });
    });
});

// --- Downfall of the Derg ---------------------------------------------------

describe('Downfall of the Derg', () => {
    test.each([
        [1983, false], [1984, true], [2000, true], [2016, true], [2017, false],
    ])('Ethiopian year %i has it: %s', (ethYear, expected) => {
        const holiday = getHoliday('dergDownfall', ethYear, { lang: 'english' });
        expect(holiday !== null).toBe(expected);
        if (holiday) {
            expect(holiday.ethiopian).toEqual({ year: ethYear, month: 9, day: 20 });
            const g = toGC(ethYear, 9, 20);
            expect([g.month, g.day]).toEqual([5, 28]);
            expect(holiday.tags).toContain(HolidayTags.PUBLIC);
            expect(holiday.name).toBe('Downfall of the Derg');
        }
    });

    test('appears in year and month lists only while it was observed', () => {
        expect(HolidayNames.dergDownfall).toBe('dergDownfall');
        expect(getHolidaysForYear(2010).map((h) => h.key)).toContain('dergDownfall');
        expect(getHolidaysForYear(2018).map((h) => h.key)).not.toContain('dergDownfall');
        expect(getHolidaysInMonth(2010, 9).map((h) => h.key)).toContain('dergDownfall');
        expect(getHolidaysInMonth(2018, 9).map((h) => h.key)).not.toContain('dergDownfall');
    });
});

// --- Fasting exceptions -----------------------------------------------------

describe('Genna, Timket and Gahad', () => {
    test('Genna on a Wednesday or Friday is not a weekly fast day', () => {
        for (const year of yearsWhere(4, 29, [3, 5])) {
            if (year % 4 === 0) continue; // year after a leap year: Genna is on Tahsas 28
            expect([year, getFastingDays(FastingKeys.TSOME_DIHENET, year, 4).includes(29)]).toEqual([year, false]);
        }
        // Genna 2018 (7 January 2026) was a Wednesday.
        expect(getWeekday({ year: 2018, month: 4, day: 29 })).toBe(3);
        expect(getFastingDays(FastingKeys.TSOME_DIHENET, 2018, 4)).not.toContain(29);
    });

    test('Timket on a Wednesday or Friday moves the fast to Gahad (Tir 10)', () => {
        const years = yearsWhere(5, 11, [3, 5]);
        expect(years.length).toBeGreaterThan(0);
        for (const year of years) {
            expect([year, getFastingDays(FastingKeys.TSOME_DIHENET, year, 5).includes(11)]).toEqual([year, false]);
            expect(getFastingPeriod(FastingKeys.GAHAD, year)).toEqual({
                start: { year, month: 5, day: 10 },
                end: { year, month: 5, day: 10 },
            });
            expect(getFastingDays(FastingKeys.GAHAD, year, 5)).toEqual([10]);
        }
    });

    test('no Gahad when Timket is not on a Wednesday or Friday', () => {
        for (const year of yearsWhere(5, 11, [0, 1, 2, 4, 6])) {
            expect(getFastingPeriod(FastingKeys.GAHAD, year)).toBeNull();
            expect(getFastingDays(FastingKeys.GAHAD, year, 5)).toEqual([]);
        }
    });

    test('other Wednesdays and Fridays are still fast days', () => {
        // Tir 2018: Timket (Tir 11) is a Monday, so every Wednesday and Friday is a fast day.
        const days = getFastingDays(FastingKeys.TSOME_DIHENET, 2018, 5);
        expect(days.length).toBeGreaterThan(0);
        days.forEach((d) => expect([3, 5]).toContain(getWeekday({ year: 2018, month: 5, day: d })));
    });

    test('Gahad has fasting info', () => {
        const year = yearsWhere(5, 11, [3, 5])[0];
        const info = getFastingInfo(FastingKeys.GAHAD, year, { lang: 'english' })!;
        expect(info.name.startsWith('Gahad')).toBe(true);
        expect(info.tags).toEqual([HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN]);
    });
});
