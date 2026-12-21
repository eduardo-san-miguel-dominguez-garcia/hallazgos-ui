import { useState } from "react";
import SelectManufacturingPlantsOwn from "@components/SelectManufacturingPlantsOwn";
import { Grid } from "@mui/material";
import { Paper } from "@mui/material";
import { TextField } from "@mui/material";
import dayjs from "dayjs";

import { EMPTY_CATALOG, useCatalog, useEmployeeCatalogs, useFilterDraft } from "@hooks";
import SelectDefault from "@components/SelectDefault";
import DateFieldDMY from "@routes/gemba-walk/calendar/_components/DateFieldDMY";
import FilterBar, {
  compactFilters,
  formatDateDMY,
  optionLabel,
} from "@shared/components/FilterBar";
import { Equipment } from "@interfaces";
import { EquipmentsService } from "@services";
import type { TableSortControl } from "@hooks/useTableSort";

export interface IFiltersEpp {
  // Nombre o cédula del colaborador (área y cargo tienen su propio select).
  search: string;
  areaId: string;
  positionId: string;
  equipmentId: string;
  // Rango de fecha de entrega, YYYY-MM-DD o "".
  startDate: string;
  endDate: string;
}

export const DEFAULT_FILTERS_EPP: IFiltersEpp = {
  search: "",
  areaId: "",
  positionId: "",
  equipmentId: "",
  startDate: "",
  endDate: "",
};

interface Props {
  manufacturingPlantId: string;
  onManufacturingPlantChange: (manufacturingPlantId: string) => void;
  manufacturingPlants: { id: number; name: string }[];
  filters: IFiltersEpp;
  setFilters: (filters: IFiltersEpp) => void;
  // Sin lista a la vista (aún no se consulta), sin conteo.
  count?: number;
  // Orden de la tabla: referencia y controles en la barra.
  sort?: TableSortControl;
}

const FiltersEpp = ({
  manufacturingPlantId: appliedPlantId,
  onManufacturingPlantChange,
  manufacturingPlants,
  filters: appliedFilters,
  setFilters: setAppliedFilters,
  count,
  sort,
}: Props) => {
  // Los campos editan un borrador; la lista consulta al aplicar. La planta
  // vive aparte en la página, pero en el panel se edita y aplica con lo demás.
  const applied = { ...appliedFilters, manufacturingPlantId: appliedPlantId };
  const draft = useFilterDraft(applied, ({ manufacturingPlantId: plantId, ...rest }) => {
    onManufacturingPlantChange(plantId);
    setAppliedFilters(rest);
  });
  const { value: filters, set: setFilters } = draft;
  const { manufacturingPlantId } = filters;
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const needsEmployeeCatalogs = filtersExpanded || !!filters.areaId || !!filters.positionId;
  const needsEquipmentsCatalog =
    !!manufacturingPlantId && (filtersExpanded || !!filters.equipmentId);
  const { data: catalogs } = useEmployeeCatalogs({ enabled: needsEmployeeCatalogs });
  // Los equipos dependen de la planta y solo se consultan al abrir filtros o si hay uno activo.
  const { data: plantEquipments } = useCatalog<Equipment[]>(
    "equipments",
    (signal) => EquipmentsService.findAll({ manufacturingPlantId }, signal),
    { enabled: needsEquipmentsCatalog, params: { manufacturingPlantId } },
  );
  const equipments: Equipment[] = manufacturingPlantId
    ? (plantEquipments ?? EMPTY_CATALOG)
    : EMPTY_CATALOG;

  // Resumen de lo aplicado; quitar un chip aplica al instante.
  const activeFilters = compactFilters(
    // Planta obligatoria: se muestra, pero no se puede quitar.
    !!applied.manufacturingPlantId && {
      key: "manufacturingPlantId",
      label: "Planta",
      value: optionLabel(applied.manufacturingPlantId, manufacturingPlants),
    },
    !!applied.search && {
      key: "search",
      label: "Colaborador",
      value: applied.search,
      onRemove: () => draft.applyNow({ ...applied, search: "" }),
    },
    !!applied.areaId && {
      key: "areaId",
      label: "Área",
      value: optionLabel(applied.areaId, catalogs?.areas ?? []),
      onRemove: () => draft.applyNow({ ...applied, areaId: "" }),
    },
    !!applied.positionId && {
      key: "positionId",
      label: "Cargo",
      value: optionLabel(applied.positionId, catalogs?.positions ?? []),
      onRemove: () => draft.applyNow({ ...applied, positionId: "" }),
    },
    !!applied.equipmentId && {
      key: "equipmentId",
      label: "Equipo",
      value: optionLabel(applied.equipmentId, equipments),
      onRemove: () => draft.applyNow({ ...applied, equipmentId: "" }),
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
      onExpandedChange={setFiltersExpanded}
      draft={draft.control}
      onClearAll={() =>
        // La planta es obligatoria: se conserva.
        draft.replace({
          ...DEFAULT_FILTERS_EPP,
          manufacturingPlantId: applied.manufacturingPlantId,
        })
      }
    >
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <SelectManufacturingPlantsOwn
          embedded
          isFilter
          label="Planta"
          value={manufacturingPlantId}
          onChange={(e) =>
            setFilters({
              ...filters,
              manufacturingPlantId: e.target.value,
              // Los equipos son por planta.
              equipmentId: "",
            })
          }
          validationEmpty
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <Paper>
          <TextField
            fullWidth
            label="Colaborador (nombre o cédula)"
            variant="outlined"
            value={filters.search}
            autoComplete="off"
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </Paper>
      </Grid>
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
          label="Cargo"
          value={filters.positionId}
          onChange={(e) => setFilters({ ...filters, positionId: e.target.value })}
          isFilter={true}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <SelectDefault
          data={equipments}
          label="Equipo entregado"
          value={filters.equipmentId}
          onChange={(e) => setFilters({ ...filters, equipmentId: e.target.value })}
          isFilter={true}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <DateFieldDMY
          label="Entrega desde"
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
          label="Entrega hasta"
          value={filters.endDate}
          minDate={filters.startDate ? dayjs(filters.startDate) : undefined}
          onChange={(endDate) => setFilters({ ...filters, endDate })}
        />
      </Grid>
    </FilterBar>
  );
};

export default FiltersEpp;
