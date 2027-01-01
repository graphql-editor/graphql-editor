<p align="center">
  <img src="assets/logo.gif" alt="GraphQL Editor logo">
</p>
<h1 align="center">GraphQL Editor</h1>
<p align="center">Visual GraphQL Schema Designer &amp; IDE for React / TypeScript</p>
<h3 align="center">Graph sorcery, that makes reading GraphQL schemas easier!</h3>
<div align="center">

[![CI](https://github.com/graphql-editor/graphql-editor/actions/workflows/pr.yml/badge.svg)](https://github.com/graphql-editor/graphql-editor/actions/workflows/pr.yml)
[![License](https://img.shields.io/badge/license-MIT-blue.svg?style=for-the-badge&label=license)](https://github.com/graphql-editor/graphql-editor/blob/master/LICENSE.md)
[![stars](https://img.shields.io/github/stars/graphql-editor/graphql-editor?style=for-the-badge&label=stars)](https://github.com/graphql-editor/graphql-editor/stargazers)
[![npm](https://img.shields.io/npm/v/graphql-editor.svg?style=for-the-badge)](https://www.npmjs.com/package/graphql-editor)
[![npm downloads](https://img.shields.io/npm/dt/graphql-editor.svg?style=for-the-badge)](https://www.npmjs.com/package/graphql-editor)
[![Discord](https://img.shields.io/badge/discord-join%20chat-5865F2?logo=discord&style=for-the-badge)](https://discord.gg/wVcZdmd)

**[Website](https://graphqleditor.com)**&nbsp;&nbsp;|&nbsp;&nbsp;**[Documentation](https://graphqleditor.com/docs/)**&nbsp;&nbsp;|&nbsp;&nbsp;**[Changelog](CHANGELOG.md)**&nbsp;&nbsp;|&nbsp;&nbsp;**[Discord](https://discord.gg/wVcZdmd)**

<p align="center">
  <img src="assets/main.gif" alt="GraphQL Editor visual schema diagram and Monaco code IDE demo">
</p>
</div>

<br />

GraphQLEditor makes it easier to understand GraphQL schemas. Create a schema by using visual blocks system. GraphQL Editor will transform them into code.

With GraphQL Editor you can create visual diagrams without writing any code or present your schema in a nice way!

<h4>GraphQL Editor is Graph based system for reading and designing the GraphQL schema</h4>

> GraphQL Editor is a GraphQL visualizer and designer. It allows you to create and display GraphQL schemas as a visual graph.

<br />

## Table of contents

- [Why GraphQL Editor](#why-graphql-editor)
- [How It Works](#how-it-works)
- [🚀 Features](#-features)
- [Installation](#installation)
- [Worker setup](#worker-setup)
- [Monaco editor](#monaco-editor)
- [GraphQL SDL Editor](#graphql-sdl-editor)
  - [Usage](#usage)
  - [GraphQLEditor Component Props](#graphqleditor-component-props)
  - [ExternalEditorAPI ref API](#externaleditorapi-ref-api)
  - [GraphQLSdlCodeDisplay](#graphqlsdlcodedisplay)
- [Theming](#theming)
- [graphql-editor-worker API](#graphql-editor-worker-api)
- [GraphQL Gql Editor](#graphql-gql-editor)
  - [Usage](#usage-1)
  - [GraphQLGqlEditor Component Props](#graphqlgqleditor-component-props)
  - [GraphQL Embedded Readonly Editor](#graphql-embedded-readonly-editor)
- [Troubleshooting](#troubleshooting)
- [FAQ](#faq)
- [Support](#support)
- [About Us](#about-us)
- [Underlying Parsing Technology](#underlying-parsing-technology)
- [GraphQL Tutorials](#graphql-tutorials)
- [License](#license)

<br />

## Why GraphQL Editor

GraphQL Editor is a **visual GraphQL schema designer** and **React GraphQL editor** for designing, inspecting, and validating schemas in one place:

- **SDL diagram and GraphQL visualizer:** turn GraphQL SDL into an interactive node graph, or connect visual blocks to generate SDL code automatically.
- **Monaco IDE with GraphQL schema validation:** edit SDL and GraphQL queries side by side with syntax highlighting and Web Worker-powered validation via [`graphql-editor-worker`](#graphql-editor-worker-api).
- **Built for React / TypeScript:** embed the typed `<GraphQLEditor />` component in your app, with theming and synchronized selection between the graph and the code pane.
- **Compare and document schemas:** diff schemas at the AST level and generate Markdown documentation from GraphQL descriptions.

<br />

## How It Works

Create GraphQL nodes and connect them to generate a database schema. You can also use builtin text IDE with GraphQL syntax validation

<br />

## 🚀 Features

- Visual GraphQL Editing.
- GraphQL Monaco based IDE
- Selection observer. When node is clicked in visual Graph it automatically scrolls the code to the same node. When cursor is moved in code space, the corresponding node is selected in the visual graph.
- Automatically bound interfaces. When interface is implemented on type fields of the interface add to the type. If it is already implemented editing interface edits all implementing nodes
- Writing,generating and displaying GraphQL Documentation in markdown. Generating GraphQL docs out of GraphQL descriptions in markdown
- Comparing different versions of GraphQL schemas with special node-sort sorting nodes and its fields to show the real difference in GraphQL Schema on AST omitting line numbers

<br />

## Installation

```
npm i graphql-editor react react-dom monaco-editor @monaco-editor/react webpack
npm i -D css-loader file-loader worker-loader
```

**Peer dependencies** (from `packages/editor/package.json`):

| package              | range      |
| -------------------- | ---------- |
| react                | `>=18`     |
| react-dom            | `>=18`     |
| monaco-editor        | `>=0.27.0` |
| @monaco-editor/react | `>=4.2.2`  |
| webpack              | `>=5.53.0` |
| worker-loader        | `>=3.0.8`  |
| css-loader           | `>=6.2.0`  |
| file-loader          | `>=6.2.0`  |

`css-loader` and `file-loader` are declared as peer dependencies even though the editor's source has no CSS or asset imports — install them to satisfy peer resolution. `worker-loader` is also a declared peer, but it is only needed as a legacy fallback for toolchains that do not support webpack 5 native workers; see [Worker setup](#worker-setup). The `webpack` peer requires `>=5.53.0`, so webpack 4 is not a supported configuration.

**Node.js:** `>=20` (see `engines` in `package.json`). Development uses Node 22 (`.nvmrc`) and all GitHub Actions workflows use Node 22.

**React 19 / `ERESOLVE`:** The declared peer range is `react`/`react-dom` `>=18`, but three transitive UI packages — `react-laag@2.0.5`, `react-day-picker@8.10.1`, and `framer-motion@8.5.5` — still cap their React peer at `^18`. On React 19, npm's strict peer resolution fails with `ERESOLVE`; install with `--legacy-peer-deps` (or an equivalent override), matching the committed `.npmrc` in this repository (`legacy-peer-deps=true`).

<br />

## Worker setup

`graphql-editor` runs schema validation and graph layout in a Web Worker
(`graphql-editor-worker`). On **webpack 5** nothing extra is needed — the
library creates the worker with the native `new Worker(new URL(...))` API and
webpack bundles it automatically:

```js
new Worker(new URL("./validation.worker.js", import.meta.url))
```

If your webpack 5 toolchain opts into `worker-loader` (e.g. for `inline` /
`no-fallback` behavior), add a matching rule:

```js
// webpack.config.js
module.exports = {
  module: {
    rules: [
      {
        test: /validation\.worker\.(j|t)s$/,
        use: [{ loader: "worker-loader", options: { inline: "no-fallback" } }],
      },
    ],
  },
};
```

The worker entry is `packages/editor-worker/src/worker/validation.worker.ts`,
emitted as `validation.worker.js`.

<br />

## Monaco editor

The code editors are built on [Monaco](https://microsoft.github.io/monaco-editor/)
via `@monaco-editor/react`, which loads Monaco from the jsDelivr CDN at runtime
by default. Pin an explicit version so the demo stays reproducible and is
unaffected by CDN-side changes:

```tsx
import { loader } from "@monaco-editor/react";

loader.config({
  paths: {
    // Match the monaco-editor version you depend on.
    vs: "https://cdn.jsdelivr.net/npm/monaco-editor@0.43.0/min/vs",
  },
});
```

To self-host Monaco instead of the CDN, install `monaco-editor` and pass it to
the loader. Monaco's background language workers must then be registered through
`MonacoEnvironment.getWorkerUrl` (or `getWorker`) so they resolve from your
bundle — without it the editor renders but its workers fail to load:

```tsx
import * as monaco from "monaco-editor";
import { loader } from "@monaco-editor/react";

(self as Window & { MonacoEnvironment?: monaco.Environment }).MonacoEnvironment = {
  // Bundler-specific: return the URL of the bundled worker for each label.
  getWorkerUrl: (_workerId: string, label: string) => `/workers/${label}.worker.js`,
};

loader.config({ monaco });
```

<br />

## GraphQL SDL Editor

### Usage

```tsx
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GraphQLEditor, PassedSchema } from 'graphql-editor';

const schemas = {
  pizza: `
type Query{
	pizzas: [Pizza!]
}
`,
  pizzaLibrary: `
type Pizza{
  name:String;
}
`,
};

export const App = () => {
  const [mySchema, setMySchema] = useState<PassedSchema>({
    code: schemas.pizza,
    libraries: schemas.pizzaLibrary,
    source: 'outside',
  });
  return (
    <div
      style={{
        flex: 1,
        width: '100%',
        height: '100%',
        alignSelf: 'stretch',
        display: 'flex',
        position: 'relative',
      }}
    >
      <GraphQLEditor
        path="schema.graphql"
        setSchema={(props) => {
          setMySchema(props);
        }}
        schema={mySchema}
      />
    </div>
  );
};

const root = document.getElementById('root');
if (root) createRoot(root).render(<App />);
```

<br />

### GraphQLEditor Component Props

**GraphQLEditor**

| property                   | type                                                    | description                                                  | required | default   |
| -------------------------- | ------------------------------------------------------- | ------------------------------------------------------------ | -------- | --------- |
| schema                     | `PassedSchema`                                          | value of the schema                                          | true     |           |
| setSchema                  | `(props: PassedSchema, isInvalid?: boolean) => void`    | Function to be called when schema is set by the editor       | true     |           |
| path                       | `string`                                                | name of the schema file, used when exporting                 | true     |           |
| readonly                   | `boolean`                                               | lock editing                                                 | false    | false     |
| diffSchemas                | `[DiffSchema, DiffSchema]`                              | two schemas to compare in the diff pane                      | false    |           |
| theme                      | `EditorTheme`                                           | current theme                                                | false    | MainTheme + dark colors |
| onRouteChange              | `(r: EditorRoutes) => void`                             | called when the active pane or code panel changes internally | false    |           |
| onNodeSelect               | `(selectedNodeId?: string) => void`                     | called when the selected node changes within the editor (graph, code, docs, navigation); not called for `ref.selectNode` | false    |           |
| onTreeChange               | `(tree: ParserTree) => void`                            | Function that could be fired if tree changes                 | false    |           |
| onContentChange            | `(v: monaco.editor.IModelContentChangedEvent) => void`  | called on Monaco model content changes                       | false    |           |
| onEditorMount              | `(editor: monaco.editor.IStandaloneCodeEditor) => void` | called when the Monaco code editor mounts                    | false    |           |
| title                      | `React.ReactNode`                                       | title rendered above the relation graph                      | false    |           |
| fontFamily                 | `string`                                                | custom editor font family                                    | false    |           |
| fontFamilySans             | `string`                                                | custom sans-serif font family for the UI                     | false    |           |
| disableExport              | `boolean`                                               | hide the export schema menu button                           | false    |           |
| disableImport              | `boolean`                                               | hide the import schema menu button                           | false    |           |
| disableCodePaneContextMenu | `boolean`                                               | disable the Monaco editor context menu                       | false    |           |
| leafs                      | `LeafsProps`                                            | file tree handlers and state for multi-file schemas          | false    |           |

`LeafsProps` (`FTree` is the file tree entry type):

```ts
import type { FTree } from "graphql-editor/lib/editor/files/FileTree";

type LeafsProps = {
  schemas: FTree[];
  onClick: (t: FTree) => void;
  onCopy: (t: FTree) => void;
  onPaste: (t: FTree) => void;
  onRename: (oldTree: FTree, newTree: FTree) => void;
  onDelete: (t: FTree) => void;
  onAdd: (t: FTree) => void;
  onMove: (source: FTree, target: FTree) => void;
  current?: string;
  copiedFile: string;
  schemasLabel?: string;
};
```


<br />


**PassedSchema**

| property            | type                            | description                                       |
| ------------------- | ------------------------------- | ------------------------------------------------- |
| code                | `string`                        | value of the schema code                          |
| libraries           | `string`                        | value of the current libraries                    |
| source              | `"tree" \| "code" \| "outside"` | origin of the current schema code                 |
| passGraphValidation | `boolean`                       | flag emitted by the code pane with debounced code updates |

<br />

**DiffSchema**

| property | type     | description                        |
| -------- | -------- | ---------------------------------- |
| name     | `string` | label of the schema being compared |
| content  | `string` | GraphQL SDL content of that schema |

<br />

**EditorRoutes** (type passed to `onRouteChange` and exposed by `ExternalEditorAPI`)

```ts
type ActivePane = "diff" | "relation" | "docs";

type EditorRoutes = {
  pane?: ActivePane;
  code: "on" | "off";
  source?: "internal" | "initial";
  files?: "off";
  navigationCollapsed?: boolean;
};
```

<br />

**ActivePane**

`"diff" | "relation" | "docs"`

<br />

**ExternalEditorAPI** (available via `ref` on `GraphQLEditor`; see [ExternalEditorAPI ref API](#externaleditorapi-ref-api))

```ts
import type * as monaco from "monaco-editor";

interface ExternalEditorAPI {
  selectNode: (selectedNodeId?: string) => void;
  route: (r: EditorRoutes) => void;
  currentRoute: EditorRoutes;
  receive: (change: monaco.editor.IModelContentChangedEvent) => void;
}
```

<br />

### ExternalEditorAPI ref API

`GraphQLEditor` is created with `React.forwardRef<ExternalEditorAPI, EditorProps>`, so its `ref` prop exposes `ExternalEditorAPI` (also exported from `graphql-editor`). Use it to control graph selection, the active pane, and externally applied Monaco edits without driving the editor through props.

| member         | signature                                                     | behavior                                                                                                                                                    |
| -------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `selectNode`   | `(selectedNodeId?: string) => void`                           | Selects the node with the given id in the visual graph (no-op if already selected); omit the id to clear selection. Sets the selection `source` to `"routing"`, so `onNodeSelect` is not called. |
| `route`        | `(r: EditorRoutes) => void`                                   | Merges `r` into the current router state (switch `pane`, toggle `code`, `files`, or `navigationCollapsed`). The `EditorRoutes` type requires `code`.                   |
| `currentRoute` | `EditorRoutes`                                                | Snapshot of the current route (`pane`, `code`, `source`, `files`, `navigationCollapsed`).                                                                       |
| `receive`      | `(change: monaco.editor.IModelContentChangedEvent) => void`   | Applies `change.changes` to the code pane's Monaco model, for externally sourced edits.                                                                         |

```tsx
import { useRef } from "react";
import {
  GraphQLEditor,
  type ExternalEditorAPI,
  type PassedSchema,
} from "graphql-editor";

export const SchemaEditor = ({
  schema,
  nodeId,
}: {
  schema: PassedSchema;
  nodeId: string;
}) => {
  const api = useRef<ExternalEditorAPI>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => api.current?.route({ code: "on", pane: "relation" })}
      >
        Show relations
      </button>
      <button type="button" onClick={() => api.current?.selectNode(nodeId)}>
        Select node
      </button>
      <GraphQLEditor
        ref={api}
        path="schema.graphql"
        schema={schema}
        setSchema={() => {}}
      />
    </>
  );
};
```

<br />

### GraphQLSdlCodeDisplay

`GraphQLSdlCodeDisplay` is exported from `graphql-editor` and renders a full-screen, read-only SDL code pane (with theme providers and the error list, but no visual graph or menu). It forwards a ref typed as the internal `CodePaneApi`, which exposes `receive` (`(change: monaco.editor.IModelContentChangedEvent) => void`).

| property | type            | description                                                                                                                    | required | default     |
| -------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------- | ----------- |
| `schema` | `PassedSchema`  | schema code and libraries to display                                                                                           | true     |             |
| `path`   | `string`        | required by the prop type (`Pick<EditorProps, "path" \| "schema" \| "theme">`), but currently unused by the read-only display   | true     |             |
| `theme`  | `EditorTheme`   | custom theme; defaults to `MainTheme` merged with `themeColors("graphqleditor", "dark")`                                         | false    | dark default |

```tsx
import { GraphQLSdlCodeDisplay } from "graphql-editor";

export const SchemaViewer = () => (
  <div style={{ width: "100%", height: "400px" }}>
    <GraphQLSdlCodeDisplay
      path="schema.graphql"
      schema={{
        code: "type Query { hello: String }",
        libraries: "",
        source: "outside",
      }}
    />
  </div>
);
```

<br />

## Theming

All exported editors (`GraphQLEditor`, `EmbeddedGraphQLEditor`, `GraphQLGqlEditor`, `GraphQLSdlCodeDisplay`) accept an optional `theme?: EditorTheme`. `EditorTheme` is `ITheme & typeof MainTheme` (defined in `MainTheme.ts` and exported from `graphql-editor`): the `@aexol-studio/styling-system` `ITheme` palette combined with `MainTheme`'s `base`, `shadow`, `shadows`, `zIndex`, `space`, `fontSize`, `colors`, `fontFamily`, and `fontFamilySans`.

`@aexol-studio/styling-system` (which provides `themeColors`) is a direct dependency of `graphql-editor`, not a peer dependency. Consumers who import `themeColors` directly as shown below may need to install `@aexol-studio/styling-system` themselves if their package manager does not expose transitive dependencies.

When `theme` is omitted, the editors default to dark by composing `MainTheme` with `themeColors("graphqleditor", "dark")` from `@aexol-studio/styling-system`:

```ts
import { MainTheme } from "graphql-editor";
import { themeColors } from "@aexol-studio/styling-system";

const combinedTheme = {
  ...MainTheme,
  ...themeColors("graphqleditor", "dark"),
};
```

On `GraphQLEditor` only, the `fontFamily` and `fontFamilySans` props are shortcuts that override those two keys of the composed default theme; they have no effect when `theme` is passed. A custom `theme` replaces the composed default entirely, so spread `MainTheme` and `themeColors("graphqleditor", "dark")` to keep the required fields:

```tsx
import { GraphQLEditor, MainTheme, type EditorTheme } from "graphql-editor";
import { themeColors } from "@aexol-studio/styling-system";

const theme: EditorTheme = {
  ...MainTheme,
  ...themeColors("graphqleditor", "dark"),
  fontFamily: "'JetBrains Mono', monospace",
};

export const ThemedEditor = () => (
  <GraphQLEditor
    path="schema.graphql"
    schema={{ code: "type Query { hello: String }", source: "outside" }}
    setSchema={() => {}}
    theme={theme}
  />
);
```

Additional theming exports from `graphql-editor`:

- `MainTheme` — the base theme tokens object.
- `vars` — namespace export (`sizeSidebar = 400`, `transition = ".25s all ease-out"`, `menuWidth = 46`, `maxFieldsInRelationNode = 20`).
- `Colors` — palette object (`grey`, `main`, `green`, `yellow`, `red`, `orange`, `pink`, `blue`, `sky`), plus the `fade(color, alpha)` and `mix(c1, c2, weight = 50)` helpers.

<br />

## graphql-editor-worker API

`graphql-editor-worker` (a dependency of `graphql-editor`) runs schema validation, parsing, token lookup, and graph layout in a single module-scope Web Worker created with `new Worker(new URL("./validation.worker.js", import.meta.url))`. Requests carry a generated id and are matched to promises through a `Map` of pending resolvers; on a worker `error` event all pending requests reject with `[graphql-editor-worker] validation worker failed` (see [Troubleshooting](#troubleshooting)).

Exports from `graphql-editor-worker`:

**`GraphQLEditorWorker`** (static methods only):

| method               | signature                                                                                                                                                                                            | returns / behavior                                                          |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `validate`           | `(schema: string, libraries?: string)`                                                                                                                                                                | `Promise<EditorError[]>` — validates schema with optional libraries.        |
| `generateCode`       | `(tree: ParserTree)`                                                                                                                                                                                 | `Promise<string>` — renders SDL code from a `graphql-js-tree` parse tree.    |
| `generateTree`       | `({ schema, libraries?, cutSchemaDefinition? }: { schema: string; libraries?: string; cutSchemaDefinition?: boolean })`                                                                               | `Promise<ParserTree>` — parses SDL into a tree.                             |
| `simulateSort`       | `({ nodes, options }: { nodes: ParserField[]; options: { existingNumberNodes?: NumberNode[]; iterations?: number; ignoreAlphaCalculation?: boolean; alpha?: number; maxFields?: number; maxWidth?: number } })` | `Promise<{ nodes: NumberNode[]; x: number; y: number; width: number; height: number; connections: RelativeNumberConnection[] }>` — computes layout coordinates. |
| `getTokenAtPosition` | `(document: string, position: Pick<IPosition, "character" \| "line">)`                                                                                                                             | `Promise<ContextToken>` — parses the JSON token reply from the worker.      |

**Exported types:**

- `NumberNode` — `{ id, x, y, width, height, vx, vy, index, parserField }` (coordinates and simulation state for a graph field).
- `RelativeNumberConnection` — `{ source?: NumberNode; target?: NumberNode; connectionType?: string }`.

**EditorError deep import:** validation error types are exported from `graphql-editor-worker/lib/validation` (used by `graphql-editor`):

```ts
import { GraphQLEditorWorker } from "graphql-editor-worker";
import type { EditorError } from "graphql-editor-worker/lib/validation";

const errors: EditorError[] = await GraphQLEditorWorker.validate(
  "type Query { hello: String }"
);
```

`EditorError` is `GlobalGraphQLError | LocalGraphQLError`, where `GlobalGraphQLError` is `{ __typename: "global"; text: string }` and `LocalGraphQLError` is `{ __typename: "local"; error: GraphQLError }`. The same module also exports `catchSchemaErrors`.

<br />

## GraphQL Gql Editor

### Usage

```tsx
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GraphQLGqlEditor, PassedSchema } from 'graphql-editor';

const schema = `
type Query{
	pizzas: [Pizza!]
}
`;

const passedSchema: PassedSchema = {
  code: schema,
  source: 'outside',
};

export const App = () => {
  const [gql, setGql] = useState('');
  return (
    <div
      style={{
        flex: 1,
        width: '100%',
        height: '100%',
        alignSelf: 'stretch',
        display: 'flex',
        position: 'relative',
      }}
    >
      <GraphQLGqlEditor
        gql={gql}
        setGql={(gqlString) => setGql(gqlString)}
        schema={passedSchema}
      />
    </div>
  );
};

const root = document.getElementById('root');
if (root) createRoot(root).render(<App />);
```

<br />

### GraphQLGqlEditor Component Props

**GraphQLGqlEditor**

| property    | type                                                  | description                | required | default   |
| ----------- | ----------------------------------------------------- | -------------------------- | -------- | --------- |
| schema      | `PassedSchema`                                        | value of the schema        | true     |           |
| gql         | `string`                                              | value of the gql           | true     |           |
| placeholder | `string`                                              | placeholder - empty editor | false    | undefined |
| setGql      | `(gql: string) => void`                               | set value of the gql       | true     |           |
| readonly    | `boolean`                                             | lock editing               | false    | false     |
| theme       | `EditorTheme`                                         | current theme              | false    | MainTheme + dark colors |


<br />


### GraphQL Embedded Readonly Editor

If you only want to view the schema and embed it somewhere in your app you can use our embedded editor for that reason

```tsx
import React from 'react';
import { EmbeddedGraphQLEditor } from 'graphql-editor';

const googleDirectionsNew = `
type Query {
  directions(from: String!, to: String!): Route
}

type Route {
  distance: Float
  duration: Float
}
`;

export const embeddedEditor = () => {
  return (
    <div
      style={{
        flex: 1,
        width: '100%',
        height: '100%',
        alignSelf: 'stretch',
        display: 'flex',
        position: 'relative',
      }}
    >
      <EmbeddedGraphQLEditor
        schema={{
          code: googleDirectionsNew,
          libraries: '',
          source: 'outside',
        }}
      />
    </div>
  );
};
```

<br />

## Troubleshooting

**`[graphql-editor-worker] validation worker failed`**

The validation worker could not be loaded or crashed (its `error` event fires, and in-flight worker promises reject with `[graphql-editor-worker] validation worker failed`). On webpack 5 the worker is created with native `new Worker(new URL("./validation.worker.js", import.meta.url))` and needs no extra loader — see [Worker setup](#worker-setup). If your webpack 5 toolchain opts into `worker-loader`, add the `validation\.worker\.(j|t)s$` rule shown there (with `inline: "no-fallback"` when needed) and make sure the emitted `validation.worker.js` is available to the browser.

**Monaco editor or language workers fail to load**

If Monaco's CDN assets or background language workers fail, pin an explicit Monaco version or self-host Monaco with `MonacoEnvironment.getWorkerUrl` as described in [Monaco editor](#monaco-editor).

**`npm install` / `npm ci` fails with `ERESOLVE` on React 19**

Use `--legacy-peer-deps` (or the equivalent `.npmrc` setting) because some transitive UI packages still declare a React `^18` peer; see [Installation](#installation).

<br />

## FAQ

**Is GraphQL Editor a visual GraphQL schema designer or a code editor?**

Both. The graph canvas is a GraphQL visualizer for drawing and exploring an SDL diagram, while the built-in Monaco IDE lets you write SDL and GraphQL queries directly. Changes stay synchronized in both directions.

**Can I embed a React GraphQL editor in my application?**

Yes. Install `graphql-editor` and render `<GraphQLEditor />` (or `<EmbeddedGraphQLEditor />` for a read-only diagram). See [Installation](#installation) and [GraphQL SDL Editor](#graphql-sdl-editor).

**How does GraphQL schema validation work?**

Validation, SDL parsing, token lookup, and graph layout run off the main thread in a Web Worker provided by `graphql-editor-worker`; see [Worker setup](#worker-setup).

**Where can I try the live demo and documentation?**

Visit [graphqleditor.com](https://graphqleditor.com/), the [documentation](https://graphqleditor.com/docs/), or the [changelog](CHANGELOG.md) for release notes.

<br />

## Support

For support and help, join our [Discord Channel](https://discord.gg/wVcZdmd).

## About Us

We are developers and contributors to the GraphQL ecosystem with a lot of experience building open-source tools for visual schema design and developer workflows.

**Authors:**

- [Artur Czemiel](https://github.com/aexol)
- [GraphQL Editor](https://graphqleditor.com)
- [Aexol](https://aexol.com)

<br />

## Underlying Parsing Technology

GraphQL-Editor parsing is based on underlying [Zeus](https://github.com/graphql-editor/graphql-zeus) technology.

<br />

## GraphQL Tutorials

To learn more about how to use GraphQL, we recommend:

- [Interactive GraphQL Tutorial](https://graphqleditor.com/graphql/)
- [Open the free GraphQL Editor](https://graphqleditor.com/editor/)
- [GraphQL Blog](https://graphqleditor.com/blog/)

<br />

## License

GraphQL Editor is released under the [MIT License](LICENSE.md).
