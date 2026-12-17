import { jest } from '@jest/globals';
import { Kenat } from '../src/Kenat.js';
import { KenatError, UnknownHolidayError } from '../src/errors/errorHandler.js';

describe('Kenat class', () => {
    test('should create an instance with current date', () => {
        const now = new Date();
        const kenat = new Kenat();

        const gregorian = kenat.getGregorian();
        expect(gregorian).toHaveProperty('year');
        expect(gregorian).toHaveProperty('month');
        expect(gregorian).toHaveProperty('day');

        // Compare only the date portion
        expect(`${gregorian.year}-${gregorian.month}-${gregorian.day}`).toBe(
            `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`
        );

        const ethiopian = kenat.getEthiopian();
        expect(ethiopian).toHaveProperty('year');
        expect(ethiopian).toHaveProperty('month');
        expect(ethiopian).toHaveProperty('day');
    });

    test('should convert a specific Ethiopian date correctly', () => {
        const kenat = new Kenat("2016/9/15");
        const gregorian = kenat.getGregorian();
        expect(gregorian).toEqual({ year: 2024, month: 5, day: 23 });

        const ethiopian = kenat.getEthiopian();
        expect(ethiopian).toEqual({ year: 2016, month: 9, day: 15 });
    });

    test('toString should return Ethiopian date string', () => {
        const kenat = new Kenat("2016/9/15");
        const str = kenat.toString();
        expect(str).toBe("ግንቦት 15 2016 12:00 ጠዋት");
    });

    test('format returns Ethiopian date string with month name in English and Amharic', () => {
        const kenat = new Kenat("2017/1/15"); // Meskerem 15, 2017

        const englishFormat = kenat.format({ lang: 'english' });
        expect(englishFormat).toBe("Meskerem 15 2017");

        const amharicFormat = kenat.format({ lang: 'amharic' });
        expect(amharicFormat).toBe("መስከረም 15 2017");
    });

    test('formatInGeezAmharic returns Ethiopian date string with Amharic month and Geez numerals', () => {
        const kenat = new Kenat("2017/1/15"); // Meskerem 15, 2017

        const formatted = kenat.formatInGeezAmharic();

        // Expected: "መስከረም ፲፭ ፳፻፲፯"
        expect(formatted).toBe("መስከረም ፲፭ ፳፻፲፯");
    });

});

describe('Kenat API Helper Methods', () => {
    const date1 = new Kenat("2016/8/15");
    const date2 = new Kenat("2016/8/20");
    const date3 = new Kenat("2016/8/15");
    const leapYearDate = new Kenat("2015/1/1");
    const nonLeapYearDate = new Kenat("2016/1/1");

    test('isBefore() should correctly compare dates', () => {
        expect(date1.isBefore(date2)).toBe(true);
        expect(date2.isBefore(date1)).toBe(false);
        expect(date1.isBefore(date3)).toBe(false);
    });

    test('isAfter() should correctly compare dates', () => {
        expect(date2.isAfter(date1)).toBe(true);
        expect(date1.isAfter(date2)).toBe(false);
        expect(date1.isAfter(date3)).toBe(false);
    });

    test('isSameDay() should correctly compare dates', () => {
        expect(date1.isSameDay(date3)).toBe(true);
        expect(date1.isSameDay(date2)).toBe(false);
    });

    test('startOfMonth() should return the first day of the month', () => {
        const start = date1.startOfMonth();
        expect(start.getEthiopian()).toEqual({ year: 2016, month: 8, day: 1 });
    });

    test('endOfMonth() should return the last day of a standard month', () => {
        const end = date1.endOfMonth();
        expect(end.getEthiopian()).toEqual({ year: 2016, month: 8, day: 30 });
    });

    test('endOfMonth() should return the last day of Pagume in a leap year', () => {
        const pagume = new Kenat("2015/13/1"); // 2015 is a leap year
        const end = pagume.endOfMonth();
        expect(end.getEthiopian()).toEqual({ year: 2015, month: 13, day: 6 });
    });

    test('isLeapYear() should correctly identify leap years', () => {
        expect(leapYearDate.isLeapYear()).toBe(true);
        expect(nonLeapYearDate.isLeapYear()).toBe(false);
    });

    test('weekday() should return the correct day of the week', () => {
        // May 23, 2024 is a Thursday, which is index 4
        const specificDate = new Kenat("2016/9/15");
        expect(specificDate.weekday()).toBe(4);
    });

    test('endOf("year") should return Pagume 6 for leap years', () => {
        // Ethiopian year 2015 has year % 4 === 3, so it IS a leap year
        const leapYear = new Kenat('2015/5/10');
        const end = leapYear.endOf('year');
        expect(end.getEthiopian()).toEqual({ year: 2015, month: 13, day: 6 });
    });

    test('endOf("year") should return Pagume 5 for non-leap years', () => {
        // Ethiopian year 2016 has year % 4 === 0, so it is NOT a leap year
        const nonLeapYear = new Kenat('2016/5/10');
        const end = nonLeapYear.endOf('year');
        expect(end.getEthiopian()).toEqual({ year: 2016, month: 13, day: 5 });
    });

    test('isSameMonth() should return true for dates in the same month and year', () => {
        const a = new Kenat('2017/5/1');
        const b = new Kenat('2017/5/30');
        expect(a.isSameMonth(b)).toBe(true);
    });

    test('isSameMonth() should return false for dates in different months', () => {
        const a = new Kenat('2017/5/15');
        const b = new Kenat('2017/6/15');
        expect(a.isSameMonth(b)).toBe(false);
    });

    test('isSameMonth() should return false for same month but different year', () => {
        const a = new Kenat('2016/5/15');
        const b = new Kenat('2017/5/15');
        expect(a.isSameMonth(b)).toBe(false);
    });

    test('isSameYear() should return true for dates in the same year', () => {
        const a = new Kenat('2017/1/1');
        const b = new Kenat('2017/12/30');
        expect(a.isSameYear(b)).toBe(true);
    });

    test('isSameYear() should return false for dates in different years', () => {
        const a = new Kenat('2016/5/15');
        const b = new Kenat('2017/5/15');
        expect(a.isSameYear(b)).toBe(false);
    });

    test('toJSON() should return a serializable plain object', () => {
        const kenat = new Kenat('2017/1/15');
        const json = kenat.toJSON();
        expect(json.ethiopian).toEqual({ year: 2017, month: 1, day: 15 });
        expect(json.gregorian).toHaveProperty('year');
        expect(json.gregorian).toHaveProperty('month');
        expect(json.gregorian).toHaveProperty('day');
        expect(json.time).not.toBeNull();
        expect(json.time).toHaveProperty('hour');
        expect(json.time).toHaveProperty('minute');
        expect(json.time).toHaveProperty('period');
    });

    test('toJSON() should work with JSON.stringify', () => {
        const kenat = new Kenat('2017/1/15');
        const str = JSON.stringify(kenat);
        const parsed = JSON.parse(str);
        expect(parsed.ethiopian).toEqual({ year: 2017, month: 1, day: 15 });
    });
});

// Regression tests for https://github.com/MelakuDemeke/kenat/issues/34
// "Ability To Give End Users To Switch Their Calendar Preferences" (opened 2026-03-11)
describe('Calendar preference option', () => {
    const kenat = new Kenat('2016/1/1'); // Meskerem 1, 2016 -> September 12, 2023

    describe('getDate()', () => {
        test('defaults to the Ethiopian date', () => {
            expect(kenat.getDate()).toEqual({ year: 2016, month: 1, day: 1 });
        });

        test('returns the Gregorian date when calendar is "gregorian"', () => {
            expect(kenat.getDate({ calendar: 'gregorian' })).toEqual({ year: 2023, month: 9, day: 12 });
        });
    });

    describe('format()', () => {
        test('defaults to Ethiopian formatting', () => {
            expect(kenat.format()).toBe('መስከረም 1 2016');
        });

        test('formats the Gregorian date when calendar is "gregorian"', () => {
            expect(kenat.format({ calendar: 'gregorian' })).toBe('September 12, 2023');
        });

        test('supports showWeekday for the Gregorian calendar', () => {
            // Weekday name still honors `lang` (default 'amharic'); the Gregorian
            // month name itself is always English (no Amharic Gregorian set exists).
            expect(kenat.format({ calendar: 'gregorian', showWeekday: true })).toBe('ማክሰኞ, September 12, 2023');
            expect(kenat.format({ calendar: 'gregorian', showWeekday: true, lang: 'english' })).toBe('Tuesday, September 12, 2023');
        });

        test('supports includeTime for the Gregorian calendar', () => {
            const timedKenat = new Kenat('2016/1/1', { hour: 8, minute: 30, period: 'day' });
            expect(timedKenat.format({ calendar: 'gregorian', includeTime: true })).toBe('September 12, 2023 08:30 ጠዋት');
        });
    });

    describe('toString()', () => {
        test('defaults to the Ethiopian representation', () => {
            expect(kenat.toString()).toContain('መስከረም 1 2016');
        });

        test('renders the Gregorian representation when requested', () => {
            expect(kenat.toString({ calendar: 'gregorian' })).toContain('September 12, 2023');
        });
    });

    describe('toISOString()', () => {
        test('defaults to the Ethiopian ISO-style date', () => {
            expect(kenat.toISOString()).toBe('2016-01-01T12:00');
        });

        test('appends the non-standard +12h suffix for a night time on the Ethiopian calendar', () => {
            const nightKenat = new Kenat('2016/1/1', { hour: 8, minute: 15, period: 'night' });
            expect(nightKenat.toISOString()).toBe('2016-01-01T08:15+12h');
        });

        test('returns a standard Gregorian ISO date with the time converted to 24-hour format', () => {
            // 12:00 day Ethiopian time is 06:00 Gregorian, not 12:00.
            expect(kenat.toISOString({ calendar: 'gregorian' })).toBe('2023-09-12T06:00');
        });

        test('converts a night time to Gregorian 24-hour format with no non-standard suffix', () => {
            const nightKenat = new Kenat('2016/1/1', { hour: 8, minute: 15, period: 'night' });
            const iso = nightKenat.toISOString({ calendar: 'gregorian' });
            expect(iso).toBe('2023-09-12T02:15');
            expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/); // no +12h or similar non-standard suffix
            expect(new Date(iso).toString()).not.toBe('Invalid Date');
        });
    });
});

describe('distanceToHoliday()', () => {
    // September 15, 2026 is Meskerem 5, 2019, four days after Enkutatash (Meskerem 1, 2019).
    beforeEach(() => {
        jest.useFakeTimers({ now: new Date(2026, 8, 15, 12, 0) });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    test('direction past uses the most recent occurrence', () => {
        expect(Kenat.distanceToHoliday('enkutatash', { direction: 'past', units: ['days'] }))
            .toEqual({ sign: -1, totalDays: 4, days: 4 });
    });

    test('direction auto picks the nearer past occurrence', () => {
        expect(Kenat.distanceToHoliday('enkutatash', { direction: 'auto', units: ['days'] }))
            .toEqual({ sign: -1, totalDays: 4, days: 4 });
    });

    test('direction future uses the next occurrence', () => {
        expect(Kenat.distanceToHoliday('enkutatash', { direction: 'future', units: ['days'] }))
            .toEqual({ sign: 1, totalDays: 362, days: 362 });
    });
});

describe('distanceToHoliday() for a holiday outside its years', () => {
    // December 17, 2026 is Tahsas 8, 2019. The last Downfall of the Derg holiday
    // was Ginbot 20, 2016 (May 28, 2024), 933 days earlier; there is no next one.
    beforeEach(() => {
        jest.useFakeTimers({ now: new Date(2026, 11, 17, 12, 0) });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    test('today is Tahsas 8, 2019', () => {
        expect(new Kenat().getEthiopian()).toEqual({ year: 2019, month: 4, day: 8 });
    });

    test('direction past finds the last occurrence', () => {
        expect(Kenat.distanceToHoliday('dergDownfall', { direction: 'past', units: ['days'] }))
            .toEqual({ sign: -1, totalDays: 933, days: 933 });
    });

    test('direction auto uses the only occurrence that exists', () => {
        expect(Kenat.distanceToHoliday('dergDownfall', { units: ['days'] }))
            .toMatchObject({ totalDays: 933, days: 933 });
    });

    test('direction future throws a KenatError', () => {
        expect(() => Kenat.distanceToHoliday('dergDownfall', { direction: 'future' })).toThrow(KenatError);
        expect(() => Kenat.distanceToHoliday('dergDownfall', { direction: 'future' }))
            .toThrow("No upcoming occurrence of holiday 'dergDownfall' within 200 years of today.");
    });

    test('an unknown holiday key throws UnknownHolidayError', () => {
        expect(() => Kenat.distanceToHoliday('notAHoliday')).toThrow(UnknownHolidayError);
    });

    test('_getHolidayOccurrence returns null when there is no occurrence', () => {
        expect(Kenat._getHolidayOccurrence('dergDownfall', { year: 2019, month: 4, day: 8 }, 'next')).toBeNull();
        expect(Kenat._getHolidayOccurrence('dergDownfall', { year: 2019, month: 4, day: 8 }, 'prev')!.getEthiopian())
            .toEqual({ year: 2016, month: 9, day: 20 });
    });
});
