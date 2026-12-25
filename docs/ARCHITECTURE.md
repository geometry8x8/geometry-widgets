# Architecture (L2, current contracts)

## Boundaries
Static browser-based product; no mandatory npm install/bundle/runtime server. Legacy HUIDU runtime uses classic JS; modern Console uses browser Web APIs (Web Crypto in secure context for protected registry). Three isolated deployment prefixes share a design lineage but have independently pinned runtime files. Do not mix versions inside one document.

## Runtime
HUIDU HTML program → resolution-specific index.html → shared core/atmosphere-player.js → rules/time, weather snapshot, visuals, clock, effects/fireworks. Config is JSON (atmosphere, locales, events, weather-effects, visual catalogs/depth/brand). Canvas effects and DOM clock/weather retain native aspect ratio. 448x1344, 480x1200, 480x1440 are supported. URL is public contract, not an inventory store. Config fields/query allowed depend on approved source; see operations. Lifecycle: player is disposed on host teardown in console; broadcast HUIDU controls show/refresh duration. Preserve current approved brand and holiday assets.

## Console
Source dashboard/index.html owns the UI, routing, inventory validation/grouping, filters, search, scale, overview, diagnostics, configuration, weather/Actions/version consumers. dashboard/lab-native.js owns native laboratory scenarios and controls. Runtime core/native-host.js mounts a selected format using template/shared modules; core/visibility-manager.js mounts intersecting previews and releases hidden/suspended ones; core/shared-resources.js and core/shared-services.js share bounded resources/time/weather. No iframe or global duplicate runtime in current 1.0.0. Legacy standalone labs and legacy public dashboard are separate compatibility paths, not architecture examples for new work.
- Matrix: two independent group levels, collapse/expand and counters; preserve original resolution, no city-specific KPI blocks; supported previews only, unsupported listed.
- Overview and Diagnostics use actual browser telemetry/source status/cache; no fabricated LED online/offline, physical FPS or invented resource measures. Diagnostic export is aggregate-only.
- Configurator forms canonical URLs; no direct edit of HUIDU programs. Laboratory overrides only preview, not actual on-air state. Keep lab code and assets even in product distribution.
- Stable loader: suffix /console/dashboard/ (not /staging/console/) selects protected mode. Envelope fetched relative to dashboard. Failure denies access, never silently demo. Hash navigation preserves key (security details separately). Stage uses demo or session-local import.
- Version display reads release manifests from actual published prefixes. Actions read GitHub API. Shared telemetry not copied into another monitoring subsystem.

## Data
UTC HTTPS providers in services/time/index.js → trusted time plus monotonic holdover. No system-clock fabrication for on-air data. config/atmosphere.json (per runtime) supplies weather endpoint/TTL/exactPoints; current published broadcast, Staging and Console configs all use exactPoints=true and weather-points.json; historic releases used cell snapshot weather.json. MET Norway collector on main, not per-widget browser; weather-data branch is generated. Invalid/expired/unavailable data stays unavailable, not default sunshine. Weather check schedule and freshness are distinct; use actual snapshot timestamps and workflow results.
Real inventory source is outside repository. Encryption transport has no database/backend or identity ACL; browser decryption is local only.

## Change boundaries
Use exact source branch and manifest; release scope is protected by existing gate, not inferred from folder name. One fixed widget per HUIDU slot; planned widget=random composition is **not implemented** (development docs/COMPOSITION.md). Never introduce runtime rotation/extra server/analytics without approval. File/symbol routing: REPOSITORY-MAP, current status: PROJECT-STATE.

### Surface geometry (console preview)
Logo+ is only 448x1344: brand 448x192 and main 448x1152 as a single logical 448x1344 frame. All other resolutions are continuous LED panels; brand and content regions are logical layout only. The UI profile in core/native-host.js uses a provisional 32 logical-equivalent pixels of visual separation; the scaled outer presentation box reserves this space, without adding pixels to either content region. One shadow root, stage, Runtime, canvas/effects lifecycle and shared cache per visible preview. Matrix, native laboratory and configurator use the same profile. No physical gap in HUIDU URLs or broadcast rendering. Two symmetrical graphite CSS background bars (18 × 32 logical-equivalent px, 56 px inset from either edge) visually connect the Logo+ cabinets in both themes; no new DOM elements, canvas, Runtime or emitted pixels. Dimensions are provisional UI only. Physical millimetres unverified.
