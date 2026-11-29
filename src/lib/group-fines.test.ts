import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { groupFines } from "./group-fines";

const fine = { id: "1", student_name: "Mateo Fernández Prieto", class_name: "4ºB", amount_cents: 10, is_paid: false, occurred_on: "2026-11-29" };

describe("deudas agrupadas del panel", () => {
  it("suma las deudas de la misma persona en una sola fila", () => {
    const groups = groupFines([fine, { ...fine, id: "2", amount_cents: 50 }]);
    assert.equal(groups.length, 1);
    assert.equal(groups[0]?.pending_cents, 60);
    assert.deepEqual(groups[0]?.fines.map((row) => row.id), ["1", "2"]);
  });
  it("no repite al alumno cuando tiene multas pagadas y pendientes", () => {
    const groups = groupFines([fine, { ...fine, id: "2", amount_cents: 20, is_paid: true }]);
    assert.equal(groups.length, 1);
    assert.equal(groups[0]?.pending_cents, 10);
    assert.equal(groups[0]?.paid_cents, 20);
  });
  it("agrupa diferencias de mayúsculas, espacios y composición de acentos", () => {
    const groups = groupFines([fine, { ...fine, id: "2", student_name: "  MATEO   FERNA\u0301NDEZ PRIETO  " }]);
    assert.equal(groups.length, 1);
    assert.equal(groups[0]?.pending_cents, 20);
  });
  it("mantiene separadas las clases", () => {
    assert.equal(groupFines([fine, { ...fine, id: "2", class_name: "3ºA" }]).length, 2);
  });
});