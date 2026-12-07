/**
 * `@astroapps/datagrid-search/rx` — the grid hooks for components written with
 * `@rx-controls/react`.
 *
 * The main entry's hooks read `.value` while the caller renders, so they only
 * update a component that `@react-typed-forms/core` is tracking. A component
 * that calls `useReactive()` isn't tracked that way, so here every read goes
 * through the caller's `rc` and every write through a `WriteContext`:
 *
 * ```tsx
 * const { rc, rendered } = useReactive();
 * const data   = useClientData(rc, state, { rows, columns });
 * const search = useGridSearch(rc, state, { columns, data });
 * return rendered(<AriaDataGrid search={search} … />);
 * ```
 *
 * They return the same `GridSearch` / `GridData` as the main entry, so the
 * renderers take them unchanged. Those renderers are still written against
 * `@react-typed-forms/core` (`GridSearch.state`, `GridFilter.selected`), so the
 * controls handed in must come from a context that also serves the legacy API
 * — `getCompatContext()` — which is the case wherever both libraries are in
 * use.
 */
import { useMemo } from "react";
import type { Control as LegacyControl } from "@react-typed-forms/core";
import {
  useControlContext,
  type Control,
  type ControlContext,
  type ControlFields,
  type ReadContext,
} from "@rx-controls/react";
import type { SearchFilters, SearchRequest } from "@astroapps/searchstate";
import type { GridData } from "./types";
import { gridSortOver, type GridSort, type SortOptions } from "./sort";
import {
  columnFilterResolver,
  gridFilterOver,
  type GridFilter,
  type GridFilterOptions,
} from "./filter";
import { useClientRows, type ClientDataOptions } from "./client";
import { hasFilterOptions, useFilterOptionsOver } from "./useFilterOptions";
import type { GridSearch, GridSearchOptions } from "./search";

type Update = ControlContext["update"];

// `S` is only constrained to extend SearchRequest, so its mapped fields come
// out as a union; the constraint guarantees the shape and this states it.
function fieldsOf<S extends SearchRequest>(
  state: Control<S>,
): ControlFields<SearchRequest> {
  return state.fields as unknown as ControlFields<SearchRequest>;
}

/** `makeGridSort`, reading through `rc` and writing through `update`. */
export function makeGridSort<S extends SearchRequest>(
  rc: ReadContext,
  update: Update,
  state: Control<S>,
  options: SortOptions = {},
): GridSort {
  const fields = fieldsOf(state);
  return gridSortOver(rc.getValue(fields.sort) ?? [], options, (next) =>
    update((wc) => {
      wc.setValue(fields.sort, next);
      // A new order makes the current page meaningless.
      wc.setValue(fields.offset, 0);
    }),
  );
}

/** `makeGridFilter`, reading through `rc` and writing through `update`. */
export function makeGridFilter<
  T = any,
  D = unknown,
  S extends SearchRequest = SearchRequest,
>(
  rc: ReadContext,
  update: Update,
  state: Control<S>,
  options: GridFilterOptions<T, D> = {},
): GridFilter<T, D> {
  const fields = fieldsOf(state);
  const filters = fields.filters as Control<SearchFilters>;
  return gridFilterOver<T, D>(rc.getValue(filters) ?? {}, options, {
    selected: (field) =>
      filters.fields[field] as unknown as LegacyControl<string[] | undefined>,
    update: (change) =>
      update((wc) => {
        wc.updateValue(filters, (existing) => change(existing ?? {}));
        // Filtering changes which rows exist, so back to the first page.
        wc.setValue(fields.offset, 0);
      }),
  });
}

/** `useClientData`, reading the search through the caller's `rc`. */
export function useClientData<
  T,
  D = unknown,
  S extends SearchRequest = SearchRequest,
>(
  rc: ReadContext,
  state: Control<S>,
  options: ClientDataOptions<T, D>,
): GridData<T> {
  const fields = fieldsOf(state);
  return useClientRows(
    {
      query: rc.getValue(fields.query),
      sort: rc.getValue(fields.sort),
      filters: rc.getValue(fields.filters),
      offset: rc.getValue(fields.offset),
      length: rc.getValue(fields.length),
    },
    options,
  );
}

/** `useGridSearch`, reading the search through the caller's `rc`. */
export function useGridSearch<
  T,
  D = unknown,
  S extends SearchRequest = SearchRequest,
>(
  rc: ReadContext,
  state: Control<S>,
  options: GridSearchOptions<T, D>,
): GridSearch<T, D> {
  const {
    columns,
    data,
    getColumnFilter,
    sort: sortOptions,
    maxFilterOptions,
    filterMode,
    deferApply,
  } = options;
  const { update } = useControlContext();

  const filterFor = useMemo(
    () => columnFilterResolver(columns, getColumnFilter),
    [columns, getColumnFilter],
  );

  const sort = makeGridSort(rc, update, state, sortOptions);
  const filter = makeGridFilter<T, D, S>(rc, update, state, {
    filterFor,
    mode: filterMode,
    deferApply,
  });
  // Read here, through `rc`, rather than inside the popup: the popup belongs to
  // the renderer, and the caller re-rendering is what hands it fresh values.
  const fields = fieldsOf(state);
  const filters = rc.getValue(fields.filters) ?? {};
  const query = rc.getValue(fields.query);

  return {
    state: state as unknown as LegacyControl<SearchRequest>,
    columns,
    sort,
    filter,
    data,
    filterFor,
    canFilter: (column) => hasFilterOptions(column, filterFor(column), data),
    useFilterOptions: (column) =>
      // eslint-disable-next-line react-hooks/rules-of-hooks -- called by the
      // popup component that owns it, not from this closure.
      useFilterOptionsOver<T, D>({
        column,
        filter: filterFor(column),
        data,
        filters,
        query,
        maxFilterOptions,
      }),
  };
}
