# Contributing

1. Fork and clone the repository.
2. Run `npm ci` and enable the pre-push hook once per clone: `git config core.hooksPath .githooks`.
3. Add a failing behavior test before changing production code.
4. Run `./scripts/check.sh` (`npm run check` calls it). It is the one local check and the pre-push hook runs it; it needs Node with npm and `jq`, and checks the working tree, so commit or stash first.
5. Prove runtime behavior in a disposable local test vault, never in a synced production vault.
6. Open a focused pull request with the behavior and verification evidence.

Keep the plugin narrow: extension-based link/embed decisions only, public APIs only, and no custom attachment storage.
