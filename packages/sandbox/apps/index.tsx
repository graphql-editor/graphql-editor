import { lazy } from "react";

// Lazy app registry.
//
// Each demo app is a React.lazy() chunk so the giant SDL fixtures the apps
// import (schema/saleor.tsx ~18k lines, mmi, github, ...) end up in
// per-app async chunks instead of the main bundle.
//
// Keys, order and descriptions are preserved verbatim from the old eager
// registry (which was `export * from "./<file>"`), so the `?a=<Key>` deep
// links and the examples list behave exactly as before. Note the three keys
// that differ from their file name: CollabEffect (collabeffect.tsx),
// MergedLibraries (mergedLibraries.tsx), LiveSocketTest (livesocket.tsx).
export const apps = {
  error: lazy(() => import("./error").then((m) => ({ default: m.error }))),
  Pure: lazy(() => import("./Pure").then((m) => ({ default: m.Pure }))),
  withSchema: lazy(() => import("./withSchema").then((m) => ({ default: m.withSchema }))),
  github: lazy(() => import("./github").then((m) => ({ default: m.github }))),
  diff: lazy(() => import("./diff").then((m) => ({ default: m.diff }))),
  Gql: lazy(() => import("./Gql").then((m) => ({ default: m.Gql }))),
  GqlSaleor: lazy(() => import("./GqlSaleor").then((m) => ({ default: m.GqlSaleor }))),
  googlediff: lazy(() => import("./googlediff").then((m) => ({ default: m.googlediff }))),
  googleState: lazy(() => import("./googleState").then((m) => ({ default: m.googleState }))),
  libraries: lazy(() => import("./libraries").then((m) => ({ default: m.libraries }))),
  librariesEmptyCode: lazy(() => import("./librariesEmptyCode").then((m) => ({ default: m.librariesEmptyCode }))),
  Light: lazy(() => import("./Light").then((m) => ({ default: m.Light }))),
  readonly: lazy(() => import("./readonly").then((m) => ({ default: m.readonly }))),
  Saleor: lazy(() => import("./Saleor").then((m) => ({ default: m.Saleor }))),
  CollabEffect: lazy(() => import("./collabeffect").then((m) => ({ default: m.CollabEffect }))),
  embeddedEditor: lazy(() => import("./embeddedEditor").then((m) => ({ default: m.embeddedEditor }))),
  Vertical: lazy(() => import("./Vertical").then((m) => ({ default: m.Vertical }))),
  MergedLibraries: lazy(() => import("./mergedLibraries").then((m) => ({ default: m.MergedLibraries }))),
  VeryLongSchema: lazy(() => import("./VeryLongSchema").then((m) => ({ default: m.VeryLongSchema }))),
  LiveSocketTest: lazy(() => import("./livesocket").then((m) => ({ default: m.LiveSocketTest }))),
  exoticDirectives: lazy(() => import("./exoticDirectives").then((m) => ({ default: m.exoticDirectives }))),
  justcode: lazy(() => import("./justcode").then((m) => ({ default: m.justcode }))),
};

// Tile descriptions, copied verbatim from the `.description` assignments that
// used to hang off each exported app function (the old AppList read them
// eagerly off the namespace object; lazy components cannot expose them).
export const appDescriptions: Record<keyof typeof apps, string> = {
  error: "GraphQL schema that contains errors.",
  Pure: "Empty GraphQL Schema.",
  withSchema: "Part schema of a big delivery service Deliverer.",
  github: "Github GraphQL API v4 full schema.",
  diff: "User Auth GraphQL Schema with diffs",
  Gql: "GQL for part schema of a big delivery service Deliverer.",
  GqlSaleor: "GQL for schema of a big e-commerce service Saleor.",
  googlediff: "Google Directions GraphQL Schema.",
  googleState: "Google Directions GraphQL Schema. Contains diffs and router.",
  libraries: "Part of the schema of a company manager SaaS with diffs.",
  librariesEmptyCode: "Libraries but no code",
  Light: "Part schema of a big delivery service Deliverer in Light theme",
  readonly: "Part schema of a big delivery service Deliverer in readonly mode",
  Saleor: "GraphQL schema of a big e-commerce service Saleor.",
  CollabEffect:
    "Schema to test collaboration effect without running websocket when a person is changing graph not code",
  embeddedEditor: "Embedded Editor with Google Directions Graphql Schema.",
  Vertical: "Vertical GraphQL Schema.",
  MergedLibraries: "Merged libraries with nodes with same names",
  VeryLongSchema: "GraphQL schema of a very big service.",
  LiveSocketTest:
    "Schema to test live collaboration in code editor and graph using socket-live-test. Run npm run socket first to use it",
  exoticDirectives: "Editor should work and show warnings for exotic directives",
  justcode: "Google Directions GraphQL Schema, SDL Editor only",
};
