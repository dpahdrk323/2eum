# Shared clone and deployment rules

- Read `README.md` before editing this repository.
- `origin/main` is the shared source of truth. Each computer has an independent clone.
- Before editing, inspect `git status --short --branch`. Preserve any local changes; never reset, overwrite, or discard them to synchronize.
- With a clean clone, run `git switch main`, `git fetch origin`, and `git pull --ff-only origin main`. Confirm `main` matches `origin/main` before editing.
- Before committing, review the full diff. Build ScentCuration with `npm ci` and `npm run build` from `ScentCuration/`, then include the generated `ScentCuration/index.html`.
- Fetch `origin` again before pushing. Integrate newer commits and rebuild if `main` is behind. Never force-push.
- A push to `main` automatically deploys both projects through `.github/workflows/pages.yml`. Verify the Actions run and live URL after publishing.
