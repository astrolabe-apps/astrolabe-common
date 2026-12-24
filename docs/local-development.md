# Developing the npm packages against another app

This is how to edit a package in this repository and see the change in another Rush app, with hot
reload and without publishing. It uses Rush's `bridge-package` command, so the app doesn't need this
repository as a git submodule.

The examples assume the two repositories are side by side, and that the app has the same layout as
our other apps:

```
astrolabe-common/                    this repository
my-app/MyApp.Server/                 the folder with the app's rush.json
my-app/MyApp.Server/ClientApp/common a project that depends on the package
my-app/MyApp.Server/ClientApp/sites/<site>
```

## How it works

`rush bridge-package` replaces the installed copy of a package, inside the app's
`common/temp/node_modules`, with hard links to the files in this repository. When `rush watch`
rebuilds a package it writes over those same files, so the app sees the new build straight away.
Nothing tracked by git changes in either repository.

`bridge-package` is an experimental Rush command and needs Rush 5.153 or later in the app.

## One-off setup in the app

Next.js assumes `node_modules` never changes, so a bridged package is ignored until the dev server
restarts. Add this to the app's shared Next config. It does nothing unless a package is bridged.

```ts
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

type WebpackConfig = Parameters<WebpackConfigFn>[0];

function bridgedPackageFolders(): string[] {
  // The Next config runs from its own folder, ClientApp/sites/<site>.
  const stateFile = path.resolve("../../../common/temp/rush-hotlink-state.json");
  if (!existsSync(stateFile)) return [];
  const state = JSON.parse(readFileSync(stateFile, "utf8")) as {
    linksBySubspace?: Record<
      string,
      { affectedPnpmVirtualStoreFolderPaths?: string[] }[]
    >;
  };
  return Object.values(state.linksBySubspace ?? {})
    .flat()
    .flatMap((link) => link.affectedPnpmVirtualStoreFolderPaths ?? []);
}

function watchBridgedPackages(config: WebpackConfig) {
  const folders = bridgedPackageFolders();
  if (!folders.length) return;
  const { ignored } = config.watchOptions ?? {};
  const bridged = folders
    .map((f) => f.replace(/\\/g, "/").replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|");
  // Next freezes watchOptions, so it's replaced rather than modified.
  config.watchOptions = {
    ...config.watchOptions,
    poll: 1000,
    ...(ignored instanceof RegExp && {
      ignored: new RegExp(`^(?!(?:${bridged})(?:/|$))(?:${ignored.source})`),
    }),
  };
  config.snapshot = { ...config.snapshot, unmanagedPaths: folders };
}
```

`WebpackConfigFn` is the type of the `webpack` function in the Next config. Call the helper from
there, in development only:

```ts
if (dev) {
  config.cache = false;
  watchBridgedPackages(config);
}
```

- Polling is needed because the build writes through this repository's path, and file watchers don't
  report that for the hard link in the app.
- This is a webpack setting, so start the dev server with `next dev --webpack`.
- The state file is found relative to the site's folder. Adjust the path if your layout differs.

## Each time

1. **Build the package here.** The app must already have the package installed.

   ```bash
   cd astrolabe-common
   rush build --to @astroapps/datagrid-search
   ```

2. **Bridge it into the app**, from a project that depends on it. The path is the package's folder
   in this repository.

   ```bash
   cd my-app/MyApp.Server/ClientApp/common
   rush bridge-package --path ../../../../astrolabe-common/npm/datagrid/datagrid-search
   ```

   Wait for "Successfully bridged". Repeat this for each package you're working on.

3. **Start the watcher here** and leave it running.

   ```bash
   cd astrolabe-common
   rush watch --to @astroapps/datagrid-search
   ```

4. **Start or restart the app's dev server.** It only looks for bridged packages when it starts.

5. **Edit the package.** Expect the page to update a few seconds after the build finishes.

## Going back to the published version

```bash
cd my-app/MyApp.Server
rush install
```

This removes the links and restores the published files. Then restart the dev server.

## When something goes wrong

| Problem | Fix |
|---|---|
| `Unable to find rush.json` or an unknown command | Run `bridge-package` inside the app, and `rush watch` inside this repository |
| `EEXIST` or `ENOENT` while bridging | The package is reachable by two paths and they clashed. Run the command again until it says "Successfully bridged" |
| Edits stopped appearing | Check `rush watch` is still running and hasn't hit a build error |
| Edits stopped appearing after `rush build`, `rush rebuild` or `rushx build` | Those delete `lib` first, which breaks the links. Bridge again |
| A new source file isn't picked up | New output files aren't linked yet. Bridge again |
| The page shows an old build | Restart the dev server. It was probably started before the package was bridged |
| The app went back to the published package | Something ran `rush install` or `rush update` in the app. Bridge again |

Before publishing, test the app once against the released version. Bridging uses the app's installed
dependencies, so it won't show a missing or changed dependency in the package's own `package.json`.
