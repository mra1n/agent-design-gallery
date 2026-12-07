---
name: adg-design
description: Implement and review UI changes through real application scenes, iterate on scene comments, or explore independent TSX studies before runtime implementation. Use for ADG UI changes, scene review, proposals and approved-design implementation.
---

# ADG design and implementation workflow

Production UI lives in runtime components/styles; `sceneProvider` captures actual states. Do not create production TSX or require business/TSX/map dual writes. TSX remains for independent studies, architecture assets and synthetic acceptance inputs. Old compare/maps are migration compatibility. Old projects remain usable during this window; this repository uses one production track and this work is not an announcement of a published breaking release.

Read the [toolkit](https://github.com/whzxc/agent-design-gallery/blob/main/docs/design-toolkit.md), [asset rules](https://github.com/whzxc/agent-design-gallery/blob/main/docs/asset-rules.md) and [CLI contract](https://github.com/whzxc/agent-design-gallery/blob/main/docs/agent-interface.md) as needed. Use installed help for exact flags and report version gaps.

## Routine UI changes

1. Inspect real component/state/style owners and registered IDs with `adg scene list --json`. `adg scene list --file=<project-relative-code-path> --json` only filters the explicit `scene.sources` index; matches/misses do not prove transitive impact or justify skipping other scenes.
2. Implement authorized changes directly with shared runtime components and semantic tokens. Maintain affected scene data/actions/readiness and source paths. Do not edit static counterparts or create a new implementation map.
3. Iterate with `adg scene check <id...> --theme=system --json` and PNGs from `adg scene render <id...> --theme=system --json`. Inspect images and exercise actual interactions/accessibility. Use both themes for paint/tokens/theme-conditional changes/new directions, plus relevant phone forms.
4. At closeout, run repository checks and full `adg check --read-only --json`: it retains source checks and adds both-theme `data.sceneChecks`. Generate one review handoff; report failures and unverified scope. Capture success proves reachability, not complete correctness or visual quality.

## Defaults and handoff

Provider-project `adg render` without source operands captures all scenes. `adg review` without source/frame selection defaults to real scenes, with optional `--base`/`--head`. No base means the current screenshot set. Explicit independent source operands keep static rendering/review, for example `adg render studies/option-a.tsx --theme=both` and `adg review studies/option-a.tsx --json`.

```sh
adg review --json
adg review --scenes --json
adg review --scene=home.empty --scene=home.search --json
adg review --base=<task-start-rev> --json
adg review --scenes --base=<rev> --head=<rev> --json
```

`--scene` is repeatable; `--scenes` explicitly selects the catalogue. A base compares against the working tree, optional head compares two revisions and requires a base. Scene review uses HTML screenshots and defaults to both themes; `adg review --theme=both` also works without explicit `--scenes`. Independent static review keeps its own theme rules. Do not mix scene mode with TSX selectors, `--commit`, `--exact` or `--no-difference`, or promise screenshot element inspection/live TSX previews.

Check `ok`/completion before sharing `data.path`. Historical provider/capture failures are incomplete evidence. Keep screenshots/recordings in `runs/` or configured outputs; actual motion timing needs interaction/recording evidence beyond setup actions.

## Propose a new direction

Follow [direction exploration](https://github.com/whzxc/agent-design-gallery/blob/main/docs/design-toolkit.md#direction-exploration).

1. Record audience/tasks, concept, references/anti-references and signature moves in `design/direction.md`; capture real current scenes as baseline.
2. Explore independent `design/studies/` alternatives with realistic content and distinct composition. Scoped exploratory styling is allowed. Check static inputs, render with explicit `adg render studies/<name>.tsx --theme=both --json` and review via `adg review studies/<name>.tsx --json`.
3. Present evidence and obtain user selection before a new direction unless already authorized. Preserve approvals/exemplars.
4. Implement the choice directly in runtime code, update real scenes and verify against exemplars. Retire completed/rejected studies; never graduate them into production TSX/maps.

## Provider changes

Use the [provider contract](https://github.com/whzxc/agent-design-gallery/blob/main/docs/design-toolkit.md#implementation-scenes). Keep IDs stable, catalogue imports side-effect-free and startup development-only. `open(id, { signal, theme, viewport })` supports a real loopback URL, optional readiness, ordered `click`/`fill`/`press`/`hover`/`waitFor` actions, headers and browser clock. Isolate concurrent scenarios and honor cancellation/cleanup. Never reconstruct production UI in a fixture or replace a failed scene with a static approximation.

## Comments and migration

```sh
adg comments list --json
adg comments read <n> --json
```

Read the thread and stable scene target. Verify runtime edits before replying/resolving, within authorized scope. Use the required author/message flags only when those actions are authorized.

For an old project, declare exact `sceneProvider.legacyFrames: [{ source, frame, scene }]` before retiring Frames. Inspect `adg comments migrate --json`; use `--apply` for authorized migration. Preserve history/backups/aliases and skipped anchors. Legacy element anchors are always skipped with `element-requires-remap`, even with a frame alias; preserve them for explicit remapping rather than transferring coordinates or DOM identity to screenshots. Verify old frame links and migrated anchors in the real viewer.

## Guardrails

- Pass `--json` for programmatic reads; inspect `ok`, `error.code`, `error.next` and completion.
- Keep speculative redesign separate from ordinary fixes and preserve unrelated work.
- Legacy compare/owner/impact/maps concern old-project migration or explicit synthetic verification; their graph cannot prove production scene coverage.
- Report only commands/artifacts verified and remaining gaps. Do not claim release, installation or full acceptance without evidence.

Keep format, identity and navigation separate: optional `layer` controls categories; `board` controls chapters. Stable IDs keep virtual links. Component previews import production factories/styles. Select with `scene --layer` or explicit `review --scenes --layer`. Use `legacyChapters` for chapter migration; retain split discussions for remapping.
