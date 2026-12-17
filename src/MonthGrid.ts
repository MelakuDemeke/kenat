import { Kenat } from './Kenat.js';
import { getHolidaysInMonth } from './holidays.js';
import { toGeez } from './geezConverter.js';
import orthodoxMonthlydaysByDay from './nigs.json' with { type: 'json' };
import { daysOfWeek, monthNames, HolidayTags, holidayInfo } from './constants.js';
import { getWeekday, validateNumericInputs } from './utils.js';
import { InvalidGridConfigError } from './errors/errorHandler.js';
import { toEC } from './conversions.js';
import { gregorianToHijri, gregorianToOrdinal, hijriMonthName, ordinalToGregorian } from './hijri.js';
import { getIslamicObservances } from './observances.js';
import type { Holiday, Lang, LocalizedText, IslamicObservanceKind } from './types.js';

/** A single Orthodox commemoration recurring on a given day-of-month, as stored in nigs.json. */
interface OrthodoxDayEntry {
    id: string;
    name: LocalizedText;
    description: LocalizedText;
    major: boolean;
    negs: number[];
}

export interface MonthGridConfig {
    year?: number;
    month?: number;
    weekStart?: number;
    useGeez?: boolean;
    weekdayLang?: Lang;
    holidayFilter?: string | string[] | null;
    mode?: 'christian' | 'muslim' | 'public' | null;
    showAllSaints?: boolean;
    /** Show the Hijri date on every day and list the Hijri months the grid spans. Defaults to true in 'muslim' mode. */
    showHijri?: boolean;
    /**
     * Shift the Hijri calendar by -2..2 days to match local moon sighting (see hijri.ts).
     * Also moves calculated (estimated) Islamic holidays. Defaults to 0.
     */
    hijriAdjustment?: number;
}

/** Hijri date of a grid day, with its localized month name. */
export interface MonthGridHijriDate {
    year: number;
    month: number;
    day: number;
    monthName: string;
}

/** A Hijri month spanned by the grid. */
export interface MonthGridHijriMonth {
    year: number;
    month: number;
    monthName: string;
}

/** A holiday-like entry attached to a day cell; saint/Jummah entries are looser than a full `Holiday`. */
export interface DayHolidayEntry {
    key: string;
    name?: string;
    description?: string;
    tags: string[];
    isNigs?: boolean;
    ethiopian?: Holiday['ethiopian'];
    gregorian?: Holiday['gregorian'];
    movable?: boolean;
    /** Set on Islamic observances (Muslim mode); see getIslamicObservances. */
    kind?: IslamicObservanceKind;
    hijri?: { year: number; month: number; day: number };
}

export interface MonthGridDay {
    ethiopian: { year: number | string; month: number | string; day: number | string };
    gregorian: { year: number; month: number; day: number };
    weekday: number;
    weekdayName: string;
    isToday: boolean;
    holidays: DayHolidayEntry[];
    /** Present when `showHijri` is on. */
    hijri?: MonthGridHijriDate;
}

export interface MonthGridResult {
    headers: string[];
    days: (MonthGridDay | null)[];
    year: number | string;
    month: number;
    monthName: string;
    /** The Hijri months this Ethiopian month spans, in order. Present when `showHijri` is on. */
    hijriMonths?: MonthGridHijriMonth[];
    up: () => MonthGridResult;
    down: () => MonthGridResult;
}

export class MonthGrid {
    year: number;
    month: number;
    weekStart: number;
    useGeez: boolean;
    weekdayLang: Lang;
    holidayFilter: string | string[] | null;
    mode: 'christian' | 'muslim' | 'public' | null;
    showAllSaints: boolean;
    showHijri: boolean;
    hijriAdjustment: number;

    constructor(config: MonthGridConfig = {}) {
        this._validateConfig(config);
        const current = Kenat.now().getEthiopian();
        this.year = config.year ?? current.year;
        this.month = config.month ?? current.month;
        this.weekStart = config.weekStart ?? 1;
        this.useGeez = config.useGeez ?? false;
        this.weekdayLang = config.weekdayLang ?? 'amharic';
        this.holidayFilter = config.holidayFilter ?? null;
        this.mode = config.mode ?? null;
        this.showAllSaints = config.showAllSaints ?? false;
        this.showHijri = config.showHijri ?? this.mode === 'muslim';
        this.hijriAdjustment = config.hijriAdjustment ?? 0;
    }

    _validateConfig(config: MonthGridConfig): void {
        const { year, month, weekStart, weekdayLang } = config;
        if ((year !== undefined && month === undefined) || (year === undefined && month !== undefined)) {
            throw new InvalidGridConfigError('If providing year or month, both must be provided.');
        }
        if (year !== undefined) validateNumericInputs('MonthGrid.constructor', { year });
        if (month !== undefined) validateNumericInputs('MonthGrid.constructor', { month });
        if (weekStart !== undefined) {
            validateNumericInputs('MonthGrid.constructor', { weekStart });
            if (weekStart < 0 || weekStart > 6) {
                throw new InvalidGridConfigError(`Invalid weekStart value: ${weekStart}. Must be between 0 and 6.`);
            }
        }
        if (weekdayLang !== undefined) {
            if (typeof weekdayLang !== 'string' || !Object.keys(daysOfWeek).includes(weekdayLang)) {
                throw new InvalidGridConfigError(`Invalid weekdayLang: "${weekdayLang}". Must be one of [${Object.keys(daysOfWeek).join(', ')}].`);
            }
        }
        const { hijriAdjustment } = config;
        if (hijriAdjustment !== undefined) {
            if (typeof hijriAdjustment !== 'number' || !Number.isInteger(hijriAdjustment) || hijriAdjustment < -2 || hijriAdjustment > 2) {
                throw new InvalidGridConfigError(`Invalid hijriAdjustment: ${hijriAdjustment}. Must be an integer from -2 to 2.`);
            }
        }
    }

    static create(config: MonthGridConfig = {}): MonthGridResult {
        const instance = new MonthGrid(config);
        return instance.generate();
    }

    generate(): MonthGridResult {
        const rawDays = this._getRawDays();
        const holidays = this._getFilteredHolidays();
        const saints = this._getSaintsMap();
        const paddedDays = this._mergeDays(rawDays, holidays, saints);
        const headers = this._getWeekdayHeaders();
        const monthName = this._getLocalizedMonthName();
        const yearLabel = this._getLocalizedYear();

        const result: MonthGridResult = {
            headers,
            days: paddedDays,
            year: yearLabel,
            month: this.month,
            monthName,
            up: () => this.up().generate(),
            down: () => this.down().generate()
        };
        if (this.showHijri) {
            // The Hijri months this Ethiopian month spans, e.g. Ramadan and Shawwal.
            const hijriMonths: MonthGridHijriMonth[] = [];
            for (const day of paddedDays) {
                if (!day?.hijri) continue;
                const last = hijriMonths[hijriMonths.length - 1];
                if (!last || last.year !== day.hijri.year || last.month !== day.hijri.month) {
                    hijriMonths.push({ year: day.hijri.year, month: day.hijri.month, monthName: day.hijri.monthName });
                }
            }
            result.hijriMonths = hijriMonths;
        }
        return result;
    }

    _getRawDays() {
        const base = new Kenat(`${this.year}/${this.month}/1`);
        return base.getMonthCalendar(this.year, this.month, this.useGeez);
    }

    _getFilteredHolidays(): Holiday[] {
        let filter = this.holidayFilter;
        if (this.mode === 'christian') filter = [HolidayTags.CHRISTIAN];
        if (this.mode === 'muslim') filter = [HolidayTags.MUSLIM];
        if (this.mode === 'public') filter = [HolidayTags.PUBLIC];
        const options = { lang: this.weekdayLang, filter };
        if (!this.hijriAdjustment) {
            return getHolidaysInMonth(this.year, this.month, options);
        }

        // With a Hijri adjustment, calculated (estimated) Islamic holidays move by
        // that many days, so they can cross into this month from the months either side.
        const neighbours: [number, number][] = [
            this.month > 1 ? [this.year, this.month - 1] : [this.year - 1, 13],
            [this.year, this.month],
            this.month < 13 ? [this.year, this.month + 1] : [this.year + 1, 1],
        ];
        const result: Holiday[] = [];
        for (const [y, m] of neighbours) {
            for (const h of getHolidaysInMonth(y, m, options)) {
                let holiday = h;
                if (h.tags.includes(HolidayTags.ESTIMATED) && h.gregorian) {
                    const gregorian = ordinalToGregorian(gregorianToOrdinal(h.gregorian) - this.hijriAdjustment);
                    holiday = { ...h, gregorian, ethiopian: toEC(gregorian.year, gregorian.month, gregorian.day) };
                }
                if (holiday.ethiopian.year === this.year && holiday.ethiopian.month === this.month) {
                    result.push(holiday);
                }
            }
        }
        return result;
    }

    _getObservancesMap(): Record<number, DayHolidayEntry[]> {
        if (this.mode !== 'muslim') return {};
        const map: Record<number, DayHolidayEntry[]> = {};
        for (const o of getIslamicObservances(this.year, this.month, { lang: this.weekdayLang, hijriAdjustment: this.hijriAdjustment })) {
            (map[o.ethiopian.day] ||= []).push(o);
        }
        return map;
    }

    _getSaintsMap(): Record<number, DayHolidayEntry[]> {
        if (this.mode !== 'christian') return {};
        const map: Record<number, DayHolidayEntry[]> = {};

        const dayEntries = orthodoxMonthlydaysByDay as unknown as Record<string, OrthodoxDayEntry[]>;

        Object.entries(dayEntries).forEach(([dayStr, entries]) => {
            const day = Number(dayStr);
            entries.forEach(entry => {
                const isNigs = entry.negs.includes(this.month);
                if (!isNigs && !this.showAllSaints) return;

                if (!map[day]) map[day] = [];
                map[day].push({
                    key: entry.id,
                    name: entry.name[this.weekdayLang] || entry.name.english,
                    description: entry.description[this.weekdayLang] || entry.description.english,
                    isNigs,
                    tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN, isNigs ? 'NIGS' : 'SAINT_DAY']
                });
            });
        });
        return map;
    }

    _mergeDays(rawDays: any[], holidaysList: Holiday[], saintsMap: Record<number, DayHolidayEntry[]>): (MonthGridDay | null)[] {
        const today = Kenat.now().getEthiopian();
        const labels = (daysOfWeek as Record<string, string[]>)[this.weekdayLang] || daysOfWeek.amharic;
        const monthLabels = (monthNames as Record<string, string[]>)[this.weekdayLang] || monthNames.amharic;
        const observancesMap = this._getObservancesMap();
        const holidayMap: Record<string, DayHolidayEntry[]> = {};
        holidaysList.forEach(h => {
            const key = `${h.ethiopian.year}-${h.ethiopian.month}-${h.ethiopian.day}`;
            if (!holidayMap[key]) holidayMap[key] = [];
            holidayMap[key].push(h);
        });

        const mapped: MonthGridDay[] = rawDays.map(day => {
            const eth = day.ethiopian;
            const greg = day.gregorian;
            const weekday = getWeekday(eth);
            const key = `${eth.year}-${eth.month}-${eth.day}`;
            let holidays: DayHolidayEntry[] = [...(holidayMap[key] || [])];

            if (this.mode === 'christian') {
                holidays = holidays.concat(saintsMap[eth.day] || []);
            }

            if (this.mode === 'muslim') {
                holidays = holidays.concat(observancesMap[eth.day] || []);
            }

            if (this.mode === 'muslim' && weekday === 5) {
                const j = holidayInfo.jummah;
                holidays.push({
                    key: 'jummah',
                    name: j.name[this.weekdayLang] || j.name.english,
                    description: j.description[this.weekdayLang] || j.description.english,
                    tags: [HolidayTags.RELIGIOUS, HolidayTags.MUSLIM]
                });
            }

            const entry: MonthGridDay = {
                ethiopian: {
                    year: this.useGeez ? toGeez(eth.year) : eth.year,
                    month: this.useGeez ? monthLabels[eth.month - 1] : eth.month,
                    day: this.useGeez ? toGeez(eth.day) : eth.day
                },
                gregorian: greg,
                weekday,
                weekdayName: labels[weekday],
                isToday: eth.year === today.year && eth.month === today.month && eth.day === today.day,
                holidays
            };
            if (this.showHijri) {
                const h = gregorianToHijri(greg, this.hijriAdjustment);
                entry.hijri = { ...h, monthName: hijriMonthName(h.month, this.weekdayLang) };
            }
            return entry;
        });

        const offset = ((mapped.length > 0 ? mapped[0].weekday : (new Date(this.year, this.month - 1, 1).getDay())) - this.weekStart + 7) % 7;
        return (Array(offset).fill(null) as (MonthGridDay | null)[]).concat(mapped);
    }

    _getWeekdayHeaders(): string[] {
        const labels = (daysOfWeek as Record<string, string[]>)[this.weekdayLang] || daysOfWeek.amharic;
        return labels.slice(this.weekStart).concat(labels.slice(0, this.weekStart));
    }

    _getLocalizedMonthName(): string {
        return ((monthNames as Record<string, string[]>)[this.weekdayLang] || monthNames.amharic)[this.month - 1];
    }

    _getLocalizedYear(): number | string {
        return this.useGeez ? toGeez(this.year) : this.year;
    }

    up(): this {
        if (this.month === 13) {
            this.month = 1;
            this.year++;
        } else {
            this.month++;
        }
        return this;
    }

    down(): this {
        if (this.month === 1) {
            this.month = 13;
            this.year--;
        } else {
            this.month--;
        }
        return this;
    }
}
