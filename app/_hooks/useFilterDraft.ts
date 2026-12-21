import { type SetStateAction, useState } from "react";

const keyOf = (value: unknown) => JSON.stringify(value);

const resolve = <T>(action: SetStateAction<T>, current: T): T =>
  typeof action === "function" ? (action as (previous: T) => T)(current) : action;

/**
 * Lo aplicado cambió por fuera del panel (quitar un chip, un enlace, otra
 * acción de la pantalla): cada campo que la persona no había tocado toma el
 * valor nuevo; lo que sí había cambiado y aún no aplica se conserva.
 */
export const mergeDraft = <T extends object>(previousApplied: T, draft: T, applied: T): T => {
  const merged = { ...applied };
  for (const key of Object.keys(draft) as (keyof T)[]) {
    if (keyOf(draft[key]) !== keyOf(previousApplied[key])) merged[key] = draft[key];
  }
  return merged;
};

/** Campos del borrador distintos de lo aplicado. */
export const changedFields = <T extends object>(draft: T, applied: T) =>
  (Object.keys({ ...applied, ...draft }) as (keyof T)[]).filter(
    (key) => keyOf(draft[key]) !== keyOf(applied[key]),
  );

export interface FilterDraftControl {
  /** Hay cambios en el panel que todavía no se aplican. */
  dirty: boolean;
  /** Cuántos campos cambiaron (para "Aplicar (3)"). */
  changes: number;
  apply: () => void;
  discard: () => void;
}

/**
 * Filtros con botón "Aplicar": los controles editan un borrador y la lista
 * (o el tablero) solo consulta con lo aplicado. Así elegir 40 opciones de
 * un selector, teclear una fecha o armar una combinación es una consulta y
 * no una por cada paso (dic-2026: marcar tipos uno por uno hacía 43
 * consultas por minuto y chocaba con el límite de la API).
 *
 * - `value` / `set`: el borrador, para los controles del panel.
 * - `apply`: lo aplica (botón, Enter).
 * - `applyNow`: cambia lo aplicado de inmediato (quitar un chip): una acción
 *   de un paso no necesita confirmación. Los demás cambios pendientes del
 *   borrador se conservan.
 * - `replace`: aplica un valor y descarta el borrador ("Limpiar todo").
 *
 * `normalize` limpia el borrador al aplicar (p. ej. comas sobrantes en una
 * lista de IDs): el borrador queda igual a lo aplicado.
 */
export function useFilterDraft<T extends object>(
  applied: T,
  setApplied: (next: T) => void,
  normalize: (value: T) => T = (value) => value,
) {
  const appliedKey = keyOf(applied);
  const [state, setState] = useState({ draft: applied, base: applied, baseKey: appliedKey });

  // Lo aplicado cambió (por el panel o por fuera): el borrador lo sigue en el
  // mismo render, sin un efecto que lo pinte primero desfasado.
  let current = state;
  if (state.baseKey !== appliedKey) {
    current = {
      draft: mergeDraft(state.base, state.draft, applied),
      base: applied,
      baseKey: appliedKey,
    };
    setState(current);
  }

  const draft = current.draft;
  const changes = changedFields(draft, applied).length;

  const set = (action: SetStateAction<T>) =>
    setState((previous) => ({ ...previous, draft: resolve(action, previous.draft) }));

  const apply = () => {
    if (!changes) return;
    const next = normalize(draft);
    setState({ draft: next, base: next, baseKey: keyOf(next) });
    setApplied(next);
  };

  const discard = () => setState((previous) => ({ ...previous, draft: previous.base }));

  const applyNow = (action: SetStateAction<T>) => {
    const next = resolve(action, applied);
    // El campo que se cambia también se cambia en el borrador (si la persona
    // lo tenía distinto, manda la acción explícita).
    setState((previous) => {
      const patched = { ...previous.draft };
      for (const key of changedFields(next, applied)) patched[key] = next[key];
      return { draft: patched, base: previous.base, baseKey: previous.baseKey };
    });
    setApplied(next);
  };

  const replace = (next: T) => {
    setState({ draft: next, base: next, baseKey: keyOf(next) });
    setApplied(next);
  };

  return {
    value: draft,
    set,
    applied,
    applyNow,
    replace,
    control: { dirty: changes > 0, changes, apply, discard } satisfies FilterDraftControl,
  };
}
