# Sandbox

Demo application for `graphql-editor` (private workspace, not published to npm). It hosts several example apps under `apps/` and loads them lazily via `React.lazy`, with schema fixtures imported per app.

## Local development

From the repository root:

```bash
npm ci
npm run run-all
```

`npm run run-all` builds all workspaces that have a build script and then starts the `graphql-editor-worker`, `graphql-editor` and `sandbox` watch servers concurrently. The sandbox dev server runs `npm run start -w sandbox` (`webpack serve --port 1568 --hot --open`) and opens `http://localhost:1568`.

To run only the sandbox dev server after the workspaces are built:

```bash
npm run start -w sandbox
```

## Production / CI build

```bash
npm run build-web
```

Runs `webpack build --config ./webpack.build.js --progress` and writes the production bundle to `packages/sandbox/out/`. The build code-splits vendor chunks (`react-vendor`, `monaco`, `editorLibs`, `vendor`), extracts a single runtime chunk, and uses `[contenthash:8]` filenames. The Monaco CDN is pinned to `monaco-editor@0.43.0` in `index.tsx`.

For a local dev-config server (using `webpack.config.ci.js`, still on port `1568`):

```bash
npm run start-ci
```

## Cloudflare Pages dev deploy

`.github/workflows/develop.yml` runs on every push to a branch other than `master` and deploys the sandbox build to Cloudflare Pages:

1. `npm ci` and `npm run build --ws --if-present`
2. `npm run build-web -w sandbox` (produces `./packages/sandbox/out`)
3. `npm i wrangler`
4. `npx wrangler pages project create graphql-editor-dev --production-branch develop` (idempotent, failures ignored)
5. `npx wrangler pages deploy ./packages/sandbox/out --branch ${GITHUB_REF##*/} --project-name graphql-editor-dev`

The deploy uses the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
