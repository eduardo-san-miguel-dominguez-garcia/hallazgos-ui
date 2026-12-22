import { Grid } from "@mui/material";
import { Paper } from "@mui/material";
import { TextField } from "@mui/material";
import { useEmployeeCatalogs, useFilterDraft } from "@hooks";
import SelectDefault from "@components/SelectDefault";
import SelectManufacturingPlantsOwn from "@components/SelectManufacturingPlantsOwn";
import { useUserSessionStore } from "@store";

import FilterBar, { compactFilters, optionLabel } from "@shared/components/FilterBar";
import type { TableSortControl } from "@hooks/useTableSort";

// Filtros de EmployeesService.findAll (lo usan otras pantallas).
export interface IFiltersEmployees {
  manufacturingPlantId?: number;
  name?: string;
  positionId?: number;
  areaId?: number;
  isActive?: string;
}

// Filtros del listado de colaboradores (valores de los selects).
export interface IFiltersEmployeesList {
  // Nombre o número de colaborador.
  name: string;
  manufacturingPlantId: string;
  areaId: string;
  positionId: string;
  genreId: string;
  isActive: string;
}

export const DEFAULT_FILTERS_EMPLOYEES: IFiltersEmployeesList = {
  name: "",
  manufacturingPlantId: "",
  areaId: "",
  positionId: "",
  genreId: "",
  isActive: "",
};

const STATUS_OPTIONS = [
  { id: "", name: "Todos" },
  { id: "true", name: "Activos" },
  { id: "false", name: "Inactivos" },
];

interface Props {
  filters: IFiltersEmployeesList;
  setFilters: (filters: IFiltersEmployeesList) => void;
  count: number;
  // Orden de la tabla: referencia y controles en la barra.
  sort?: TableSortControl;
}

const FiltersEmployees = ({ filters: applied, setFilters: setApplied, count, sort }: Props) => {
  // Los campos editan un borrador; la lista consulta al aplicar.
  const draft = useFilterDraft(applied, setApplied);
  const { value: filters, set: setFilters } = draft;
  const { data: catalogs } = useEmployeeCatalogs();

  const manufacturingPlants = useUserSessionStore((state) => state.manufacturingPlants);

  // Resumen de lo aplicado; quitar un chip aplica al instante.
  const activeFilters = compactFilters(
    !!applied.name && {
      key: "name",
      label: "Nombre o código",
      value: applied.name,
      onRemove: () => draft.applyNow({ ...applied, name: "" }),
    },
    !!applied.manufacturingPlantId && {
      key: "manufacturingPlantId",
      label: "Planta",
      value: optionLabel(applied.manufacturingPlantId, manufacturingPlants),
      onRemove: () => draft.applyNow({ ...applied, manufacturingPlantId: "" }),
    },
    !!applied.areaId && {
      key: "areaId",
      label: "Área",
      value: optionLabel(applied.areaId, catalogs?.areas ?? []),
      onRemove: () => draft.applyNow({ ...applied, areaId: "" }),
    },
    !!applied.positionId && {
      key: "positionId",
      label: "Puesto",
      value: optionLabel(applied.positionId, catalogs?.positions ?? []),
      onRemove: () => draft.applyNow({ ...applied, positionId: "" }),
    },
    !!applied.genreId && {
      key: "genreId",
      label: "Género",
      value: optionLabel(applied.genreId, catalogs?.genres ?? []),
      onRemove: () => draft.applyNow({ ...applied, genreId: "" }),
    },
    {
      key: "isActive",
      label: "Estado",
      value: optionLabel(applied.isActive, STATUS_OPTIONS),
      // Todos es el valor por defecto.
      onRemove:
        applied.isActive === DEFAULT_FILTERS_EMPLOYEES.isActive
          ? undefined
          : () =>
              draft.applyNow({
                ...applied,
                isActive: DEFAULT_FILTERS_EMPLOYEES.isActive,
              }),
    },
  );

  return (
    <FilterBar
      sort={sort}
      count={count}
      activeFilters={activeFilters}
      draft={draft.control}
      onClearAll={() => draft.replace(DEFAULT_FILTERS_EMPLOYEES)}
    >
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <Paper>
          <TextField
            fullWidth
            label="Nombre o código"
            variant="outlined"
            value={filters.name}
            autoComplete="off"
            onChange={(e) => setFilters({ ...filters, name: e.target.value })}
          />
        </Paper>
      </Grid>
      <SelectManufacturingPlantsOwn
        value={filters.manufacturingPlantId}
        onChange={(e) => setFilters({ ...filters, manufacturingPlantId: e.target.value })}
        isFilter={true}
      />
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <SelectDefault
          data={catalogs?.areas || []}
          label="Área"
          value={filters.areaId}
          onChange={(e) => setFilters({ ...filters, areaId: e.target.value })}
          isFilter={true}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <SelectDefault
          data={catalogs?.positions || []}
          label="Puesto"
          value={filters.positionId}
          onChange={(e) => setFilters({ ...filters, positionId: e.target.value })}
          isFilter={true}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <SelectDefault
          data={catalogs?.genres || []}
          label="Género"
          value={filters.genreId}
          onChange={(e) => setFilters({ ...filters, genreId: e.target.value })}
          isFilter={true}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <SelectDefault
          data={STATUS_OPTIONS}
          keepOrder
          label="Estado"
          value={filters.isActive}
          onChange={(e) =>
            setFilters({
              ...filters,
              // Sin selección incluye ambos estados.
              isActive: e.target.value,
            })
          }
        />
      </Grid>
    </FilterBar>
  );
};

export default FiltersEmployees;
