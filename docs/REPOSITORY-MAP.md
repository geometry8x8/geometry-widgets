# Repository map (L2)

Paths are relative to selected ref. Source and release have distinct layouts. [Manifest](../PROJECT-MANIFEST.json) records exact baselines.

| Path | Meaning |
|---|---|
| AGENTS.md, AI-CONTEXT.md, PROJECT-MANIFEST.json | AI entry, routing, machine baseline |
| docs/PROJECT-STATE.md | current operational state and acceptance |
| docs/ARCHITECTURE.md, DECISIONS.md, OPERATIONS.md, SECURITY.md, PORTABILITY.md | contracts, rationale, runbook, security, transfer |
| core/atmosphere-player.js, atmosphere-rules.js | player orchestration, date/sun/event rules |
| core/native-host.js, visibility-manager.js, shared-resources.js, shared-services.js | source/newer native console lifecycle and preview-only surface geometry in native-host.js (not all exist in legacy broadcast root) |
| components/atmosphere/, components/clock/ | Canvas effects, CSS, segments |
| services/time/, weather/, visual/, diagnostics/ | trusted time, snapshot selection/cache/icons, scene/light/depth, scenarios |
| config/, events/, assets/, brands/, licenses/ | data-driven behavior and assets/rights; prototype/ names include runtime dependencies; never delete by name |
| widgets/<resolution>/atmosphere/ | fixed native entry and legacy operational labs |
| dashboard/index.html, dashboard/lab-native.js | source Console; published root dashboard is legacy, current Console is console/dashboard/ |
| dashboard/director-registry.enc.json | source encrypted envelope only; published console/dashboard/director-registry.enc.json |
| dashboard/*release.json | source version metadata (not published manifests) |
| console/, staging/console/ | publication and product refs: stable and accepted Staging isolated runtime trees |
| staging/ | publication/product: previous staged runtime, retained compatibility |
| release/approval.json, staging/release.json, staging/console/release.json, console/release.json | publication/product authoritative release records |
| scripts/, .github/workflows/ | engineering in development; weather collection in main; publication gate in widgets |
| docs/widget-registry.json | source-only widget inventory for AI/validator, not runtime |
| docs/ENGINEERING.md, CI-CD.md, release-protocol.md, COMPOSITION.md | engineering source detail; historical values must yield to current manifests |
| docs/BRANCH-LIFECYCLE.md | five permanent refs, task branch policy, archive and recovery |
| docs/archive/branch-cleanup-20261225.json | L4 exact pre-cleanup audit: 46 refs, PRs, pairwise comparisons, 41 archive targets |
| docs/archive/ | archive index, audited refs; older evidence read only on demand |
| operations/weather/ | portable-only non-executing collector and workflow/config templates pinned from main |

## Distribution rule
Product branch retains published HTML, JS, CSS, JSON, SVG, assets and compatibility endpoints, even if name contains lab/test or prototype. Automated engineering test scripts, CI/release gate, source-candidate files and old reports are not shipped in the static product. Weather automation templates are not active workflows; external dependencies documented in PORTABILITY. Packaging itself does not delete, rename or activate branches; source branch lifecycle is governed separately by BRANCH-LIFECYCLE.
