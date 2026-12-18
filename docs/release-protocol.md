# DCE release and deployment protocol
Current production: 0.8.6-alpha controlled field trial approved 2026-12-17; see [PROJECT-STATE.md](PROJECT-STATE.md) and [trial record](production-v0.8.6-alpha-trial-20261217.md). Previous rollback baseline: 0.8.5-alpha, commit 77c210317ca4eee3efa540abae52df5a8ebae255, validated on two operational Logo+ displays as reported by operator 2026-12-16. No full 24h acceptance recorded yet.
## Environments
- `main`: approved production source and existing MET Norway collector; no unapproved feature changes.
- `widgets`: GitHub Pages publication; root is production, `staging/` is isolated static test copy. Never replace root with development tree.
- `production/v0.8.5`: preserved exact baseline ref; do not move it. It is a branch, not enforced immutable/protected.
- `development`: work in progress. No Pages deployment directly from this branch.
- `weather-data`: existing shared read-only snapshot for clients. Collector remains on main, cadence unchanged.
## Publish staging
Create a commit on widgets based on its current head; replace only staging/ tree with tested development assets, excluding .github and scripts. Include manifest with source SHA and version. Compare all pre-existing root blobs with current production and verify that no production file is removed or changed. Update widgets using expected SHA without force. Verify Pages deployment and then stage-specific URLs. Staging localStorage namespace prevents interference with production; same origin is not a security boundary. No device program change required. Staging is public; no private surface IDs or secrets.
## Promotion and rollback
1. Validate cold/warm startup, repeated 10-second slots, network failure/recovery, weather cache and fresh timestamp, correct time and date, both Logo+ directions, all weather states and holiday/fireworks behavior; measure actual HUIDU where safe. Record browser tests separately from physical tests.
2. Explicit operator approval required before changing production runtime. Record exact approved SHA, staged artifact and previous production snapshot. No automatic promotion or merges from development.
3. Publish only approved production files; preserve staging separately. Keep main collector configuration unchanged unless separately approved. Validate Pages success, production URL and both displays.
4. Roll back via a new commit restoring previous production tree while preserving current staging directory, then verify Pages deployment and physical displays. Do not force push or restore weather-data; retain current weather JSON and all permanent URLs. For 0.8.5 exact root restore use baseline 77c210317ca4eee3efa540abae52df5a8ebae255.
## Gates
Compare tree hashes before publishing, run JS syntax and functional regression, record actual startup metrics (cold/warm, clock visible, background ready, weather visible), no fake/live fallback data. No new provider requests from test clients; they read existing JSON. No new paid infrastructure. Branch permissions not enforced by this document; authorized maintainers must follow it until repository protections are configured.

## Documentation-only changes
Source documentation (AGENTS, README, docs) can be committed independently to main/development without deploying Pages or changing runtime versions. Source docs and published docs may differ; compare actual runtime/assets/config paths by hash, not blanket equality of source and publication. Preserve all root runtime blobs when publishing staging. Current state, exact source/release refs and operator approval are recorded in PROJECT-STATE.md; do not move archived production refs. All branch updates require inspecting the current head and non-force updates. See [ENGINEERING.md](ENGINEERING.md).
