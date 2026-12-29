import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { calendarWeeks, gridMonth, inScope, parseCalendarScope, parseMetadataDate, scopeLabel, shiftMonth } from "./calendar-scope"

describe("metadata dates", () => {
  test("normalises supported formats to one local day", () => {
    for (const value of ["2026-08-11", "2026-08-11T16:25:00", "2026-08-11 16:25:00", "Tuesday, August 11th 2026, 4:25:00 pm"]) {
      assert.equal(parseMetadataDate(value)?.day, "2026-08-11", value)
    }
    assert.equal(parseMetadataDate("2026-08-11")?.hasTime, false)
    assert.equal(parseMetadataDate("2026-08-11T16:25:00")?.hasTime, true)
    assert.equal(parseMetadataDate("2026-08-11T16:25:00Z")?.at, Date.UTC(2026, 7, 11, 16, 25))
  })

  test("returns null instead of guessing", () => {
    for (const value of [undefined, "", "  ", "last Tuesday", "11/08/2026", "2026-02-30", "2026", "2026-08-11 nonsense"]) {
      assert.equal(parseMetadataDate(value), null, String(value))
    }
  })
})

describe("calendar periods", () => {
  test("weeks use the ISO week year across New Year", () => {
    const week = parseCalendarScope("2026-W53")!
    assert.deepEqual([week.kind, week.firstDay, week.lastDay], ["week", "2026-12-28", "2027-01-03"])
    assert.equal(calendarWeeks("2027-01")[0].key, "2026-W53")
    assert.equal(parseCalendarScope("2027-W53"), null)
  })

  test("rejects malformed and impossible keys", () => {
    for (const key of ["2026-13", "2026-02-30", "2026-W00", "2026-W54", "today", ""]) assert.equal(parseCalendarScope(key), null, key)
  })

  test("day, week and month scopes include their edges only", () => {
    const day = parseCalendarScope("2026-07-30")!
    assert.deepEqual(["2026-07-29", "2026-07-30", "2026-07-31"].map((d) => inScope(d, day)), [false, true, false])
    const week = parseCalendarScope("2026-W31")!
    assert.deepEqual(["2026-07-26", "2026-07-27", "2026-08-02", "2026-08-03"].map((d) => inScope(d, week)), [false, true, true, false])
    const month = parseCalendarScope("2026-07")!
    assert.deepEqual(["2026-06-30", "2026-07-01", "2026-07-31", "2026-08-01"].map((d) => inScope(d, month)), [false, true, true, false])
  })

  test("the grid starts on Monday and covers the whole month", () => {
    const weeks = calendarWeeks("2026-07")
    assert.deepEqual(weeks.map((w) => w.number), [27, 28, 29, 30, 31])
    assert.equal(weeks[0].days[0].key, "2026-06-29")
    assert.equal(weeks.at(-1)!.days[6].key, "2026-08-02")
    assert.equal(shiftMonth("2026-12", 1), "2027-01")
  })

  test("a selection keeps the visible month while it still shows it", () => {
    const week = parseCalendarScope("2026-W31")!
    assert.equal(gridMonth(week, "2026-08"), "2026-08")
    assert.equal(gridMonth(week, "2026-05"), "2026-07")
    assert.equal(gridMonth(parseCalendarScope("2026-06-30")!, "2026-07"), "2026-07")
  })

  test("labels each period", () => {
    assert.deepEqual(["2026-07", "2026-W31", "2026-07-30"].map((k) => scopeLabel(parseCalendarScope(k)!)),
      ["July 2026", "Week 31, 27 Jul to 2 Aug 2026", "Thursday, 30 July 2026"])
  })
})
