import { it } from "node:test";
import assert from "node:assert/strict";
import { studentLink } from "./reminder-email";
it("el enlace del alumno lleva el secreto en el fragmento, no en la ruta enviada a servidores", () => {
  const link = new URL(studentLink("11111111-1111-4111-8111-111111111111"));
  assert.equal(link.pathname, "/alumno");
  assert.equal(link.hash, "#11111111-1111-4111-8111-111111111111");
  assert.equal(link.search, "");
});
