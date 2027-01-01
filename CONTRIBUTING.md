# Contributing to GraphQL Editor

We welcome contributions to GraphQL Editor of any kind including documentation, themes,
organization, tutorials, blog posts, bug reports, issues, feature requests,
feature implementations, pull requests, answering questions on the forum,
helping to manage issues, etc.

_Changes to the codebase **and** related documentation, e.g. for a new feature, should still use a single pull request._

## Table of Contents

- [Contributing to GraphQL Editor](#contributing-to-graphql-editor)
  - [Table of Contents](#table-of-contents)
  - [Asking Support Questions](#asking-support-questions)
  - [Reporting Issues](#reporting-issues)
  - [Code Contribution](#code-contribution)
  - [Building the project](#building-the-project)
    - [Linting](#linting)
    - [Testing](#testing)
    - [Published packages](#published-packages)
  - [Releasing](#releasing)
  - [Submitting Patches](#submitting-patches)
    - [Code Contribution Guidelines](#code-contribution-guidelines)

## Asking Support Questions

We have an [Discord Channel](https://discord.gg/wVcZdmd) where users and developers can ask questions.
Please don't use the GitHub issue tracker to ask questions.

## Reporting Issues

If you believe you have found a defect in GraphQL Editor or its documentation, use
the GitHub [issue tracker](https://github.com/graphql-editor/graphql-editor/issues) to report
the problem to the maintainers. If you're not sure if it's a bug or not,
start by asking in our [Discord Channel](https://discord.gg/wVcZdmd).

## Code Contribution

GraphQL Editor is still looking for its direction so remember functionality has to:

- repair existing bugs
- introduce new feature requests

**Bug fixes are, of course, always welcome.**

## Building the project

Node.js `>=20` is required (`engines` in the root `package.json`); development
and CI use Node 22 (`.nvmrc` and `.github/workflows/*.yml`).

```bash
npm ci                            # install from the lockfile (uses the committed .npmrc)
npm run build --ws --if-present   # compile the workspaces that have a build script
npm run run-all                   # build, then run the worker + editor + sandbox dev servers
```

Run `npm ci` from the repo root so the committed `.npmrc` (`legacy-peer-deps=true`)
is picked up — it is required. A few transitive UI packages still cap their React
peer at `^18`, so without this flag `npm ci` fails with `ERESOLVE` (see the
comments in `.npmrc`).

`npm run run-all` builds all workspaces that have a build script and then runs
the `graphql-editor-worker`, `graphql-editor` and `sandbox` watch servers
concurrently. The sandbox dev server listens on port `1568`
(`http://localhost:1568`, from `webpack serve --port 1568 --hot --open` in
`packages/sandbox/package.json`).

### Linting

`npm run lint` at the root runs ESLint with `--fix` and Prettier over
`packages/*/src/**/*.{ts,tsx}`. Individual packages that define a `lint` script
(`graphql-editor`, `graphql-editor-worker`, `sandbox`) can also be linted on
their own, e.g. `npm run lint -w graphql-editor`.

### Testing

There is no root test script. Jest is configured in
`packages/editor/jest.config.js` and `npm run test -w graphql-editor` invokes it,
but there are currently **zero test files** matching `**/*.test.ts` or
`**/*.test.tsx` in the repository. The `bdd/` directory contains `.feature`
files, but no runner script is wired up to execute them.

### Published packages

`.github/workflows/release.yml` publishes only **`graphql-editor-worker`** and
**`graphql-editor`** to npm. The remaining workspaces (`sandbox`,
`socket-live-test`, `svg-ts-sync`) are not published by CI. `svg-ts-sync` has
`private: false` in `packages/svg-ts-sync/package.json`, so it is publishable
manually, but no workflow publishes it.

## Releasing

A release is cut manually:

1. Bump the version — e.g. `npm run patchVersion` (`npm version patch --ws --save`).
2. Tag the commit with a bare `X.Y.Z` version (e.g. `7.3.2`) and push the tag.

`.github/workflows/release.yml` fires on a bare `X.Y.Z` tag (its filter is
`[0-9]*.[0-9]*.[0-9]*`) and publishes `graphql-editor-worker` followed by
`graphql-editor` to npm.

## Submitting Patches

If you are interested in helping with the project, we will help you with your contribution. GraphQL Editor is a little bit complicated project touching many technologies feel free to ask us for help on [Discord Channel](https://discord.gg/wVcZdmd)

### Code Contribution Guidelines

Because we want to create the best possible product for our users and the best contribution experience for our developers, we have a set of guidelines which ensure that all contributions are acceptable. The guidelines are not intended as a filter or barrier to participation. If you are unfamiliar with the contribution process, our team will help you and teach you how to bring your contribution in accordance with the guidelines.
