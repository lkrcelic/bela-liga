// The one pair that turns a @db.Date into YYYY-MM-DD and back: the day must never shift, whatever the clock or time zone.
import assert from "node:assert/strict";
import test from "node:test";
import {dayValue, isoDate, isoDateOrNull, nightValue} from "@/app/_lib/dates";

test("a day comes back as the same day, also over New Year, a leap day and the clock changes", () => {
  for (const day of ["2026-12-31", "2027-01-01", "2028-02-29", "2026-03-29", "2026-10-25"]) {
    assert.equal(isoDate(dayValue(day)), day);
    assert.equal(isoDate(nightValue(day)), day);
  }
});

test("a day is stored as UTC midnight, as Prisma keeps a DATE", () => {
  assert.equal(dayValue("2026-12-31").toISOString(), "2026-12-31T00:00:00.000Z");
});

test("a moment's day is its UTC day, not the server's or the league's", () => {
  // 23:30 in Zagreb on 31 December, and half an hour past midnight there on 1 January (still 31 December in UTC)
  assert.equal(isoDate(new Date("2026-12-31T23:30:00+01:00")), "2026-12-31");
  assert.equal(isoDate(new Date("2027-01-01T00:30:00+01:00")), "2026-12-31");
});

test("no date stays no date", () => {
  assert.equal(isoDateOrNull(null), null);
  assert.equal(isoDateOrNull(undefined), null);
  assert.equal(isoDateOrNull(dayValue("2026-12-25")), "2026-12-25");
});
