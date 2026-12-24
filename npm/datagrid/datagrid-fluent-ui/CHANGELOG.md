# Change Log - @astroapps/datagrid-fluent-ui

This log was last generated on Mon, 07 Dec 2026 04:51:40 GMT and should not be manually modified.

## 1.1.2
Mon, 07 Dec 2026 04:51:40 GMT

_Version update only_

## 1.1.1
Mon, 30 Nov 2026 22:55:44 GMT

### Patches

- Update rimraf dependency from 3.0.2 to 6.1.4. For consistency with other Astrolabe packages and to remove dependency on deprecated rimraf versions.

## 1.1.0
Mon, 28 Sep 2026 02:55:12 GMT

### Minor changes

- Added datatable disabled, sort precedence and style options

## 1.0.0
Thu, 17 Sep 2026 05:09:18 GMT

### Breaking changes

- The peer dependency on `@react-typed-forms/core` moves from `^4.6.0` to `^5.0.0`. v5 folds the `@astroapps/controls` engine in and is ESM-only, and a consuming app must mount `<ControlContextProvider value={getCompatContext()}>` above its tree — v5 has no implicit control context and no no-provider fallback

## 0.5.1
Mon, 07 Sep 2026 03:16:32 GMT

### Patches

- A filtered column's header now shows Fluent's filled filter icon rather than the same outline icon in the brand colour, so the filtered state doesn't depend on colour alone

## 0.5.0
Thu, 03 Sep 2026 07:35:03 GMT

### Minor changes

- Render a (Select All) row in filter popups under filterMode: "excel", and drive Clear and Apply from the draft's canClear/canApply so an empty excel selection can't be applied. FilterOptionList takes a selectAll prop

## 0.4.0
Thu, 03 Sep 2026 01:15:33 GMT

### Minor changes

- Emit data-row-key and data-row-index on the row wrapper, which is display: contents and so unreachable by role; rowAriaLabel on selectionColumn now also accepts (row, index) => string, so each row's checkbox can be named after the row it selects; the filter funnel's accessible name now always includes the column ("Filter (Kind)", and "Filter (Kind, filtered)" when active) rather than a bare "Filter" shared by every filterable column

## 0.3.0
Wed, 02 Sep 2026 23:57:14 GMT

### Minor changes

- Add renderHeaderExtra to the header options: a (column, search) => ReactNode rendered after the filter control, for header content that isn't sorting or filtering

## 0.2.0
Thu, 06 Aug 2026 05:52:07 GMT

### Minor changes

- Require @astroapps/datagrid-search ^0.2.0: selection now lives there (still re-exported from here, so this package's own API is unchanged), along with the row-click and pager-visibility rules it now calls

### Patches

- Fix the pager disappearing on a single page when pageSizes was set, which removed the only control that could return to a smaller page size

## 0.1.0
Wed, 05 Aug 2026 06:27:19 GMT

### Minor changes

- Initial release

