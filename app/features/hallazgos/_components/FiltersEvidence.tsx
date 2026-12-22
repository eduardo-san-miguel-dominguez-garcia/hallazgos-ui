import SelectManufacturingPlantsOwn from "@components/SelectManufacturingPlantsOwn";
import { Dispatch, SetStateAction, useEffect, useMemo } from "react";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { Dayjs } from "dayjs";

import { useTheme } from "@mui/material/styles";
import { Paper } from "@mui/material";
import { Grid } from "@mui/material";
import { TextField } from "@mui/material";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { esES } from "@mui/x-date-pickers/locales";
import "dayjs/locale/es";
import { usePathname, useRouter, useSearchParams } from "@shared/navigation";

import { useUserSessionStore } from "@store";
import {
  CATALOG_STALE_TIME,
  EMPTY_CATALOG,
  useDebouncedFilters,
  useFilterDraft,
  useMainTypes,
  useZones,
} from "@hooks";
import SelectDefault from "@components/SelectDefault";
import { SecondaryType, UserOption } from "@interfaces";
import { UsersService } from "@services";
import { catalogKeys } from "@shared/libs/catalogKeys";
import { STATUS_CLOSED, STATUS_IN_PROGRESS, STATUS_OPEN } from "@shared/constants";
import { evidenceStatusColor, STATUS_CANCELLED } from "@shared/constants/semanticTones";
import { MONTH_FIRST_DATE_PICKER } from "@shared/constants/datePicker";
import FilterBar, { ActiveFilter, joinNames } from "@shared/components/FilterBar";
import type { TableSortControl } from "@hooks/useTableSort";

export interface FiltersEvidences {
  evidenceId: string;
  manufacturingPlantId: string;
  mainTypeIds: string[];
  secondaryTypeIds: string[];
  areaIds: string[];
  /**
   * "Sin zona": hallazgos cuyo lugar no tiene zona (lo que el dashboard
   * cuenta como "Sin zona"). Excluye `areaIds`: elegir uno quita el otro.
   */
  withoutArea: boolean;
  zoneIds: string[];
  responsibleIds: string[];
  states: string[];
  startDate: string;
  endDate: string;
}

/** Opción "Sin zona" del selector de Zonas (no es un id de la API). */
export const WITHOUT_AREA_OPTION = { id: "sin-zona", name: "Sin zona" };

/**
 * Zonas elegidas en el selector → filtros. "Sin zona" y las zonas se
 * excluyen: la última elección manda.
 */
export const areaSelection = (selectedIds: string[], wasWithoutArea: boolean) => {
  const pickedWithoutArea = selectedIds.includes(WITHOUT_AREA_OPTION.id);
  const areaIds = selectedIds.filter((id) => id !== WITHOUT_AREA_OPTION.id);
  if (pickedWithoutArea && (!wasWithoutArea || areaIds.length === 0)) {
    return { withoutArea: true, areaIds: [] };
  }
  return { withoutArea: false, areaIds };
};

interface Props {
  filters: FiltersEvidences;
  setFilters: Dispatch<SetStateAction<FiltersEvidences>>;
  count: number;
  // Orden de la tabla: referencia y controles en la barra.
  sort?: TableSortControl;
}

const STATUSES = [STATUS_OPEN, STATUS_IN_PROGRESS, STATUS_CLOSED, STATUS_CANCELLED];

/** IDs sin comas repetidas ni sobrantes al inicio o al final. */
const normalizeEvidenceIds = (value: string) => value.replace(/,{2,}/g, ",").replace(/^,|,$/g, "");

const FiltersEvidence = ({ filters: applied, setFilters: setApplied, count, sort }: Props) => {
  // Los campos editan un borrador; la lista consulta al aplicar (antes, cada
  // casilla de un selector múltiple era una consulta).
  const draft = useFilterDraft(applied, setApplied, (value) => ({
    ...value,
    evidenceId: normalizeEvidenceIds(value.evidenceId),
  }));
  const { value: filters, set: setFilters } = draft;
  // Cada estatus con su color (círculo en la lista), legible en el tema.
  const themeMode = useTheme().palette.mode;
  const STATUS_OPTIONS = useMemo(
    () =>
      STATUSES.map((status) => ({
        id: status,
        name: status,
        color: evidenceStatusColor(status, themeMode),
      })),
    [themeMode],
  );
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const parseDate = (value: string): Dayjs | null => {
    if (!value) return null;

    const [day, month, year] = value.split("/");

    if (!day || !month || !year) return null;

    const parsedDate = dayjs(`${year}-${month}-${day}`);
    return parsedDate.isValid() ? parsedDate : null;
  };

  const manufacturingPlants = useUserSessionStore((state) => state.manufacturingPlants);

  const mainTypes = useMainTypes().data ?? EMPTY_CATALOG;
  const zones = useZones().data ?? EMPTY_CATALOG;

  const clearAllFilters = () => {
    draft.replace({
      evidenceId: "",
      manufacturingPlantId: "",
      mainTypeIds: [],
      secondaryTypeIds: [],
      areaIds: [],
      withoutArea: false,
      zoneIds: [],
      responsibleIds: [],
      states: [],
      startDate: "",
      endDate: "",
    });

    if (searchParams.toString()) {
      router.replace(pathname);
    }
  };

  const areaOptions = useMemo(() => {
    const selectedPlantId = Number(filters.manufacturingPlantId);

    const filteredZones = filters.manufacturingPlantId
      ? zones.filter((zone) => Number(zone.manufacturingPlant.id) === selectedPlantId)
      : zones;

    const areasMap = new Map<string, { id: number; name: string }>();

    let anyWithoutArea = false;
    filteredZones.forEach((zone) => {
      if (!zone.area) {
        anyWithoutArea = true;
        return;
      }

      const areaId = Number(zone.area.id);

      if (!areasMap.has(String(areaId))) {
        areasMap.set(String(areaId), {
          id: areaId,
          name: zone.area.name,
        });
      }
    });

    // "Sin zona" solo si algún lugar de la planta no tiene zona (o si ya
    // viene elegida, p. ej. del dashboard, mientras cargan los lugares).
    const withoutArea = anyWithoutArea || filters.withoutArea ? [WITHOUT_AREA_OPTION] : [];
    return [...Array.from(areasMap.values()), ...withoutArea];
  }, [filters.manufacturingPlantId, filters.withoutArea, zones]);

  const filteredZones = useMemo(() => {
    const selectedPlantId = Number(filters.manufacturingPlantId);
    const selectedAreaIds = new Set(filters.areaIds.map(Number));

    return zones.filter((zone) => {
      const belongsToPlant = Number(zone.manufacturingPlant.id) === selectedPlantId;

      if (!belongsToPlant) {
        return false;
      }

      if (filters.withoutArea) {
        return !zone.area;
      }

      if (!selectedAreaIds.size) {
        return true;
      }

      return zone.area ? selectedAreaIds.has(Number(zone.area.id)) : false;
    });
  }, [filters.areaIds, filters.manufacturingPlantId, filters.withoutArea, zones]);

  // Responsables de la planta y, si hay zonas elegidas, de esas zonas (lo
  // filtra la API). Mientras llega la lista de otros filtros se sigue
  // mostrando la anterior, pero no se usa para depurar los elegidos.
  // Tras una pausa, como la lista: varias zonas elegidas seguidas son una
  // sola consulta.
  const { debounced: responsiblesScope, isPending: responsiblesScopePending } = useDebouncedFilters(
    {
      manufacturingPlantId: filters.manufacturingPlantId,
      zoneIds: filters.zoneIds,
    },
  );
  const responsiblesQuery = useQuery<UserOption[]>({
    queryKey: catalogKeys.users(responsiblesScope),
    queryFn: ({ signal }) => UsersService.findAll(responsiblesScope, signal),
    // Como los demás catálogos: sin esto se volvía a pedir la misma lista al
    // remontar el panel (RUM: dos veces la misma petición en una sesión).
    // Altas, cambios y bajas de usuarios invalidan la llave.
    staleTime: CATALOG_STALE_TIME,
    enabled: !!responsiblesScope.manufacturingPlantId,
    placeholderData: keepPreviousData,
  });
  const responsibles: UserOption[] = filters.manufacturingPlantId
    ? (responsiblesQuery.data ?? EMPTY_CATALOG)
    : EMPTY_CATALOG;
  // La lista es de los filtros vigentes (no de antes de la pausa).
  const responsiblesReady =
    !filters.manufacturingPlantId ||
    (responsiblesQuery.isSuccess &&
      !responsiblesQuery.isPlaceholderData &&
      !responsiblesScopePending);

  const filteredResponsibles = useMemo(
    () =>
      [...responsibles].sort((a, b) => a.name.localeCompare(b.name, "es", { sensitivity: "base" })),
    [responsibles],
  );

  const secondaryTypes = useMemo<SecondaryType[]>(() => {
    if (!filters.mainTypeIds.length) {
      return [];
    }

    const selectedMainTypeIds = new Set(filters.mainTypeIds.map(Number));
    const mergedSecondaryTypes = mainTypes
      .filter((data) => selectedMainTypeIds.has(Number(data.id)))
      .flatMap((data) => data.secondaryTypes || []);

    const uniqueSecondaryTypes = Array.from(
      new Map(
        mergedSecondaryTypes.map((secondaryType) => [String(secondaryType.id), secondaryType]),
      ).values(),
    );

    return uniqueSecondaryTypes;
  }, [filters.mainTypeIds, mainTypes]);

  // Depurar un filtro que ya no corresponde (p. ej. un responsable que llegó
  // del dashboard y no está en el lugar): sin otros cambios pendientes, el
  // catálogo es el de lo aplicado y se aplica solo, sin dejar "1 cambio sin
  // aplicar" que la persona no hizo. Con cambios pendientes, se depura el
  // borrador y se aplica con lo demás.
  const { dirty } = draft.control;
  const { applyNow } = draft;

  useEffect(() => {
    if (!filters.secondaryTypeIds.length) {
      return;
    }

    const allowedSecondaryTypeIds = new Set(
      secondaryTypes.map((secondaryType) => String(secondaryType.id)),
    );
    const scopedSecondaryTypeIds = filters.secondaryTypeIds.filter((id) =>
      allowedSecondaryTypeIds.has(id),
    );

    if (scopedSecondaryTypeIds.length !== filters.secondaryTypeIds.length) {
      const next = { ...filters, secondaryTypeIds: scopedSecondaryTypeIds };
      if (dirty) setFilters(next);
      else applyNow(next);
    }
  }, [filters, secondaryTypes, dirty, setFilters, applyNow]);

  useEffect(() => {
    if (!filters.responsibleIds.length) {
      return;
    }

    // Evita limpiar IDs al llegar desde Dashboard mientras el catálogo aún
    // carga, o contra la lista de los filtros anteriores.
    if (!responsiblesReady || !filteredResponsibles.length) {
      return;
    }

    const allowedResponsibleIds = new Set(
      filteredResponsibles.map((responsible) => String(responsible.id)),
    );

    const scopedResponsibleIds = filters.responsibleIds.filter((id) =>
      allowedResponsibleIds.has(id),
    );

    if (scopedResponsibleIds.length !== filters.responsibleIds.length) {
      const next = { ...filters, responsibleIds: scopedResponsibleIds };
      if (dirty) setFilters(next);
      else applyNow(next);
    }
  }, [filteredResponsibles, filters, responsiblesReady, dirty, setFilters, applyNow]);

  // Resumen de lo aplicado; quitar un chip aplica al instante.
  const selectedFilterChips = useMemo(() => {
    const getNamesByIds = (
      ids: string[],
      options: Array<{ id: number | string; name: string }>,
    ) => {
      const idSet = new Set(ids);
      return options.filter((option) => idSet.has(String(option.id))).map((option) => option.name);
    };

    const chips: ActiveFilter[] = [];

    if (applied.evidenceId) {
      chips.push({
        key: "evidenceId",
        label: applied.evidenceId.includes(",") ? "IDs" : "ID",
        value: applied.evidenceId,
        onRemove: () => applyNow((prev) => ({ ...prev, evidenceId: "" })),
      });
    }

    if (applied.manufacturingPlantId) {
      const plant = manufacturingPlants.find(
        (item) => String(item.id) === applied.manufacturingPlantId,
      );

      if (plant) {
        chips.push({
          key: "plant",
          label: "Planta",
          value: plant.name,
          // Igual que al cambiar la planta en su select.
          onRemove: () =>
            applyNow((prev) => ({
              ...prev,
              manufacturingPlantId: "",
              areaIds: [],
              withoutArea: false,
              zoneIds: [],
              responsibleIds: [],
            })),
        });
      }
    }

    const mainTypeNames = getNamesByIds(applied.mainTypeIds, mainTypes);
    if (mainTypeNames.length) {
      chips.push({
        key: "mainTypes",
        label: "Clasificación",
        value: joinNames(mainTypeNames),
        onRemove: () =>
          applyNow((prev) => ({
            ...prev,
            mainTypeIds: [],
            secondaryTypeIds: [],
          })),
      });
    }

    const secondaryTypeNames = getNamesByIds(applied.secondaryTypeIds, secondaryTypes);
    if (secondaryTypeNames.length) {
      chips.push({
        key: "secondaryTypes",
        label: "Tipo",
        value: joinNames(secondaryTypeNames),
        onRemove: () => applyNow((prev) => ({ ...prev, secondaryTypeIds: [] })),
      });
    }

    const areaNames = applied.withoutArea
      ? [WITHOUT_AREA_OPTION.name]
      : getNamesByIds(applied.areaIds, areaOptions);
    if (areaNames.length) {
      chips.push({
        key: "areas",
        label: "Zonas",
        value: joinNames(areaNames),
        onRemove: () =>
          applyNow((prev) => ({
            ...prev,
            areaIds: [],
            withoutArea: false,
            zoneIds: [],
            responsibleIds: [],
          })),
      });
    }

    const zoneNames = getNamesByIds(applied.zoneIds, filteredZones);
    if (zoneNames.length) {
      chips.push({
        key: "zones",
        label: "Lugar",
        value: joinNames(zoneNames),
        onRemove: () => applyNow((prev) => ({ ...prev, zoneIds: [], responsibleIds: [] })),
      });
    }

    const responsibleNames = getNamesByIds(applied.responsibleIds, filteredResponsibles);
    if (responsibleNames.length) {
      chips.push({
        key: "responsibles",
        label: "Responsables",
        value: joinNames(responsibleNames),
        onRemove: () => applyNow((prev) => ({ ...prev, responsibleIds: [] })),
      });
    }

    const stateNames = getNamesByIds(applied.states, STATUS_OPTIONS);
    if (stateNames.length) {
      chips.push({
        key: "states",
        label: "Estatus",
        value: joinNames(stateNames),
        onRemove: () => applyNow((prev) => ({ ...prev, states: [] })),
      });
    }

    if (applied.startDate) {
      chips.push({
        key: "startDate",
        label: "Desde",
        value: applied.startDate,
        onRemove: () => applyNow((prev) => ({ ...prev, startDate: "" })),
      });
    }

    if (applied.endDate) {
      chips.push({
        key: "endDate",
        label: "Hasta",
        value: applied.endDate,
        onRemove: () => applyNow((prev) => ({ ...prev, endDate: "" })),
      });
    }

    return chips;
  }, [
    applied,
    applyNow,
    areaOptions,
    filteredZones,
    filteredResponsibles,
    mainTypes,
    manufacturingPlants,
    secondaryTypes,
    STATUS_OPTIONS,
  ]);

  return (
    <FilterBar
      sort={sort}
      count={count}
      activeFilters={selectedFilterChips}
      draft={draft.control}
      onClearAll={clearAllFilters}
    >
      <Grid
        size={{
          xs: 12,
          sm: 3,
          md: 2,
        }}
      >
        <Paper>
          <TextField
            label="ID(s)"
            fullWidth
            value={filters.evidenceId}
            autoComplete="off"
            onChange={(event) =>
              setFilters((prev) => ({
                ...prev,
                evidenceId: event.target.value.replace(/[^\d,]/g, "").replace(/,{2,}/g, ","),
              }))
            }
            placeholder="IDs separadas por coma"
            slotProps={{
              htmlInput: { inputMode: "text", pattern: "[0-9,]*" },
            }}
          />
        </Paper>
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 3,
          md: 2,
        }}
      >
        <SelectManufacturingPlantsOwn
          restoreSelection={!filters.evidenceId}
          embedded
          label="Planta"
          isFilter={true}
          value={filters.manufacturingPlantId}
          onChange={(e) => {
            setFilters({
              ...filters,
              manufacturingPlantId: e.target.value,
              areaIds: [],
              withoutArea: false,
              zoneIds: [],
              responsibleIds: [],
            });
          }}
        />
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 3,
          md: 2,
        }}
      >
        <SelectDefault
          data={mainTypes}
          label="Clasificación"
          multiple={true}
          isFilter={true}
          value={filters.mainTypeIds}
          onChange={(_, newValue) => {
            setFilters({
              ...filters,
              secondaryTypeIds: [],
              mainTypeIds: Array.isArray(newValue) ? newValue.map((item) => String(item.id)) : [],
            });
          }}
        />
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 3,
          md: 2,
        }}
      >
        <SelectDefault
          data={secondaryTypes}
          label="Tipo"
          multiple={true}
          isFilter={true}
          value={filters.secondaryTypeIds}
          onChange={(_, newValue) =>
            setFilters({
              ...filters,
              secondaryTypeIds: Array.isArray(newValue)
                ? newValue.map((item) => String(item.id))
                : [],
            })
          }
          helperText={!filters.mainTypeIds.length ? "Seleccione una clasificación" : ""}
        />
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 3,
          md: 2,
        }}
      >
        <SelectDefault
          data={areaOptions}
          label="Zonas"
          multiple={true}
          isFilter={true}
          value={filters.withoutArea ? [WITHOUT_AREA_OPTION.id] : filters.areaIds}
          onChange={(_, newValue) =>
            setFilters({
              ...filters,
              ...areaSelection(
                Array.isArray(newValue) ? newValue.map((item) => String(item.id)) : [],
                filters.withoutArea,
              ),
              zoneIds: [],
              responsibleIds: [],
            })
          }
          helperText={!filters.manufacturingPlantId ? "Seleccione una planta" : ""}
        />
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 3,
          md: 2,
        }}
      >
        <SelectDefault
          data={filteredZones}
          label="Lugar"
          multiple={true}
          isFilter={true}
          value={filters.zoneIds}
          onChange={(_, newValue) =>
            setFilters((prev) => ({
              ...prev,
              zoneIds: Array.isArray(newValue) ? newValue.map((item) => String(item.id)) : [],
              responsibleIds: [],
            }))
          }
          helperText={!filters.manufacturingPlantId ? "Seleccione una planta" : ""}
        />
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 3,
          md: 2,
        }}
      >
        <SelectDefault
          data={filteredResponsibles}
          label="Responsables"
          multiple={true}
          isFilter={true}
          value={filters.responsibleIds}
          onChange={(_, newValue) =>
            setFilters({
              ...filters,
              responsibleIds: Array.isArray(newValue)
                ? newValue.map((item) => String(item.id))
                : [],
            })
          }
          helperText={!filters.manufacturingPlantId ? "Seleccione una planta" : ""}
        />
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 3,
          md: 2,
        }}
      >
        <SelectDefault
          data={STATUS_OPTIONS}
          keepOrder
          label="Estatus"
          multiple={true}
          isFilter={true}
          value={filters.states}
          onChange={(_, newValue) =>
            setFilters({
              ...filters,
              states: Array.isArray(newValue) ? newValue.map((item) => String(item.id)) : [],
            })
          }
        />
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 3,
          md: 2,
        }}
      >
        <LocalizationProvider
          dateAdapter={AdapterDayjs}
          adapterLocale="es"
          localeText={esES.components.MuiLocalizationProvider.defaultProps.localeText}
        >
          <Paper>
            <DatePicker
              label="Fecha inicio"
              format="DD/MM/YYYY"
              {...MONTH_FIRST_DATE_PICKER}
              value={parseDate(filters.startDate)}
              maxDate={parseDate(filters.endDate) || dayjs()}
              onChange={(newValue: Dayjs | null) =>
                setFilters({
                  ...filters,
                  startDate: newValue ? newValue.format("DD/MM/YYYY") : "",
                })
              }
              slotProps={{
                field: {
                  clearable: true,
                  onClear: () =>
                    setFilters({
                      ...filters,
                      startDate: "",
                    }),
                },
                textField: {
                  fullWidth: true,
                },
              }}
            />
          </Paper>
        </LocalizationProvider>
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 3,
          md: 2,
        }}
      >
        <LocalizationProvider
          dateAdapter={AdapterDayjs}
          adapterLocale="es"
          localeText={esES.components.MuiLocalizationProvider.defaultProps.localeText}
        >
          <Paper>
            <DatePicker
              label="Fecha fin"
              format="DD/MM/YYYY"
              {...MONTH_FIRST_DATE_PICKER}
              value={parseDate(filters.endDate)}
              minDate={parseDate(filters.startDate) || undefined}
              maxDate={dayjs()}
              onChange={(newValue: Dayjs | null) =>
                setFilters({
                  ...filters,
                  endDate: newValue ? newValue.format("DD/MM/YYYY") : "",
                })
              }
              slotProps={{
                field: {
                  clearable: true,
                  onClear: () =>
                    setFilters({
                      ...filters,
                      endDate: "",
                    }),
                },
                textField: {
                  fullWidth: true,
                },
              }}
            />
          </Paper>
        </LocalizationProvider>
      </Grid>
    </FilterBar>
  );
};

export default FiltersEvidence;
