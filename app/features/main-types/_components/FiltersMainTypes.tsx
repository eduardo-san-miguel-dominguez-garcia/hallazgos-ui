import { Grid } from "@mui/material";
import { Paper } from "@mui/material";
import { TextField } from "@mui/material";

import FilterBar from "@shared/components/FilterBar";
import { useFilterDraft } from "@hooks";
import type { TableSortControl } from "@hooks/useTableSort";

export interface IFiltersMainTypes {
  name: string;
}

interface Props {
  filters: IFiltersMainTypes;
  setFilters: (filters: IFiltersMainTypes) => void;
  count: number;
  onClear?: () => void;
  // Orden de la tabla: referencia y controles en la barra.
  sort?: TableSortControl;
}

const FiltersMainTypes = ({
  filters: applied,
  setFilters: setApplied,
  count,
  onClear,
  sort,
}: Props) => {
  // Los campos editan un borrador; la lista consulta al aplicar.
  const draft = useFilterDraft(applied, setApplied);
  const { value: filters, set: setFilters } = draft;

  return (
    <FilterBar
      sort={sort}
      count={count}
      activeFilters={
        applied.name
          ? [
              {
                key: "name",
                label: "Nombre",
                value: applied.name,
                onRemove: () => draft.applyNow({ ...applied, name: "" }),
              },
            ]
          : []
      }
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
            onChange={(e) => {
              setFilters({
                ...filters,
                name: e.target.value,
              });
            }}
          />
        </Paper>
      </Grid>
    </FilterBar>
  );
};

export default FiltersMainTypes;
