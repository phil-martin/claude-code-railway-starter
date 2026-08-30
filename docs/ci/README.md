# Continuous integration

`verify.yml` runs typecheck, lint, unit tests and the browser tests on every
push and pull request.

It is not installed by default, because adding it requires a GitHub token with
`workflow` permission. To turn it on:

```bash
mkdir -p .github/workflows
cp docs/ci/verify.yml .github/workflows/verify.yml
git add .github/workflows/verify.yml && git commit -m "Add CI" && git push
```

Nothing else is needed — it uses only the checkout and setup-node actions.
