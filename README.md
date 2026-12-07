# Agent Design Gallery

Review the real application through project-owned `sceneProvider` scenarios in a local viewer or resident multi-project hub. Runtime UI is the production source of truth. Keep TSX for independent studies, architecture assets and synthetic acceptance inputs, without a second production UI to synchronize.

```sh
npm install -g @whzxc/agent-design-gallery
adg /path/to/project
```

Requires Node.js 22 or newer. Install globally; apps do not depend on ADG at runtime. Browser capture uses bundled Playwright Chromium; follow CLI recovery actions if it is missing. Static TSX builds do not load Chromium; architecture label measurement does.

`adg` starts an independent loopback viewer in the default browser. Use `--no-open` to print its URL, `--port 5200` to select a port, or omit the directory for the current project. Ctrl+C stops it. The resident hub is optional.

## Agent skills

- [adg-setup](skills/adg-setup/SKILL.md): install/onboard scenes, migrate old libraries/comments, configure independent studies/architecture.
- [adg-design](skills/adg-design/SKILL.md): implement runtime UI, capture/review scenes, explore studies and iterate on comments.

To onboard before installing skills, ask an agent to follow `https://raw.githubusercontent.com/whzxc/agent-design-gallery/main/skills/adg-setup/SKILL.md`.

```sh
adg skill list
adg skill install --target=codex         # or claude-code, antigravity, cursor, agents
adg skill install --dir=.agents/skills
```

## Production scenes and compatibility

New production UI uses the actual app renderer through `sceneProvider`. Never create production TSX mirrors or require every business edit to update TSX/`implementation.json`. Maintain runtime components/styles and relevant scenario inputs instead.

Old projects remain usable during this compatibility window: TSX libraries, compare adapters and maps remain for migration. This repository uses one production scene track; independent studies/arch and synthetic acceptance inputs remain separate. This work does not announce a published breaking release.

## Migrate an existing installation

Install the new package, then run these one-time commands:

```sh
adg migrate /path/to/project
adg service migrate
```

`adg migrate [project]` defaults to the current directory. It renames `sdg.config.mjs`, `.js` or `.ts` to
`adg.config.*`, rewrites design-source imports from `sdg` (including runtime subpaths and `sdg:self`) to `adg`,
updates design editor paths and `.sdg/` entries in the project's `.gitignore` files, deletes the old generated
`design/.sdg/` directory and regenerates `design/.adg/` (using the configured design directory). It prints each
change and is safe to repeat. When both config names exist, it refuses before changing files. Normal commands
finding only an old current-project config stop with guidance to run `adg migrate`. `diff` migrates a legacy base inside its disposable historical tree and reports the change.

On macOS, `adg service migrate` stops `org.svg-design-gallery.hub`, moves its entire state directory from
`svg-design-gallery` to `agent-design-gallery`, and replaces the LaunchAgent with `org.agent-design-gallery.hub`
using the current Node and CLI paths and the previous port. It resolves the source from the old LaunchAgent's
`--state-dir`, or `$XDG_STATE_HOME/svg-design-gallery` (default `~/.local/state/svg-design-gallery`). The destination
is `~/.agent-design-gallery` by default; `--state-dir` selects a different destination. It refuses an
existing target directory or new LaunchAgent. It prints steps and then lists other LaunchAgents still referencing
the old state path without editing them or printing keys. Registry, preferences, caches and logs move together.
The stored key prefix changes to `adg_`; update browser access with the new key through `adg serve --print-key`.

## Viewer controls

Real scenes appear in Implementation. Source/export inspection and relationship navigation apply to independent or legacy authored assets; screenshots do not expose a TSX element tree.

Drag or scroll to pan. Pinch, or hold Control/Command while scrolling, to zoom around the pointer. Click a frame to select its variant; double-click or press Enter to focus it. Hover an exported component inside a frame to outline its root, then click to inspect its source and export. Arrow keys pan; +/− zoom; 0 fits all; 1 sets the canvas to 100% around the usable canvas center. Escape clears the selection (or closes the current search, dialog or menu). Back returns to the previous selection and camera.

The left toolbar holds Contents, the project picker, scope tabs, and search. **Tokens** appears first when the project provides a token file. Use scope tabs to choose available scene, study or architecture boards. Use the tabs to switch layers or choose **All designs**. Contents starts closed and opens over the canvas. Asset search opens Contents with matches from the current scope and offers **Search All designs** when a scoped search has no matches. Click a group or asset name to focus it, or use its trailing **Render only** action to open it independently; an isolated-scope pill in the top bar exits back to the layer in one click. An isolated asset lists its frames in Contents. Search and Fit all work within the current scope. Back restores the previous scope, selection and camera.

Path links locate a selection within its design hierarchy. Query links open an independent layer, group, source, or frame. Copy the viewer URL to share its current view, or use `adg link` to generate either form for a specific target.

## Share a design update

In a provider project, review without source/frame selection defaults to real scenes. No base means the current screenshot set; Git comparison is optional.

```sh
adg review --json
adg review --scenes --json
adg review --scene=hub.populated --scene=hub.search --json
adg review --base=<task-start-rev> --json
adg review --scenes --base=<rev> --head=<rev> --json
```

`--scene=<id>` is repeatable; `--scenes` explicitly selects the catalogue. A base compares with the working tree; an optional head compares two revisions. Scene review uses HTML screenshot evidence, defaulting to both themes, not live TSX Before/After content. Check completion before sharing `data.path`. See [review handoff](docs/design-toolkit.md#review-handoff).

Explicit `adg review studies/option-a.tsx --json` retains static research review. Legacy source/frame selectors, compare and frame diff remain compatibility tools, not the production baseline.

Every command accepts `--json`: finite commands return one envelope; foreground open/serve stream NDJSON. Inspect `ok`, `error.code` and `error.next`. See the [agent interface](docs/agent-interface.md).

## Sources and layout

Production scenes declare stable IDs, titles, boards, viewports and optional `sources: string[]` with exact project-relative code paths. Providers start the actual local app, isolate deterministic scenarios and return real capture targets. No `design/` is required. See [asset rules](docs/asset-rules.md) and [provider protocol](docs/design-toolkit.md#implementation-scenes).

For a project without design TSX, set project-level `sources: []` in `adg.config.*`. This disables static TSX discovery, not real scenes or independent architecture discovery; it is separate from each scene's implementation-path index. From the current project root, `adg review` defaults to that provider's production `implementation/<id>.scene` assets.

Independent TSX studies live in `design/studies/`, Mermaid in project-root `arch/`, and synthetic inputs are explicitly identified as acceptance data. Default discovery adds studies when a direct TSX study exists; explicit source lists must opt in. Old components/modules/surfaces and kit libraries remain loadable during migration; do not create new production TSX.

Static `gallery.json` groups configured sources into chapter boards. Tokens have a separate board with light/dark color, type, shape and motion samples; use `?scope=tokens` when provided. Preferences/camera stay in `~/.agent-design-gallery/state.json` or an isolated `--state-dir`.

Comments attach to stable scenes or independent authored assets. Use `adg comments` to read/reply/resolve; see [comments](docs/agent-interface.md#comments). Migrate old discussions before retiring duplicate production TSX.

## Design toolkit

```sh
adg scene list --json
adg scene list --file=public/app.js --json
adg scene check hub.empty hub.populated --theme=both --json
adg scene render hub.populated --theme=system --out-dir=output/scenes --json
adg check --read-only --json
adg render --json
adg review --json
# Independent research uses explicit sources:
adg render studies/option-a.tsx --theme=both --json
adg review studies/option-a.tsx --json
```

`scene list|check|render [id...]` selects all scenes without IDs. Check/render default to `both` and accept `--theme=both|light|dark|system`; render accepts `--out-dir` and writes `<id>-<theme>.png`. List starts no preview; check captures without PNG output. Failed captures exit 2 and identify scene/stage.

`--file=<project-path>` exactly matches `scene.sources` and intersects requested IDs. It is an index filter, not dependency/impact analysis, and cannot prove unselected scenes may be skipped.

Provider defaults: `adg render` without sources captures all scenes; `adg review` without source selection uses scenes with optional base/head. Full `adg check` completes original source checks and includes both-theme `data.sceneChecks`. Explicit study/arch sources retain static behavior. Inspect images and interactions for acceptance; capture success only proves reachability.

Legacy `adg init` starters, compare and maps remain for old-project migration, not scene prerequisites. See the [migration procedure](docs/asset-rules.md#adopting-an-existing-project).

## Implementation scenes

Register a development-only provider in `adg.config.*`. `start({ signal })` returns `open(id, { signal, theme, viewport })` and idempotent `close()`. Targets return a loopback URL, optional readiness, ordered `click`/`fill`/`press`/`hover`/`waitFor` actions, headers and fixed browser clock. Assets/APIs stay same-origin and scenarios use real code. See the [exact protocol](docs/design-toolkit.md#implementation-scenes).

```sh
npm start -- . --asset=implementation/hub.populated.scene
```

For retired Frames, declare `sceneProvider.legacyFrames: [{ source, frame, scene }]` with exact project-relative old identities and registered IDs. Inspect `adg comments migrate --json`, then `adg comments migrate --apply --json` for authorized migration. Apply migrates mapped frame anchors and preserves history/backup. Legacy element anchors are preserved and skipped as `element-requires-remap`; unmapped cases remain reported. Verify old links/migrated anchors. This is separate from package-name migration.

## Architecture sources

ADG discovers Mermaid `.mmd` files recursively under the project-root `arch/` directory.
They appear independently in the Arch scope, with one `default` frame per diagram.
Set `arch: 'architecture'` or `arch: false` in the project config to change discovery.
Project tokens paint both themes; an optional adjacent `.md` supplies Inspector notes,
code owners and status. Pele is pinned to 1.12.0.

```sh
adg open . --asset=arch/system-map.mmd
adg check arch/system-map.mmd --read-only
adg render arch/system-map.mmd --theme=both --json
adg open . --asset=arch/system-map.mmd --base=HEAD
```

See [architecture source format](docs/design-toolkit.md#architecture-sources) for the
semantic vocabulary, sidecar grammar and checks.

## Development

```sh
npm ci
npm start -- /path/to/design --no-open
```

Run `npm run check` and `npm run build` and accept affected behavior through real interfaces before pushing, following the [Home verification rule](https://github.com/whzxc/home/blob/main/agents/global.md#verification).

The development server serves the checked-in frontend and `design/tokens.css` directly. A globally installed server serves its installed package; repository edits and Git commits do not update that installation. Reload after static frontend edits. Restart after server/toolkit edits or changes to the viewer cache-context scripts (`public/assets.js`, `frame-identity.js`, `layout.js`, `selection.js`, `arrangement.js`, `arrangement-worker.js`), whose combined hash identifies the viewer cache context. `npm pack` copies the shared viewer tokens into the packaged browser files. No frontend framework is required.

After a completed runtime or dependency milestone passes its relevant checks and required design approvals, maintainers update the global installation and verify the deployed viewer as part of delivery. Follow [AGENTS.md](AGENTS.md) for packing, installation, restart conditions and endpoint verification. Documentation-only, test-only and fixture-only commits skip this update.

Maintainers publish releases through [GitHub Actions](https://github.com/whzxc/agent-design-gallery/actions/workflows/publish.yml) using npm trusted publishing (see [AGENTS.md](AGENTS.md)). Local milestone updates can install a tarball without publishing or changing the package version.

ARC's MIT-licensed gallery is the starting point; the MIT license and Lucide/Feather icon notices are retained in `LICENSE`.

## Resident hub

`adg open <dir>` stays independent: no registry or hub is required, and the port is random by default. It accepts a design directory or a configured project root. The browser supports viewer preferences and pinned comments; it does not edit application source. Select directories from the CLI; the browser has no reveal action.

```sh
adg root add ~/Developer --depth 2
adg root list
adg root scan                 # Explicit rescan of registered roots
adg root scan ~/Developer
adg root remove ~/Developer
adg serve --port 4310
```

Root commands output JSON. `--state-dir <path>` isolates registry and preferences. Scans run on add and explicit CLI/web rescan only. Depth defaults to 2 and accepts 0–3; hidden directories, node_modules, symlinks and Git worktrees (`.git` is a file) are skipped. Only directories containing `adg.config.mjs`, `.js` or `.ts` are projects. TypeScript configs load through esbuild.

The hub binds 127.0.0.1. `GET /api/projects` returns name, path, design directory, stable slug and `/p/<slug>/` route, branch, short HEAD, last design commit time and dirty flag, source count and version compatibility. `frameCount` is null until an active viewer has built every source, then reports the exact count. Config errors are returned per project. `GET /api/roots` lists roots; `POST /api/rescan` rescans registered roots with no path input. Project viewers start on demand and stop after five idle minutes; an open SSE stream keeps a viewer active. The hub home lists registered projects and live instances, adding instant search once five or more destinations exist.

### Access keys and instances

The hub creates `hub.key` in its state directory on first start with mode 0600. Direct-local data requests are exempt: Host must be localhost, 127.0.0.1 or ::1, with no Forwarded or X-Forwarded-* header present. The peer IP is never used for this decision.

```sh
adg serve --print-key                 # Print the current key and exit
adg serve --rotate-key                # Replace the key and exit
adg serve --rotate-key --print-key    # Replace and print it
```

Rotation applies to new requests in a running hub immediately. Existing streams end when disconnected. Open the hub or a canonical viewer URL with `?key=adg_...` once, or paste the key (or `?key=` URL) directly into the 401 access card: the public HTML/JS shell stores the key in localStorage (`adg-key`) and removes any URL parameter using history.replaceState. There is no cookie or authentication redirect. Shells contain no project data. Data requests use `Authorization: Bearer <key>`; the server also accepts `X-ADG-Key` and `?key=`. SSE uses a query key. Frames, SVGs and artwork are fetched with headers and become self-contained blob/data previews. Missing or invalid credentials return JSON 401 and the shell shows the 401 key-entry card.

`adg open` registers itself in `<state>/instances/<id>.json` and removes its record on exit, independently of whether a hub is running. `GET /api/health` returns `{ id, capabilities: { keyAuth: 1 } }`. `GET /api/instances` checks PID liveness and the health ID, pruning dead or mismatched records. An alive PID with missing health or a viewer without the key-auth capability remains listed as not proxyable. Records include pid, port, directory, project name, branch, worktree flag, start time and ADG version.

Close a verified live instance from its row on the hub home or in the project switcher. Closing the current viewer returns to the hub home. The switcher shows the instance's port to distinguish viewers with the same name. `POST /api/instances/<id>/stop` rechecks the registered instance before asking its process to shut down.

`/i/<id>/` streams from that instance's own server, including its viewer runtime and SSE. The hub serves the project switcher and its instance controls for both prefixed routes. Public shell requests pass through without data; every proxied data request is authenticated before forwarding, then Authorization, X-ADG-Key, query key, cookies and forwarded headers are removed upstream. Relative viewer URLs preserve `/p/<slug>/` and `/i/<id>/`. Browser writes through either prefix use viewer preferences, derived cache and comment contracts.

### nginx

Keep the listener on loopback and terminate remote HTTPS at nginx. Preserve the original Host, the full URI prefixes and all query parameters. nginx must set forwarded headers on **every** request, including requests whose original Host is localhost: this prevents the direct-local exemption through a local proxy. Supply the following in a root location:

```nginx
location / {
    proxy_pass http://127.0.0.1:4310;
    proxy_http_version 1.1;
    proxy_set_header Host $http_host;
    proxy_set_header X-Forwarded-Host $http_host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header Forwarded "";
    proxy_set_header Authorization $http_authorization;
    proxy_set_header X-ADG-Key $http_x_adg_key;
    proxy_set_header Connection "";
    proxy_buffering off;
    proxy_cache off;
    proxy_read_timeout 1h;
}
```

The proxy_pass has no URI suffix; do not strip `/p/<slug>/` or `/i/<id>/`. Disable SSE buffering and caching. Avoid logging query strings or key headers: the initial URL and SSE carry the key. Cookies are not used.


### macOS resident service

```sh
adg service install [--port 4310] [--state-dir /absolute/state/path] [--public-origin https://design.example.com]
adg service status
adg service logs
adg service uninstall
```

The LaunchAgent `org.agent-design-gallery.hub` starts the resident hub at login with RunAtLoad and keeps it running with KeepAlive. It binds loopback and uses the same registry/key and auth contract as `adg serve`. Installation records absolute Node and CLI paths in `~/Library/LaunchAgents/org.agent-design-gallery.hub.plist`, so launchd needs no shell PATH. Reinstall after moving the CLI or replacing the recorded Node installation. The public origin sets the base for comment links and is retained on subsequent installs.

`status` prints JSON with installed/loaded state, PID, plist and log paths. `logs` prints the last 200 lines of each log. stdout and stderr go to `service.stdout.log` and `service.stderr.log` in the state directory. After an install with a custom state directory, status/logs/uninstall recover that directory from the plist when no override is given. Uninstall unloads the job and removes its plist, retaining registry, key, preferences and logs. Service commands on other platforms return an explicit unsupported error; `adg serve` remains available there.

### Review handoff

Use default `adg review` or explicit `--scenes` for provider-project screenshots, optional base/head for before/after evidence, and repeatable `--scene` for a selected set. Explicit TSX selection remains for studies, architecture and synthetic acceptance. Legacy live previews, `--exact` frame diff and compare concern old-project compatibility. See [review handoff](docs/design-toolkit.md#review-handoff).

Scene categories are explicit metadata: `layer` selects Components, Modules, Surfaces or a custom category; omission retains Implementation. This repository shows 8 component previews, 36 module scenarios and 26 surface scenarios. Component previews reuse production factories and styles. IDs, virtual paths and Git pairing stay stable when categories move.

Use `adg scene list --layer=components --json` or `adg review --scenes --layer=modules --json`. Scene comments follow IDs; chapter comments use explicit `legacyChapters`, with splits preserved for remapping. See [classification contract](docs/design-toolkit.md#scene-classification-and-chapter-migration).
