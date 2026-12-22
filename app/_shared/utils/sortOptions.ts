/**
 * Orden A-Z de las opciones de los selectores. La API no garantiza un orden
 * (cada listado usa el de su tabla, a veces por id), así que la UI ordena.
 * En español, sin distinguir mayúsculas ni acentos ("CONDICIÓN" va junto a
 * "CONDICION") y con números naturales ("Zona 2" antes que "Zona 10").
 */
const collator = new Intl.Collator("es", { sensitivity: "base", numeric: true });

export const compareNames = (a?: string | null, b?: string | null): number =>
  collator.compare((a ?? "").trim(), (b ?? "").trim());

/** Copia ordenada por `name`; los empates conservan su orden original. */
export const sortByName = <T extends { name?: string | null }>(options: readonly T[]): T[] =>
  [...options].sort((a, b) => compareNames(a.name, b.name));
