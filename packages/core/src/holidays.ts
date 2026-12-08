import { addDays, makeDate, type ISODate } from "./dates";

/** Easter Sunday (Gregorian), Meeus/Jones/Butcher algorithm. */
export function easterSunday(year: number): ISODate {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return makeDate(year, month, day);
}

export interface NationalHoliday {
  date: ISODate;
  name: string;
}

/**
 * Italian national public holidays. San Francesco (4 October) is a national
 * holiday again from 2026; it can be switched off in settings.
 */
export function italianHolidays(year: number, opts: { includeSanFrancesco?: boolean } = {}): NationalHoliday[] {
  const easter = easterSunday(year);
  const list: NationalHoliday[] = [
    { date: makeDate(year, 1, 1), name: "Capodanno" },
    { date: makeDate(year, 1, 6), name: "Epifania" },
    { date: easter, name: "Pasqua" },
    { date: addDays(easter, 1), name: "Lunedì dell'Angelo" },
    { date: makeDate(year, 4, 25), name: "Festa della Liberazione" },
    { date: makeDate(year, 5, 1), name: "Festa del Lavoro" },
    { date: makeDate(year, 6, 2), name: "Festa della Repubblica" },
    { date: makeDate(year, 8, 15), name: "Ferragosto" },
    { date: makeDate(year, 11, 1), name: "Ognissanti" },
    { date: makeDate(year, 12, 8), name: "Immacolata Concezione" },
    { date: makeDate(year, 12, 25), name: "Natale" },
    { date: makeDate(year, 12, 26), name: "Santo Stefano" },
  ];
  if ((opts.includeSanFrancesco ?? true) && year >= 2026) {
    list.push({ date: makeDate(year, 10, 4), name: "San Francesco d'Assisi" });
  }
  return list.sort((a, b) => a.date.localeCompare(b.date));
}
