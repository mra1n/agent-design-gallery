# Design toolkit

Consumer workflow contract for `@whzxc/agent-design-gallery` (`adg`). Use `adg <command> --help --json` for live flags and [agent-interface.md](agent-interface.md) for envelopes, exits and recovery actions.

Production UI is the real application, captured through project-owned `sceneProvider`. Runtime components/styles are its source of truth. Do not create production TSX replicas or require business UI and TSX dual writes. Independent studies, architecture assets and synthetic acceptance inputs retain their own authored sources.

## Compatibility window

Old projects can continue using TSX libraries, `compare`, implementation maps and existing checks while migrating. These are migration compatibility paths, not recommendations for new production sources. This repository uses one production scene track. This documentation does not announce a published breaking release.

## One-time name migration

```sh
adg migrate /path/to/project
adg service migrate
```

These rename legacy `sdg` config/imports and move legacy hub state/LaunchAgents. They are separate from scene/comment migration. Repeating project name migration is safe; conflicting config names are refused. See [README](../README.md#migrate-an-existing-installation).

## Project layout & tokens

- `adg.config.mjs` (or `.js`/`.ts`) owns `sceneProvider`, project metadata, outputs and optional independent source discovery.
- Production components, state and styles stay in application directories. Development-only scenario data/provider helpers exercise the real renderer.
- Optional `design/tokens.css` defines `:root` and `:root[data-theme="dark"]` with `--font-ui`, `--font-mono`, `--canvas` and `--text`. Keep one authoritative token definition and consume/generate runtime styles from it.
- `design/studies/`, `arch/`, artwork and synthetic fixtures are independent assets. A scene-only project needs no design directory or implementation map.

Set project-level `sources: []` when there are no design TSX sources. This is valid for a scene-only project and disables static TSX discovery without disabling `sceneProvider` or independent `arch` discovery. It is separate from each scene's optional `sources: string[]` implementation index.

### Implementation scenes

Register a development module as `sceneProvider` in project config. Scene format, stable identity and navigation category are independent. Optional `scene.layer` groups real scenes under Components, Modules or Surfaces; omission retains Implementation. The [repository provider](../fixtures/ui-scenes.mjs) illustrates real application capture.

```ts
type Action =
  | { click: string }
  | { fill: { selector: string; value: string } }
  | { press: { selector: string; key: string } }
  | { hover: string }
  | { waitFor: string };
type SceneTarget = {
  url: string;
  ready?: { selector: string };
  actions?: Action[];
  headers?: Record<string, string>;
  clock?: string;
};
type SceneProvider = {
  version: 1;
  scenes: readonly {
    id: string;
    title: string;
    board?: string;
    layer?: string;
    viewport?: string;
    sources?: string[];
  }[];
  legacyFrames?: { source: string; frame: string; scene: string }[];
  legacyChapters?: { layer: string; chapter: string; to: { layer: string; chapter: string } }[];
  start(options: { signal: AbortSignal }): Promise<{
    open(id: string, options: {
      signal: AbortSignal;
      theme: 'light' | 'dark';
      viewport: { width: number; height: number };
    }): Promise<SceneTarget>;
    close(): Promise<void>;
  }>;
};
```

- `layer` matches `[a-z][a-z0-9_-]{0,31}`; `tokens`, `all` and `arch` are reserved. Default: `implementation`. Navigation orders Components, Modules, Surfaces, Implementation, Studies, Arch, then custom categories. It does not change screenshot layout or stable `implementation/<id>.scene` identity. `board` groups chapters inside each category.
- IDs match `[a-z0-9][a-z0-9._-]{0,95}` and remain stable across title, board and code moves. Default board: Implementation. `viewport` is `WIDTHxHEIGHT`, defaults to `1440x900`, and permits 1–4096 pixels per side. Register separate phone scenarios where their forms need acceptance.
- `scene.sources` is a string array of exact project-relative implementation paths, not globs; omission normalizes to `[]`. `--file` only filters this explicit index. A match or absence is not dependency analysis, impact coverage or proof that other scenes can be skipped.
- Catalogue loading has no side effects. `start` starts a loopback preview and returns once ready. Captures may share a session and open concurrently: isolate scenario state, honor cancellation, clean up partial startup and make `close` idempotent. Restart the viewer after catalogue changes.
- `open` receives the resolved light/dark theme and pixel viewport. Return the real runtime route with deterministic data. The HTTP(S) URL must be loopback without URL credentials. Assets/APIs must share that origin: capture blocks cross-origin requests and WebSockets, including HMR.
- `headers` supplies string HTTP values to the fresh context. Keep secrets out of committed fixtures/logs. Host, Cookie, Connection, Content-Length and CR/LF values are rejected. `clock` fixes browser time from a parseable ISO date string; it does not freeze server time.
- Each action has one operation; up to 64 run in order after navigation. String operands are CSS selectors; `fill` supplies a value, `press` a Playwright key, `waitFor` waits for visibility. Use actual runtime interactions instead of synthetic final-state markup.
- Fresh contexts use the selected viewport/color scheme, `en-US`, `UTC`, reduced motion and blocked service workers. Capture waits for load, actions, optional `ready.selector` and fonts/resources within a 15-second job deadline. Failures identify scene and stage (`start`, `open`, `browser`, `navigate`, `actions`, `ready`, `capture`).
- The viewer captures visible scenes on demand; reload for fresh runtime edits. CLI render/review outputs persist explicitly. A screenshot is not a TSX DOM inspection surface.

```sh
adg scene list --json
adg scene list --file=public/app.js --json
adg scene check hub.empty hub.populated --theme=both --json
adg scene render hub.populated --theme=system --out-dir=output/scenes --json
adg open . --asset=implementation/hub.populated.scene
```

`scene list|check|render [id...]` selects all scenes without IDs. `--file=<project-path>` intersects selection with exact `scene.sources` membership. `list` starts no preview; `check` captures without PNG writes; `render` writes `<id>-<theme>.png` under `<output>/scenes` or `--out-dir`. Capture commands default to `both` and accept `both|light|dark|system`. Unknown IDs are errors; failed captures exit 2 with partial results when available. Resource-cleanup failures can abort before results are returned; absent data never implies success.

## Workflow

1. Identify runtime UI and scene IDs; record a Git base when before/after evidence is needed.
2. Implement routine changes in real components/styles. Maintain scenario data, actions, readiness and `scene.sources` as their inputs change. Never add a TSX mirror or new implementation map.
3. Iterate with targeted `adg scene check <id...> --theme=system --json` and PNGs from `adg scene render`. Use both themes for tokens, paint, theme-conditional or new-direction changes, and relevant phone forms.
4. At closeout, run repository checks and full `adg check --read-only --json`, exercise real interactions and generate one review handoff. A full project check first completes original source checks, then adds both-theme scene results in `data.sceneChecks`. Static findings and scene failures both matter; capture success alone proves neither semantic correctness nor visual equality.

### Provider-aware defaults

With a provider, `adg render` without source operands captures all scenes. `adg review` without source/frame selection defaults to real scenes, with optional `--base`/`--head`. Without a base it reviews the current screenshot set, not an implicit Git diff. Full `adg check` retains original source checks and attaches `data.sceneChecks` for both themes; it does not replace static checks with capture.

Run these commands from the current project root. Virtual `implementation/<id>.scene` assets identify its real production scenes; they are not authored TSX files or a viewer-only protocol. A completed source check with findings still runs scene checks and preserves the source failure alongside `data.sceneChecks`.

Explicit study/architecture/synthetic source selections preserve their static path, for example `adg render studies/option-a.tsx --theme=both` or `adg review studies/option-a.tsx --json`. Do not route independent research through production scenes or infer complete scene coverage from `--file`.

## Review handoff

```sh
adg review --json
adg review --theme=both --json
adg review --scenes --json
adg review --scene=hub.populated --scene=hub.search --json
adg review --base=<rev> --json
adg review --scenes --base=<rev> --head=<rev> --json
```

`--scenes` explicitly selects the catalogue; repeatable `--scene=<id>` selects named scenes. No base means current screenshots. `--base` compares a revision with the working tree; adding `--head` compares two revisions and requires a base. Keep scene mode separate from TSX source/frame selectors, `--commit`, `--exact` and `--no-difference`. Scene review is HTML screenshot evidence, defaults to both themes and accepts `both|system|light|dark`, including implicit `adg review --theme=both`. Static review theme rules remain separate.

Check `ok`/completion before sharing `data.path`. Historical provider startup/captures must succeed at both endpoints; missing/failed evidence is incomplete, not approval. Do not promise live TSX previews or element inspection for screenshot reviews. Keep raw evidence in `runs/` or configured output, outside committed sources.

### Comment and link migration

Declare exact retired-frame aliases, with project-relative source paths and registered stable scene IDs:

```js
legacyFrames: [
  { source: 'design/surfaces/home.tsx', frame: 'empty', scene: 'home.empty' },
]
```

Do not infer by basename, declaration order or appearance, or map one old source/frame pair ambiguously.

```sh
adg comments migrate --json
adg comments migrate --apply --json
```

Inspect the dry-run plan first. Apply converts only uniquely mapped frame anchors to scene anchors, retaining `legacyAnchor`, thread identity/history and a backup before atomic replacement. Legacy element anchors are always skipped with `element-requires-remap`, even when their source/frame has an alias; their coordinates and DOM identity are not transferred to screenshots. Preserve those threads for explicit remapping. Unmapped/ambiguous/unsupported anchors are also reported and preserved; reruns skip migrated threads. Verify old frame links and migrated comment links through the real viewer before retiring mirrors. This is separate from `adg migrate`.

## Sources

Independent TSX studies and synthetic inputs use the static JSX builder: import `Frame`/`Icon` from `adg`, export reusable functions and default-export frame declarations. Default string JSX has no React hooks, browser scripts, event handlers or npm imports; use `class`, not `className`. Fixtures/artwork support independent inputs. Old components/modules/surfaces remain loadable during migration; do not add new production TSX.

### Component-library kits

Existing `kit` projects may retain `engine: 'react'`, shared stateless primitives/views, token mappings and checks during migration. Do not introduce kit-backed production TSX as a prerequisite for scenes; providers render existing app components directly.

### Capture exemptions

Legacy TSX `Frame` capture metadata/exemptions concern old compare pipelines only. A failing production scene requires a fix or an explicit unverified-scope report, not a TSX fallback.

## Styling

Use application semantic tokens and exact artwork exceptions. Embed capture fonts/images locally. Static studies allow [scoped exploratory styling](#study-styling); production runtime styles still follow project checks.

## Direction exploration

1. Write `design/direction.md` with audience/tasks, adjectives, concept, references/anti-references, signature moves and decisions. Keep third-party images outside Git and evidence in `runs/`.
2. Capture current real scenes as baseline. Develop independent alternatives under `design/studies/` with realistic tasks/content and meaningful hierarchy/composition differences.
3. Run static `adg check --read-only --json`, render studies via explicit `adg render studies/<name>.tsx --theme=both --json` and review via `adg review studies/<name>.tsx --json`. Compare clarity, hierarchy, spacing and primary tasks against the real baseline.
4. Present reviewable evidence and obtain the user's selection before a new direction unless already authorized. Record the choice and approved exemplar images.
5. Implement the choice directly in runtime code and update real scenes. Verify against approved intent, then retire completed/rejected studies. Never graduate studies into production components/modules/surfaces TSX or counterpart maps.

### Study styling

Scope `<style>` below a single study root, including light/dark selectors. Studies allow literal paint and exploratory geometry; scripts/events remain forbidden and build/bounds checks apply. Embedded WOFF2 fonts stay `<= 100 KiB` before base64.

## Frame transitions

Existing `*.motion.json`, `adg check --transitions`, `adg motion --coverage` and `adg inspect --transition=<id>` remain for legacy migration and synthetic acceptance. Runtime motion belongs to application code and actual interactions/recordings. Scene setup actions establish state, not timing/continuity acceptance.

## Check

`adg check --read-only --json` retains source/config/token/layer/lifecycle/motion/map/hygiene checks, then includes both-theme `data.sceneChecks` on full provider-project checks. Explicit source checks preserve independent-source selection. `adg scene check` directly exercises selected scenes. Static success alone does not accept production UI.

### Compare fixture coverage

`check.compareFixtures` controls legacy compare missing-fixture severity only. Do not add mirror Frames or exemptions for production scene acceptance.

## Implementation mappings

`design/implementation.json` versions 1/2 and `adg owner` remain old-project migration compatibility. Existing bindings identify retired TSX counterparts; version 2 can bind transitions. They are not scene ownership records. New scene projects use `scene.sources` for exact selection and ordinary code navigation for ownership.

### Migrate a mapping table

Repair old maps only when a legacy project needs them during migration. For scene adoption, inventory old source/frame identities, register real scenes/`legacyFrames`, migrate comments, verify links/captures, then retire redundant mirrors/maps. Never create a new map to onboard scenes.

## Layout review

Check focal point, hierarchy, spacing, long text/list scale, clipping/overlap, empty/loading/error states, keyboard focus and relevant phone layouts in the real app.

## Impact and selective commands

`adg impact` and `--impacted` frame commands use static TSX provenance/legacy maps. They do not prove runtime scene coverage. `scene --file` is an exact source-index filter, not impact analysis or evidence permitting skipped scenes. Use IDs for targeted iteration and full scene coverage for closeout.

## Git frame diff

`adg diff --base=<rev> --json` remains for independent static assets and legacy migration, including [crop/part evidence](asset-rules.md#crop-and-part-frames). Use scene review for production UI.

## Compare

Legacy `adg compare <source> --frame=<name>... --json` (or `adg compare --all` / `adg compare --impacted --base=<rev>`) compares TSX with live app fixtures. Retain only for old-project migration or explicit synthetic verification. This repository's production path has no dual-render baseline.

## Architecture sources

Project-root `arch/` discovers Mermaid `.mmd` recursively, one `default` frame each. Set `arch: 'architecture'` or `arch: false` to change discovery. Tokens paint both themes; same-basename `.md` notes can record owners/status. Architecture and configured TSX architecture inputs stay independent of production UI. See [architecture assets](asset-rules.md#architecture-assets).

### Scene classification and chapter migration

`scene list|check|render --layer=<category>` intersects IDs and the exact source index. Explicit `review --scenes --layer=<category>` (repeatable layer) filters the union of both Git endpoints, so moving a scene between categories does not lose its comparison. Reports retain before/after category and chapter metadata; visual status still comes from captures.

Component previews import the real application factory and styles, then supply development inputs. This repository uses `fixtures/component-scenes.mjs` with the navigation row and comment editor factories used by production. Category does not set `asset.component`, which controls static layout/cropping.

Scene links keep `implementation/<id>.scene`; generated path links use `/view/all/asset/...`, independent of category. Existing Implementation bookmarks still select real scenes without adding a compatibility tab. Scene comments follow their IDs across category moves. `comments migrate` persists updated category/chapter metadata while preserving viewport, coordinates and history.

Chapter comments need explicit `legacyChapters` mappings. Each old layer/chapter maps to exactly one existing destination and must no longer be live. Apply backs up original bytes and preserves `legacyAnchor`; repeated apply is idempotent. A split without an explicit destination is retained as `chapter-requires-remap`. Context reports a mapped pending chapter as changed, or an unmapped missing chapter as gone.
