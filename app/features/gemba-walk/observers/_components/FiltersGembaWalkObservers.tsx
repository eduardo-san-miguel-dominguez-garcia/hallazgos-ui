import { useMemo } from "react";

import { Grid } from "@mui/material";
import { Paper } from "@mui/material";
import { TextField } from "@mui/material";

import { useGembaWalkZones, useFilterDraft } from "@hooks";
import SelectManufacturingPlantsOwn from "@components/SelectManufacturingPlantsOwn";
import SelectDefault from "@components/SelectDefault";
import { useUserSessionStore } from "@store";

import FilterBar, { compactFilters, optionLabel } from "@shared/components/FilterBar";
import type { TableSortControl } from "@hooks/useTableSort";

export interface IFiltersGembaWalkObservers {
  manufacturingPlantId: string;
  gembaWalkZoneId: string;
  userName: string;
}

interface Props {
  filters: IFiltersGembaWalkObservers;
  setFilters: (filters: IFiltersGembaWalkObservers) => void;
  count: number;
  onClear?: () => void;
  // Orden de la tabla: referencia y controles en la barra.
  sort?: TableSortControl;
}

const FiltersGembaWalkObservers = ({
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
    !!applied.userName && {
      key: "userName",
      label: "Usuario",
      value: applied.userName,
      onRemove: () => draft.applyNow({ ...applied, userName: "" }),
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
        <Paper>
          <TextField
            fullWidth
            label="Usuario"
            variant="outlined"
            value={filters.userName}
            autoComplete="off"
            onChange={(e) =>
              setFilters({
                ...filters,
                userName: e.target.value,
              })
            }
          />
        </Paper>
      </Grid>
    </FilterBar>
  );
};

export default FiltersGembaWalkObservers;
