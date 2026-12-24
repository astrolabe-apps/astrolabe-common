# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Astrolabe Common is a comprehensive full-stack framework consisting of both .NET libraries and TypeScript/React packages. The repository contains utilities for building type-safe forms, UI components, data grids, evaluators, and more.

### Key Architecture Components

**Dual Technology Stack:**
- **Backend (.NET)**: C# libraries targeting .NET 7-8 with nullable reference types enabled
- **Frontend (TypeScript/React)**: Modern React components with TypeScript, using React 18+ and @react-typed-forms as the core forms library

**Core Libraries Structure:**
- `Astrolabe.Common` - Base .NET utilities (reflection, LINQ extensions, list editing)
- `@react-typed-forms/core` - Core TypeScript forms library
- `Astrolabe.Schemas` - Schema definition system bridging .NET and TypeScript
- UI component libraries built on top of Radix UI and Tailwind CSS

## Development Commands

### .NET Projects
```bash
# Build entire solution
dotnet build Astrolabe.Common.sln

# Run .NET tests (uses xunit)
dotnet test

# Build specific project
dotnet build dotnet/core/Astrolabe.Common/Astrolabe.Common.csproj
```

### TypeScript/React Packages (Rush Monorepo)
The Rush workspace root is the repository root, where `rush.json` and `common/` (config, temp,
changes) live. `rush` commands work from any folder in the repository.

The published packages live under `npm/`, grouped by area, and Storybook is in `apps/storybook`.
`rush.json` refers to them by relative path. The demo sites are under
`apps/TestTemplate/ClientApp/`.

```bash
# Build all TypeScript packages
rush build

# Build specific package
rush build --to <package-name>

# Rebuild all packages (clean build)
rush rebuild

# Run tests across all packages
rush test

# Install dependencies for all packages
rush update

# Linting
rush lint
```

`rushx` runs a package's own scripts and must be run from that package's directory:

```bash
cd apps/storybook && rushx dev        # Next.js dev server
cd apps/storybook && rushx storybook  # Storybook on port 6007

# The formServer demo site, which Astrolabe.TestTemplate proxies to in development
cd apps/TestTemplate/ClientApp/sites/formServer && rushx dev   # Next.js on port 8000
```

### Key Rush Commands
- `rush build` - Build all TypeScript packages
- `rush test` - Run tests across all packages with coverage
- `rush update` - Install/update dependencies for all packages
- `rush change` - Record a change file for each modified published package; they land in
  `common/changes/<package>/<branch>_<timestamp>.json` and drive version bumps
- `rush watch` - Rebuild packages as they change
- `rushx <command>` - Run package-specific scripts from a package directory (e.g., `rushx dev`, `rushx storybook`)

To work on a package from inside another app with hot reload, see
[docs/local-development.md](./docs/local-development.md).

## Project Structure

### .NET Solution Structure
- Solution file: `Astrolabe.Common.sln`
- Projects use SDK-style format with nullable reference types
- Common patterns: `Astrolabe.[Feature]` naming
- Test projects: `*.Tests` suffix, using xunit and FsCheck

### TypeScript Package Structure (Rush Monorepo)
- Rush monorepo with centralized dependency management
- Workspace-based dependencies using `workspace:*`
- Modern ES modules with both ESM and CommonJS exports
- TypeScript packages compile to `lib/` directory
- Peer dependencies on React 18+ and @react-typed-forms

### Key Directories
- `npm/` - TypeScript packages. Folders are named after the package, without the scope
  - `client/` - API client, Next.js, local users and MSAL support, search state
  - `schemas/` - `forms-core`, `schemas` and the `schemas-*` renderers
  - `designer/` - form editors and `forms-app`
  - `ui/` - `ui`, `ui-tree`, `aria-*`, `mui`, `fluent-ui`, `dnd-list`
  - `datagrid/` - `datagrid` and its search, aria and Fluent UI packages
  - `evaluator/` - `evaluator`, its CodeMirror and Prettier support, and `validation`
- `dotnet/` - .NET projects, with tests next to the project they cover
  - `core/`, `schemas/`, `forms/`, `evaluator/`, `data/`, `services/`
- `apps/storybook/` - Storybook documentation site
- `apps/TestTemplate/` - Test server (`Astrolabe.TestTemplate`) and demo sites
- `common/` - Rush configuration, change files and the lockfile
- `skills/` - Claude Code skills for apps that use these libraries

## Development Patterns

### Schema-Driven Development
The framework uses a schema system where UI components are generated from type definitions. Schemas bridge .NET types and TypeScript interfaces.

### Form State Management
Uses @react-typed-forms for type-safe form state with validation. Components follow the pattern of accepting a `state` prop for form control integration.

### Reactive Controls (ControlEditor)
The .NET `ControlEditor` and reactive control system (`Control.MakeComputed()`) manage automatic updates for form state properties. Once reactive computations are set up in FormStateNode initialization, they automatically track dependencies and update when values change. **No manual flushing, update calls, or refresh operations are needed** - the reactive system handles all updates automatically.

### Component Architecture
- Base components in `npm/ui/ui` using Radix UI primitives
- Specialized implementations in `schemas-*` packages
- MUI integration via the `npm/ui/mui` package
- Accessibility support built-in with ARIA attributes

### Testing Strategy
- .NET: xunit with FsCheck for property-based testing
- TypeScript: Jest with ts-jest transformation
- Coverage reporting enabled by default

### Package Dependencies
- TypeScript packages use workspace references for local dependencies
- Peer dependencies for React and core form libraries
- .NET projects use ProjectReference for local dependencies

## Common Tasks

When working with forms, use the @react-typed-forms pattern with `useControl` and `Finput` components. When adding new UI components, follow the existing patterns in `npm/ui/ui` and create schema-specific versions if needed.

For .NET development, follow the existing nullable reference type patterns and use the common utilities in `Astrolabe.Common` for list editing and reflection tasks.

## Best Practices

For comprehensive development guidelines and coding standards, see [BEST-PRACTICES.md](./docs/BEST-PRACTICES.md).