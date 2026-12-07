# Design toolkit

Consumer authoring and workflow contract for `@whzxc/agent-design-gallery` (`adg`). Run `adg <command> --help --json` for live CLI flags and [agent-interface.md](agent-interface.md) for JSON envelopes and error codes.

## One-time name migration

```sh
adg migrate /path/to/project
adg service migrate
```

`adg migrate [project]` renames legacy `sdg.config.*`, rewrites `sdg*` imports, updates `.gitignore` from `.sdg/` to `.adg/`, and regenerates `.adg/`. Repeating is safe; mixed old/new config names are refused before editing. `adg service migrate` moves the legacy hub state directory and LaunchAgent without printing keys and lists other LaunchAgents referencing the old path. See [README](../README.md#migrate-an-existing-installation).

## Project layout & tokens

- `adg.config.mjs` (or `.js`/`.ts`) configures `requires`, `design`, `output`, `sources`, `check`, optional `kit`, and optional `compare`.
- `design/tokens.css` defines `:root` and `:root[data-theme="dark"]` blocks with required `--font-ui`, `--font-mono`, `--canvas`, and `--text` tokens and single-line `/* Group */` comments for the Tokens board.

### Component-library kits

Set `kit` in `adg.config.mjs` (`engine: 'react'`, `roots`, `ui`, `packages`, `css`, `tokens: 'tailwind-kit'`) so design TSX imports real shared primitives and stateless Level 2 views directly while `adg check` enforces token parity and import boundaries.

### Implementation scenes

Declare a development module and register it as `sceneProvider` in `adg.config.mjs`. ADG adds an **Implementation** layer without requiring a design directory. The [Hub provider](../fixtures/hub-scenes.mjs) captures real application states.

```ts
type SceneProvider = {
  version: 1;
  scenes: readonly { id: string; title: string; board?: string; viewport?: string }[];
  start(options: { signal: AbortSignal }): Promise<{
    open(id: string, options: { signal: AbortSignal }): Promise<{
      url: string;
      ready?: { selector: string };
    }>;
    close(): Promise<void>;
  }>;
};
```

- Use stable lowercase IDs with letters, digits, dots, underscores or hyphens, starting with a letter or digit. The default board is Implementation and the viewport is 1440×900. Select a scene with `adg open . --asset=implementation/hub.empty.scene` or use the Implementation tab.
- Catalogue loading must have no side effects. Start a loopback preview and return once it can serve requests. Concurrent captures can share one session: isolate state across open calls, honor cancellation, clean up partial startup, and make close idempotent. Restart the viewer after editing the provider catalogue.
- Return a loopback HTTP(S) URL and optionally a CSS selector that becomes visible when the scenario is ready. Serve assets and APIs on the preview origin; capture blocks cross-origin requests and WebSockets. Browser contexts are fresh and use the selected color scheme and reduced motion. ADG waits for page load, the optional selector, and fonts, with a 15-second job deadline.
- The viewer captures visible frames on demand. Reload the browser to capture again after an implementation edit. ADG does not persist scene PNGs. Git review, render, comment anchors and element inspection still apply to authored design sources.

### Capture exemptions

Mark frames that intentionally opt out of static pixel-capture assertions (for example native desktop-only frames or dynamic host shells) with explicit capture-exemption metadata on `<Frame>` so `adg check` and `adg compare` record the exemption explicitly rather than failing or silently skipping.

## Styling

- Use semantic tokens from `design/tokens.css` (Tailwind v4 `@theme inline` `--color-*` mappings in kit mode); avoid literal paint colors or shadows outside approved artwork.
- Use `style` only for computed geometry. [Signature moments](asset-rules.md#signature-moments) may use a scoped `<style>` and free-form geometry within their frame.
- Embed local fonts/images offline via `?url` or `design/art/` stylesheets; never depend on external font CDNs during capture.
- Each frame draws one declared form and appearance; see [frame admission](asset-rules.md#states-frame-names-and-fidelity).

## Direction exploration

1. Write project-owned `design/direction.md` before drawing: audience/context, three adjectives, one visual concept/metaphor, 3–5 linked references with takeaways, anti-references, 2–3 signature moves, and a short Decisions log (keep third-party images out of Git and local screenshots in `runs/`).
2. Present 4–6 options, including study 0 (the current design rendered unchanged). Build the others under `design/studies/` around the same 2–3 key user tasks and real fixture content. Studies may vary information architecture, composition, frame count, frame sizes, and interaction model. Include at least one near (same structure, refined), one mid (same tasks, new composition), and one far (new information architecture or interaction model). Run `adg check --read-only --json` and capture both themes with `adg render --theme=both`. For studies whose value depends on motion or interaction, attach a disposable clickable prototype in the task's runs directory, outside the design sources. Use it only as selection evidence.
3. Have a fresh-context reviewer score each study against study 0 on a `0–2` scale per criterion: focal point, hierarchy, spacing rhythm, signature element, adjective fidelity, anti-reference avoidance, primary-task clarity (state and next action readable at a glance), and improvement over study 0. Penalize ornament that conveys no information. Offer a study as a winner only if it beats study 0 on clarity. Have the reviewer list the top three changes per study, each tied to a frame and criterion. Use that list to drive up to two revision rounds by default, with a third if the decision needs more evidence.
4. Generate `adg review --base=<rev> --max-frames=0 --json` and let the user choose the distance and the look. If renders are insufficient, improve the evidence with actual-size views, both themes, or a clickable prototype. Wait for the user's choice before translation.
5. Record the decision and keep approved exemplar renders with the task's local screenshots in `runs/`. Translate the selected study into expressive tokens and 2–3 [signature moments](asset-rules.md#signature-moments). Keep selection prototypes disposable and use the kit for routine screens. Mark new or changed production frames `proposed`, delete studies in the same change, and seek production frame approval before implementation.

   Repeat the design and review loop for each additional surface. The design owner's short note names the focal point and applicable signature move and links the approved exemplar renders in `runs/`. The implementer builds against those exemplars, and the design owner reviews the result against the exemplars and the brief before approval.

### Study styling

Scope study CSS inside `<style>` under the frame's single root (`[data-theme="light"] [data-study="..."]` / `[data-theme="dark"] ...`) without polluting `design/tokens.css`. Embedded study WOFF2 fonts via `?url` must stay `<= 100 KiB` pre-base64.

## Frame transitions

Author frame-to-frame transitions declaratively in design sources alongside `design/motion-patterns.json` (`adg check --transitions`, `adg motion --coverage`, `adg inspect --transition=<id>`). CSS motion in existing frames warns by default; `check.strictMotion: true` enforces motion coverage and pattern registration. See `src/toolkit/motion.mjs` and `adg motion --help` for schema details.

## Check

`adg check --read-only --json` validates config, tokens, TSX builds, layer boundaries (`strictLayers`), lifecycle (`lifecycle`), motion (`strictMotion`), implementation mappings, and source hygiene (`sourceHygiene`).

### Compare fixture coverage

Configure `check.compareFixtures` to control missing-fixture diagnostics (`warn` or `error`) across frames declared for compare verification.

## Implementation mappings

`design/implementation.json` (version 1) maps design sources/frames to real implementation counterparts (`file`, optional `symbol` or unique `anchor`, optional `fixture`). `adg check --read-only` validates every binding against disk; `adg owner <file>` ranks owning design sources from mappings and imports.

### Migrate a mapping table

Convert legacy or manual mapping tables into `design/implementation.json` version 1 entries without redundant anchors, using explicit unique anchors only for non-exported or non-JS/TS symbols, and verify with `adg check --read-only --json`.

## Workflow

1. Record the task's starting commit (`base=$(git rev-parse HEAD)`).
2. Implement everyday layout and behavior changes with shared components and runtime tokens, then sync the owning design source and its binding in the same task. Keep shared `kit` view modules split by section (`< ~300` lines per file).
3. Use a two-tier verification loop:
   - **Fast iteration tier**: run targeted checks and captures (`adg check --impacted --base="$base" --read-only --json`, single-source `adg render` in default `system` theme, or `adg compare [source] --all` / `--impacted --base="$base"`). Fix visual QA findings before generating any review bundle.
   - **Final closeout tier**: run whole-project `adg check --read-only --json` and `adg compare --all` (when configured), then generate the [standalone review](#review-handoff) once against `$base` (omit during direct live-preview micro-iterations without approval handoff).

`adg check` enforces token compliance in both light and dark automatically; run visual self-checks (`adg render`, `adg compare`) in the default single theme unless touching color/shadow/border tokens, theme-conditional styles (`dark:` / `[data-theme="dark"]`), `data-brand` artwork, translucent/gradient/chart paint, a new direction, or initial `kit` setup (then use `--theme=both`). New directions start with [direction exploration](#direction-exploration).

## Layout review

Verify one focal point, clear hierarchy, consistent spacing rhythm, realistic long-name/multi-item fixture scale, zero clipping/overlap, and clean empty/loading/error/stale states before handoff.

## Impact and selective commands

`adg impact --base=<rev> --json` computes changed design sources, dependent frames, token reachability, and mappings from Git history. Selective `check --impacted`, `render --impacted`, `diff --impacted`, and `compare --impacted` reuse the same impact graph and emit `IMPACT_COVERAGE_PARTIAL` or `IMPACT_NO_CHANGES` warnings with full-project recovery `argv` when needed.

## Git frame diff

`adg diff --base=<rev> --json` compares Before/After frames in an isolated historical worktree, pairing added/removed/direct/inherited/moved frames and exported parts across both themes. See [agent-interface.md#diff](agent-interface.md#diff) and [crop/part workflow](asset-rules.md#crop-and-part-frames).

## Review handoff

```sh
adg review --base=<rev> --no-difference --json
adg review --base=<rev> --format=embed --target=antigravity --json
adg review --base=<rev> --format=embed --target=codex --json
adg review --base=<rev> --max-frames=0 --json
adg review --commit=<rev1> --commit=<rev2> --no-difference --json
adg review --exempt --json
adg review surfaces/a.tsx#f1 surfaces/b.tsx#f2 --title="Batch 1" --json
adg review --group=Plugins --proposed --json
```

- Pass `--base=<task-start-commit>` (plus optional positional `[source...]` operands to ignore unrelated dirty edits, `--head=<rev>` for commit-to-commit review, or repeatable `--commit=<rev>` for individual commits), or omit `--base`/`--commit` to review an arbitrary current frame set (`source[#frame]...`, `--frame`, `--group`, `--layer`, `--exempt`, `--proposed`, optional `--title`).
- Expressive frames (`data.expressiveFrames`) are always labeled and previewed ahead of ordinary caps.
- `--format=html` (default: up to 16 previews in diff mode, all selected frames in selection mode; `--max-frames=<n>` overrides and `0` previews all) writes `<output>/review.html` (or custom `<output>/<name>.html` served at `/p/<slug>/review/<name>.html`) and returns `data.localUrl` when the resident hub is running. Add `--no-difference` on Git diffs to omit pixel-diff PNGs and keep live Before/After previews with a Light/Dark toggle.
- `--format=embed` (`--target=antigravity` complete HTML doc, `--target=codex` `< 1 MB` fragment) caps stacked cards at 8 prioritized frames without pixel-diff PNGs. Use `--format=png` only when HTML/embed cannot be used.
- Verify offline exports with network disabled before sharing (embedded fonts, artwork, computed paint, still motion specimens). Source build failures exit 2 with partial results in `data.path` ([agent-interface.md#review](agent-interface.md#review)).

## Compare

`adg compare [--all | --impacted --base=<rev> | <source>] --json` renders design frames alongside live app fixtures configured in `adg.config.mjs` and reports text, layout, and position deltas as a review list. Use `--no-screenshots` for fast text/geometry checks; inspect PNG overlays only when visual verification is needed.

## Architecture sources

Architecture sources under configured architecture layers render declarative system/module diagrams via ADG's static architecture builder (`adg check --read-only`, `adg render`) with optional sidecar metadata validated without browser execution. See [architecture assets](asset-rules.md#architecture-assets).
