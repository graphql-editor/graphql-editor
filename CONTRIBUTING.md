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

```bash
npm ci                            # install from the lockfile (uses the committed .npmrc)
npm run build --ws --if-present   # compile the workspaces that have a build script
npm run run-all                   # build, then run the worker + editor + sandbox dev servers
```

Run `npm ci` from the repo root so the committed `.npmrc` (`legacy-peer-deps=true`)
is picked up — it is required. A few transitive UI packages still cap their React
peer at `^18`, so without this flag `npm ci` fails with `ERESOLVE` (see the
comments in `.npmrc`).

The packages published to npm are **`graphql-editor`** and
**`graphql-editor-worker`** (see `.github/workflows/release.yml`). The remaining
workspaces (`sandbox`, `socket-live-test`, `svg-ts-sync`) are not published.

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
