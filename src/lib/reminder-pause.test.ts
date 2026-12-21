import { it } from "node:test";
import assert from "node:assert/strict";
import { madridDate, remindersPaused } from "./reminder-pause";

it("pausa los recordatorios desde el 21 de diciembre hasta el 10 de enero de 2027 incluido", () => {
  for (const date of ["2026-12-21", "2026-12-25", "2027-01-01", "2027-01-10"]) assert.equal(remindersPaused(date), true);
  assert.equal(remindersPaused("2027-01-11"), false);
  assert.equal(remindersPaused("2026-12-20"), false);
});

it("aplica el día de Madrid aunque todavía sea el día anterior en UTC", () => {
  const date = madridDate(new Date("2027-01-10T23:30:00Z"));
  assert.equal(date, "2027-01-11");
  assert.equal(remindersPaused(date), false);
});