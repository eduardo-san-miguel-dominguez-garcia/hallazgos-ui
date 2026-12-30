import type { Page } from "@playwright/test";

import { mockGet } from "./support/api";
import { expect, test } from "./support/fixtures";
import {
  applyFilters,
  fillDate,
  openFilters,
  pickMany,
  pickOption,
  sessionPlants,
  trackPageErrors,
} from "./support/ui";

// Filtros de la lista de hallazgos con los catálogos reales. Cada filtro
// viaja como parámetro de GET /evidences (listas separadas por comas).

/** Espera la siguiente consulta de hallazgos cuyos parámetros cumplan `match`. */
const nextQuery = (page: Page, match: (params: Record<string, string>) => boolean) =>
  page.waitForRequest((request) => {
    const url = new URL(request.url());
    if (!url.pathname.endsWith("/api/v1/evidences")) return false;
    return match(Object.fromEntries(url.searchParams));
  });

/** Cierra el panel: lo aplicado se ve como chips debajo de la barra. */
const collapseFilters = async (page: Page) => {
  const toggle = page
    .getByRole("region", { name: "Filtros" })
    .getByRole("button", { name: /^Filtros/ });
  if ((await toggle.getAttribute("aria-expanded")) === "true") await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
};

/** Chip de un filtro aplicado (cierra el panel para verlo). */
const chip = async (page: Page, text: string | RegExp) => {
  await collapseFilters(page);
  return page
    .getByRole("group", { name: "Filtros aplicados" })
    .locator(".MuiChip-root")
    .filter({ hasText: text });
};

test.describe("Hallazgos: filtros", () => {
  // Antes "Tipo" quedaba deshabilitado sin clasificación: en celular se tocaba
  // varias veces sin respuesta (rage click en RUM).
  test("Tipo sin clasificación abre y dice qué elegir antes", async ({ page }) => {
    await page.goto("/hallazgos");
    await openFilters(page);
    const type = page.getByRole("combobox", { name: "Tipo", exact: true });
    await expect(type).toBeEnabled();
    await type.click();
    await expect(page.locator(".MuiAutocomplete-noOptions")).toHaveText(
      "Seleccione una clasificación",
    );
    await expect(page.getByRole("option")).toHaveCount(0);
    await page.keyboard.press("Escape");

    await pickMany(page, "Clasificación");
    await type.click();
    await expect(page.getByRole("option").first()).toBeVisible();
    await page.keyboard.press("Escape");
  });

  // En RUM se vio a alguien recorrer y arrastrar la lista de "Tipo" sin saber
  // que podía escribir para filtrar.
  test("las listas largas invitan a escribir para buscar", async ({ page }) => {
    await mockGet(page, "/main-types", [
      {
        id: 9801,
        name: "E2E Muchos tipos",
        isActive: true,
        secondaryTypes: Array.from({ length: 8 }, (_, index) => ({
          id: 9810 + index,
          name: `E2E Tipo ${index + 1}`,
          isActive: true,
        })),
      },
      { id: 9802, name: "E2E Pocos tipos", isActive: true, secondaryTypes: [] },
    ]);
    await page.goto("/hallazgos");
    await openFilters(page);

    // Dos clasificaciones: caben sin desplazar, sin aviso.
    const mainType = page.getByRole("combobox", { name: "Clasificación", exact: true });
    await expect(mainType).not.toHaveAttribute("placeholder");
    await pickMany(page, "Clasificación");

    const type = page.getByRole("combobox", { name: "Tipo", exact: true });
    await expect(type).toHaveAttribute("placeholder", "Escribe para buscar");
    await type.click();
    await expect(page.getByRole("option", { name: /^E2E Tipo \d$/ })).toHaveCount(8);
    await page.getByRole("option", { name: "E2E Tipo 1" }).click();
    await page.keyboard.press("Escape");
    // Con algo elegido ya no se muestra.
    await expect(type).not.toHaveAttribute("placeholder");
  });

  // Los catálogos llegan en el orden de la API (a veces por id): los
  // selectores los muestran A-Z. Los estatus conservan su orden de flujo.
  test("los selectores muestran los catálogos en orden alfabético", async ({ page }) => {
    const secondaryTypes = [
      "E2E SEÑALIZACION - LUCES",
      "E2E CONDICIÓN DE PUERTAS PRINCIPAL",
      "E2E SIST. DE ILUMINACION",
      "E2E CONDICIÓN DE PUERTAS EMPLEADOS",
      "E2E CERRADURAS PUERTAS",
      "E2E CONTROL DE ACCESO",
    ].map((name, index) => ({ id: 9830 + index, name, isActive: true }));
    await mockGet(page, "/main-types", [
      { id: 9821, name: "E2E Seguridad", isActive: true, secondaryTypes },
      { id: 9820, name: "E2E Mantenimiento", isActive: true, secondaryTypes: [] },
    ]);
    await page.goto("/hallazgos");
    await openFilters(page);

    const optionNames = async (label: string) => {
      await page.getByRole("combobox", { name: label, exact: true }).click();
      const options = page.getByRole("listbox").getByRole("option");
      await expect(options.first()).toBeVisible();
      const names = (await options.allTextContents()).map((name) => name.trim());
      await page.keyboard.press("Escape");
      return names;
    };

    expect(await optionNames("Clasificación")).toEqual(["E2E Mantenimiento", "E2E Seguridad"]);
    await pickOption(page, "Clasificación", "E2E Seguridad", { apply: false });
    await page.keyboard.press("Escape");
    expect(await optionNames("Tipo")).toEqual([
      "E2E CERRADURAS PUERTAS",
      "E2E CONDICIÓN DE PUERTAS EMPLEADOS",
      "E2E CONDICIÓN DE PUERTAS PRINCIPAL",
      "E2E CONTROL DE ACCESO",
      "E2E SEÑALIZACION - LUCES",
      "E2E SIST. DE ILUMINACION",
    ]);
    expect(await optionNames("Estatus")).toEqual([
      "Abierto",
      "En progreso",
      "Cerrado",
      "Cancelado",
    ]);
  });

  // En RUM se vio a alguien tocar "Mes anterior" 9 veces seguidas antes de
  // encontrar los años para llegar a 2022.
  test("el calendario de fechas abre en los meses y el año está a un toque", async ({ page }) => {
    await page.goto("/hallazgos");
    await openFilters(page);
    await page
      .getByRole("group", { name: "Fecha inicio" })
      .locator("..")
      .getByRole("button", { name: /^Elige fecha/ })
      .click();
    const calendar = page.getByRole("dialog");

    // Abre en los 12 meses, sin flechas de mes.
    await expect(calendar.getByRole("radio", { name: /^ene/i })).toBeVisible();
    await expect(calendar.getByRole("button", { name: "Mes anterior" })).toHaveCount(0);

    const byDate = nextQuery(page, (v) => v.startDate === "15/03/2022");
    await calendar.locator(".MuiPickersCalendarHeader-labelContainer").click();
    await calendar.getByRole("radio", { name: "2022" }).click();
    await calendar.getByRole("radio", { name: /^mar/i }).click();
    await calendar.getByRole("gridcell", { name: "15" }).click();
    await expect(calendar).toHaveCount(0);
    await applyFilters(page);
    await byDate;
  });

  test("aplica cada filtro y los limpia", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackPageErrors(page);
    await page.goto("/hallazgos");
    const bar = page.getByRole("region", { name: "Filtros" });
    await expect(bar).toContainText("Sin filtros aplicados");
    await openFilters(page);

    // IDs: se normalizan las comas al aplicar (Enter, como el botón).
    const byIds = nextQuery(page, (v) => v.ids === "1,2");
    await page.getByLabel("ID(s)").fill("1,,2,");
    await page.getByLabel("ID(s)").press("Enter");
    await byIds;
    await expect(await chip(page, "IDs: 1,2")).toBeVisible();
    await expect(page.getByLabel("ID(s)")).toHaveValue("1,2");
    const byId = nextQuery(page, (v) => v.id === "1");
    await openFilters(page);
    await page.getByLabel("ID(s)").fill("1");
    await applyFilters(page);
    await byId;
    await page.getByLabel("ID(s)").fill("");
    await applyFilters(page);

    const [plant] = await sessionPlants(page);
    const byPlant = nextQuery(page, (v) => v.manufacturingPlantId === String(plant.id));
    await pickOption(page, "Planta", plant.name);
    await byPlant;
    await expect(await chip(page, `Planta: ${plant.name}`)).toBeVisible();

    const byMainTypes = nextQuery(page, (v) => !!v.mainTypeIds);
    await pickMany(page, "Clasificación", 3);
    await byMainTypes;
    await expect(await chip(page, /^Clasificación: .+ \+1(?!\d)/)).toBeVisible();

    const bySecondary = nextQuery(page, (v) => !!v.secondaryTypeIds);
    await pickMany(page, "Tipo");
    await bySecondary;

    const byAreas = nextQuery(page, (v) => !!v.areaIds);
    await pickMany(page, "Zonas");
    await byAreas;

    const byZones = nextQuery(page, (v) => !!v.zoneIds);
    await pickMany(page, "Lugar");
    await byZones;

    const byStatuses = nextQuery(page, (v) => !!v.statuses);
    await pickMany(page, "Estatus", 2);
    await byStatuses;

    const year = new Date().getFullYear();
    const byDate = nextQuery(page, (v) => !!v.startDate);
    await fillDate(page, "Fecha inicio", `01/01/${year}`);
    await byDate;
    await fillDate(page, "Fecha fin", `31/12/${year}`);

    await page
      .getByRole("form", { name: "Editar filtros" })
      .getByRole("button", { name: "Limpiar todo" })
      .click();
    await expect(page.getByLabel("ID(s)")).toHaveValue("");
    await collapseFilters(page);
    await expect(bar).toContainText("Sin filtros aplicados");
    expect(errors).toEqual([]);
  });

  test("filtra por responsables", async ({ page }) => {
    await page.goto("/hallazgos");
    const [plant] = await sessionPlants(page);
    await pickOption(page, "Planta", plant.name);
    const byResponsibles = nextQuery(page, (v) => !!v.responsibleIds);
    await pickMany(page, "Responsables", 3);
    await byResponsibles;
    await expect(await chip(page, /^Responsables: /)).toBeVisible();
  });

  // Los responsables de los lugares elegidos los filtra la API (zoneIds):
  // el UI ya no recibe las zonas de cada usuario.
  test("los responsables se piden por planta y lugar a la API", async ({ page }) => {
    const errors = trackPageErrors(page);
    const user = (id: number, name: string) => ({
      id,
      name,
      email: `e2e-${id}@example.com`,
      role: "Supervisor",
    });
    const requests: URL[] = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.pathname.endsWith("/api/v1/users")) requests.push(url);
    });
    await mockGet(page, "/users", [user(9902, "E2E De la planta"), user(9901, "E2E Del lugar")], {
      when: (url) => !url.searchParams.has("zoneIds"),
    });
    await mockGet(page, "/users", [user(9901, "E2E Del lugar")], {
      when: (url) => url.searchParams.has("zoneIds"),
    });

    await page.goto("/hallazgos");
    const [plant] = await sessionPlants(page);
    await pickOption(page, "Planta", plant.name);
    // Elige al que no está en el lugar: al filtrar por lugar debe quitarse.
    expect(await pickMany(page, "Responsables")).toEqual(["E2E De la planta"]);
    await expect(await chip(page, "Responsables: E2E De la planta")).toBeVisible();

    await pickMany(page, "Lugar");
    await expect(await chip(page, /^Responsables: /)).toHaveCount(0);
    await openFilters(page);
    await page.getByRole("combobox", { name: "Responsables", exact: true }).click();
    const options = page
      .getByRole("listbox")
      .getByRole("option")
      .filter({ hasNotText: /^(Todos|Ninguno)$/ });
    await expect(options).toHaveText(["E2E Del lugar"]);

    const last = requests.at(-1)!;
    expect(last.searchParams.get("view")).toBe("options");
    expect(last.searchParams.get("manufacturingPlantId")).toBe(String(plant.id));
    expect(last.searchParams.get("zoneIds")).toMatch(/^\d+(,\d+)*$/);
    expect(errors).toEqual([]);
  });

  test("llega con los filtros del dashboard en la URL", async ({ page }) => {
    await page.goto("/hallazgos");
    const [plant] = await sessionPlants(page);
    const query = nextQuery(
      page,
      (v) =>
        v.manufacturingPlantId === String(plant.id) &&
        !!v.mainTypeIds &&
        !!v.areaIds &&
        v.startDate === "01/01/2026",
    );
    await page.goto(
      `/hallazgos?manufacturingPlantId=${plant.id}&startDate=01/01/2026&endDate=31/12/2026&mainTypeIds=1,2&areaIds=1&responsibleIds=1`,
    );
    await query;
    // Con la barra cerrada, el resumen muestra los filtros recibidos.
    const summary = page.getByRole("group", { name: "Filtros aplicados" });
    await expect(
      summary.locator(".MuiChip-root").filter({ hasText: `Planta: ${plant.name}` }),
    ).toBeVisible();
  });
  // "Sin zona" del dashboard: lugares sin zona. Excluye las zonas: con
  // ambas la API no devuelve nada.
  // Un responsable que llega del dashboard y no está en la planta se quita y
  // se aplica solo: no queda "1 cambio sin aplicar" que la persona no hizo.
  test("un responsable de la URL que no corresponde se quita y se aplica solo", async ({
    page,
  }) => {
    await page.goto("/hallazgos");
    const [plant] = await sessionPlants(page);
    await mockGet(page, "/users", [
      { id: 9901, name: "E2E De la planta", email: "e2e-9901@example.com", role: "Supervisor" },
    ]);
    const pruned = nextQuery(
      page,
      (v) => v.manufacturingPlantId === String(plant.id) && v.responsibleIds === "9901",
    );
    await page.goto(`/hallazgos?manufacturingPlantId=${plant.id}&responsibleIds=9901,9999`);
    await pruned;
    const bar = page.getByRole("region", { name: "Filtros" });
    await expect(bar.getByText(/sin aplicar/)).toHaveCount(0);
    await expect(await chip(page, "Responsables: E2E De la planta")).toBeVisible();
  });

  test("'Sin zona' llega por la URL y elegir una zona lo reemplaza", async ({ page }) => {
    await page.goto("/hallazgos");
    const [plant] = await sessionPlants(page);
    // La opción solo aparece si algún lugar de la planta no tiene zona.
    const manufacturingPlant = { id: plant.id, name: plant.name };
    await mockGet(page, "/zones", [
      {
        id: 9901,
        name: "E2E Pasillo",
        manufacturingPlant,
        area: { id: 9902, name: "E2E Almacén" },
      },
      { id: 9903, name: "E2E Patio", manufacturingPlant, area: null },
    ]);
    const withoutArea = nextQuery(
      page,
      (v) => v.manufacturingPlantId === String(plant.id) && v.withoutArea === "true",
    );
    await page.goto(
      `/hallazgos?manufacturingPlantId=${plant.id}&withoutArea=true&areaIds=1&states=Abierto`,
    );
    const first = await withoutArea;
    expect(new URL(first.url()).searchParams.has("areaIds")).toBe(false);
    await openFilters(page);
    await expect(await chip(page, "Zonas: Sin zona")).toBeVisible();

    // Elegir una zona quita "Sin zona" (la opción sigue en la lista).
    const zones = page.getByRole("combobox", { name: "Zonas", exact: true });
    await openFilters(page);
    await zones.click();
    await expect(page.getByRole("option", { name: "Sin zona" })).toBeVisible();
    const byArea = nextQuery(page, (v) => v.areaIds === "9902" && !v.withoutArea);
    await page.getByRole("option", { name: "E2E Almacén" }).click();
    await page.keyboard.press("Escape");
    await applyFilters(page);
    await byArea;
    await expect(await chip(page, "Zonas: Sin zona")).toHaveCount(0);

    // Y volver a elegir "Sin zona" quita las zonas.
    await openFilters(page);
    await zones.click();
    const again = nextQuery(page, (v) => v.withoutArea === "true" && !v.areaIds);
    await page.getByRole("option", { name: "Sin zona" }).click();
    await page.keyboard.press("Escape");
    await applyFilters(page);
    await again;
    await expect(await chip(page, "Zonas: Sin zona")).toBeVisible();
  });
});

// RUM (dic-2026): se tocaba el texto del chip y no pasaba nada; solo la "x".
test.describe("Hallazgos: chips de filtros aplicados", () => {
  const openWithFilter = async (page: Page) => {
    await page.goto("/hallazgos?states=Abierto");
    const applied = page.getByRole("group", { name: "Filtros aplicados" });
    const status = applied.getByRole("button", { name: "Estatus: Abierto" });
    await expect(status).toBeVisible();
    const toggle = page
      .getByRole("region", { name: "Filtros" })
      .getByRole("button", { name: /^Filtros/ });
    return { status, toggle };
  };

  test("tocar el texto abre el panel sin quitar el filtro", async ({ page }) => {
    const { status, toggle } = await openWithFilter(page);
    await status.getByText("Abierto").click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(toggle).toBeFocused();
    await expect(page.getByRole("combobox", { name: "Estatus" })).toBeVisible();
    await collapseFilters(page);
    await expect(status).toBeVisible();
  });

  test("con teclado: Enter abre el panel y Suprimir quita el filtro", async ({ page }) => {
    const { status, toggle } = await openWithFilter(page);
    await status.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await collapseFilters(page);
    await status.press("Delete");
    await expect(status).toHaveCount(0);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  test.describe("en celular", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("la «x» mide al menos 44 px de ancho y toda su área quita el filtro", async ({ page }) => {
      const { status, toggle } = await openWithFilter(page);
      const remove = status.locator(".MuiChip-deleteIcon");
      const box = (await remove.boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(40);
      // En la orilla, lejos del ícono.
      await page.touchscreen.tap(box.x + 3, box.y + 3);
      await expect(status).toHaveCount(0);
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
    });
  });
});

test.describe("Hallazgos: quitar filtros", () => {
  test("cada chip quita su filtro y las fechas se limpian desde su campo", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = trackPageErrors(page);
    await page.goto("/hallazgos");
    const [plant] = await sessionPlants(page);
    // Planta, responsables, estatus y periodo por la URL (como llegan desde el
    // dashboard); el resto, desde la barra.
    await page.goto(
      `/hallazgos?manufacturingPlantId=${plant.id}&responsibleIds=1&states=Abierto&startDate=01/01/2026&endDate=31/12/2026`,
    );
    await openFilters(page);
    await page.getByLabel("ID(s)").fill("1");
    await applyFilters(page);
    await pickMany(page, "Clasificación");
    await pickMany(page, "Tipo");
    await pickMany(page, "Zonas");
    await pickMany(page, "Lugar");

    const toggle = page
      .getByRole("region", { name: "Filtros" })
      .getByRole("button", { name: /^Filtros/ });
    await toggle.click();
    const applied = page.getByRole("group", { name: "Filtros aplicados" });
    const removeIcons = applied.locator(".MuiChip-deleteIcon");
    await expect(removeIcons.first()).toBeVisible();
    const total = await removeIcons.count();
    expect(total).toBeGreaterThanOrEqual(8);
    for (let i = total - 1; i >= 0; i--) {
      if (i >= (await removeIcons.count())) continue;
      await removeIcons.nth(i).click();
      await page.waitForTimeout(300);
    }
    // Quitar la planta limpia también lo que depende de ella y recorre los
    // chips: se quitan los que queden.
    for (let i = 0; i < total && (await removeIcons.count()); i++) {
      await removeIcons.first().click();
      await page.waitForTimeout(300);
    }
    await collapseFilters(page);
    await expect(page.getByRole("region", { name: "Filtros" })).toContainText(
      "Sin filtros aplicados",
    );

    // Fechas: el botón "Limpiar valor" de cada campo.
    const year = new Date().getFullYear();
    await fillDate(page, "Fecha inicio", `01/01/${year}`);
    await fillDate(page, "Fecha fin", `31/12/${year}`);
    for (const label of ["Fecha inicio", "Fecha fin"]) {
      const field = page.getByRole("group", { name: label });
      await field.click();
      await field.locator("..").getByRole("button", { name: "Limpiar valor" }).click();
    }
    await applyFilters(page);
    await collapseFilters(page);
    await expect(page.getByRole("region", { name: "Filtros" })).toContainText(
      "Sin filtros aplicados",
    );
    expect(errors).toEqual([]);
  });
});

// RUM (dic-2026): marcar "Tipo" opción por opción hacía una consulta por
// clic y una persona llegó al límite de 30/min de la API. Ahora los campos
// editan un borrador y la lista consulta una vez, al aplicar.
test.describe("Hallazgos: consultar al aplicar", () => {
  test("varias opciones son una sola consulta y solo al aplicar", async ({ page }) => {
    const errors = trackPageErrors(page);
    const requests: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.endsWith("/api/v1/evidences")) {
        requests.push(request.url());
      }
    });
    await page.goto("/hallazgos");
    await openFilters(page);
    await page.waitForLoadState("networkidle");
    const before = requests.length;

    await page.getByLabel("ID(s)").fill("1");
    await pickMany(page, "Clasificación", 2, { apply: false });
    await pickMany(page, "Estatus", 3, { apply: false });
    const bar = page.getByRole("region", { name: "Filtros" });
    await expect(bar.getByText("3 cambios sin aplicar").first()).toBeVisible();
    const apply = page.getByRole("button", { name: "Aplicar filtros (3)" });
    await expect(apply).toBeEnabled();
    await page.waitForTimeout(1000);
    expect(requests.length).toBe(before);

    const query = nextQuery(page, (v) => v.id === "1" && !!v.mainTypeIds && !!v.statuses);
    await apply.click();
    await query;
    await page.waitForLoadState("networkidle");
    expect(requests.length).toBe(before + 1);
    await expect(page.getByRole("button", { name: "Aplicar filtros", exact: true })).toBeDisabled();
    expect(errors).toEqual([]);
  });

  test("descartar regresa a lo aplicado sin consultar", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.endsWith("/api/v1/evidences")) {
        requests.push(request.url());
      }
    });
    await page.goto("/hallazgos");
    await openFilters(page);
    await page.waitForLoadState("networkidle");
    const before = requests.length;

    await page.getByLabel("ID(s)").fill("12");
    // Con el panel cerrado el aviso sigue a la vista.
    await collapseFilters(page);
    await expect(page.getByRole("form", { name: "Editar filtros" })).toBeHidden();
    await expect(page.getByText(/Tienes 1 cambio sin aplicar/)).toBeVisible();
    await page.getByRole("button", { name: "Descartar" }).click();
    await expect(page.getByText(/sin aplicar/)).toHaveCount(0);
    await openFilters(page);
    await expect(page.getByLabel("ID(s)")).toHaveValue("");
    expect(requests.length).toBe(before);
  });
});

// RUM: la lista de responsables del filtro se volvía a pedir igual al
// regresar a la pestaña pasado 1 min (staleTime global). Es un catálogo: 5 min.
test("los responsables del filtro no se vuelven a pedir al regresar a la pestaña", async ({
  page,
}) => {
  await page.clock.install();
  const requests: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.endsWith("/api/v1/users") && url.searchParams.get("view") === "options") {
      requests.push(request.url());
    }
  });
  await page.goto("/hallazgos");
  await openFilters(page);
  // Los responsables dependen de la planta elegida.
  if (!requests.length) await pickOption(page, "Planta");
  await expect.poll(() => requests.length).toBe(1);

  await page.clock.fastForward("02:00");
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
  // Antes del arreglo la segunda petición salía al instante; se da margen.
  await page.waitForTimeout(1_000);
  expect(requests).toHaveLength(1);
});
