import { addDays, addMonths, endOfISOWeek, endOfMonth, format, getISOWeek, isValid, parse, parseISO, startOfISOWeek } from "date-fns"

/**
 * A selectable calendar period. `key` is the period's identity in URLs and the
 * join key for anything published per period: `2026-07-30` for a daily page,
 * `2026-W31` for a weekly one. Day keys sort and compare as strings.
 */
export interface CalendarScope {
  kind: "month" | "week" | "day"
  key: string
  firstDay: string
  lastDay: string
}

export interface CalendarDay { key: string; number: number; month: string }
export interface CalendarWeek { key: string; number: number; days: CalendarDay[] }

export const dayKey = (date: Date): string => format(date, "yyyy-MM-dd")
export const monthKey = (date: Date): string => format(date, "yyyy-MM")
export const weekKey = (date: Date): string => format(date, "RRRR-'W'II")

/** Read `yyyy-MM`, `yyyy-Www` or `yyyy-MM-dd`; null for anything else. */
export function parseCalendarScope(key: string): CalendarScope | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
    return isValid(parseISO(key)) ? { kind: "day", key, firstDay: key, lastDay: key } : null
  }
  if (/^\d{4}-\d{2}$/.test(key)) {
    const start = parseISO(`${key}-01`)
    return isValid(start) ? { kind: "month", key, firstDay: dayKey(start), lastDay: dayKey(endOfMonth(start)) } : null
  }
  const week = /^(\d{4})-W(\d{2})$/.exec(key)
  if (!week) return null
  // 4 January is always in ISO week 1.
  const start = addDays(startOfISOWeek(new Date(Number(week[1]), 0, 4)), (Number(week[2]) - 1) * 7)
  if (weekKey(start) !== key) return null
  return { kind: "week", key, firstDay: dayKey(start), lastDay: dayKey(endOfISOWeek(start)) }
}

export function inScope(day: string, scope: CalendarScope): boolean {
  return day >= scope.firstDay && day <= scope.lastDay
}

/** Monday-first weeks that cover the month, including neighbouring days. */
export function calendarWeeks(month: string): CalendarWeek[] {
  const first = parseISO(`${month}-01`)
  const last = endOfMonth(first)
  const weeks: CalendarWeek[] = []
  for (let monday = startOfISOWeek(first); monday <= last; monday = addDays(monday, 7)) {
    weeks.push({
      key: weekKey(monday),
      number: getISOWeek(monday),
      days: Array.from({ length: 7 }, (_, i) => {
        const date = addDays(monday, i)
        return { key: dayKey(date), number: date.getDate(), month: monthKey(date) }
      }),
    })
  }
  return weeks
}

export function shiftMonth(month: string, by: number): string {
  return monthKey(addMonths(parseISO(`${month}-01`), by))
}

/**
 * The month to draw for a selection. A week or an edge day can belong to two
 * grids, so keep the one on screen while it still shows the selection.
 */
export function gridMonth(scope: CalendarScope, current?: string): string {
  if (scope.kind === "month") return scope.key
  if (current && calendarWeeks(current).some((week) => week.days.some((day) => day.key === scope.firstDay))) return current
  // ISO weeks belong to the month that holds their Thursday.
  return monthKey(scope.kind === "week" ? addDays(parseISO(scope.firstDay), 3) : parseISO(scope.firstDay))
}

export function scopeLabel(scope: CalendarScope): string {
  const first = parseISO(scope.firstDay)
  if (scope.kind === "day") return format(first, "EEEE, d MMMM yyyy")
  if (scope.kind === "month") return format(first, "MMMM yyyy")
  const last = parseISO(scope.lastDay)
  const start = format(first, first.getFullYear() !== last.getFullYear() ? "d MMM yyyy" : first.getMonth() !== last.getMonth() ? "d MMM" : "d")
  return `Week ${getISOWeek(first)}, ${start} to ${format(last, "d MMM yyyy")}`
}

export interface MetadataDate {
  at: number
  /** Local calendar day. A date-only value keeps its written day in every time zone. */
  day: string
  hasTime: boolean
}

const HUMAN = "EEEE, MMMM do yyyy, h:mm:ss a"

/** Normalise an explicit metadata date. Unknown formats return null: never guess a day. */
export function parseMetadataDate(value: string | undefined): MetadataDate | null {
  const text = value?.trim()
  if (!text) return null
  const iso = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}.*)?$/.test(text)
  const date = iso ? parseISO(text.replace(" ", "T")) : parse(text, HUMAN, new Date(0))
  if (!isValid(date)) return null
  return { at: date.getTime(), day: dayKey(date), hasTime: text.length > 10 }
}
