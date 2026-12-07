# Design asset rules

Production UI is authored once in the real application and reviewed through `sceneProvider`. Independent TSX studies, architecture assets and synthetic acceptance inputs retain their own sources. Do not create new production TSX replicas or require business/TSX dual writes. See the [toolkit contract](design-toolkit.md) for capture and migration.

## Layers and placement

| Location | Owns |
| --- | --- |
| Application source/styles | Production UI, shared components, state, semantics and motion. |
| `adg.config.*` and development provider modules | Stable scene catalogue and real runtime scenario setup. |
| `scene.sources` | Exact project-relative implementation paths for scene selection. |
| Authoritative tokens, optionally `design/tokens.css` | Semantic color, type, spacing, shape and motion roles. |
| `design/studies/` | Independent exploratory alternatives awaiting selection. |
| Project-root `arch/` | Mermaid system/module diagrams and optional notes. |
| Fixtures/artwork | Deterministic content and local visual resources. |
| Explicit synthetic acceptance inputs | Constructed toolkit examples, never production UI baselines. |

Keep shared components in the application's established layer. Providers invoke that renderer rather than reconstructing markup. A scene-only project needs neither `design/` nor `implementation.json`.

During this compatibility window, old projects can keep components/modules/surfaces TSX, optional React kit setup, compare adapters and maps while migrating. These are old-project migration compatibility only; this repository uses one production scene track. This is not an announcement of a published breaking release.

### Chapters

Scene `layer` chooses the navigation category; `board` groups chapters inside it. Omitted layer defaults to Implementation. Titles, boards and categories can change without changing scene IDs or virtual paths. Chapter-comment moves require explicit `legacyChapters`; split chapters retain unresolved comments for remapping. Independent TSX can use `gallery.json` chapters with configured source paths. Legacy chapters stay within one layer, usually 3–12 sources. Chapter warnings describe authored libraries, not runtime scene coverage.

## Tokens

Name values by role (`--surface`, `--text-secondary`, `--radius-control`), not raw value. Production styles consume the authoritative source directly or through generated output. Avoid separately maintained token copies. This repository mirrors `design/tokens.css` into `public/tokens.css` at build.

For a Tokens board, define light values in `:root`, dark overrides in `:root[data-theme="dark"]`, required `--font-ui`, `--font-mono`, `--canvas`, `--text`, and one-line group comments. Theme variants are capture choices, not duplicate TSX frames.

Use tokens for interaction states too. Literal artwork exceptions identify exact file/selector/property and artwork reason; hover/focus/selection are not artwork. Keep capture fonts/images local and document resource dimensions/budgets. Consumer checks enforce runtime styles; static TSX checks cannot prove all runtime CSS. Agree on appearance changes before token normalization when the task does not authorize them.

## Ownership and imports

Runtime components/styles own production UI. `scene.sources: string[]` associates exact project-relative files with scenes for `--file` selection. It is neither a copied component tree nor inferred transitive dependency analysis. Index matches or misses cannot prove that other scenes may be skipped. Maintain entries when files move; use full scene coverage for final acceptance.

Catalogue imports must not start services or mutate state. Static sources own only their independent content; do not import synthetic fixtures as production components. Old layered TSX keeps downward import checks during migration: components compose components, modules compose components, surfaces compose feature entries/components. Fixtures/artwork support the static graph; custom `sources` and `check.importDirection` do not define application architecture.

## Implementation counterparts

`design/implementation.json` and `adg owner` are legacy migration compatibility. Preserve valid old selectors while needed; never introduce a new map for scene onboarding. No rule requires runtime UI edits to update TSX counterparts. See [implementation mappings](design-toolkit.md#implementation-mappings).

Before retiring Frames, enumerate exact source/frame identities and declare `sceneProvider.legacyFrames` aliases to real scenes. Do not infer by basename, frame order or appearance. Keep aliases while old URLs/comments need them. Use [comment migration](design-toolkit.md#comment-and-link-migration) before deleting mirrors.

## States, frame names and fidelity

Production states have stable scene IDs, actual runtime routes, deterministic data and repeatable actions. Cover defaults, meaningful variants and important empty/loading/error states. Declare phone scenarios when the actual form needs separate acceptance. Choose theme at capture time rather than duplicating a scenario only for color scheme.

Providers may seed development data but must render application code/semantics. Use explicit readiness, not delays hiding races. `headers`, browser `clock` and ordered `click`/`fill`/`press`/`hover`/`waitFor` actions establish real capture states, not UI replicas.

Independent TSX frames have source-scoped stable names, default before variants/states, realistic content and tight crops. Single-part names use state; multi-part names prefix part/state. Do not add Frames solely for theme or extra locales. Static markup cannot certify a production interaction.

## Status and lifecycle

- **Production:** real runtime states reachable through registered scenes. Failed captures remain incomplete evidence; do not substitute plausible TSX.
- **Study:** an independent proposal, separated from current UI and awaiting selection when introducing a new direction.
- **Synthetic:** a constructed input for toolkit acceptance, explicitly identified as such.
- **Legacy:** old-project TSX/compare/maps retained while migrating, not a second production track here.

Record approvals and exemplars with the task. Implement selected studies directly in runtime, update scenes and retire completed studies. Do not graduate studies into production TSX. Old `proposed`/lifecycle metadata remains meaningful for compatibility; it is not required on scenes and does not prove implementation status.

## Transition ownership and lifecycle

Production motion belongs to runtime handlers/styles and project tests. Exercise actual flows, including cancellation/reduced motion where relevant, and retain recordings when stills cannot prove behavior. Scene actions reach a capture state; they do not validate timing/continuity.

Existing `*.motion.json` sidecars and version-2 map bindings remain for legacy migration and synthetic acceptance. Keep their IDs/references consistent without requiring a parallel static graph for runtime changes. See [frame transitions](design-toolkit.md#frame-transitions).

## Crop and part frames

Independent/legacy inputs can retain `<Frame parent={{ source, frame, selector }}>` when extracting parts. The selector names one visible parent instance; metadata does not create an upward source import. Full both-theme `adg diff --base=<rev> --json` supplies existing-frame and parent/part evidence. Restricted/failed runs cannot certify a full structural extraction.

This classifier does not accept runtime scene changes. Use real captures/reviews and application tests for production refactors. Never create part Frames just to mirror production components.

## Studies

Use `design/direction.md` for audience/tasks, adjectives, concept, references/anti-references, signature moves and decisions. Capture real current scenes as baseline; keep third-party images outside Git and evidence in `runs/`.

Develop distinct alternatives under `design/studies/` with realistic tasks/content. Studies may vary hierarchy, composition, type and interaction model. Scoped literal paint, `<style>`, inline geometry and theme variables are allowed; scripts/events remain forbidden. Build, single-root, name and overflow checks still apply. See [direction exploration](design-toolkit.md#direction-exploration) and [study styling](design-toolkit.md#study-styling).

Default discovery adds studies when a direct TSX study exists; explicit `sources` must include studies intentionally. Render/review studies with explicit source operands so provider defaults cannot replace research selection. Retire completed studies or explicitly retain them as independent references, never production mirrors.

## Signature moments

Choose distinctive compositions that clarify primary tasks. Explore them in studies, preserve approved exemplars and implement them in runtime components/tokens. Old `expressive` markers remain for independent/legacy reviews without requiring matching production Frames/maps.

## Adopting an existing project

### 0. Start from an existing codebase without `design/`

Inspect runtime routes, component/style/token ownership, startup and fixture support. Pick one representative pilot and register a provider around the actual application. Do not redraw the app or use `adg init` just to obtain production TSX starters.

### 1. Inventory before editing

Inventory runtime states, target viewports, theme behavior and code paths. For an old library, also inventory Frames, compare/maps, URLs and comment anchors. Separate independent studies/arch/synthetic inputs from redundant production mirrors.

### 2. Run a read-only audit

```sh
adg scene list --json
adg scene check <pilot-id> --theme=both --json
adg check --read-only --json
adg comments migrate --json
```

Full `adg check` retains source checks and adds both-theme `data.sceneChecks` in provider projects. Explicit source selections preserve independent static checks. List findings as `File | Problem | Suggested fix`, including failed scene/stage and unverified behavior. Comment migration requires explicit aliases and defaults to read-only; it never infers missing mappings.

### 3. Govern in check-decided steps

1. Register stable runtime scene IDs, deterministic setup and accurate `scene.sources`.
2. Check/render pilots in both themes and phone forms; exercise real interactions.
3. Add exact `legacyFrames: [{ source, frame, scene }]` aliases for retired Frames. Inspect comment migration before `--apply`.
4. Verify old links/migrated frame anchors. Legacy element threads are preserved and skipped with `element-requires-remap` even with a frame alias; retain them for explicit remapping. Keep necessary aliases and skipped/unmapped discussions.
5. Retire redundant production TSX, compare adapters and maps only after replacement evidence and preserved discussions are verified. Retain independent assets and old-project compatibility as needed.

No mass TSX redraw or fresh map is a prerequisite. Name/service migration is separate from scene/comment migration.

### 4. Add implementation checks

Use repository checks for runtime tokens/styles, accessibility, state/data and interactions. Scene checks prove capturability, not all behavior or visual quality. Inspect PNGs/HTML and motion evidence where needed. Old-project compare may remain temporarily with its migration-only purpose explicit.

### 5. Document locally

Keep project agent instructions short: provider/config, runtime/token ownership, scene commands, theme/viewports and exact exceptions. Link public rules; identify independent/synthetic and remaining legacy scope. Remove guidance requiring TSX/map synchronization for every business UI edit.

## Adopting motion

Inventory runtime motion and token/pattern roles. Verify a real pilot flow and cancellation/reduced motion before broadening coverage. Keep behavior changes within authorization. `design/motion-patterns.json` may remain authoritative role inventory; static transition coverage is compatibility evidence, not a requirement for parallel production Frames.

## Architecture assets

Keep Mermaid `.mmd` diagrams under configured project-root `arch/`, with one `default` frame each. Same-basename `.md` notes hold explanation/owners/status. Validate owner paths and review freshness when code changes. Configured TSX architecture inputs also remain independent of production UI. See [architecture sources](design-toolkit.md#architecture-sources).
