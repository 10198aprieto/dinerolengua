import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { defaultMonth, monthlyRanking } from "./monthly-ranking";

const fine = { id: "1", student_name: "Ana", class_name: "4ºA", amount_cents: 20, is_paid: false, occurred_on: "2026-11-10" };
describe("ranking mensual", () => {
  it("solo cuenta las multas del mes y la clase elegidos", () => {
    const ranking = monthlyRanking([fine, { ...fine, id: "2", occurred_on: "2026-12-01" }, { ...fine, id: "3", class_name: "4ºB" }, { ...fine, id: "4", is_paid: true }], "4ºA", "2026-11");
    assert.deepEqual(ranking.map((s) => s.total), [40]);
  });
  it("muestra como máximo tres alumnos", () => {
    const ranking = monthlyRanking(["A", "B", "C", "D"].map((n, i) => ({ ...fine, id: n, student_name: n, amount_cents: 10 + i })), "4ºA", "2026-11");
    assert.deepEqual(ranking.map((s) => s.name), ["D", "C", "B"]);
  });
  it("elige el mes actual dentro del curso", () => {
    assert.equal(defaultMonth("2026-12-02"), "2026-12");
    assert.equal(defaultMonth("2026-05-01"), "2026-09");
    assert.equal(defaultMonth("2027-10-01"), "2027-08");
  });
});
