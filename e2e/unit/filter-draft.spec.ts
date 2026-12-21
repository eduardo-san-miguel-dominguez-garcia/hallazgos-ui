import { describe, expect, test } from "vite-plus/test";

import { changedFields, mergeDraft } from "../../app/_hooks/useFilterDraft";

interface Filters {
  name: string;
  plantId: string;
  typeIds: string[];
}

const EMPTY: Filters = { name: "", plantId: "", typeIds: [] };

describe("changedFields", () => {
  test("sin cambios no hay nada que aplicar", () => {
    expect(changedFields(EMPTY, { ...EMPTY })).toEqual([]);
  });

  test("cuenta cada campo distinto una vez, también en listas", () => {
    const draft = { ...EMPTY, name: "Prensa", typeIds: ["78", "79", "80"] };
    expect(changedFields(draft, EMPTY)).toEqual(["name", "typeIds"]);
  });

  test("una lista con los mismos valores no cuenta como cambio", () => {
    expect(changedFields({ ...EMPTY, typeIds: ["1"] }, { ...EMPTY, typeIds: ["1"] })).toEqual([]);
  });
});

describe("mergeDraft", () => {
  test("lo que no se tocó sigue a lo aplicado (p. ej. quitar un chip)", () => {
    const previous = { ...EMPTY, name: "Prensa", plantId: "1" };
    const draft = { ...previous };
    const applied = { ...previous, name: "" };
    expect(mergeDraft(previous, draft, applied)).toEqual(applied);
  });

  test("conserva lo que la persona cambió y aún no aplica", () => {
    const previous = { ...EMPTY, name: "Prensa", plantId: "1" };
    const draft = { ...previous, typeIds: ["78", "79"] };
    const applied = { ...previous, name: "" };
    expect(mergeDraft(previous, draft, applied)).toEqual({
      name: "",
      plantId: "1",
      typeIds: ["78", "79"],
    });
  });

  test("un campo cambiado en el panel gana sobre el cambio externo", () => {
    const previous = { ...EMPTY, plantId: "1" };
    const draft = { ...previous, plantId: "2" };
    const applied = { ...previous, plantId: "" };
    expect(mergeDraft(previous, draft, applied).plantId).toBe("2");
  });
});
