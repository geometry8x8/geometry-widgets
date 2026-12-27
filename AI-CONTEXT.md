# GEOMETRY DCE — compact AI context (L1)

Read after AGENTS.md. This is a routing summary, not a second status ledger. Version/ref identifiers: PROJECT-MANIFEST.json. Release acceptance and open items: docs/PROJECT-STATE.md.

## Product model
- DCE (Dynamic Content Engine) is static HTML/CSS/JS for DOOH surfaces, plus DCE Operations Console for preview/configuration/diagnostics of that code. It is not LED monitoring, CRM, HUIDU CMS or a server controlling broadcast.
- One Atmosphere widget family (clock, weather, forecast, seasonal scene, precipitation, countdown/fireworks) in five deployed native formats; 720x360 and 1344x448 are published under production/ with separate approval manifests and byte-identical shared runtime. Director console 1.2.1 supports 1344x448 (192 px brand + 1152 px information) via the accepted native host and versioned profile caching; the encrypted registry is unchanged. Each deployed format has a stable direct URL; HUIDU schedules Hold/Refresh. No build/bundler/backend for playback.
- Surface geometry: only 448x1344 is Logo+ (192 + 1152 logical pixels, one frame/runtime); other formats are continuous LED. Console preview-only gap is centralized in core/native-host.js; do not alter broadcast dimensions.
- Console has 8 sections: Обзор, Виджеты, Погода, Диагностика, Конфигуратор, Лаборатория, Автоматизация, Версии. Search, filters, scale, two-level grouping/collapse, visible previews, shared resources; landscape previews pair vertically next to portrait cards (1.1.1), preserving native aspect ratios. Laboratory and configurator are operational tools, not disposable test artifacts.
- Independent contexts: delivery root = approved older broadcast runtime; additive production/ = approved isolated horizontal release; Staging = newer trial and accepted Staging Console; director console = independently published stable console and its pinned runtime. Do not infer broadcast version from console version.
- Weather: MET Norway -> scheduled GitHub Action -> weather-data JSON -> browser snapshot/cache; HTTPS UTC sources -> trusted time/holdover. Weather is model data, not on-site measurements. No fake fallback.
- Real inventory comes from an approved private registry; published envelope is encrypted, browser decrypts with URL fragment key; no auth form. Staging uses demo/local import. No open real registry or access key enters Git. See security for limits.

## Task routing (L2 then L3)
| Task | Read first | Code or data entry |
|---|---|---|
| Current state / release | docs/PROJECT-STATE.md, PROJECT-MANIFEST.json | actual release JSON/ref |
| Console UI, filters, groups, previews | docs/ARCHITECTURE.md § Console, docs/REPOSITORY-MAP.md | dashboard/index.html, core/native-host.js, visibility-manager.js |
| Lab / configurator | architecture § Console | dashboard/lab-native.js, config/test-scenarios.json; configurator functions in dashboard/index.html |
| Clock/date/holidays | architecture § Runtime | core/atmosphere-rules.js, components/clock/segment.js, services/time/index.js, events/registry.json |
| Weather freshness / missing forecast | architecture § Data, docs/OPERATIONS.md | config/atmosphere.json, services/weather/snapshot.js, scripts/collect-weather.py (source) |
| Effects, backgrounds, brand/layout | architecture § Runtime | components/atmosphere, services/visual, assets, brands, widgets/<format>/atmosphere/index.html |
| New surface / inventory | docs/OPERATIONS.md, docs/SECURITY.md | encrypted envelope/schema; never public plaintext |
| Release / rollback | docs/OPERATIONS.md; engineering release-protocol + CI-CD | scripts/release-gate.py, workflows (development/widgets) |
| Transfer | docs/PORTABILITY.md | portable snapshot, runtime URLs, templates |
| Branch/archive lifecycle | docs/BRANCH-LIFECYCLE.md | exact refs; L4 audit only when needed |
| Historical rationale / evidence | docs/DECISIONS.md, CHANGELOG.md; L4 archive index | exact Git refs; targeted CI runs |

## Context hygiene
Source tree dashboard is development input; published paths are versioned copies. Product delivery copies preserve URLs/paths and manifests, not candidate scripts. SHA comparisons precede edits; never compare different branch roles as if same environment. Use manifest field paths rather than scanning duplicates. Data refresh can advance weather-data independently without a product release. Never use branch names or yesterday's CI as proof of latest runtime. For exact source-level history use the immutable archive link, not the entire old project-state.
