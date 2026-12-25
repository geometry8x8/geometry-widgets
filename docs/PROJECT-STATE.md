# Current project state — authoritative status (L1)

Snapshot: 2026-12-25 (Asia/Bishkek). Release baseline and exact refs: [PROJECT-MANIFEST.json](../PROJECT-MANIFEST.json). State is a snapshot, not live telemetry. Director 1.0.0 remains deployed until the explicitly accepted 1.0.2 director promotion completes. See published release manifest for live deployment.

## Status
- DCE Operations Console 1.0.0: released, available for directors; working registry encrypted at rest and automatically loaded via private URL. Staging Console 1.0.2 deployed and operator accepted; other Staging/runtime paths preserved. Production Atmosphere independently remains approved alpha 0.9.2-alpha.
- Registry reconciliation at release: 37 active surfaces (Bishkek 23 / Cholpon-Ata 12 / Balykchy 2); 36 preview cards (two Balykchy surfaces share one), 20 supported surfaces, 17 unsupported resolutions. 2 dismantled IDs and 7 active records without IDs excluded. Aggregate snapshot only; don't infer actual broadcast health.
- Surface geometry correction 1.0.1 was deployed via PR #43 (Pages run 51813716900); 1.0.2 was deployed via PR #45 (Pages 51816576006) and accepted by the operator, adding two CSS frame bars: Logo+ 448x1344 split preview, other formats continuous LED. Director 1.0.0 and portable baseline remain unchanged pending scoped stable promotion. Maintain published branches/URLs; new functionality only under separately approved scope.
- Product distribution: separate non-publishing branch based on exact Pages tree; static root, Staging compatibility copy, Console, release metadata and operational dependencies. Source CI and historical evidence retained in the engineering repository; no product version bump. See PORTABILITY.

Branch lifecycle: [policy and 25 Dec audit](BRANCH-LIFECYCLE.md). Five permanent refs are the target; the audit is pre-cleanup evidence, with exact archive targets and live-ref verification required. Repository maintenance does not constitute a product release.

## Evidence (original release, not newly rerun)
- [PR #38](https://github.com/geometry8x8/geometry-widgets/pull/38) merged; [exact-source CI](https://github.com/geometry8x8/geometry-widgets/actions/runs/51647673013), [publication gate](https://github.com/geometry8x8/geometry-widgets/actions/runs/51648457217), [Pages deploy](https://github.com/geometry8x8/geometry-widgets/actions/runs/51648539389) PASS. RC.7 [CI](https://github.com/geometry8x8/geometry-widgets/actions/runs/51642071088) and [Pages](https://github.com/geometry8x8/geometry-widgets/actions/runs/51642998560) PASS.
- Original CI: 35 release-gate tests, synthetic 1000 surfaces/20 cities, 16/16 visible mounted; 180120 ms soak, 188 cycles, heap 3.30→4.46 MB, DOM 2144→2144, listeners 122→122; pending/subscriptions/errors=0 idle. These are synthetic, not SLA or physical acceptance.
- Live Chrome 25 Dec: without key refused, 0 cards; correct key 37 surfaces/36 cards/17 unsupported, 8 sections, iframe=0, overflow=false, errors=0, no manual import. Earlier live acceptance covered both themes and viewport exact mount. Current report does not repeat private key or registry.
- 24h real workstation observation NOT performed. Hardware HUIDU acceptance coverage is separate from console and not proven for all physical panels; operator reports existing deployment works. No claim of full 24h or universal device coverage.
- First director rollback: disable console/ only via approved PR and disable manifest; synthetic gate exercised, no live rollback. Prior production/Stage baselines retained.

## Remaining operation, not release blockers
1. Operator shares private link only with intended recipient; observe on actual workstation for at least 24h, record resource trends/failure/recovery.
2. Periodically reconcile approved source 03, encrypt updated inventory; do not invent IDs or create dummy surfaces. 7 active rows without IDs need reconciliation.
3. Expand format support only on request, separately from stable console. 17 unsupported surfaces are catalog limits, not failures of physical devices.
4. Optional administrative branch rulesets: PR/verifier exists; mandatory protection not configured at baseline. Do not enable or alter without authorization.
5. Independent hosting migration requires endpoint rebinding and acceptance; not performed here.

Historical detailed evidence (including superseded plans): [archive index](archive/README.md). Never read old state as current.

1.0.1–1.0.2 scope: published historical copies in main, root Pages, legacy staging/widgets, director console and portable 1.0.0 may retain old Logo+ labels. Do not mutate these pinned copies as part of Staging Console correction. After acceptance, refresh portable and obtain approval for any separately scoped live publication. Main README classification was corrected by PR #42. Rollback 1.0.2: restore only staging/console/ from exact 1.0.1 publication 4d2b20b372c37b237cc198d5ee949b3d339d9228 through the publication gate; do not reset widgets.
