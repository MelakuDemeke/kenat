/**
 * Checks Kenat against tests/fixtures/reference-data.json, the expected values
 * shared by every Kenat port (generated from independent sources by
 * kenat_py's tools/generate_reference_data.py; do not edit by hand).
 */
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { toEC, toGC } from '../src/conversions.js';
import { toGeez, toArabic } from '../src/geezConverter.js';
import { getBahireHasab } from '../src/bahireHasab.js';
import { getHoliday, getHolidaysForYear } from '../src/holidays.js';
import { getFastingPeriod } from '../src/fasting.js';
import { FastingKeys } from '../src/constants.js';
import { Time } from '../src/Time.js';
import { gregorianToHijri, hijriToGregorian } from '../src/hijri.js';
import { getIslamicObservances } from '../src/observances.js';
import type { EthiopianDate, GregorianDate } from '../src/types.js';

type Triple = [number, number, number];

interface ReferenceData {
    conversions: { gregorian: string; ethiopian: Triple }[];
    movableFeasts: Record<string, Record<string, string>>;
    fixedHolidays: Record<string, Record<string, { gregorian: string; ethiopian: Triple }>>;
    publicHolidayKeys2018: string[];
    memorialHolidayKeys: string[];
    confirmedIslamicHolidays: Record<string, string[]>;
    fasts: Record<string, {
        abiyTsome: [string, string];
        nineveh: [string, string];
        tsomeNebiyat: [Triple, Triple];
        tsomeHawaryatEnd: Triple;
        tsomeHirkal: [string, string];
        tsomeArba: [string, string];
        himamat: [string, string];
        filseta: [Triple, Triple];
        tsomeTsige: [Triple, Triple];
        gahad: Triple;
        gahadGenna: Triple;
    }>;
    hijri: { gregorian: string; hijri: Triple }[];
    ramadanStarts: Record<string, string>;
    geez: [number, string][];
    ethiopianTime: [number, number, string][];
}

const DATA: ReferenceData = JSON.parse(
    readFileSync(fileURLToPath(new URL('./fixtures/reference-data.json', import.meta.url)), 'utf-8')
);

const iso = (g: GregorianDate): string =>
    `${String(g.year).padStart(4, '0')}-${String(g.month).padStart(2, '0')}-${String(g.day).padStart(2, '0')}`;
const eth = (d: EthiopianDate): Triple => [d.year, d.month, d.day];
const isoOfEth = (d: EthiopianDate): string => iso(toGC(d.year, d.month, d.day));
const parseIso = (s: string): Triple => s.split('-').map(Number) as Triple;

describe('shared reference data', () => {
    test('conversions in both directions', () => {
        for (const c of DATA.conversions) {
            const [y, m, d] = parseIso(c.gregorian);
            expect([c.gregorian, eth(toEC(y, m, d))]).toEqual([c.gregorian, c.ethiopian]);
            expect([c.ethiopian, iso(toGC(...c.ethiopian))]).toEqual([c.ethiopian, c.gregorian]);
        }
    });

    test('movable feasts by Gregorian date', () => {
        for (const [year, feasts] of Object.entries(DATA.movableFeasts)) {
            const bh = getBahireHasab(Number(year), { lang: 'english' }).movableFeasts;
            for (const [key, expected] of Object.entries(feasts)) {
                expect([year, key, iso(bh[key].gregorian!)]).toEqual([year, key, expected]);
            }
        }
    });

    test('fixed holidays (including dergDownfall)', () => {
        for (const [year, holidays] of Object.entries(DATA.fixedHolidays)) {
            for (const [key, expected] of Object.entries(holidays)) {
                const holiday = getHoliday(key, Number(year), { lang: 'english' });
                expect([year, key, holiday && eth(holiday.ethiopian)]).toEqual([year, key, expected.ethiopian]);
                expect([year, key, iso(toGC(...expected.ethiopian))]).toEqual([year, key, expected.gregorian]);
            }
        }
    });

    test('public and memorial holiday keys for 2018', () => {
        const publicKeys = getHolidaysForYear(2018, { filter: 'public' }).map((h) => h.key).sort();
        expect(publicKeys).toEqual(DATA.publicHolidayKeys2018);
        const memorialKeys = getHolidaysForYear(2018, { filter: 'memorial' }).map((h) => h.key).sort();
        expect(memorialKeys).toEqual(DATA.memorialHolidayKeys);
    });

    test('every confirmed Islamic holiday date is returned', () => {
        for (const [key, dates] of Object.entries(DATA.confirmedIslamicHolidays)) {
            for (const date of dates) {
                const year = toEC(...parseIso(date)).year;
                const found = getHolidaysForYear(year, { lang: 'english' })
                    .filter((h) => h.key === key)
                    .map((h) => iso(h.gregorian!));
                expect([key, date, found.includes(date)]).toEqual([key, date, true]);
            }
        }
    });

    test('fasts', () => {
        for (const [year, fasts] of Object.entries(DATA.fasts)) {
            const y = Number(year);
            const abiy = getFastingPeriod(FastingKeys.ABIY_TSOME, y)!;
            expect([year, isoOfEth(abiy.start), isoOfEth(abiy.end)]).toEqual([year, ...fasts.abiyTsome]);
            const nineveh = getFastingPeriod(FastingKeys.NINEVEH, y)!;
            expect([year, isoOfEth(nineveh.start), isoOfEth(nineveh.end)]).toEqual([year, ...fasts.nineveh]);
            const nebiyat = getFastingPeriod(FastingKeys.TSOME_NEBIYAT, y)!;
            expect([year, eth(nebiyat.start), eth(nebiyat.end)]).toEqual([year, ...fasts.tsomeNebiyat]);
            const hawaryat = getFastingPeriod(FastingKeys.TSOME_HAWARYAT, y)!;
            expect([year, eth(hawaryat.end)]).toEqual([year, fasts.tsomeHawaryatEnd]);
            for (const [key, name] of [
                [FastingKeys.TSOME_HIRKAL, 'tsomeHirkal'],
                [FastingKeys.TSOME_ARBA, 'tsomeArba'],
                [FastingKeys.HIMAMAT, 'himamat'],
            ] as const) {
                const p = getFastingPeriod(key, y)!;
                expect([year, name, isoOfEth(p.start), isoOfEth(p.end)]).toEqual([year, name, ...fasts[name]]);
            }
            for (const [key, name] of [
                [FastingKeys.FILSETA, 'filseta'],
                [FastingKeys.TSOME_TSIGE, 'tsomeTsige'],
            ] as const) {
                const p = getFastingPeriod(key, y)!;
                expect([year, name, eth(p.start), eth(p.end)]).toEqual([year, name, ...fasts[name]]);
            }
            expect([year, eth(getFastingPeriod(FastingKeys.GAHAD, y)!.start)]).toEqual([year, fasts.gahad]);
            expect([year, eth(getFastingPeriod(FastingKeys.GAHAD_GENNA, y)!.start)]).toEqual([year, fasts.gahadGenna]);
        }
    });

    test('Hijri (Umm al-Qura) dates in both directions', () => {
        for (const c of DATA.hijri) {
            const [y, m, d] = parseIso(c.gregorian);
            const h = gregorianToHijri({ year: y, month: m, day: d });
            expect([c.gregorian, [h.year, h.month, h.day]]).toEqual([c.gregorian, c.hijri]);
            expect([c.hijri, iso(hijriToGregorian(...c.hijri))]).toEqual([c.hijri, c.gregorian]);
        }
    });

    test('Ramadan start observance for Hijri years 1424-1495', () => {
        const startsByYear = new Map<number, string[]>();
        for (const [hijriYear, date] of Object.entries(DATA.ramadanStarts)) {
            if (Number(hijriYear) < 1424 || Number(hijriYear) > 1495) continue;
            const year = toEC(...parseIso(date)).year;
            if (!startsByYear.has(year)) {
                startsByYear.set(year, getIslamicObservances(year, null, { lang: 'english' })
                    .filter((o) => o.key === 'ramadanStart')
                    .map((o) => iso(o.gregorian)));
            }
            expect([hijriYear, startsByYear.get(year)!.includes(date)]).toEqual([hijriYear, true]);
        }
    });

    test.each(DATA.geez)('Ge\'ez numeral %i <-> %s', (n, geez) => {
        expect(toGeez(n)).toBe(geez);
        expect(toArabic(geez)).toBe(n);
    });

    test.each(DATA.ethiopianTime)('Gregorian hour %i is Ethiopian %i (%s)', (gregHour, ethHour, period) => {
        const t = Time.fromGregorian(gregHour, 0);
        expect([t.hour, t.period]).toEqual([ethHour, period]);
        expect(t.toGregorian().hour).toBe(gregHour);
    });
});
