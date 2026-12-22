import { Grid } from "@mui/material";
import { Paper } from "@mui/material";
import { TextField } from "@mui/material";

import SelectManufacturingPlantsOwn from "@components/SelectManufacturingPlantsOwn";
import SelectDefault from "@components/SelectDefault";
import { GEMBA_WALK_EVALUATION_CATEGORIES } from "@interfaces";
import { useUserSessionStore } from "@store";

import FilterBar, { compactFilters, optionLabel } from "@shared/components/FilterBar";
import { useFilterDraft } from "@hooks";
import type { TableSortControl } from "@hooks/useTableSort";

export interface IFiltersGembaWalkEvaluations {
  manufacturingPlantId: string;
  category: string;
  search: string;
}

interface Props {
  filters: IFiltersGembaWalkEvaluations;
  setFilters: (filters: IFiltersGembaWalkEvaluations) => void;
  count: number;
  onClear?: () => void;
  // Orden de la tabla: referencia y controles en la barra.
  sort?: TableSortControl;
}

// SelectDefault usa el id como valor; aquí el id es el nombre de la categoría.
export const categoryOptions = GEMBA_WALK_EVALUATION_CATEGORIES.map((category) => ({
  id: category,
  name: category,
}));

const FiltersGembaWalkEvaluations = ({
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
    !!applied.category && {
      key: "category",
      label: "Categoría",
      value: applied.category,
      onRemove: () => draft.applyNow({ ...applied, category: "" }),
    },
    !!applied.search && {
      key: "search",
      label: "Área o descripción",
      value: applied.search,
      onRemove: () => draft.applyNow({ ...applied, search: "" }),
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
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <SelectDefault
          data={categoryOptions}
          keepOrder
          label="Categoría"
          value={filters.category}
          onChange={(e) =>
            setFilters({
              ...filters,
              category: e.target.value,
            })
          }
          isFilter={true}
        />
      </Grid>
      <Grid size={{ xs: 12, sm: 6, md: 3 }}>
        <Paper>
          <TextField
            fullWidth
            label="Área o descripción"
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
    </FilterBar>
  );
};

export default FiltersGembaWalkEvaluations;
