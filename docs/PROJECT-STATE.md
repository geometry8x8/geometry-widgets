# Current project state — authoritative status (L1)

Snapshot: 2026-12-27 (Asia/Bishkek). Exact release refs: [PROJECT-MANIFEST.json](../PROJECT-MANIFEST.json). Live release manifests override this snapshot.

## Status
- DCE Operations Console 1.1.0 approved and released through PRs #58, #59 and #60; isolated Production 720x360 and both consoles are pinned in the final Pages tree. One native Runtime per visible preview; Logo+ 448x1344 only, two CSS graphite supports between 448x192 and 448x1152; provisional dimensions. Other formats continuous LED.
- Director private URL and AES-GCM registry envelope unchanged by promotion. Registry reconciliation at original release: 37 active surfaces (23/12/2), 36 preview cards (Balykchy pair shares one), 20 supported surfaces, 17 unsupported resolutions; 2 dismantled IDs and 7 active rows without IDs excluded. Counts are historical reconciliation, not physical telemetry.
- Broadcast Runtime independently remains approved 0.9.2-alpha. Legacy Staging runtime 0.13.0-alpha remains pinned. Neither broadcast, main, legacy Staging nor weather collector was changed.
- Portable 1.1.0 snapshot is based on the exact published Pages tree, with static runtime scope and operational compatibility paths; no active workflows or engineering tests. Original 1.0.0 baseline retained in Git history. Branch path remains product/portable-1.0.0 for continuity. See PORTABILITY and published-file index.

- Atmosphere 720x360: визуал V3 согласован; кандидат RC.2 уточняет нижнюю зону, увеличивает отсчёт и прогноз, показывает имя рабочего провайдера в демо без фиктивной отметки обновления. Профиль 108 + 612 px, Runtime 0.13.0-alpha неизменен. Legacy Production остаётся 0.9.2-alpha. Для 720x360 — новый изолированный Production 0.13.0-alpha без изменения существующих путей; стабильная консоль формирует новые ссылки только после допуска. Физическая проверка всех трёх поверхностей подтверждена оператором в чате, отдельный выпуск согласован. Изолированный рабочий путь production/widgets/720x360/atmosphere/ после публикации; RC.2 сохраняется побайтно. G3 расширенной приёмки подтверждён оператором. Новые Production URL должны быть переключены оператором HUIDU; данные прошивки и длительности наблюдения отдельно не предоставлены.

## Evidence
- RC.2 source PR #54, [CI 52113281619](https://github.com/geometry8x8/geometry-widgets/actions/runs/52113281619), [exact source CI 52113935488](https://github.com/geometry8x8/geometry-widgets/actions/runs/52113935488), publication #55, [gate 52114603679](https://github.com/geometry8x8/geometry-widgets/actions/runs/52114603679), [Pages 52114661829](https://github.com/geometry8x8/geometry-widgets/actions/runs/52114661829). Operator reported all three physical surfaces working; independent device/firmware/24h evidence not supplied.
- Staging PR #45, exact-source CI [51815842929](https://github.com/geometry8x8/geometry-widgets/actions/runs/51815842929), publication gate [51816500345](https://github.com/geometry8x8/geometry-widgets/actions/runs/51816500345), Pages [51816576006](https://github.com/geometry8x8/geometry-widgets/actions/runs/51816576006) PASS; live light/dark browser geometry checked and operator accepted.
- Director PR #48, source PR #46 [CI 51820032436](https://github.com/geometry8x8/geometry-widgets/actions/runs/51820032436), exact-source [CI 51820670962](https://github.com/geometry8x8/geometry-widgets/actions/runs/51820670962), publication [gate 51821359676](https://github.com/geometry8x8/geometry-widgets/actions/runs/51821359676) and [Pages 51821413980](https://github.com/geometry8x8/geometry-widgets/actions/runs/51821413980) successful. Engineering-only PR #47 separately authorized; old runtime gate rejected bootstrap by design; updated gate verified new director release. Nine paths inside console/ changed; encrypted envelope hash unchanged.
- Synthetic protected browser CI: 37 records, wrong/missing key fail closed, all eight sections, no key or synthetic record in requests/storage, reload pass. Surface geometry 18 format/context/theme combinations; source PR 192 cycles/180265 ms soak. 36 release-gate tests. No real-key test required or performed at promotion. The original director 1.0.0 real-key validation counts remain historical.
- Physical dimensions of supports and gap unverified; preview is not proof of LED display. 24-hour actual-workstation observation not performed. No SLA or universal hardware acceptance claimed.
- Director rollback: exact previous tested source b2cc18b4ab6b6d7bbaf09d250eec4cd0ec489d3c with fresh current widgets baseline; preserve encrypted registry; publication gate verifies. No live rollback executed.

## Remaining operations
1. Observe actual workstation for 24h and record resource trends/failure/recovery; share only intended private capability link.
2. Reconcile approved inventory periodically (7 active rows without IDs); no invented surfaces.
3. Expand format support or change physical broadcast only on separate request/approval. 17 unsupported surfaces are catalog limitations.
4. Independent host migration and actual HUIDU acceptance require separate testing; not performed.
5. Temporary branches cleaned through explicitly approved archival procedure; consult live refs and tags, not the pre-cleanup audit.

Historical evidence: [archive index](archive/README.md). Historical root and legacy Staging copies remain pinned and may retain old labels. Main README corrected via PR #42; do not modify broadcast copies for a console-only release.

## Stable 1.1.0 release evidence
- Source b9d776aa4bde05caf5481f38fb26a31b920c5274 / CI 52141096305. PR #57: engineering-only gate. Production #58 (3eccdc15e6fdf10dbc91f93af0419b85480e5435), Staging #59 (571f3712a595dd53cd13bb664b324e5a7c1ce244), director #60 (b3777f517b9b57d807f7289610b1cdbff9fdce15); gate runs 52142283067 / 52142380317 / 52142438047 PASS. Final Pages run 52142496614. 160 protected existing blobs and encrypted registry unchanged; 60 accepted production files. Portable file index: 369 entries. No physical switch to new URL carried out by this release.
