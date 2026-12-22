import { useMemo } from "react";

import { Grid } from "@mui/material";

import { useGembaWalkZones, useFilterDraft } from "@hooks";
import SelectManufacturingPlantsOwn from "@components/SelectManufacturingPlantsOwn";
import SelectDefault from "@components/SelectDefault";
import { useUserSessionStore } from "@store";
import DateFieldDMY from "./DateFieldDMY";

import FilterBar, {
  compactFilters,
  formatDateDMY,
  optionLabel,
} from "@shared/components/FilterBar";
import type { TableSortControl } from "@hooks/useTableSort";

export interface IFiltersGembaWalkCalendar {
  manufacturingPlantId: string;
  gembaWalkZoneId: string;
  // YYYY-MM-DD (días locales, ambos inclusivos)
  startDate: string;
  endDate: string;
  // "true" | "false" | "" (todos)
  isAdditional: string;
}

const ADDITIONAL_OPTIONS = [
  { id: "true", name: "Sí" },
  { id: "false", name: "No" },
];

interface Props {
  filters: IFiltersGembaWalkCalendar;
  setFilters: (filters: IFiltersGembaWalkCalendar) => void;
  count: number;
  onClear?: () => void;
  // Orden de la tabla: referencia y controles en la barra.
  sort?: TableSortControl;
}

const FiltersGembaWalkCalendar = ({
  filters: applied,
  setFilters: setApplied,
  count,
  onClear,
  sort,
}: Props) => {
  // Los campos editan un borrador; la lista consulta al aplicar.
  const draft = useFilterDraft(applied, setApplied);
  const { value: filters, set: setFilters } = draft;
  const { data: gembaZones } = useGembaWalkZones(
    { manufacturingPlantId: filters.manufacturingPlantId },
    { enabled: !!filters.manufacturingPlantId },
  );

  const zones = useMemo(
    () =>
      (gembaZones ?? []).map((zone) => ({
        id: zone.id,
        name: `${zone.nameZone} - ${zone.nameLocation}`,
      })),
    [gembaZones],
  );

  const manufacturingPlants = useUserSessionStore((state) => state.manufacturingPlants);

  // Resumen de lo aplicado; quitar un chip aplica al instante.
  const activeFilters = compactFilters(
    !!applied.manufacturingPlantId && {
      key: "manufacturingPlantId",
      label: "Planta",
      value: optionLabel(applied.manufacturingPlantId, manufacturingPlants),
      onRemove: () =>
        draft.applyNow({
          ...applied,
          manufacturingPlantId: "",
          gembaWalkZoneId: "",
        }),
    },
    !!applied.gembaWalkZoneId && {
      key: "gembaWalkZoneId",
      label: "Zona",
      value: optionLabel(applied.gembaWalkZoneId, zones),
      onRemove: () => draft.applyNow({ ...applied, gembaWalkZoneId: "" }),
    },
    !!applied.startDate && {
      key: "startDate",
      label: "Desde",
      value: formatDateDMY(applied.startDate),
      onRemove: () => draft.applyNow({ ...applied, startDate: "" }),
    },
    !!applied.endDate && {
      key: "endDate",
      label: "Hasta",
      value: formatDateDMY(applied.endDate),
      onRemove: () => draft.applyNow({ ...applied, endDate: "" }),
    },
    !!applied.isAdditional && {
      key: "isAdditional",
      label: "Adicional",
      value: optionLabel(applied.isAdditional, ADDITIONAL_OPTIONS),
      onRemove: () => draft.applyNow({ ...applied, isAdditional: "" }),
    },
  );

  return (
    <FilterBar
      sort={sort}
      count={count}
      activeFilters={activeFilters}
      draft={draft.control}
      onClearAll={
        onClear &&
        (() => {
          // Limpia también lo que no se había aplicado.
          draft.control.discard();
          onClear();
        })
      }
    >
      <SelectManufacturingPlantsOwn
        value={filters.manufacturingPlantId}
        onChange={(e) =>
          setFilters({
            ...filters,
            manufacturingPlantId: e.target.value,
            gembaWalkZoneId: "",
          })
        }
        isFilter={true}
      />
      <Grid
        size={{
          xs: 12,
          sm: 6,
          md: 3,
        }}
      >
        <SelectDefault
          data={zones}
          label="Zona"
          value={filters.gembaWalkZoneId}
          onChange={(e) =>
            setFilters({
              ...filters,
              gembaWalkZoneId: e.target.value,
            })
          }
          isFilter={true}
          disabled={!filters.manufacturingPlantId}
        />
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 6,
          md: 3,
        }}
      >
        <DateFieldDMY
          label="Desde"
          value={filters.startDate}
          onChange={(value) =>
            setFilters({
              ...filters,
              startDate: value,
            })
          }
        />
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 6,
          md: 3,
        }}
      >
        <DateFieldDMY
          label="Hasta"
          value={filters.endDate}
          onChange={(value) =>
            setFilters({
              ...filters,
              endDate: value,
            })
          }
        />
      </Grid>
      <Grid
        size={{
          xs: 12,
          sm: 6,
          md: 3,
        }}
      >
        <SelectDefault
          data={ADDITIONAL_OPTIONS}
          keepOrder
          label="Adicional"
          value={filters.isAdditional}
          onChange={(e) =>
            setFilters({
              ...filters,
              isAdditional: e.target.value,
            })
          }
          isFilter={true}
        />
      </Grid>
    </FilterBar>
  );
};

export default FiltersGembaWalkCalendar;
