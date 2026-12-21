import { Grid } from "@mui/material";
import { Paper } from "@mui/material";
import { TextField } from "@mui/material";

import { EMPTY_CATALOG, useMainTypes, useFilterDraft } from "@hooks";
import SelectMainTypes from "@components/SelectMainTypes";

import FilterBar, { compactFilters, optionLabel } from "@shared/components/FilterBar";
import type { TableSortControl } from "@hooks/useTableSort";

export interface IFiltersSecondaryTypes {
  name: string;
  mainTypeId: string;
}

interface Props {
  filters: IFiltersSecondaryTypes;
  setFilters: (filters: IFiltersSecondaryTypes) => void;
  count: number;
  onClear?: () => void;
  // Orden de la tabla: referencia y controles en la barra.
  sort?: TableSortControl;
}

const FiltersSecondaryTypes = ({
  filters: applied,
  setFilters: setApplied,
  count,
  onClear,
  sort,
}: Props) => {
  // Los campos editan un borrador; la lista consulta al aplicar.
  const draft = useFilterDraft(applied, setApplied);
  const { value: filters, set: setFilters } = draft;
  const mainTypes = useMainTypes().data ?? EMPTY_CATALOG;

  // Resumen de lo aplicado; quitar un chip aplica al instante.
  const activeFilters = compactFilters(
    !!applied.name && {
      key: "name",
      label: "Nombre",
      value: applied.name,
      onRemove: () => draft.applyNow({ ...applied, name: "" }),
    },
    !!applied.mainTypeId && {
      key: "mainTypeId",
      label: "Criterio",
      value: optionLabel(applied.mainTypeId, mainTypes),
      onRemove: () => draft.applyNow({ ...applied, mainTypeId: "" }),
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
        <SelectMainTypes
          value={filters.mainTypeId}
          onChange={(e) =>
            setFilters({
              ...filters,
              mainTypeId: e.target.value,
            })
          }
          isFilter={true}
        />
      </Grid>
    </FilterBar>
  );
};

export default FiltersSecondaryTypes;
