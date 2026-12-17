/** Tests for confirmed Islamic dates, year-limited holidays and fasting exceptions. */
import { toEC, toGC } from '../src/conversions.js';
import { getHoliday, getHolidaysForYear, getHolidaysInMonth } from '../src/holidays.js';
import { getFastingPeriod, getFastingDays, getFastingInfo } from '../src/fasting.js';
import { HolidayTags, FastingKeys, HolidayNames, confirmedIslamicHolidays } from '../src/constants.js';
import { getWeekday } from '../src/utils.js';
import { Kenat } from '../src/Kenat.js';
import * as kenatIndex from '../src/index.js';
import { MonthGrid } from '../src/MonthGrid.js';
import type { MonthGridDay, MonthGridResult } from '../src/MonthGrid.js';
import {
    toHijri, fromHijri, gregorianToHijri, hijriToGregorian, formatHijri, hijriMonthName, hijriMonthLength,
    gregorianToOrdinal,
} from '../src/hijri.js';
import { getIslamicObservances } from '../src/observances.js';
import { getBahireHasab } from '../src/bahireHasab.js';
import { addDays, diffInDays } from '../src/dayArithmetic.js';
import { hijriToGregorian as legacyHijriToGregorian, getHijriYear } from '../src/conversions.js';
import { KenatError, InvalidGridConfigError } from '../src/errors/errorHandler.js';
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

    test('Timket on a Wednesday or Friday is not a weekly fast day', () => {
        const years = yearsWhere(5, 11, [3, 5]);
        expect(years.length).toBeGreaterThan(0);
        for (const year of years) {
            expect([year, getFastingDays(FastingKeys.TSOME_DIHENET, year, 5).includes(11)]).toEqual([year, false]);
        }
    });

    test('Meskel on a Wednesday or Friday is not a weekly fast day', () => {
        const years = yearsWhere(1, 17, [3, 5]);
        expect(years.length).toBeGreaterThan(0);
        for (const year of years) {
            expect([year, getFastingDays(FastingKeys.TSOME_DIHENET, year, 1).includes(17)]).toEqual([year, false]);
        }
    });

    test('Gahad is the eve of Timket and of Genna every year', () => {
        for (let year = 1990; year < 2060; year++) {
            expect(getFastingPeriod(FastingKeys.GAHAD, year)).toEqual({
                start: { year, month: 5, day: 10 },
                end: { year, month: 5, day: 10 },
            });
            expect(getFastingDays(FastingKeys.GAHAD, year, 5)).toEqual([10]);
            const gennaEve = year % 4 === 0 ? 27 : 28;
            expect(getFastingPeriod(FastingKeys.GAHAD_GENNA, year)!.start).toEqual({ year, month: 4, day: gennaEve });
        }
    });

    test('other Wednesdays and Fridays are still fast days', () => {
        // Tir 2018: Timket (Tir 11) is a Monday, so every Wednesday and Friday is a fast day.
        const days = getFastingDays(FastingKeys.TSOME_DIHENET, 2018, 5);
        expect(days.length).toBeGreaterThan(0);
        days.forEach((d) => expect([3, 5]).toContain(getWeekday({ year: 2018, month: 5, day: d })));
    });

    test('Gahad has fasting info', () => {
        for (const key of [FastingKeys.GAHAD, FastingKeys.GAHAD_GENNA]) {
            const info = getFastingInfo(key, 2018, { lang: 'english' })!;
            expect(info.name.startsWith('Gahad')).toBe(true);
            expect(info.tags).toEqual([HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN]);
        }
    });
});

// --- Hijri calendar, observances and Muslim mode ----------------------------

const ordinalOf = (g: GregorianDate) => gregorianToOrdinal(g);

describe('Hijri (Umm al-Qura) calendar', () => {
    test('toHijri and fromHijri', () => {
        // 17 December 2026 = Tahsas 8, 2019 = 8 Rajab 1448 (Umm al-Qura).
        expect(toHijri(2019, 4, 8)).toEqual({ year: 1448, month: 7, day: 8 });
        expect(fromHijri(1448, 7, 8)).toEqual({ year: 2019, month: 4, day: 8 });
        expect(toHijri(2019, 4, 8, -1)).toEqual({ year: 1448, month: 7, day: 7 });
        expect(fromHijri(1448, 7, 7, -1)).toEqual({ year: 2019, month: 4, day: 8 });
        expect(fromHijri(1447, 9, 1)).toEqual({ year: 2018, month: 6, day: 11 });
        expect(formatHijri({ year: 1447, month: 9, day: 1 }, 'english')).toBe('1 Ramadan 1447 AH');
        expect(formatHijri({ year: 1447, month: 9, day: 1 }, 'amharic')).toBe('ረመዳን 1 1447');
        expect(formatHijri({ year: 1447, month: 9, day: 1 }, 'arabic')).toBe('1 رمضان 1447 هـ');
        expect(hijriMonthName(9, 'french')).toBe('Ramadan');
        expect(hijriMonthLength(1447, 9)).toBeGreaterThanOrEqual(29);
    });

    test('the new API is exported from the package entry point', () => {
        expect(kenatIndex.toHijri).toBe(toHijri);
        expect(kenatIndex.hijriToGregorian).toBe(hijriToGregorian);
        expect(kenatIndex.getIslamicObservances).toBe(getIslamicObservances);
        expect(kenatIndex.HIJRI_MONTH_NAMES.english[8]).toBe('Ramadan');
        expect(kenatIndex.HolidayTags.SUNNAH_FAST).toBe('sunnah-fast');
    });

    test.each([3, -3, 1.5, true, '1'])('adjustment %p is rejected', (adjustment) => {
        expect(() => toHijri(2019, 4, 8, adjustment as any)).toThrow(KenatError);
    });

    test('invalid Hijri dates throw KenatError', () => {
        expect(() => hijriToGregorian(1447, 13, 1)).toThrow(KenatError);
        expect(() => hijriToGregorian(1447, 9, 31)).toThrow(KenatError);
        expect(() => hijriToGregorian(0, 1, 1)).toThrow(KenatError);
    });

    test('dates outside the Umm al-Qura range round-trip with the tabular calendar', () => {
        for (const year of [1200, 1320, 1600]) {
            for (const month of [1, 6, 12]) {
                const g = hijriToGregorian(year, month, 1);
                expect(gregorianToHijri(g)).toEqual({ year, month, day: 1 });
            }
        }
    });

    test('the legacy conversions helpers use Umm al-Qura', () => {
        expect(legacyHijriToGregorian(1447, 9, 1, 2026)).toEqual(new Date(2026, 1, 18));
        expect(legacyHijriToGregorian(1447, 9, 1, 2025)).toBeNull();
        expect(legacyHijriToGregorian(1447, 13, 1, 2026)).toBeNull();
        expect(getHijriYear(new Date(2026, 11, 17))).toBe(1448);
    });
});

describe('Islamic observances', () => {
    test('observances in 2018 E.C. follow the Hijri calendar and Kenat\'s Eid dates', () => {
        const obs = Object.fromEntries(
            getIslamicObservances(2018, null, { lang: 'english' }).filter((o) => o.kind !== 'fast').map((o) => [o.key, o])
        );
        const g = (key: string) => ordinalOf(obs[key].gregorian);
        expect(obs.ramadanStart.gregorian).toEqual({ year: 2026, month: 2, day: 18 });
        const eidFitr = ordinalOf(getHoliday('eidFitr', 2018)!.gregorian!);
        const eidAdha = ordinalOf(getHoliday('eidAdha', 2018)!.gregorian!);
        expect(g('ramadanEnd')).toBe(eidFitr - 1);
        expect(g('shawwalSixStart')).toBe(eidFitr + 1);
        expect(g('shawwalSixEnd')).toBe(eidFitr + 6);
        expect(g('arafah')).toBe(eidAdha - 1);
        expect(g('dhulHijjahStart')).toBe(eidAdha - 9);
        expect(g('dhulHijjahEnd')).toBe(eidAdha);
        expect([obs.laylatAlQadr.hijri.month, obs.laylatAlQadr.hijri.day]).toEqual([9, 27]);
        expect(obs.islamicNewYear.hijri).toEqual({ year: 1448, month: 1, day: 1 });
        expect(obs.ramadanStart.kind).toBe('start');
        expect(obs.ramadanStart.tags).toContain(HolidayTags.OBSERVANCE);
    });

    test('a month filter returns only that month, sorted by date', () => {
        const month = getIslamicObservances(2018, 7, { lang: 'english' });
        expect(month.length).toBeGreaterThan(0);
        month.forEach((o) => expect([o.ethiopian.year, o.ethiopian.month]).toEqual([2018, 7]));
        const ordinals = month.map((o) => ordinalOf(o.gregorian));
        expect(ordinals).toEqual([...ordinals].sort((a, b) => a - b));
    });

    test('Sunnah fasts skip Ramadan, Eid and the days of Tashriq', () => {
        const fasts = getIslamicObservances(2018, null, { lang: 'english' })
            .filter((o) => o.key === 'ayyamAlBid' || o.key === 'mondayThursdayFast');
        expect(fasts.length).toBeGreaterThan(0);
        const eidFitr = ordinalOf(getHoliday('eidFitr', 2018)!.gregorian!);
        const eidAdha = ordinalOf(getHoliday('eidAdha', 2018)!.gregorian!);
        const blocked = new Set([eidFitr, eidAdha, eidAdha + 1, eidAdha + 2, eidAdha + 3]);
        for (const o of fasts) {
            expect(o.hijri.month).not.toBe(9);
            expect(blocked.has(ordinalOf(o.gregorian))).toBe(false);
            expect(o.tags).toContain(HolidayTags.SUNNAH_FAST);
        }
        fasts.filter((o) => o.key === 'mondayThursdayFast').forEach((o) =>
            expect([1, 4]).toContain(new Date(Date.UTC(o.gregorian.year, o.gregorian.month - 1, o.gregorian.day)).getUTCDay()));
    });

    test('an invalid Hijri adjustment is rejected', () => {
        expect(() => getIslamicObservances(2018, 7, { hijriAdjustment: 3 })).toThrow(KenatError);
    });
});

describe('Muslim mode month grid', () => {
    const daysOf = (grid: MonthGridResult) => grid.days.filter((d): d is MonthGridDay => d !== null);
    const eidDay = (grid: MonthGridResult) =>
        daysOf(grid).filter((d) => d.holidays.some((h) => h.key === 'eidFitr')).map((d) => d.ethiopian.day);

    test('shows Hijri dates, Hijri months and observances', () => {
        const grid = MonthGrid.create({ year: 2018, month: 7, mode: 'muslim', weekdayLang: 'english' });
        expect(grid.hijriMonths!.map((m) => m.month)).toEqual([9, 10]);
        expect(grid.hijriMonths![0]).toEqual({ year: 1447, month: 9, monthName: 'Ramadan' });
        const days = daysOf(grid);
        days.forEach((d) => expect(d.hijri).toBeDefined());
        const byDay = Object.fromEntries(days.map((d) => [d.ethiopian.day, d]));
        expect(byDay[11].hijri).toMatchObject({ day: 1, monthName: 'Shawwal' });
        const keys11 = byDay[11].holidays.map((h) => h.key);
        expect(keys11).toEqual(expect.arrayContaining(['eidFitr', 'jummah']));
        // Holidays first, then observances, then Jummah.
        expect(keys11[0]).toBe('eidFitr');
        expect(keys11[keys11.length - 1]).toBe('jummah');
        expect(byDay[10].holidays.map((h) => h.key)).toContain('ramadanEnd');
    });

    test('Hijri month names follow weekdayLang', () => {
        const grid = MonthGrid.create({ year: 2018, month: 7, mode: 'muslim', weekdayLang: 'amharic' });
        expect(grid.hijriMonths![0].monthName).toBe('ረመዳን');
    });

    test('hijriAdjustment moves the Hijri labels and the estimated Eid', () => {
        const base = MonthGrid.create({ year: 2018, month: 7, mode: 'muslim', weekdayLang: 'english' });
        const later = MonthGrid.create({ year: 2018, month: 7, mode: 'muslim', weekdayLang: 'english', hijriAdjustment: -1 });
        expect(eidDay(base)).toEqual([11]);
        expect(eidDay(later)).toEqual([12]); // the estimated (2026) Eid moves one day later
        expect(daysOf(later)[0].hijri!.day).toBe(daysOf(base)[0].hijri!.day - 1);
    });

    test('up() and down() keep the Hijri options', () => {
        const grid = new MonthGrid({ year: 2018, month: 6, mode: 'muslim', hijriAdjustment: -1, weekdayLang: 'english' });
        const next = grid.generate().up();
        expect(next.month).toBe(7);
        expect(next.hijriMonths).toBeDefined();
        expect(eidDay(next)).toEqual([12]);
    });

    test('other modes have no Hijri dates unless asked', () => {
        const christian = MonthGrid.create({ year: 2018, month: 7, mode: 'christian' });
        expect(christian.hijriMonths).toBeUndefined();
        expect(daysOf(christian)[0].hijri).toBeUndefined();
        expect(MonthGrid.create({ year: 2018, month: 7, showHijri: true }).hijriMonths).toBeDefined();
        expect(Kenat.getMonthCalendar(2018, 7, { mode: 'muslim' }).hijriMonths).toBeDefined();
    });

    test.each([5, 1.5, '1'])('an invalid hijriAdjustment (%p) is rejected', (adjustment) => {
        expect(() => MonthGrid.create({ year: 2018, month: 7, mode: 'muslim', hijriAdjustment: adjustment as any }))
            .toThrow(InvalidGridConfigError);
    });
});

// --- New Orthodox fasts -----------------------------------------------------

describe('Great Lent parts, Filseta and Tsome Tsige', () => {
    test('Lent parts cover Great Lent', () => {
        const lent = getFastingPeriod(FastingKeys.ABIY_TSOME, 2018)!;
        const hirkal = getFastingPeriod(FastingKeys.TSOME_HIRKAL, 2018)!;
        const arba = getFastingPeriod(FastingKeys.TSOME_ARBA, 2018)!;
        const himamat = getFastingPeriod(FastingKeys.HIMAMAT, 2018)!;
        expect(hirkal.start).toEqual(lent.start);
        expect(himamat.end).toEqual(lent.end);
        expect([hirkal, arba, himamat].map((p) => diffInDays(p.end, p.start) + 1)).toEqual([8, 40, 7]);
        expect(addDays(hirkal.end, 1)).toEqual(arba.start);
        expect(addDays(arba.end, 1)).toEqual(himamat.start);
        expect(himamat.start).toEqual(getBahireHasab(2018).movableFeasts.hosanna.ethiopian);
    });

    test('Filseta and Tsome Tsige', () => {
        expect(getFastingPeriod(FastingKeys.FILSETA, 2018)!.end).toEqual({ year: 2018, month: 12, day: 15 });
        expect(getFastingPeriod(FastingKeys.TSOME_TSIGE, 2018)).toEqual({
            start: { year: 2018, month: 1, day: 26 },
            end: { year: 2018, month: 3, day: 6 },
        });
        expect(getFastingDays(FastingKeys.TSOME_TSIGE, 2018, 1)).toEqual([26, 27, 28, 29, 30]);
        expect(getFastingDays(FastingKeys.TSOME_TSIGE, 2018, 2)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
        expect(getFastingDays(FastingKeys.TSOME_TSIGE, 2018, 3)).toEqual([1, 2, 3, 4, 5, 6]);
        const info = getFastingInfo(FastingKeys.TSOME_TSIGE, 2018, { lang: 'english' })!;
        expect(info.tags).toContain(HolidayTags.OPTIONAL);
    });
});
