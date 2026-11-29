import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { courseRanking } from "./course-ranking";

const fine = { id: "1", student_name: "Mateo", class_name: "4ºB", amount_cents: 10, is_paid: false, occurred_on: "2026-11-29" };
describe("top 3 del curso por clase", () => {
  it("suma pagadas y pendientes sin duplicar alumnos", () => {
    const ranking = courseRanking([fine, { ...fine, id: "2", amount_cents: 50, is_paid: true }], "4ºB");
    assert.equal(ranking.length, 1);
    assert.equal(ranking[0]?.total, 60);
  });
  it("muestra solo los tres mayores totales de esa clase", () => {
    const ranking = courseRanking([fine, ...[20, 30, 40].map((amount) => ({ ...fine, id: String(amount), student_name: `Alumno ${amount}`, amount_cents: amount })), { ...fine, class_name: "3ºA", amount_cents: 1000 }], "4ºB");
    assert.deepEqual(ranking.map((student) => student.total), [40, 30, 20]);
  });
  it("solo incluye el curso 2026–2027", () => {
    const ranking = courseRanking([fine, { ...fine, occurred_on: "2026-08-31" }, { ...fine, occurred_on: "2027-09-01" }], "4ºB");
    assert.equal(ranking[0]?.total, 10);
  });
  it("resuelve empates por nombre y no inventa puestos vacíos", () => {
    assert.deepEqual(courseRanking([fine, { ...fine, student_name: "Ana" }], "4ºB").map((student) => student.name), ["Ana", "Mateo"]);
    assert.deepEqual(courseRanking([], "4ºB"), []);
  });
});