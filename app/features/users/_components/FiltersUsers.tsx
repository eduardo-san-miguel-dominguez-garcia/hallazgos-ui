import { Grid } from "@mui/material";
import { Paper } from "@mui/material";
import { TextField } from "@mui/material";

import {
  EMPTY_CATALOG,
  useManufacturingPlants,
  useProcesses,
  useZones,
  useFilterDraft,
} from "@hooks";
import SelectDefault from "@components/SelectDefault";
import SelectManufacturingPlantsOwn from "@components/SelectManufacturingPlantsOwn";
import SelectRules from "@components/SelectRules";
import SelectZones from "@components/SelectZones";
import FilterBar, { compactFilters, optionLabel } from "@shared/components/FilterBar";
import type { TableSortControl } from "@hooks/useTableSort";

export interface IFiltersUsers {
  // Nombre o correo electrónico.
  search: string;
  manufacturingPlantId: string;
  rule: string;
  // Filtrar por zona muestra solo supervisores (la API lo aplica).
  zoneId: string;
  processId: string;
}

export const DEFAULT_FILTERS_USERS: IFiltersUsers = {
  search: "",
  manufacturingPlantId: "",
  rule: "",
  zoneId: "",
  processId: "",
};

interface Props {
  filters: IFiltersUsers;
  setFilters: (filters: IFiltersUsers) => void;
  count: number;
  // Orden de la tabla: referencia y controles en la barra.
  sort?: TableSortControl;
}

const FiltersUsers = ({ filters: applied, setFilters: setApplied, count, sort }: Props) => {
  // Los campos editan un borrador; la lista consulta al aplicar.
  const draft = useFilterDraft(applied, setApplied);
  const { value: filters, set: setFilters } = draft;
  // Zonas y procesos dependen de la planta.
  const processes =
    useProcesses(
      { manufacturingPlantId: filters.manufacturingPlantId },
      { enabled: !!filters.manufacturingPlantId },
    ).data ?? EMPTY_CATALOG;

  const manufacturingPlants = useManufacturingPlants().data ?? EMPTY_CATALOG;
  const zones =
    useZones(
      { manufacturingPlantId: filters.manufacturingPlantId },
      { enabled: !!filters.manufacturingPlantId },
    ).data ?? EMPTY_CATALOG;

  // Resumen de lo aplicado; quitar un chip aplica al instante.
  const activeFilters = compactFilters(
    !!applied.search && {
      key: "search",
      label: "Nombre o correo",
      value: applied.search,
      onRemove: () => draft.applyNow({ ...applied, search: "" }),
    },
    !!applied.rule && {
      key: "rule",
      label: "Rol",
      value: applied.rule,
      onRemove: () => draft.applyNow({ ...applied, rule: "" }),
    },
    !!applied.manufacturingPlantId && {
      key: "manufacturingPlantId",
      label: "Planta",
      value: optionLabel(applied.manufacturingPlantId, manufacturingPlants),
      onRemove: () =>
        draft.applyNow({
          ...applied,
          manufacturingPlantId: "",
          zoneId: "",
          processId: "",
        }),
    },
    !!applied.zoneId && {
      key: "zoneId",
      label: "Zona",
      value: optionLabel(applied.zoneId, zones),
      onRemove: () => draft.applyNow({ ...applied, zoneId: "" }),
    },
    !!applied.processId && {
      key: "processId",
      label: "Proceso",
      value: optionLabel(applied.processId, processes),
      onRemove: () => draft.applyNow({ ...applied, processId: "" }),
    },
  );

  return (
    <FilterBar
      sort={sort}
      count={count}
      activeFilters={activeFilters}
      draft={draft.control}
      onClearAll={() => draft.replace(DEFAULT_FILTERS_USERS)}
    >
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <Paper>
          <TextField
            fullWidth
            label="Nombre o correo"
            variant="outlined"
            value={filters.search}
            autoComplete="off"
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </Paper>
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 2 }}>
        <SelectRules
          value={filters.rule}
          onChange={(e) => setFilters({ ...filters, rule: e.target.value })}
          isFilter={true}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <SelectManufacturingPlantsOwn
          embedded
          source="catalog"
          value={filters.manufacturingPlantId}
          onChange={(e) =>
            setFilters({
              ...filters,
              manufacturingPlantId: e.target.value,
              zoneId: "",
              processId: "",
            })
          }
          isFilter={true}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 2 }}>
        <SelectZones
          value={filters.zoneId}
          onChange={(e) => setFilters({ ...filters, zoneId: e.target.value })}
          isFilter={true}
          manufacturingPlantId={filters.manufacturingPlantId}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 2 }}>
        <SelectDefault
          data={processes}
          label="Proceso"
          value={filters.processId}
          onChange={(e) => setFilters({ ...filters, processId: e.target.value })}
          isFilter={true}
          disabled={!filters.manufacturingPlantId}
        />
      </Grid>
    </FilterBar>
  );
};

export default FiltersUsers;
