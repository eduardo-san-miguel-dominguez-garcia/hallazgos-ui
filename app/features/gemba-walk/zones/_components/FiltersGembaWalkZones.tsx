import { Grid } from "@mui/material";
import { Paper } from "@mui/material";
import { TextField } from "@mui/material";
import SelectManufacturingPlantsOwn from "@components/SelectManufacturingPlantsOwn";
import { useUserSessionStore } from "@store";

import FilterBar, { compactFilters, optionLabel } from "@shared/components/FilterBar";
import { useFilterDraft } from "@hooks";
import type { TableSortControl } from "@hooks/useTableSort";

export interface IFiltersGembaWalkZones {
  nameZone: string;
  nameLocation: string;
  manufacturingPlantId: string;
}

interface Props {
  filters: IFiltersGembaWalkZones;
  setFilters: (filters: IFiltersGembaWalkZones) => void;
  count: number;
  onClear?: () => void;
  // Orden de la tabla: referencia y controles en la barra.
  sort?: TableSortControl;
}

const FiltersGembaWalkZones = ({
  filters: applied,
  setFilters: setApplied,
  count,
  onClear,
  sort,
}: Props) => {
  // Los campos editan un borrador; la lista consulta al aplicar.
  const draft = useFilterDraft(applied, setApplied);
  const { value: filters, set: setFilters } = draft;
  const manufacturingPlants = useUserSessionStore((state) => state.manufacturingPlants);

  // Resumen de lo aplicado; quitar un chip aplica al instante.
  const activeFilters = compactFilters(
    !!applied.manufacturingPlantId && {
      key: "manufacturingPlantId",
      label: "Planta",
      value: optionLabel(applied.manufacturingPlantId, manufacturingPlants),
      onRemove: () => draft.applyNow({ ...applied, manufacturingPlantId: "" }),
    },
    !!applied.nameZone && {
      key: "nameZone",
      label: "Zona",
      value: applied.nameZone,
      onRemove: () => draft.applyNow({ ...applied, nameZone: "" }),
    },
    !!applied.nameLocation && {
      key: "nameLocation",
      label: "Ubicación",
      value: applied.nameLocation,
      onRemove: () => draft.applyNow({ ...applied, nameLocation: "" }),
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
        <Paper>
          <TextField
            fullWidth
            label="Zona"
            variant="outlined"
            value={filters.nameZone}
            autoComplete="off"
            onChange={(e) =>
              setFilters({
                ...filters,
                nameZone: e.target.value,
              })
            }
          />
        </Paper>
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
            label="Ubicación"
            variant="outlined"
            value={filters.nameLocation}
            autoComplete="off"
            onChange={(e) =>
              setFilters({
                ...filters,
                nameLocation: e.target.value,
              })
            }
          />
        </Paper>
      </Grid>
    </FilterBar>
  );
};

export default FiltersGembaWalkZones;
