# Contributing to MacBridge MCP

I welcome small, reproducible fixes, setup improvements and examples built with synthetic data.

1. Open an issue describing the behavior and affected macOS/Node/client versions. Report security issues privately.
2. Fork the repository and use a focused branch.
3. Install the search dependency with `brew install ripgrep`. Install Node dependencies with `npm ci --ignore-scripts`, run `npm run prepare:dependencies`, then `npm run build:studio`.
4. Run `npm test` and `npm run test:direct`. For browser/UI changes, run the relevant optional acceptance test and describe its prerequisites.
5. Submit a pull request describing the user-visible change and the checks actually completed.

Use an isolated workspace for tests. Never commit actual device routes, screenshots of personal work, credentials, signing material, logs or conversation exports. Keep native identity changes separate from routine fixes so macOS permissions remain stable.

By contributing, you agree that your contribution is licensed under the repository's ISC license.
