import { Paper } from "@mui/material";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";

import SelectDefault from "@components/SelectDefault";
import SelectManufacturingPlantsOwn from "@components/SelectManufacturingPlantsOwn";
import { ExtinguisherType } from "@interfaces";
import { useUserSessionStore } from "@store";

import FilterBar, { compactFilters, optionLabel } from "@shared/components/FilterBar";
import { useFilterDraft } from "@hooks";
import type { TableSortControl } from "@hooks/useTableSort";

export interface IFiltersEmergencyTeams {
  search: string;
  manufacturingPlantId: string;
  typeOfExtinguisher: string;
}

export const DEFAULT_FILTERS_EMERGENCY_TEAMS: IFiltersEmergencyTeams = {
  search: "",
  manufacturingPlantId: "",
  typeOfExtinguisher: "",
};

const EXTINGUISHER_TYPE_OPTIONS = Object.values(ExtinguisherType).map((type) => ({
  id: type,
  name: type,
}));

interface Props {
  filters: IFiltersEmergencyTeams;
  setFilters: (filters: IFiltersEmergencyTeams) => void;
  count: number;
  // Orden de la tabla: referencia y controles en la barra.
  sort?: TableSortControl;
}

const FiltersEmergencyTeams = ({
  filters: applied,
  setFilters: setApplied,
  count,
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
    !!applied.search && {
      key: "search",
      label: "Ubicación o N. Extintor",
      value: applied.search,
      onRemove: () => draft.applyNow({ ...applied, search: "" }),
    },
    !!applied.typeOfExtinguisher && {
      key: "typeOfExtinguisher",
      label: "Tipo de extintor",
      value: applied.typeOfExtinguisher,
      onRemove: () => draft.applyNow({ ...applied, typeOfExtinguisher: "" }),
    },
  );

  return (
    <FilterBar
      sort={sort}
      count={count}
      activeFilters={activeFilters}
      draft={draft.control}
      onClearAll={() => draft.replace(DEFAULT_FILTERS_EMERGENCY_TEAMS)}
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
            id="emergency-teams-search"
            fullWidth
            label="Ubicación o N. Extintor"
            variant="outlined"
            value={filters.search}
            autoComplete="off"
            onChange={(e) =>
              setFilters({
                ...filters,
                search: e.target.value,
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
        <SelectDefault
          data={EXTINGUISHER_TYPE_OPTIONS}
          label="Tipo de extintor"
          value={filters.typeOfExtinguisher}
          onChange={(e) =>
            setFilters({
              ...filters,
              typeOfExtinguisher: e.target.value,
            })
          }
          isFilter={true}
        />
      </Grid>
    </FilterBar>
  );
};

export default FiltersEmergencyTeams;
