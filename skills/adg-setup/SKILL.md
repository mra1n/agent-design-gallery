---
name: adg-setup
description: Install and onboard Agent Design Gallery using real application scene providers, migrate an existing TSX library and comments, or configure independent studies and architecture assets. Use for ADG setup, scene adoption and migration audits.
---

# ADG setup

Set up [ADG](https://github.com/whzxc/agent-design-gallery) around the real application. Runtime components/styles are production UI's source of truth; `sceneProvider` captures those states. Keep TSX for independent studies, architecture assets and synthetic acceptance inputs. Do not create production TSX mirrors or require business/TSX dual writes.

## Read the relevant contracts

- [Asset rules](https://github.com/whzxc/agent-design-gallery/blob/main/docs/asset-rules.md): ownership and migration.
- [Provider/toolkit](https://github.com/whzxc/agent-design-gallery/blob/main/docs/design-toolkit.md#implementation-scenes): provider protocol, capture and review.
- [Agent CLI](https://github.com/whzxc/agent-design-gallery/blob/main/docs/agent-interface.md): JSON, exits and recovery.

Use `adg <command> --help --json` for installed flags. Report installed-version gaps rather than inventing successful scene support.

## Install and inspect

1. Check `adg --version` and project `requires`. If needed, install globally with `npm install -g @whzxc/agent-design-gallery`; never add ADG as an app runtime dependency.
2. Install skills via `adg skill install --target=codex --json` (or the active supported target/custom `--dir`).
3. Inspect real routes/components/styles, authoritative tokens, startup, fixtures and desktop/phone forms. Preserve unrelated work and existing authorization.
4. Legacy `sdg.config.*` needs `adg migrate --json`, which does not create scenes or migrate comments. For Chromium failures use the exact recovery `argv` from `error.next`.

## Adopt real scenes

For an existing app, pick a cohesive pilot and capture its current appearance before editing. For greenfield work without runnable UI, explore independent `design/studies/`, obtain selection for a new direction, then build runtime UI and register scenes. Do not use `adg init` production TSX starters as the onboarding model.

Configure a development-only `sceneProvider` in `adg.config.*`:

For a project without design TSX, set project-level `sources: []`; this disables static TSX discovery while retaining real scenes and independent architecture discovery. Do not confuse it with each scene's implementation-path index.

- `version: 1`, unique stable IDs/titles, optional board/`WIDTHxHEIGHT` viewport and `sources: string[]` of exact project-relative implementation paths.
- Side-effect-free catalogue; `start({ signal })` returns a real-app session with idempotent `close()`.
- `open(id, { signal, theme, viewport })` returns a loopback URL and optional `ready.selector`, ordered `actions`, string `headers` and browser `clock`.
- Actions support `click`, `fill`, `press`, `hover` and `waitFor` using the public contract's exact shapes. Keep assets/APIs same-origin, scenarios isolated, fixtures deterministic and secrets out of config/logs. Honor concurrent opens/cancellation/cleanup.

```sh
adg scene list --json
adg scene check <pilot-id> --theme=both --json
adg scene render <pilot-id> --theme=both --out-dir=output/scenes --json
adg scene list --file=src/pages/home.tsx --json
adg check --read-only --json
adg render --json
adg review --json
```

`--file` only filters exact `scene.sources` entries; it is not a project directory argument, inferred impact graph or proof that other scenes can be skipped. Scene check/render default to both themes; list starts no preview. A full project `adg check` first completes source checks and attaches both-theme `data.sceneChecks`. Without source selection, provider-project `adg render` captures all scenes and `adg review` reviews current scene screenshots; optional `--base`/`--head` selects Git comparison. Explicit study/architecture source operands retain static rendering/review.

Inspect images and real interactions; capture success alone is not complete acceptance. Keep authoritative tokens in the existing source or a deliberate generated/shared source, without a parallel hand-maintained copy or new implementation map. Scene-only projects need no `design/`.

## Migrate an old library

Old TSX/compare/map projects remain usable during this compatibility window. They are migration compatibility, not the model for new production sources. This repository uses one production scene track; do not announce a published breaking release.

1. Inventory Frames, map/compare consumers, old links/comments and independent studies/arch/synthetic inputs. For an audit request, report `File | Problem | Suggested fix` before editing.
2. Register real pilot scenes and verify runtime evidence. Existing static source checks remain useful but do not replace scene capture.
3. Add exact `legacyFrames: [{ source, frame, scene }]` aliases with project-relative old source and registered scene ID. Avoid ambiguous mappings/basename inference.
4. Inspect `adg comments migrate --json`, then use `--apply` within authorized migration. Only mapped frame anchors migrate automatically; legacy element anchors always remain skipped as `element-requires-remap`, even with a frame alias. Preserve those threads for explicit remapping, along with backup/history, aliases and unmatched threads; verify old links and new anchors in the viewer.
5. Retire redundant production TSX/maps/compare after replacement captures and discussion migration are verified. Do not create a fresh map as an intermediate requirement.

## Project handoff

Link public docs from concise project agent instructions naming provider/config, runtime/token ownership, scene acceptance defaults, theme/viewports and independent/synthetic boundaries. Remove requirements to synchronize business UI into TSX or maps. Public docs/skills use English unless explicitly requested otherwise.

Report files, actual commands/artifacts and remaining gaps. Always inspect `ok`, `error.code`, `error.next` and completion; never substitute static evidence for failed runtime scenes.

Optional scene `layer` chooses Components/Modules/Surfaces or custom categories; omission retains Implementation. Keep stable IDs and paths across category moves. Component previews reuse runtime factories/styles. Select via `scene --layer` or `review --scenes --layer`; migrate chapter comments with explicit `legacyChapters`.
