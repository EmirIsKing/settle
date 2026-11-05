---
name: clean-clone-runner
description: Proves the project runs from a fresh clone with no hidden local state, and sets up one-command install and run. Use when setting up the repo, adding env vars or dependencies, before demos, and before submission. Trigger on "does it run from scratch", "setup script", ".env.example", "works on my machine", or "prepare for judging". Judges and automated screeners must be able to run the project without your machine's secrets or leftovers.
---

# Clean Clone Runner

## Goals
- A stranger (or an AI agent) can go from `git clone` to a working demo using only the README.
- No secret, key, or local file is required that is not documented.

## Procedure
1. Create `.env.example` listing every variable with a safe placeholder and a one-line comment. Default to testnet values. Never commit real keys; confirm `.env` is in `.gitignore`.
2. Add one setup entrypoint (e.g. `make setup` or `npm run setup`) and one run entrypoint (e.g. `make dev`). Pin dependency versions with a lockfile.
3. Provide seed or demo data so the app is not empty on first run.
4. Where a testnet account or funds are needed, add a script or documented step to create/fund them.
5. Verify in a clean directory:
   `git clone <repo> /tmp/verify && cd /tmp/verify` then follow only the README. Record each failure and fix it.
6. Add a smoke test command that exits non-zero if the core flow breaks.
7. Search git history and tracked files for leaked keys or seed phrases before the repo goes public. If any exist, rotate them.

## Rules
- Prefer fewer setup steps over clever ones.
- Fail with clear error messages when an env var is missing.
- Never assume the reviewer has your wallet, keys, or database.
