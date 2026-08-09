# @refparo/tooling

This repo contains shared frontend tooling and configuration for my personal projects, and a CLI that installs them into a new project.

## Install

Run the installer in the project you want to set up:

```sh
npx @refparo/tooling@latest
```

To install into a different directory, pass it as an argument:

```sh
npx @refparo/tooling@latest path/to/project
```

Running the installer in an already set-up project will update the installed dependencies to the latest version.

## Included Tools

- knip — finds and removes unused dependencies, exports, and files.
- oxfmt — a fast code formatter.
- oxlint — a fast JavaScript and TypeScript linter, with type-aware rules via oxlint-tsgolint.
- npm-run-all2 — a bare-bones task runner that runs npm scripts in sequence or in parallel.
- typescript — the compiler for the typed superset of JavaScript.

## Included Configs

- `@refparo/tooling/oxfmt.config.js` — shared oxfmt options.
- `@refparo/tooling/oxlint.config.js` — shared oxlint rules.
- `@refparo/tooling/tsconfig.base.json` — shared TypeScript config.
