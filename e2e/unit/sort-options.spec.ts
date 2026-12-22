import { describe, expect, test } from "vite-plus/test";

import { compareNames, sortByName } from "../../app/_shared/utils/sortOptions";

// Selectores: las opciones se muestran A-Z, en español, sin importar
// mayúsculas ni acentos, y con números en orden natural.

describe("sortByName", () => {
  test("ordena el catálogo de tipos como lo vería el usuario", () => {
    const types = [
      "SEÑALIZACION - LUCES SALIDAS DE EMERGENCIA",
      "CONDICIÓN DE PUERTAS DE ACCESO PRINCIPAL",
      "SIST. DE ILUMINACION EXTERNA",
      "CONDICIÓN DE PUERTAS DE ACCESO EMPLEADOS",
      "EXTINTORES DIF. DEPENDECIAS",
      "CERRADURAS PUERTAS OFICINAS",
      "CONTROL DE ACCESO BIOMETRICOS",
    ].map((name, id) => ({ id, name }));

    expect(sortByName(types).map(({ name }) => name)).toEqual([
      "CERRADURAS PUERTAS OFICINAS",
      "CONDICIÓN DE PUERTAS DE ACCESO EMPLEADOS",
      "CONDICIÓN DE PUERTAS DE ACCESO PRINCIPAL",
      "CONTROL DE ACCESO BIOMETRICOS",
      "EXTINTORES DIF. DEPENDECIAS",
      "SEÑALIZACION - LUCES SALIDAS DE EMERGENCIA",
      "SIST. DE ILUMINACION EXTERNA",
    ]);
  });

  test("no distingue mayúsculas ni acentos y la ñ va después de la n", () => {
    const names = ["zona", "Área", "ñandú", "Almacén", "nave", "Oficina"];
    expect(sortByName(names.map((name) => ({ name }))).map(({ name }) => name)).toEqual([
      "Almacén",
      "Área",
      "nave",
      "ñandú",
      "Oficina",
      "zona",
    ]);
  });

  test("números en orden natural", () => {
    const names = ["Zona 10", "Zona 2", "Zona 1"];
    expect(sortByName(names.map((name) => ({ name }))).map(({ name }) => name)).toEqual([
      "Zona 1",
      "Zona 2",
      "Zona 10",
    ]);
  });

  test("no modifica la lista original y los empates conservan su orden", () => {
    const original = [
      { id: 1, name: "Línea" },
      { id: 2, name: "Bodega" },
      { id: 3, name: "linea" },
    ];
    const copy = [...original];
    expect(sortByName(original).map(({ id }) => id)).toEqual([2, 1, 3]);
    expect(original).toEqual(copy);
  });

  test("nombres vacíos o con espacios no rompen el orden", () => {
    expect(compareNames(undefined, "A")).toBeLessThan(0);
    expect(compareNames(null, null)).toBe(0);
    expect(compareNames("  Bodega", "Almacén")).toBeGreaterThan(0);
  });
});
