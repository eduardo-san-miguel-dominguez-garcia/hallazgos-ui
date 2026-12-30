import { describe, expect, test } from "vite-plus/test";
import {
  isSelectionDrag,
  SELECTION_DRAG_PX,
} from "../../app/features/hallazgos/_lib/selectionDrag";

describe("Hallazgos: clic o selección de texto en la fila", () => {
  const press = { x: 100, y: 50 };
  test("un clic, aunque resbale unos píxeles, no es selección", () => {
    expect(isSelectionDrag(press, press)).toBe(false);
    expect(isSelectionDrag(press, { x: 112, y: 50 })).toBe(false);
  });
  test("arrastrar en cualquier dirección sí lo es", () => {
    expect(isSelectionDrag(press, { x: 100 + SELECTION_DRAG_PX, y: 50 })).toBe(true);
    expect(isSelectionDrag(press, { x: 60, y: 50 })).toBe(true);
    expect(isSelectionDrag(press, { x: 100, y: 80 })).toBe(true);
  });
  test("sin haber presionado antes (clic por teclado o lector) cuenta como clic", () => {
    expect(isSelectionDrag(null, press)).toBe(false);
  });
});
