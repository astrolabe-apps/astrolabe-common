# Change Log - @astroapps/forms-core

This log was last generated on Mon, 30 Nov 2026 22:55:44 GMT and should not be manually modified.

## 3.0.4
Mon, 30 Nov 2026 22:55:44 GMT

### Patches

- Update rimraf dependency from 3.0.2 to 6.1.4. For consistency with other Astrolabe packages and to remove dependency on deprecated rimraf versions.

## 3.0.3
Thu, 08 Oct 2026 05:56:02 GMT

### Patches

- Convert jsonata 2.2 null-prototype object results (object literals, $merge, etc.) to plain objects, fixing React errors such as "styles.hasOwnProperty is not a function" for Style/LayoutStyle expressions

## 3.0.2
Thu, 08 Oct 2026 05:44:50 GMT

### Patches

- Fix jsonata expressions on fields whose parent objects are missing from the data under jsonata 2.2 (previously evaluated to undefined). jsonata dependency raised to ^2.2.2

## 3.0.1
Wed, 07 Oct 2026 22:05:34 GMT

### Patches

- A Data control's form node no longer cascades touched to its child controls; touched follows the form tree, so validating one wizard page no longer touches other pages' fields under the same compound. Requires @react-typed-forms/core 5.1.4

## 3.0.0
Thu, 17 Sep 2026 05:09:18 GMT

### Breaking changes

- The engine moves from `@astroapps/controls@^1.4` to `@react-typed-forms/core@^5.0.0`, which is now a peer dependency. v5 folds the `@astroapps/controls` engine in and is ESM-only, and a consuming app must mount `<ControlContextProvider value={getCompatContext()}>` above its tree — v5 has no implicit control context and no no-provider fallback. `SchemaInterface.makeEqualityFunc` and `makeControlSetup` are removed, along with `DefaultSchemaInterface.compoundFieldEquality`, `compoundFieldSetup` and the `EqualityFunc` type. They existed to build a per-field `ControlSetup.equals`, which the v5 engine no longer honours — it has context-level `deepEquals` only, and would have ignored a supplied comparator with nothing worse than a dev-mode warning. Removing them turns that silent loss into a compile error. A consumer overriding `makeEqualityFunc` for custom equality has no replacement in this API and must compare values itself

## 2.3.0
Fri, 04 Sep 2026 03:36:41 GMT

### Minor changes

- withScripts now accepts dotted paths (e.g. "displayData.text") and builds the per-object-level $scripts nesting they imply, and merges with any existing scripts instead of replacing them. Previously a dotted key was taken literally, matched no schema field and was silently dropped, so scripts intended for a nested object never ran

## 2.2.0
Fri, 08 May 2026 00:59:16 GMT

### Minor changes

- Add createScriptedProxy, ScriptProvider, and defaultScriptProvider for scripted definition proxy support. 

### Patches

- Upgrade to jsonata 2.1.0 so that the null coalescing operator exists
- Support manual navigation
- Clear child nodes when parent datanode changes

