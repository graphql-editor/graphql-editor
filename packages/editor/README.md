# graphql-editor

[![npm](https://img.shields.io/npm/v/graphql-editor.svg)](https://www.npmjs.com/package/graphql-editor)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE.md)

GraphQL Editor is a visual GraphQL schema designer and Monaco-based code editor for React. It renders schemas as an interactive node graph synchronized with SDL code, validates schemas in a Web Worker, compares schema versions, and generates documentation from GraphQL descriptions.

Use it as a React GraphQL editor to draw an SDL diagram, explore a GraphQL visualizer graph, edit SDL in a Monaco IDE with GraphQL schema validation, or embed a read-only schema viewer. Try the [live GraphQL Editor demo](https://graphqleditor.com/editor/) and read the [documentation](https://graphqleditor.com/docs/).

## Contents

- [Installation](#installation)
- [Usage](#usage)
- [Worker setup](#worker-setup)
- [Documentation](#documentation)
- [License](#license)

## Installation

```sh
npm i graphql-editor react react-dom monaco-editor @monaco-editor/react webpack
npm i -D css-loader file-loader worker-loader
```

Peer dependencies (ranges from `package.json`):

| package                | range      |
| ---------------------- | ---------- |
| `@monaco-editor/react` | `>=4.2.2`  |
| `css-loader`           | `>=6.2.0`  |
| `file-loader`          | `>=6.2.0`  |
| `monaco-editor`        | `>=0.27.0` |
| `react`                | `>=18`     |
| `react-dom`            | `>=18`     |
| `webpack`              | `>=5.53.0` |
| `worker-loader`        | `>=3.0.8`  |

Requires **Node.js >=20**. On **React 19**, npm strict peer resolution can fail with `ERESOLVE` due to transitive UI dependencies that still cap their React peer at `^18`; install with `--legacy-peer-deps` (or an equivalent override).

## Usage

```tsx
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { GraphQLEditor, PassedSchema } from "graphql-editor";

const App = () => {
  const [schema, setSchema] = useState<PassedSchema>({
    code: "type Query { pizzas: [Pizza!] }",
    libraries: "type Pizza { name: String }",
    source: "outside",
  });

  return (
    <div style={{ width: "100%", height: "100vh" }}>
      <GraphQLEditor
        path="schema.graphql"
        schema={schema}
        setSchema={setSchema}
      />
    </div>
  );
};

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
```

`path`, `schema`, and `setSchema` are required. `PassedSchema` requires `code` (`string`) and `source` (`"tree" | "code" | "outside"`); `libraries` and `passGraphValidation` are optional.

## Worker setup

Schema validation and graph layout run in a Web Worker provided by the companion `graphql-editor-worker` package (installed automatically as a dependency of `graphql-editor`). On **webpack 5** (`>=5.53.0`) no extra configuration is needed: `graphql-editor-worker` constructs its worker with the native webpack 5 syntax

```js
new Worker(new URL("./validation.worker.js", import.meta.url))
```

so webpack bundles `lib/worker/validation.worker.js` automatically. If your toolchain requires `worker-loader` (legacy fallback or `inline` / `no-fallback` behavior), see the [Worker setup section of the repository README](https://github.com/graphql-editor/graphql-editor#worker-setup).

## Documentation

For the full API, component props (`GraphQLEditor`, `GraphQLGqlEditor`, `EmbeddedGraphQLEditor`), Monaco configuration, and examples, see the [repository README](https://github.com/graphql-editor/graphql-editor#readme).

## License

MIT — Copyright (c) 2018 Artur Czemiel. See [LICENSE.md](LICENSE.md).
