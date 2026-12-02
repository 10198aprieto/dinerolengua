import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { studentBadges } from "./badges";

const ids = (fines: Parameters<typeof studentBadges>[0], today: string) => studentBadges(fines, today).map((b) => b.id);
describe("insignias", () => {
  it("Pagador puntual cuando no debe nada", () => {
    assert.deepEqual(ids([{ amount_cents: 10, is_paid: true, occurred_on: "2026-12-01" }], "2026-12-02"), ["puntual"]);
  });
  it("Semana limpia tras 7 días sin multas", () => {
    assert.deepEqual(ids([{ amount_cents: 10, is_paid: false, occurred_on: "2026-11-25" }], "2026-12-02"), ["semana-limpia"]);
    assert.deepEqual(ids([{ amount_cents: 10, is_paid: false, occurred_on: "2026-11-26" }], "2026-12-02"), []);
  });
  it("Mes limpio tras 30 días sin multas", () => {
    assert.deepEqual(ids([{ amount_cents: 10, is_paid: false, occurred_on: "2026-11-02" }], "2026-12-02"), ["mes-limpio"]);
  });
  it("sin multas no hay insignias", () => {
    assert.deepEqual(ids([], "2026-12-02"), []);
  });
});
