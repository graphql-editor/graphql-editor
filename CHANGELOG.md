# Changelog

All notable changes to this project are documented here. This file follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
[Conventional Commits](https://www.conventionalcommits.org/); release entries
below were compiled manually from conventional commit messages.

## [7.5.0] - 2027-01-01

### Added

- Interactive minimap for the graph canvas with viewport indicator and click/drag navigation, plus fit-to-view and fit-selection controls.
- Three-tier level-of-detail rendering (full cards, compact cards, dots) with culling margin and scale-dependent edge opacity for large schemas.
- Per-field border port anchors with cubic S-curve relations, arrowheads, and interactive edge hover/selection.
- Semantic node header kind labels and pills, double-click / Enter / F2 inline editing, tooltips, and keyboard accessibility improvements for canvas controls.
- Pan-synced dot grid on the canvas and new unit tests covering colors, packing, node filtering, GraphQL compile/resolve, and editor utilities.

### Changed

- Unified Swiss Grid Purism theming with an 8pt spacing scale and theme-aware AA-contrast dark/light palettes with neutral chrome across the editor and canvas.
- Symmetric card padding and orphan separation/error handling in relation layout; aligned editor, editor-worker, sandbox, and root versions to 7.5.0.
- Cleanup of stale assets, SVG sources, BDD fixtures, unused hooks, and obsolete tooling/config files; refreshed package documentation.

### Fixed

- Selection visibility and mouse-wheel/pan-zoom listener fixes, including stale-closure handling.

## [7.4.0] - 2026-12-11

### Added

- Theme tokens (`zIndex`, `space`, `fontSize`, `shadows`) in `MainTheme`, `InteractiveButton` as a shared button primitive, `aria-label`s on icon-only controls, and `:focus-visible` styles ([#de723dcd]).
- `.npmrc` (`legacy-peer-deps=true`) for React 19 installs, `.nvmrc` (Node 22), PR workflow and dependabot config ([#907551ee]).

### Changed

- Modernized toolchain: TypeScript 5.9.3 with `tsc-alias` instead of a patched compiler, ESLint 9 flat config, Prettier 3, Jest 29 / ts-jest, React 19 / `@types/react` 19 and `@emotion` 11.14 in root devDependencies (published packages keep `react`/`react-dom` peers at `>=18`), `@monaco-editor/react` 4.7.0, `graphql-language-service` ^6.0.1, and explicit `graphql` ^16.11.0. Removed dead dependencies and Yarn-only resolutions; aligned `graphql-editor`, `graphql-editor-worker`, `sandbox`, and root to 7.4.0 ([#907551ee]).
- Reworked `graphql-editor-worker` RPC to a single module-scope worker with a pending-resolver `Map` (no leaked listeners), made the ELK worker a singleton, fully typed `elk-api.ts`, and replaced linear lookups with `Map`s ([#ec5086f1]).
- Reduced canvas hot-path work: debounced ELK layout with input fingerprint caching, split selection state into its own container, memoized canvas `Node`/`Field`, capped undo history at 100, and faster DOM culling ([#c93c4f0a]).
- Replaced fake button elements with real `<button>`s across canvas chrome, context menus, docs panels and node editing UI ([#de723dcd]).
- Code-split the sandbox demo apps with `React.lazy`, configured webpack `splitChunks`/`runtimeChunk`/`contenthash` filenames, pinned the Monaco CDN to `monaco-editor@0.43.0`, and refreshed README/CONTRIBUTING ([#79231627]).
- Marked root `package.json` private and aligned the sandbox `graphql-editor` dependency to `^7.4.0` ([#46373bd2]).

### Fixed

- Resolved 104 `react-hooks/exhaustive-deps` findings and the underlying hook bugs: PanZoom wheel listener cleanup and stale closures, stale `theme.fontFamily` in Monaco settings, stale language service, stale error-decoration theme colors, inline `React.createRef()` calls, and in-place tree sorting; also fixed `GqlSchemaEditor` `forwardRef` arity ([#4a180dfc]).

## [7.3.1] - 2024-10-01

### Fixed

- Fixes on folder handling in the multi-file browser ([#cd11d37d]).

## [7.3.0] - 2024-09-05

### Added

- File browser functionality: drag-and-drop files, copy/paste/rename/delete/add/move files and folders, expandable directories, and keeping opened files when moving ([#3331c850] and preceding commits).

[7.5.0]: https://github.com/graphql-editor/graphql-editor/releases/tag/7.5.0
[7.4.0]: https://github.com/graphql-editor/graphql-editor/releases/tag/7.4.0
[7.3.1]: https://github.com/graphql-editor/graphql-editor/releases/tag/7.3.1
[7.3.0]: https://github.com/graphql-editor/graphql-editor/releases/tag/7.3.0
[#907551ee]: https://github.com/graphql-editor/graphql-editor/commit/907551ee
[#ec5086f1]: https://github.com/graphql-editor/graphql-editor/commit/ec5086f1
[#c93c4f0a]: https://github.com/graphql-editor/graphql-editor/commit/c93c4f0a
[#de723dcd]: https://github.com/graphql-editor/graphql-editor/commit/de723dcd
[#4a180dfc]: https://github.com/graphql-editor/graphql-editor/commit/4a180dfc
[#79231627]: https://github.com/graphql-editor/graphql-editor/commit/79231627
[#46373bd2]: https://github.com/graphql-editor/graphql-editor/commit/46373bd2
[#cd11d37d]: https://github.com/graphql-editor/graphql-editor/commit/cd11d37d
[#3331c850]: https://github.com/graphql-editor/graphql-editor/commit/3331c850
