# Agent CLI interface

Schema version 2 contract for `adg --json`. Run `adg <command> --help --json` for live flags and inspect `src/cli-output.mjs` / `src/toolkit/inspect.d.ts` for exact TypeScript/JS field definitions. See [design-toolkit.md](design-toolkit.md) for authoring and workflow rules.

## Output discipline

Every CLI command accepts `--json` before the command or among its flags before `--`. Argument parse errors emit JSON when standalone `--json` appears before `--`. Stdout contains only compact newline-terminated JSON (single envelope for finite commands, NDJSON for foreground `open`/`serve`); human logs, progress, and build output go to stderr.

## Envelope and exits

```ts
type NextAction = { argv: string[]; reason: string };
type Diagnostic = { code: string; message: string; next: NextAction[] };
type Envelope<T> = {
  schemaVersion: 2;
  command: string;
  ok: boolean;
  data: T | null;
  warnings: Diagnostic[];
  error: Diagnostic | null;
};
```

- `ok: true` implies `error: null`; `ok: false` implies non-null `error`. `warnings` is always an array.
- Exit codes (JSON and human mode):
  - `0`: completed success or clean foreground shutdown.
  - `1`: completed failing gate (`CHECK_FAILED`, `COMPARE_FAILED`, `DIFF_FAILED`, `MOTION_COVERAGE_FAILED`; `data.complete === true`).
  - `2`: command could not complete (`ok: false`; `data.complete === false` when `complete` is present).

## Error catalog and next actions

Branch on stable `UPPER_SNAKE` codes, never English messages. Every error includes executable `next: [{ argv, reason }]` suggestions (never shell strings, never secret-bearing). Native `EADDRINUSE` maps to `PORT_IN_USE`; fs/network errors map to `IO_FAILED`/`NETWORK_FAILED`; others map to `INTERNAL_ERROR`.

| Category | Code | Exit | Meaning |
| --- | --- | --- | --- |
| Usage | `USAGE_INVALID` | 2 | Invalid arguments, flags, combinations, or subcommands |
| Config | `CONFIG_INVALID` | 2 | Invalid `adg.config.*`, gallery, viewport, or adapter metadata |
| Config | `TOKENS_INVALID` | 2 | `design/tokens.css` load or syntax/structure failure |
| Config | `MIGRATION_REQUIRED` | 2 | Legacy `sdg` project requires `adg migrate` |
| Config | `MIGRATION_CONFLICT` | 2 | Existing destination or LaunchAgent conflicts with migration |
| Version | `VERSION_UNSATISFIED` | 2 | Installed ADG does not satisfy `requires` range |
| Discovery | `DIRECTORY_NOT_FOUND` | 2 | Requested directory missing or not a directory |
| Discovery | `PROJECT_NOT_FOUND` | 2 | Project root or hub project cannot be identified |
| Discovery | `SOURCE_NOT_FOUND` | 2 | Explicit source outside project or not discovered |
| Discovery | `FRAME_NOT_FOUND` | 2 | Explicit frame not found in selected sources |
| Discovery | `ROOT_NOT_REGISTERED` | 2 | Scan/remove root is not registered |
| Discovery | `LEGACY_SOURCE` | 2 | Legacy SVG source instead of TSX or artwork |
| Build/Git | `SOURCE_BUILD_FAILED` | 2 | TSX parse, import, runtime, Frame contract, or architecture failure |
| Build/Git | `GIT_UNAVAILABLE` | 2 | `git` executable unavailable |
| Build/Git | `GIT_BASE_INVALID` | 2 | Repo discovery, base revision, or historical blob read failed |
| Gates | `CHECK_FAILED` | 1 | Completed `check` has rule findings |
| Gates | `COMPARE_FAILED` | 1 | Completed `compare` has position/text differences |
| Gates | `MOTION_COVERAGE_FAILED` | 1 | Completed `motion --coverage` failed coverage gate |
| Render | `PLAYWRIGHT_UNAVAILABLE` | 2 | Packaged Playwright module cannot be loaded |
| Render | `CHROMIUM_UNAVAILABLE` | 2 | Required Chromium executable missing |
| Render | `BROWSER_FAILED` | 2 | Browser launch failed or disconnected |
| Render | `RENDER_FAILED` | 2 | Frame load, measurement, evaluation, or capture failed |
| Compare | `COMPARE_TARGET_NOT_FOUND` | 2 | Requested click or capture target missing |
| Compare | `COMPARE_ADAPTER_FAILED` | 2 | Adapter fixture callback failed |
| Compare | `COMPARE_UNSETTLED` | 2 | Comparison text measurements did not settle within 5s |
| Diff | `DIFF_BASE_DEPENDENCIES_UNAVAILABLE` | 2 | Historical base import/dependency unavailable |
| Diff | `DIFF_FAILED` | 1 | Completed `diff` gate detected changes |
| Diff | `DIFF_REFERENCE_INVALID` | 2 | Missing/invalid/nonunique parent/part reference |
| Diff | `DIFF_UNSETTLED` | 2 | Part/parent snapshots did not settle |
| Diff | `DIFF_SNAPSHOT_UNSUPPORTED` | 2 | Non-static or unattributable snapshot paint |
| Hub/Service | `STATE_INVALID` | 2 | Invalid registry/preferences/migration state JSON |
| Hub/Service | `HUB_KEY_INVALID` | 2 | Invalid hub access key format |
| Hub/Service | `SERVICE_UNSUPPORTED` | 2 | Service command unsupported on this platform |
| Hub/Service | `SERVICE_FAILED` | 2 | `launchctl` operation failed |
| Hub/Service | `WATCH_FAILED` | 2 | File watcher stopped or refresh failed |
| Hub/Service | `SHUTDOWN_FAILED` | 2 | Resource or adapter cleanup failed |
| Network | `PORT_IN_USE` | 2 | Address/port already bound |
| Network | `NETWORK_FAILED` | 2 | Navigation or hub proxy transport failed |
| Network | `AUTH_REQUIRED` | 2 | Fixture returned HTTP 401/403 |
| Internal | `IO_FAILED` | 2 | Unclassified filesystem/access error |
| Internal | `INTERNAL_ERROR` | 2 | Unexpected exception, worker crash, or invariant failure |
| Comments | `COMMENT_NOT_FOUND` | 2 | Board comment thread or message not found |
| Comments | `COMMENT_FORBIDDEN` | 2 | Comment mutation forbidden for caller/author |
| Motion | `MOTION_EDGE_NOT_FOUND` | 2 | Motion transition edge does not exist |
| Owner | `OWNER_MAP_INVALID` | 2 | Invalid `design/implementation.json` mapping table |
| Owner | `OWNER_COLOR_INVALID` | 2 | Invalid color query operand for `adg owner` |
| Owner | `OWNER_INPUT_NOT_FOUND` | 2 | Requested `adg owner` file/symbol input not found |
| Owner | `OWNER_UNSETTLED` | 2 | `adg owner` query could not settle deterministically |
| Owner | `OWNER_INDEX_CHANGED` | 2 | Underlying source files changed during `adg owner` indexing |
| Inspect | `INSPECT_IDENTITY_CONFLICT` | 2 | Duplicate or conflicting `data-adg-id` identity in inspect target |
| Inspect | `INSPECT_FRAME_AMBIGUOUS` | 2 | Inspect target matches multiple frames |
| Inspect | `INSPECT_ELEMENT_NOT_FOUND` | 2 | Requested inspect element selector/id not found |
| Inspect | `INSPECT_PART_NOT_FOUND` | 2 | Requested inspect part export not found |
| Inspect | `INSPECT_SOURCE_UNSUPPORTED` | 2 | Source kind is unsupported by `adg inspect` |
| Inspect | `INSPECT_UNSETTLED` | 2 | Inspect measurement did not settle |
| Inspect | `INSPECT_INPUT_CHANGED` | 2 | Source inputs changed while `adg inspect` was running |
| Impact | `IMPACT_INPUT_NOT_FOUND` | 2 | Requested `adg impact` input path not found |
| Impact | `IMPACT_INPUT_CHANGED` | 2 | Repository files changed during `adg impact` computation |
| Hygiene | `SOURCE_HYGIENE_UNAVAILABLE` | 2 | Required source-hygiene scanner unavailable in current runtime |

Non-fatal warning codes include `EMPTY_SELECTION`, `IMPACT_COVERAGE_PARTIAL`, `IMPACT_NO_CHANGES`, `BROWSER_OPEN_FAILED`, `PROJECT_CONFIG_INVALID`, `SCAN_DIRECTORY_SKIPPED`, `COMPARE_FRAMES_SKIPPED`, `MIGRATION_REFERENCES_REMAIN`, `USAGE_INVALID`, `DIFF_BASE_ENVIRONMENT_REUSED`, `DIFF_BASE_MIGRATED`, `DIFF_RENAMED_OR_UNKNOWN`, `DIFF_COVERAGE_INCOMPLETE`, `CHAPTER_SOURCES_UNASSIGNED`, and `CHAPTER_TOO_LARGE`.

## Command data schemas

Live field schemas live in `src/toolkit/` and `src/toolkit/inspect.d.ts`. Key command contracts:

### Render

`adg render [source...] [--frame=<name>] [--theme=system|light|dark|both] [--scale=<n>] [--out-dir=<dir>] [--impacted --base=<rev>] --json` returns `{ project, theme, outputs, failures }`. Default theme is `system` (`Dark` on macOS dark mode, else `light`).

### Diff

`adg diff --base=<rev> [--head=<rev>] [--impacted] [--theme=both|light|dark|system] --json` compares historical and current frames in an isolated base worktree; returns `data.review` (`changed`, `direct`, `inherited`, `groups`, `movePairs`, `sheet`) and per-frame verdicts. See [toolkit contract](design-toolkit.md#git-frame-diff) and [crop/part workflow](asset-rules.md#crop-and-part-frames).

### Review

`adg review [source[#frame]...] (--base=<rev> [--head=<rev>] | --commit=<rev>... | [--frame=<name>...] [--group=<name>...] [--layer=<name>...] [--kind=<screen|specimen|host>...] [--exempt] [--proposed]) [--title=<text>] [--format=html|embed|png] [--target=antigravity|codex] [--no-difference] [--max-frames=<n>] --json` returns `{ path, localUrl, format, bytes, frames, unpreviewed, expressiveFrames }` (plus `selection` and `counts.selected` in selection mode, or diff `counts` / `groups` / `commits`). On source build failure, exits 2 with partial artifact path and `failures`. See [review handoff](design-toolkit.md#review-handoff).

### Owner

`adg owner <path...> [--line=<n>] [--symbol=<name>] --json` resolves ranked owning design sources, parts, host frames, tokens, and ambiguity diagnostics from [implementation.json](design-toolkit.md#implementation-mappings) and static imports.

#### Owner diagnostics and exits

Empty, stale, or ambiguous observations exit `0` with diagnostics and recovery `argv`; missing input paths or invalid `--line`/`--symbol` combinations exit `2` (`USAGE_INVALID` / `SOURCE_NOT_FOUND`).

### Impact

`adg impact --base=<rev> --json` returns compact grouped proof metadata (`sources`, `frames`, `tokens`, `mappings`, `coverage`, `reasons`) for Git changes without rendering.

### Check

`adg check [--read-only] [--source-only] [--impacted --base=<rev>] [--transitions] --json` returns `{ project, readOnly, complete, impact, sources, summary, findings, proposed }`. Policy settings under [compare fixture coverage](design-toolkit.md#compare-fixture-coverage) control missing-fixture severity.

### Compare

`adg compare [--all | --impacted --base=<rev> | <source>] [--no-screenshots] --json` returns per-frame text and geometry findings (`complete: true`, exit 1 on `COMPARE_FAILED`).

## Secrets & stability

- Never emit hub keys, auth headers, or credentials in `next` actions, logs, or normal command output (only explicit `serve --print-key` / `--rotate-key`).
- Schema version 2 fields are additive; breaking changes increment `schemaVersion`.

## Comments

Run from the project directory (`--state-dir` selects the viewer/hub state root). `adg comments list|read|reply|resolve --json` manages comment threads pinned to `element`, `frame`, `source`, or `chapter` anchors (`id`, `number`, `status`, `anchor`, `target`, `revision`, `messages`, `link`). Lists return `data: { threads }`; detail/mutations return `data: { thread }` (unknown thread exits 2 with `COMMENT_NOT_FOUND`).

HTTP routes: `GET api/comments`, `GET api/comments?id=<id>`, and `POST api/comments` (`action`: `create|reply|edit|delete|delete-thread|move|resolve|reopen`), emitting `comments` events on the viewer SSE stream and proxied by the hub under existing auth.

### Skill

`adg skill [list] --json`, `adg skill path [name] --json`, and `adg skill install (--target=codex|claude-code|antigravity|cursor|agents | --dir=<path>) [name...] --json` manage bundled skills without project config discovery.
