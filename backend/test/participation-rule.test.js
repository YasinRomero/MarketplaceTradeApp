import assert from "node:assert/strict";
import test from "node:test";
import { getPendingRequestCapacity, getPendingRequestLimit } from "../src/utils/participation-rule.js";

test("RN-03: Los estudiantes INICIALES tienen dos solicitudes pendientes", () => {
  assert.equal(getPendingRequestLimit("INICIAL"), 2);
  assert.deepEqual(getPendingRequestCapacity("INICIAL", 2), {
    nivelParticipacion: "INICIAL",
    pendientes: 2,
    limite: 2,
    disponibles: 0
  });
});

test("RN-03: Los estudiantes FRECUENTES tienen cinco solicitudes pendientes", () => {
  assert.equal(getPendingRequestLimit("FRECUENTE"), 5);
  assert.deepEqual(getPendingRequestCapacity("FRECUENTE", 3), {
    nivelParticipacion: "FRECUENTE",
    pendientes: 3,
    limite: 5,
    disponibles: 2
  });
});

test("RN-03: El nivel desconocido aplica el límite inicial y nunca devuelve cupo negativo", () => {
  assert.equal(getPendingRequestLimit("OTRO"), 2);
  assert.equal(getPendingRequestCapacity("OTRO", 4).disponibles, 0);
});
