import { afterEach, describe, expect, it } from "@jest/globals";
import { act, cleanup, render } from "./renderWithControls";
import * as React from "react";
import {
  useControl,
  useControlContext,
  useReactive,
  type Control,
  type Rendered,
} from "@rx-controls/react";
import { columnDefinitions } from "@astroapps/datagrid";
import {
  defaultSearchOptions,
  type SearchRequest,
} from "@astroapps/searchstate";
import type { GridData, GridSearch } from "../src";
import {
  makeGridFilter,
  makeGridSort,
  useClientData,
  useGridSearch,
} from "../src/rx";

interface Row {
  file: string;
  kind: string;
  size: number;
}

const rows: Row[] = [
  { file: "notes", kind: "doc", size: 3 },
  { file: "logo", kind: "img", size: 1 },
  { file: "readme", kind: "doc", size: 2 },
  { file: "banner", kind: "img", size: 4 },
];

const columns = columnDefinitions<Row>(
  { title: "File", getter: (r) => r.file, sortField: "file" },
  { title: "Kind", getter: (r) => r.kind, filterField: "kind" },
  { title: "Size", getter: (r) => r.size, sortField: "size" },
);

const fileCol = columns[0];
const kindCol = columns[1];

interface Harness {
  state: Control<SearchRequest>;
  search: GridSearch<Row>;
  data: GridData<Row>;
  renders: number;
  update: ReturnType<typeof useControlContext>["update"];
}

/**
 * A component written the rx way and nothing else: no `useComponentTracking`,
 * so it re-renders only for what it read through `rc`. If a hook read `.value`
 * instead, the assertions after a write would see stale rows.
 */
function mount(initial: Partial<SearchRequest> = {}) {
  const h = { renders: 0 } as Harness;
  function Grid(): Rendered {
    const { rc, rendered, update } = useReactive();
    const state = useControl<SearchRequest>({
      ...defaultSearchOptions,
      length: 2,
      ...initial,
    });
    const data = useClientData(rc, state, { rows, columns });
    const search = useGridSearch(rc, state, { columns, data });
    Object.assign(h, { state, data, search, update });
    h.renders++;
    return rendered(
      <ul>
        {data.rows.map((r) => (
          <li key={r.file}>{r.file}</li>
        ))}
      </ul>,
    );
  }
  const result = render(<Grid />);
  const files = () =>
    Array.from(result.container.querySelectorAll("li")).map(
      (li) => li.textContent,
    );
  return { h, files };
}

afterEach(cleanup);

describe("rx useClientData / useGridSearch", () => {
  it("pages the rows on first render", () => {
    const { h, files } = mount();
    expect(files()).toEqual(["notes", "logo"]);
    expect(h.data.total).toBe(4);
  });

  it("re-renders on a header sort and resets paging", () => {
    const { h, files } = mount({ offset: 2 });
    expect(files()).toEqual(["readme", "banner"]);
    act(() => h.search.sort.toggle(fileCol));
    expect(h.state.valueNow.sort).toEqual(["afile"]);
    expect(h.state.valueNow.offset).toBe(0);
    expect(files()).toEqual(["banner", "logo"]);
    expect(h.search.sort.direction(fileCol)).toBe("asc");
    act(() => h.search.sort.toggle(fileCol));
    expect(files()).toEqual(["readme", "notes"]);
    expect(h.search.sort.direction(fileCol)).toBe("desc");
  });

  it("re-renders on a filter change and clears it again", () => {
    const { h, files } = mount();
    act(() => h.search.filter.setValues("kind", ["img"]));
    expect(files()).toEqual(["logo", "banner"]);
    expect(h.search.filter.values("kind")).toEqual(["img"]);
    expect(h.search.filter.active("kind")).toBe(true);
    expect(h.search.filter.activeFields()).toEqual(["kind"]);
    act(() => h.search.filter.toggle("kind", "doc", true));
    expect(h.data.total).toBe(4);
    act(() => h.search.filter.clear());
    expect(h.state.valueNow.filters).toEqual({});
    expect(h.search.filter.active("kind")).toBe(false);
  });

  it("removes an emptied field rather than storing []", () => {
    const { h } = mount();
    act(() => h.search.filter.setValues("kind", ["doc"]));
    act(() => h.search.filter.setValues("kind", []));
    expect(h.state.valueNow.filters).toEqual({});
  });

  it("re-renders when the state is written from outside", () => {
    const { h, files } = mount();
    act(() =>
      h.update((wc) => wc.setValue(h.state.fields.query, "re")),
    );
    expect(files()).toEqual(["readme"]);
    act(() => h.update((wc) => wc.setValue(h.state.fields.offset, 2)));
    expect(files()).toEqual([]);
  });

  it("hands popups the current filters for derived options", () => {
    const { h } = mount();
    // Options come from rows matching every *other* filter, so this column's
    // own selection doesn't hide its alternatives.
    act(() => h.search.filter.setValues("kind", ["img"]));
    let options: string[] = [];
    function Popup(): Rendered {
      const { rendered } = useReactive();
      options = h.search.useFilterOptions(kindCol).options.map((o) => o.value);
      return rendered(null);
    }
    render(<Popup />);
    expect(options.sort()).toEqual(["doc", "img"]);
  });
});

describe("rx makeGridSort / makeGridFilter", () => {
  it("read through rc and write through update", () => {
    let sortDir: string | undefined;
    let kindValues: string[] = [];
    let api!: {
      toggle(): void;
      filter(): void;
      state: Control<SearchRequest>;
    };
    function Probe(): Rendered {
      const { rc, rendered, update } = useReactive();
      const state = useControl<SearchRequest>({ ...defaultSearchOptions });
      const sort = makeGridSort(rc, update, state);
      const filter = makeGridFilter<Row>(rc, update, state);
      sortDir = sort.direction(fileCol);
      kindValues = filter.values("kind");
      api = {
        toggle: () => sort.toggle(fileCol),
        filter: () => filter.toggle("kind", "doc", true),
        state,
      };
      return rendered(null);
    }
    render(<Probe />);
    expect(sortDir).toBeUndefined();
    act(() => api.toggle());
    expect(sortDir).toBe("asc");
    act(() => api.filter());
    expect(kindValues).toEqual(["doc"]);
    expect(api.state.valueNow.filters).toEqual({ kind: ["doc"] });
  });
});
