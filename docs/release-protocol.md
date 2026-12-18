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

## Mandatory release gates (операционное правило от 18.12.2026)
Нормативное правило: изменённый runtime, общий компонент, конфигурация/ресурс, влияющие на картинку или выбор виджета, не публикуются сразу в production. Даже исправление «одной строки» проходит соответствующую риску проверку. Положительный автоматический тест необходим, но сам по себе не разрешает эфир. Источник, лаборатория и эфир используют отдельные состояния.
| Gate | Вход → выход | Обязательное подтверждение |
|---|---|---|
| G0 Development | Задача → commit в development/task branch | Baseline, область влияния (включая все потребители общего модуля), критерии, версия |
| G1 Testing | Commit → проверенный кандидат | Syntax, schema/version/asset/link checks, regression, failure modes, результаты CI/локальных тестов |
| G2 Staging | Проверенный кандидат → изолированный staging | Манифест source SHA, версии, хэши runtime; доказательство, что production root не менялся; smoke Test Lab, cold/warm, нормальные/граничные сценарии, performance |
| G3 Acceptance | Staging → принятый кандидат | При изменении эфирного поведения — релевантный физический тест HUIDU, включая цикл/повторный запуск, сеть и качество. Для существенных изменений/новых виджетов — длительный тест по чек-листу. Запись результатов с устройством/firmware; browser не заменяет физическую проверку |
| G4 Release Candidate | Принятый кандидат → замороженный набор файлов | Зафиксировать SHA/manifest, затронутые стабильные URL, прежний release baseline, план отката; получить явное согласование оператора именно этого кандидата |
| G5 Production | Одобренный RC → production | Публикуются те же проверенные runtime/ресурсы (хэши совпадают при переносе из staging в корень); повторно проверить refs, исключить чужие изменения, сохранить staging, weather-data и не затронутые виджеты |
| G6 Verification | Новый production → подтверждение либо rollback | Pages success, live smoke, контроль реального экрана; при регрессии немедленный откат к зафиксированному предыдущему release новым коммитом |

Состояния gate: pending/pass/fail/blocked; если нет доказательств — pending/blocked, если тест провален — fail; не трактовать незапущенное как pass. Исключения для runtime без G1–G5 не предусмотрены. После изменения проверенного runtime/ресурса/конфигурации кандидат теряет прежнее согласование, повторить затронутые gates. При невозможности выполнить приёмку оставить старый production. Документация без изменения runtime и регулярный weather-data snapshot идут вне этого процесса; изменение схемы/коллектора/TTL — через согласованный технический релиз. Аварийный rollback восстанавливает уже проверенный baseline, не является новым feature release.
Запись release: widget/format или manifest selector, version, source SHA, staging commit/tree, artifact manifest/hash, тесты и evidence, дата/согласовавший, предыдущий production SHA, production commit, post-deploy check. Не хранить внутренние ID/координаты или чувствительные данные в публичной записи.

### Техническое обеспечение: CI + read-only release gate
- CI без автоматической публикации: validate + test на каждом PR/изменении исходника; не обращаться к живым поставщикам в CI.
- Разделить staging и production операции. Проверять diff: staging job разрешён только для staging subtree; production — только согласованное изменение списка файлов/версий с release manifest и evidence. Скопировать проверенный artifact, а не собрать его заново после approval.
- По возможности настроить защиту main и widgets, обязательные проверки и процесс одобрения/публикации с ограничением write access. Учитывать, что staging и production сейчас в одной ветке widgets; одной проверки имени ветки для изоляции недостаточно. Не создавать ложной гарантии: до фактической настройки эти gates — установленный регламент, не автоматический запрет GitHub.
- Запрещён прямой авто-merge/auto-deploy development → production или auto-push импортера в корень production. Устаревший workflow `import-visual-assets.yml` удалён из main/development при очистке; ручной importer сохранён. Историческая копия в ветке widgets пока сохранена для неизменности публикации, её не запускать. Обновление weather-data остаётся независимым и не вызывает выпуск виджетов. Не менять существующие настройки публикации/Actions без проверки и отдельной задачи.

Автоматизация CI и read-only release gates добавлена в исходные ветки; порядок работы, точный artifact manifest и ограничения в [CI-CD.md](CI-CD.md). Обязательные branch rules пока не включены; workflow не выполняет push. Положительный результат gate не заменяет G3/G4.
