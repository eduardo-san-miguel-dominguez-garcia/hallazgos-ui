import { Paper } from "@mui/material";
import Grid from "@mui/material/Grid";
import TextField from "@mui/material/TextField";
import dayjs from "dayjs";

import SelectManufacturingPlantsOwn from "@components/SelectManufacturingPlantsOwn";
import DateFieldDMY from "@routes/gemba-walk/calendar/_components/DateFieldDMY";
import { useUserSessionStore } from "@store";

import FilterBar, {
  compactFilters,
  formatDateDMY,
  optionLabel,
} from "@shared/components/FilterBar";
import { useFilterDraft } from "@hooks";
import type { TableSortControl } from "@hooks/useTableSort";

export interface IFiltersExtinguisherInspections {
  search: string;
  manufacturingPlantId: string;
  // Rango de fecha de inspección, YYYY-MM-DD o "".
  startDate: string;
  endDate: string;
}

export const DEFAULT_FILTERS_EXTINGUISHER_INSPECTIONS: IFiltersExtinguisherInspections = {
  search: "",
  manufacturingPlantId: "",
  startDate: "",
  endDate: "",
};

interface Props {
  filters: IFiltersExtinguisherInspections;
  setFilters: (filters: IFiltersExtinguisherInspections) => void;
  count: number;
  // Orden de la tabla: referencia y controles en la barra.
  sort?: TableSortControl;
}

const FiltersExtinguisherInspections = ({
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
      label: "ID o Responsable",
      value: applied.search,
      onRemove: () => draft.applyNow({ ...applied, search: "" }),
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
  );

  return (
    <FilterBar
      sort={sort}
      count={count}
      activeFilters={activeFilters}
      draft={draft.control}
      onClearAll={() => draft.replace(DEFAULT_FILTERS_EXTINGUISHER_INSPECTIONS)}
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
            id="extinguisher-inspections-search"
            fullWidth
            label="ID o Responsable"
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
        <DateFieldDMY
          label="Inspección desde"
          value={filters.startDate}
          onChange={(startDate) =>
            setFilters({
              ...filters,
              startDate,
              // Evita un rango invertido.
              ...(filters.endDate && startDate > filters.endDate && { endDate: "" }),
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
          label="Inspección hasta"
          value={filters.endDate}
          minDate={filters.startDate ? dayjs(filters.startDate) : undefined}
          onChange={(endDate) =>
            setFilters({
              ...filters,
              endDate,
            })
          }
        />
      </Grid>
    </FilterBar>
  );
};

export default FiltersExtinguisherInspections;
