# graphql-editor-worker

[![npm](https://img.shields.io/npm/v/graphql-editor-worker.svg)](https://www.npmjs.com/package/graphql-editor-worker)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE.md)

Companion Web Worker package for [`graphql-editor`](https://www.npmjs.com/package/graphql-editor). It performs GraphQL schema validation, SDL/tree parsing, syntax token lookup, and graph layout (ELK/d3) off the main thread. It is installed automatically as a dependency of `graphql-editor`, so you typically use it as a transitive dependency rather than installing it directly.

This Web Worker powers GraphQL schema validation and SDL diagram layout for the [visual GraphQL schema designer](https://graphqleditor.com/editor/); see the [GraphQL Editor documentation](https://graphqleditor.com/docs/) for the full React / TypeScript API.

## Contents

- [Installation](#installation)
- [Webpack 5 worker requirement](#webpack-5-worker-requirement)
- [Public API](#public-api)
  - [`GraphQLEditorWorker`](#graphqleditorworker)
  - [Exported types](#exported-types)
- [Documentation](#documentation)
- [License](#license)

## Installation

```sh
npm i graphql-editor-worker
```

Peer dependencies (ranges from `package.json`):

| package         | range      |
| --------------- | ---------- |
| `webpack`       | `>=5.53.0` |
| `worker-loader` | `>=3.0.8`  |

Requires **Node.js >=20**. `worker-loader` is an opt-in webpack 5 fallback (e.g. for `inline` / `no-fallback` behavior); webpack 4 is not supported (`webpack >=5.53.0` peer).

## Webpack 5 worker requirement

Importing this package constructs a Web Worker at module load using the webpack 5 native worker syntax:

```js
new Worker(new URL("./validation.worker.js", import.meta.url))
```

Your bundler must be **webpack 5 (>=5.53.0)** so `lib/worker/validation.worker.js` is discovered and bundled automatically. For `worker-loader`-based setups, add a rule for `validation\.worker\.(j|t)s$` with `inline: "no-fallback"` as described in the [repository README's Worker setup section](https://github.com/graphql-editor/graphql-editor#worker-setup).

## Public API

Exported from the package entry (`lib/index.js`):

### `GraphQLEditorWorker`

Class with static methods that send messages to the worker and return promises:

```ts
import { GraphQLEditorWorker } from "graphql-editor-worker";

// Validate schema SDL (and optional libraries); resolves with EditorError[].
GraphQLEditorWorker.validate(schema: string, libraries?: string): Promise<EditorError[]>;

// Compile a graphql-js-tree ParserTree back to SDL.
GraphQLEditorWorker.generateCode(tree: ParserTree): Promise<string>;

// Parse SDL into a graphql-js-tree ParserTree.
GraphQLEditorWorker.generateTree(args: {
  schema: string;
  libraries?: string;
  cutSchemaDefinition?: boolean;
}): Promise<ParserTree>;

// Run the d3/ELK layout simulation on graph nodes.
GraphQLEditorWorker.simulateSort(args: {
  nodes: ParserField[];
  options: {
    existingNumberNodes?: NumberNode[];
    iterations?: number;
    ignoreAlphaCalculation?: boolean;
    alpha?: number;
    maxFields?: number;
    maxWidth?: number;
  };
}): Promise<{
  nodes: NumberNode[];
  x: number;
  y: number;
  width: number;
  height: number;
  connections: RelativeNumberConnection[];
}>;

// Resolve the GraphQL language-service token at a document position.
GraphQLEditorWorker.getTokenAtPosition(
  document: string,
  position: Pick<IPosition, "character" | "line">
): Promise<ContextToken>;
```

`ParserTree` and `ParserField` come from `graphql-js-tree`; `ContextToken` and `IPosition` come from `graphql-language-service`; `EditorError` is defined in `lib/validation` as `GlobalGraphQLError | LocalGraphQLError`.

### Exported types

```ts
export interface NumberNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  index: number;
  parserField: ParserField;
}

export interface RelativeNumberConnection {
  source?: NumberNode;
  target?: NumberNode;
  connectionType?: string;
}
```

## Documentation

For full `graphql-editor` usage, component props, and worker configuration, see the [repository README](https://github.com/graphql-editor/graphql-editor#readme).

## License

MIT — Copyright (c) 2018 Artur Czemiel. See [LICENSE.md](LICENSE.md).
