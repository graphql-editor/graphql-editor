## Summary

Describe what this pull request changes and why. Link the related issue if there is one (e.g. `Closes #123`).

## Type of change

- [ ] Bug fix
- [ ] New feature
- [ ] Documentation
- [ ] Refactor / tooling

## Verification

- [ ] `npm ci` (uses the committed `.npmrc` with `legacy-peer-deps=true`)
- [ ] `npm run build --ws --if-present`
- [ ] `npm test --ws --if-present`
- [ ] `npm run lint`
- [ ] Verified the change in the sandbox (`npm run run-all`, `http://localhost:1568`) when applicable

## Checklist

- [ ] Docs and READMEs are updated if behavior or APIs changed
- [ ] No secrets, tokens, or private schema data are included
