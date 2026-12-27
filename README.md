# GEOMETRY DCE — Dynamic Content Engine

Static DOOH widget platform for HUIDU and DCE Operations Console. The console is delivered and in maintenance; the broadcast runtime has its own approval/version lifecycle.

## Start here
- AI or developer: [AGENTS.md](AGENTS.md) → [AI-CONTEXT.md](AI-CONTEXT.md) → [current state](docs/PROJECT-STATE.md).
- Machine-readable baseline, branches and release inputs: [PROJECT-MANIFEST.json](PROJECT-MANIFEST.json).
- Operator: [operations](docs/OPERATIONS.md) · [security](docs/SECURITY.md).
- Product transfer: [portability](docs/PORTABILITY.md) · [repository map](docs/REPOSITORY-MAP.md).
- Architecture: [architecture](docs/ARCHITECTURE.md) · [decisions](docs/DECISIONS.md) · [history](CHANGELOG.md).
- Asset attribution: licenses/ in the respective runtime root.

## Where to work
| Ref | Role |
|---|---|
| development | Canonical AI context, engineering source, CI/regression and historical evidence |
| product/portable-1.0.0 | Static distribution of published product, without engineering CI/test scripts |
| widgets | Published Pages tree; DO NOT merge development or product wholesale |
| main | Approved broadcast source (default GitHub branch; its older docs are historical relative to development) |
| weather-data | Independent generated weather snapshots |

Current versions, provenance and scope are in PROJECT-MANIFEST.json; no release version is assigned by this README. The product branch has no new Pages deployment; download/clone that branch for transfer. Existing links are unchanged.

## Surface formats
- Logo+ — exclusively 448 × 1344: one logical frame, physically separate top cabinet (448 × 192) and lower panel (448 × 1152).
- LED — 480 × 1200, 480 × 1440 and other formats: continuous physical panel; an on-screen brand zone is not a separate cabinet.
- Console previews Logo+ separation only in UI (1.0.2 adds two graphite frame bars); the provisional gap is not part of the broadcast frame.

## Live entry points (no access key)
- Production: https://geometry8x8.github.io/geometry-widgets/widgets/448x1344/atmosphere/ (other formats: 480x1200, 480x1440).
- Isolated Production 720×360: https://geometry8x8.github.io/geometry-widgets/production/widgets/720x360/atmosphere/
- Staging Console: https://geometry8x8.github.io/geometry-widgets/staging/console/dashboard/
- Director console: https://geometry8x8.github.io/geometry-widgets/console/dashboard/ (requires complete private link from operator; never store it here).
- For local copy, serve via HTTP on localhost or HTTPS, not file://. Keep directory layout; see portability. Do not assume external services or HUIDU will work offline.

No registry secret, private access link or plaintext inventory is distributed. A preview does not establish physical LED health.
