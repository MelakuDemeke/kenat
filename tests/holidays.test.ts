import { getHolidaysInMonth, getHoliday, getHolidaysForYear } from '../src/holidays.js';
import { getMovableHoliday } from '../src/bahireHasab.js';
import { toGC } from '../src/conversions.js';
import { InvalidInputTypeError } from '../src/errors/errorHandler.js';
import { UnknownHolidayError } from '../src/errors/errorHandler.js';

describe('Holiday Calculation', () => {

    describe('getHolidaysInMonth', () => {
        test('should return fixed and movable holidays for a given month', () => {
            // Meskerem 2016 has Enkutatash (day 1) and Meskel (day 17)
            const holidays = getHolidaysInMonth(2016, 1);
            const holidayKeys = holidays.map(h => h.key);

            expect(holidayKeys).toContain('enkutatash');
            expect(holidayKeys).toContain('meskel');
        });

        test('should correctly calculate and include movable Christian holidays', () => {
            // In 2016 E.C., Fasika is on Miazia 27 and Siklet is on Miazia 25
            const holidays = getHolidaysInMonth(2016, 8);
            const fasika = holidays.find(h => h.key === 'fasika');
            const siklet = holidays.find(h => h.key === 'siklet');

            expect(fasika).toBeDefined();
            expect(fasika!.ethiopian.day).toBe(27);

            expect(siklet).toBeDefined();
            expect(siklet!.ethiopian.day).toBe(25);
        });
    });

    describe('Genna (Ethiopian Christmas)', () => {
        test('is on Tahsas 29 (January 7) in most years', () => {
            const genna = getHoliday('gena', 2015)!;
            expect(genna.ethiopian).toEqual({ year: 2015, month: 4, day: 29 });
            expect(toGC(2015, 4, 29)).toEqual({ year: 2023, month: 1, day: 7 });
        });

        test('is on Tahsas 28 (January 7) in the year after a leap year', () => {
            // 2015 E.C. has Pagume 6, so 2016 starts on September 12 and
            // Tahsas 29, 2016 is January 8, 2024. Genna was on January 7, 2024.
            const genna = getHoliday('gena', 2016)!;
            expect(genna.ethiopian).toEqual({ year: 2016, month: 4, day: 28 });
            expect(toGC(2016, 4, 28)).toEqual({ year: 2024, month: 1, day: 7 });
        });

        test('always falls on January 7 for 1900-2099', () => {
            for (let year = 1893; year <= 2091; year++) {
                const { month, day } = getHoliday('gena', year)!.ethiopian;
                expect(toGC(year, month, day)).toEqual({ year: year + 8, month: 1, day: 7 });
            }
        });

        test('is listed under Tahsas 28 by getHolidaysInMonth in 2016', () => {
            const genna = getHolidaysInMonth(2016, 4).find(h => h.key === 'gena');
            expect(genna!.ethiopian.day).toBe(28);
        });
    });

    describe('getMovableHoliday (Bahire Hasab)', () => {
        test('should return correct Fasika (Tinsaye) date for Ethiopian years 2012 to 2016', () => {
            expect(getMovableHoliday('TINSAYE', 2012)).toEqual({ year: 2012, month: 8, day: 11 });
            expect(getMovableHoliday('TINSAYE', 2013)).toEqual({ year: 2013, month: 8, day: 24 });
            expect(getMovableHoliday('TINSAYE', 2014)).toEqual({ year: 2014, month: 8, day: 16 });
            expect(getMovableHoliday('TINSAYE', 2015)).toEqual({ year: 2015, month: 8, day: 8 });
            expect(getMovableHoliday('TINSAYE', 2016)).toEqual({ year: 2016, month: 8, day: 27 });
        });

        test('should return correct Siklet (Good Friday) date for Ethiopian years 2012 to 2016', () => {
            expect(getMovableHoliday('SIKLET', 2012)).toEqual({ year: 2012, month: 8, day: 9 });
            expect(getMovableHoliday('SIKLET', 2013)).toEqual({ year: 2013, month: 8, day: 22 });
            expect(getMovableHoliday('SIKLET', 2014)).toEqual({ year: 2014, month: 8, day: 14 });
            expect(getMovableHoliday('SIKLET', 2015)).toEqual({ year: 2015, month: 8, day: 6 });
            expect(getMovableHoliday('SIKLET', 2016)).toEqual({ year: 2016, month: 8, day: 25 });
        });
    });

    describe('Error Handling', () => {
        test('getHolidaysInMonth should throw for invalid input types', () => {
            expect(() => getHolidaysInMonth('2016' as any, 1)).toThrow(InvalidInputTypeError);
            expect(() => getHolidaysInMonth(2016, 'one' as any)).toThrow(InvalidInputTypeError);
        });

        test('getHolidaysInMonth should throw for out-of-range month', () => {
            expect(() => getHolidaysInMonth(2016, 0)).toThrow(InvalidInputTypeError);
            expect(() => getHolidaysInMonth(2016, 14)).toThrow(InvalidInputTypeError);
        });

        test('getMovableHoliday should throw for invalid input type', () => {
            expect(() => getMovableHoliday('TINSAYE', null as any)).toThrow(InvalidInputTypeError);
            expect(() => getMovableHoliday('TINSAYE', '2016' as any)).toThrow(InvalidInputTypeError);
        });

        test('getMovableHoliday should throw for unknown holiday key', () => {
            expect(() => getMovableHoliday('UNKNOWN_HOLIDAY', 2016)).toThrow(UnknownHolidayError);
        });
    });

    describe('Movable Muslim Holidays', () => {
        test('should return correct date for Moulid in 2016', () => {
            // Moulid in 2016 E.C. was observed on Meskerem 16 (27 September 2023).
            const holiday = getHoliday('moulid', 2016)!;
            expect(holiday).toBeDefined();
            expect(holiday.ethiopian).toEqual({ year: 2016, month: 1, day: 16 });
            expect(holiday.tags).not.toContain('estimated');
        });

        test('should return correct date for Eid al-Fitr in 2016', () => {
            // Eid al-Fitr in 2016 E.C. was observed on Miazia 2 (10 April 2024),
            // a day after the calculated date.
            const holiday = getHoliday('eidFitr', 2016)!;
            expect(holiday).toBeDefined();
            expect(holiday.ethiopian).toEqual({ year: 2016, month: 8, day: 2 });
            expect(holiday.tags).not.toContain('estimated');
        });

        test('should return correct date for Eid al-Adha in 2016', () => {
            // Eid al-Adha in 2016 E.C. is on Sene 9
            const holiday = getHoliday('eidAdha', 2016)!;
            expect(holiday).toBeDefined();
            expect(holiday.ethiopian).toEqual({ year: 2016, month: 10, day: 9 });
        });
    });

});

describe('public holiday tags', () => {
    // Proclamation No. 1334/2024: 12 public holidays (days off); Martyrs' Day and Nations, Nationalities and Peoples' Day are memorial days only.
    test('the public filter returns exactly the 12 legal days off', () => {
        const keys = getHolidaysForYear(2018, { filter: 'public' }).map((h) => h.key).sort();
        expect(keys).toEqual(['enkutatash', 'meskel', 'gena', 'timket', 'adwa', 'labour', 'patriots', 'siklet', 'fasika', 'eidFitr', 'eidAdha', 'moulid'].sort());
    });

    test('memorial days are not public', () => {
        const keys = getHolidaysForYear(2018, { filter: 'memorial' }).map((h) => h.key).sort();
        expect(keys).toEqual(['beherbehereseb', 'martyrsDay']);
    });
});
