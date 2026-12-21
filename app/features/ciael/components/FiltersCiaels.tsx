import { Grid } from "@mui/material";
import { Paper } from "@mui/material";
import { TextField } from "@mui/material";
import dayjs from "dayjs";

import { EMPTY_CATALOG, useTypesOfEvents, useZones, useFilterDraft } from "@hooks";
import SelectDefault from "@components/SelectDefault";
import SelectManufacturingPlantsOwn from "@components/SelectManufacturingPlantsOwn";
import DateFieldDMY from "@routes/gemba-walk/calendar/_components/DateFieldDMY";
import { useUserSessionStore } from "@store";
import FilterBar, {
  compactFilters,
  formatDateDMY,
  optionLabel,
} from "@shared/components/FilterBar";
import type { TableSortControl } from "@hooks/useTableSort";

export interface IFiltersCiaels {
  manufacturingPlantId: string;
  typeOfEventId: string;
  zoneId: string;
  // Nombre o número de colaborador.
  employee: string;
  // Rango de fecha de evento, YYYY-MM-DD o "".
  startDate: string;
  endDate: string;
}

export const DEFAULT_FILTERS_CIAELS: IFiltersCiaels = {
  manufacturingPlantId: "",
  typeOfEventId: "",
  zoneId: "",
  employee: "",
  startDate: "",
  endDate: "",
};

interface Props {
  filters: IFiltersCiaels;
  setFilters: (filters: IFiltersCiaels) => void;
  count: number;
  // Orden de la tabla: referencia y controles en la barra.
  sort?: TableSortControl;
}

const FiltersCiaels = ({ filters: applied, setFilters: setApplied, count, sort }: Props) => {
  // Los campos editan un borrador; la lista consulta al aplicar.
  const draft = useFilterDraft(applied, setApplied);
  const { value: filters, set: setFilters } = draft;
  const typesOfEvents = useTypesOfEvents().data ?? EMPTY_CATALOG;
  // Las zonas dependen de la planta elegida.
  const zones =
    useZones(
      { manufacturingPlantId: filters.manufacturingPlantId },
      { enabled: !!filters.manufacturingPlantId },
    ).data ?? EMPTY_CATALOG;

  const manufacturingPlants = useUserSessionStore((state) => state.manufacturingPlants);

  // Resumen de lo aplicado; quitar un chip aplica al instante.
  const activeFilters = compactFilters(
    !!applied.manufacturingPlantId && {
      key: "manufacturingPlantId",
      label: "Planta",
      value: optionLabel(applied.manufacturingPlantId, manufacturingPlants),
      onRemove: () => draft.applyNow({ ...applied, manufacturingPlantId: "", zoneId: "" }),
    },
    !!applied.zoneId && {
      key: "zoneId",
      label: "Zona",
      value: optionLabel(applied.zoneId, zones),
      onRemove: () => draft.applyNow({ ...applied, zoneId: "" }),
    },
    !!applied.typeOfEventId && {
      key: "typeOfEventId",
      label: "Tipo de evento",
      value: optionLabel(applied.typeOfEventId, typesOfEvents),
      onRemove: () => draft.applyNow({ ...applied, typeOfEventId: "" }),
    },
    !!applied.employee && {
      key: "employee",
      label: "Colaborador",
      value: applied.employee,
      onRemove: () => draft.applyNow({ ...applied, employee: "" }),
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
      onClearAll={() => draft.replace(DEFAULT_FILTERS_CIAELS)}
    >
      <SelectManufacturingPlantsOwn
        value={filters.manufacturingPlantId}
        onChange={(e) => {
          if (e.target.value === filters.manufacturingPlantId) return;
          setFilters({
            ...filters,
            manufacturingPlantId: e.target.value,
            zoneId: "",
          });
        }}
        isFilter={true}
      />
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <SelectDefault
          data={zones}
          label="Zona"
          value={filters.zoneId}
          onChange={(e) => setFilters({ ...filters, zoneId: e.target.value })}
          isFilter={true}
          disabled={!filters.manufacturingPlantId}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <SelectDefault
          data={typesOfEvents}
          label="Tipo de evento"
          value={filters.typeOfEventId}
          onChange={(e) => setFilters({ ...filters, typeOfEventId: e.target.value })}
          isFilter={true}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <Paper>
          <TextField
            fullWidth
            label="Colaborador (nombre o número)"
            variant="outlined"
            value={filters.employee}
            autoComplete="off"
            onChange={(e) => setFilters({ ...filters, employee: e.target.value })}
          />
        </Paper>
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <DateFieldDMY
          label="Evento desde"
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
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <DateFieldDMY
          label="Evento hasta"
          value={filters.endDate}
          minDate={filters.startDate ? dayjs(filters.startDate) : undefined}
          onChange={(endDate) => setFilters({ ...filters, endDate })}
        />
      </Grid>
    </FilterBar>
  );
};

export default FiltersCiaels;
