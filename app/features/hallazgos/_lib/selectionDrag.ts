interface Point {
  x: number;
  y: number;
}

/** Menos que esto es un clic con la mano poco firme, no una selección. */
export const SELECTION_DRAG_PX = 16;

/** True si entre presionar y soltar el mouse se movió como para seleccionar texto. */
export const isSelectionDrag = (press: Point | null, release: Point) =>
  !!press && Math.hypot(release.x - press.x, release.y - press.y) >= SELECTION_DRAG_PX;
