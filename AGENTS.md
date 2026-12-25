# GEOMETRY DCE — agent entry point (L0)

Language: Russian for operator-facing text; English for code/Git identifiers. This repository is a delivered product under maintenance, not an invitation to implement new features.

## Context budget and reading order
1. Read this file (L0), then [AI-CONTEXT.md](AI-CONTEXT.md) and [docs/PROJECT-STATE.md](docs/PROJECT-STATE.md) (L1). For structured queries use [PROJECT-MANIFEST.json](PROJECT-MANIFEST.json) instead of repeating the prose. Target L0+L1 ≤ 4,000 tokens, model-dependent.
2. Choose one task row in AI-CONTEXT; open only listed L2 section(s). At L3 inspect relevant code symbols, imports, callers, configuration, nearby tests. Use ranges/search; avoid loading all HTML/JS, image data, icon payloads, ciphertext or weather records.
3. L4: Git history, branch inventory, old reports and CI logs only when diagnosing drift, comparing releases or recovering a baseline. Do not read the historical project-state in normal onboarding.
4. Check branch HEAD and relevant version files before writing. If documented snapshot differs, verify specific live manifest/ref/CI. Do not re-audit unchanged facts each turn. Prefer code/config and published release manifests to summaries; label evidence, inference and open items.

## Non-negotiable boundaries
- Work in development or task branch targeting development; product/portable-1.0.0 is a distributable snapshot, not a deployment branch. main is approved production source; widgets is Pages publication (root = broadcast, staging/ = staging, console/ = protected console). weather-data is collector-owned. Do not merge entire trees between them.
- No change to broadcast URI, resolution/layout, query semantics, time/weather contracts, brand assets, deployed Stage/Console, encryption or data branch without explicit scoped authorization. Publication to widgets must use existing exact-source CI and PR gate; never bypass it. Never force-push or move baselines. Temporary branch cleanup requires explicit authorization and the archive-before-delete safeguards in [docs/BRANCH-LIFECYCLE.md](docs/BRANCH-LIFECYCLE.md).
- No plaintext real registry, personal/private surface identifiers, real operational links, key, full access URL, tokens or secrets in Git, logs, screenshots or CI. Use synthetic records, aggregate statistics. Do not decrypt the real registry merely to orient yourself.
- Console is browser preview, not physical LED telemetry. No invented signals; N/A for unavailable. Keep native previews, viewport lifecycle, shared cache, no iframe for current console, no new heavy dependency. User-visible technical language in Russian where natural.
- Distinguish actual runtime from target concepts and tests from real HUIDU operation. No 24h/SLA claim without evidence.

## Change protocol and closure
- Make minimal scoped change. Read engineering rules and release protocol on source branch only if relevant. Preserve existing links, version/cache pins and fallbacks; new features require request.
- Test the changed scope (docs: links/JSON/ref integrity; code: applicable regression, CI, browser; broadcast changes: documented actual-device acceptance). Do not call MET for ordinary tests. Report what was and was not run.
- Update the canonical owner of a changed fact: state for status/acceptance, manifest for version/ref/path inventory, architecture for contracts, decisions for rationale. Update only affected docs; archive superseded evidence, never append a daily log to state. No version bump for documentation.
- End with branch/commit, scope, evidence, residual risks and next action. Do not publish a new release simply because documentation was changed.
