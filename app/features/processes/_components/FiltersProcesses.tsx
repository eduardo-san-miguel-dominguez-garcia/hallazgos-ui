import { Grid } from "@mui/material";
import { Paper } from "@mui/material";
import { TextField } from "@mui/material";

import { EMPTY_CATALOG, useManufacturingPlants, useFilterDraft } from "@hooks";
import SelectManufacturingPlantsOwn from "@components/SelectManufacturingPlantsOwn";

import FilterBar, { compactFilters, optionLabel } from "@shared/components/FilterBar";
import type { TableSortControl } from "@hooks/useTableSort";

export interface IFiltersProcesses {
  name: string;
  manufacturingPlantId: string;
}

export const DEFAULT_FILTERS_PROCESSES: IFiltersProcesses = {
  name: "",
  manufacturingPlantId: "",
};

interface Props {
  filters: IFiltersProcesses;
  setFilters: (filters: IFiltersProcesses) => void;
  count: number;
  // Orden de la tabla: referencia y controles en la barra.
  sort?: TableSortControl;
}

const FiltersProcesses = ({ filters: applied, setFilters: setApplied, count, sort }: Props) => {
  // Los campos editan un borrador; la lista consulta al aplicar.
  const draft = useFilterDraft(applied, setApplied);
  const { value: filters, set: setFilters } = draft;
  const manufacturingPlants = useManufacturingPlants().data ?? EMPTY_CATALOG;

  // Resumen de lo aplicado; quitar un chip aplica al instante.
  const activeFilters = compactFilters(
    !!applied.name && {
      key: "name",
      label: "Nombre",
      value: applied.name,
      onRemove: () => draft.applyNow({ ...applied, name: "" }),
    },
    !!applied.manufacturingPlantId && {
      key: "manufacturingPlantId",
      label: "Planta",
      value: optionLabel(applied.manufacturingPlantId, manufacturingPlants),
      onRemove: () => draft.applyNow({ ...applied, manufacturingPlantId: "" }),
    },
  );

  return (
    <FilterBar
      sort={sort}
      count={count}
      activeFilters={activeFilters}
      draft={draft.control}
      onClearAll={() => draft.replace(DEFAULT_FILTERS_PROCESSES)}
    >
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
            label="Nombre"
            variant="outlined"
            value={filters.name}
            autoComplete="off"
            onChange={(e) =>
              setFilters({
                ...filters,
                name: e.target.value,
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
        <SelectManufacturingPlantsOwn
          embedded
          source="catalog"
          value={filters.manufacturingPlantId}
          onChange={(e) =>
            setFilters({
              ...filters,
              manufacturingPlantId: e.target.value,
            })
          }
          isFilter={true}
        />
      </Grid>
    </FilterBar>
  );
};

export default FiltersProcesses;
