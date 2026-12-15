# 2eum projects: shared Git and deploy workflow

This repository is the shared source for the `ScentCuration` and `ChristmasFairy` sites. GitHub `origin/main` is the canonical copy. Every desktop or laptop clone is a separate local copy; saving a file on one computer does not update another computer.

## Before editing on any computer

Open this repository's root folder (`2eum`) and check that the working tree is clean:

```sh
git status --short --branch
```

If it shows local changes, inspect and preserve them before updating. Do not overwrite or discard them as part of a pull.

Then synchronize the clone with GitHub:

```sh
git switch main
git fetch origin
git pull --ff-only origin main
git log -1 --oneline --decorate
```

Start editing only after `main` matches `origin/main`. A request to “update” this project means fetching and fast-forwarding this clone from `origin/main` before editing. It does not mean rebuilding from old local files or pushing a stale clone over newer work.

## Build and deploy ScentCuration

The editable ScentCuration source is in `ScentCuration/src/`. The root workflow publishes the generated `ScentCuration/index.html`, its fragrance data, and product images.

Build the standalone page from the source before committing:

```sh
cd ScentCuration
npm ci
npm run build
cd ..
```

Review the change and confirm it is based on the current `main`:

```sh
git status --short --branch
git diff --check
git diff
git fetch origin
```

If `main` became behind `origin/main`, preserve the work, fast-forward, rebuild, and review the combined diff before committing. Do not force-push. Commit the intended project changes, then push:

```sh
git add ScentCuration
git commit -m "Describe the ScentCuration change"
git push origin main
```

A push to `main` starts `.github/workflows/pages.yml`, which assembles and deploys both sites. Wait for the GitHub Actions run to succeed, then check the live page:

- ScentCuration: <https://dpahdrk323.github.io/2eum/ScentCuration/>
- Project index: <https://dpahdrk323.github.io/2eum/>

`npm run build` updates the generated standalone `ScentCuration/index.html`; include it in the commit. Do not commit `node_modules/`, `dist/`, or `_site/`. Do not use another laptop's stale clone as the deployment source.

## Moving between computers

After pushing on one computer, the next computer must fetch and fast-forward before editing. Before pushing from either computer, fetch again and check that the local branch is not behind or diverged from `origin/main`. If it is, keep the local changes, integrate the remote commits, rebuild, and review before pushing. GitHub Actions deploys the commit that reaches `main`; the Pages URL is not updated by local saves alone.
