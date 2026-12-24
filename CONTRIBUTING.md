# Contributing to Astrolabe Common (@astroapps packages)

`rush` commands can be run from any folder in the repository. Paths like `common/config/rush/` below are relative to the repository root.

## Making changes
1. Fork https://github.com/astrolabe-apps/astrolabe-common
2. Create a branch, e.g. `bugfix/<description>`, `feature/<github-issue-no>`, `cleanup/<description>`
3. Make the required changes
4. Run `rush change` and describe changes, choose semver major/minor/patch etc (Claude is good at it). Commit as part of your changes
5. Create pull request targeting upstream

To try a change in another app before it's published, see [docs/local-development.md](./docs/local-development.md).

## Publishing to npm (maintainers)

### Pre-requisites
- You have push access to https://github.com/astrolabe-apps/astrolabe-common and are working in a clone of it (not a fork)
- Be logged in to npm with publish rights to the `@astroapps` / `@react-typed-forms` packages: run `npm login` once (credentials live in your own `~/.npmrc`). No token environment variable is needed — the repo deliberately has **no** `common/config/rush/.npmrc-publish`, because when that file exists Rush points `HOME` at `common/temp/publish-home`, npm never reads `~/.npmrc`, and publishing fails with `ENEEDAUTH` unless `NPM_AUTH_TOKEN` is set. Only add one for a CI publish
- Run `rush update` so dependencies are installed

### Steps
1. Merge the pull request(s) and update your local `main`
2. Run `rush version --bump`, then verify it made these changes:
    - The pending change files in `common/changes/` (e.g. `<branch-name-date>.json`) are deleted
    - Each changed package has its `package.json` version bumped
    - Each changed package has updated `CHANGELOG.md` and `CHANGELOG.json` files
3. Commit the changes (e.g. "Bump for publish") but don't push — step 6 pushes them
4. Check `common/config/rush/.npmrc` points at the public registry (`https://registry.npmjs.org/`)
5. Dry run `rush publish-check` and check expected packages will be published
6. If dry run is successful, run `rush publish-commit` (which runs `rush build`, then `rush publish --include-all -b main --publish --set-access-level public`). This pushes the bump commit and git tags to `main`

### Notes
- `publish-check` and `publish-commit` are custom commands defined in `common/config/rush/command-line.json`. They wrap `rush publish`. `publish-commit` runs `rush build` first, so a broken build publishes nothing. Demo apps and devDependencies reference workspace packages as `workspace:*` so the install and build still work after `rush version --bump`, before the new versions are on npm
- If publishing fails partway (expired token, network, OTP), fix the issue and re-run `rush publish-commit` — rush skips any versions already on the registry

### Final checks
1. Check packages are visible on https://npmjs.com
2. Check the bump commit and git tags landed on GitHub
