# DCE — CI/CD и контролируемый выпуск

Автоматизация этапа G1 и read-only барьеров G2/G4/G5 (см. [release-protocol.md](release-protocol.md)). Никакая новая workflow не пишет в main, widgets или weather-data, не использует PAT/секреты и не обращается к поставщикам данных. Действующий production, расписание погоды и способ публикации GitHub Pages не меняются. GitHub Pages не запускает обычную branch-source публикацию при push с GITHUB_TOKEN; поэтому техническая проверка и подготовка артефакта отделены от утверждённого оператором коммита публикации.

## 1. DCE CI (автоматический)
Workflow: `.github/workflows/dce-ci.yml`. Push main/development, PR в эти ветки, manual dispatch; read-only.
1. JS syntax, Python AST, JSON parse, registry, пути локальных ресурсов/HTML, проверка alpha/beta/rc версий Atmosphere.
2. `node scripts/test-startup.cjs .`: детерминированное время, погода, кэш, отказ сети. Нет сетевых запросов.
3. `python3 scripts/test-release-gate.py`: положительный и отрицательные сценарии релизного барьера на синтетических Git histories.
 
Для успешного push в development последующий job Prepare staging artifact автоматически замораживает проверенный source SHA и текущий widgets baseline и сохраняет staging artifact (7 дней). Это не публикация; root и staging Git refs не меняются. Ручной prepare остаётся для повторной подготовки от нового baseline.

Результат "Source validation" — обязательная проверка G1. При fail/blocked не публиковать. Сам по себе PASS не означает визуальную или физическую приёмку. Для локального запуска: `python3 scripts/validate-repository.py .`, `node scripts/test-startup.cjs .`, `python3 scripts/test-release-gate.py`. Последний тест создаёт временные Git-репозитории, не меняет реальные refs.

## 2. DCE release gate (запуск вручную из main)
Workflow: `.github/workflows/dce-release-gate.yml`. Только main, три режима. [Actions](https://github.com/geometry8x8/geometry-widgets/actions). Inputs: точные 40-символьные commit SHA, не плавающие refs. Источник проверяется снова, перед стадией проверяется текущее состояние origin/widgets. Код и данные эфира не обновляются автоматически.
| Режим | Ввод | Результат |
|---|---|---|
| prepare | source_sha (точный исходник), baseline_sha (текущий widgets HEAD) | Stage artifact с исходными файлами и staging/release.json: версия, source SHA, предыдущий Pages SHA, digest корня, список всех release scope путей / blob SHA / mode. Не пишет в репозиторий |
| verify-staging | source_sha, baseline_sha, staging_sha (предложенный кандидат) | Проверяет одного parent на baseline, неизменность всех production/root и непредусмотренных путей, полное совпадение staging scope и манифеста |
| verify-production | source_sha, baseline_sha, staging_sha, candidate_sha (предложенный production commit) | Требует текущий widgets HEAD = staging_sha, неизменность staging и путей вне scope, побайтовое соответствие staging, корректный approval record. Без успешной проверки не публиковать |
 
Кандидатный commit должен быть доступен в Git до проверки, например отдельная временная ветка release-candidate/…; не обновлять widgets для проверки ещё не утверждённого production. Артефакт хранится 14 дней. В release scope входят Atmosphere 448×1344, 480×1200 и 480×1440, общие компоненты, assets, config, services, events и licenses. Независимые root-файлы вне scope защищены от изменения. При расширении scope — оценить всех потребителей общих модулей и адаптировать gate; никаких broad sync всего исходника в Pages.

## 3. Операционный порядок
1. Development commit → зелёный CI (G1).
2. Использовать автоматически подготовленный artifact из успешного development CI, если baseline всё ещё актуален; иначе запустить prepare с текущим baseline. Создать **один candidate commit, parent=baseline**, изменяющий только scope внутри staging/ и staging/release.json. Старые файлы scope, которых нет в манифесте, удалить только там; сохранить staging/index.html и вспомогательные файлы вне scope, production root и архив. Не выкладывать zip поверх всего widgets. Режим verify-staging на этом SHA должен дать PASS, затем authorised maintainer открывает PR в widgets и, после зелёного Publication candidate integrity, выполняет squash; проверить совпадение landed tree с кандидатом, новый точный staging SHA, Pages и staging lab; при неудаче дальше не идти.
3. G2/G3: staging lab, cold/warm, сеть, цикл эфира, аппаратная приёмка согласно риску; записать доказательства. G4: явное решение оператора для этого неизменного manifest/source/staging SHA.
4. Сделать **один production candidate commit, parent=staging_sha**: перенести тот же манифестированный scope из staging в корень (включая согласованные удаления только в scope), сохранить staging целиком, добавить `release/approval.json`. Проверить verify-production на candidate SHA до смены widgets HEAD. Пример записи (не реальное согласование):
```json
{
  "schemaVersion": 1,
  "version": "0.8.6-alpha",
  "sourceCommit": "FULL_SOURCE_SHA",
  "stagingCommit": "FULL_STAGING_SHA",
  "previousProductionCommit": "FULL_BASELINE_SHA",
  "manifestDigest": "SHA256_FROM_GATE_OUTPUT",
  "status": "approved",
  "approvedBy": "public operator role or account",
  "approvedAt": "YYYY-MM-DDTHH:mm:ss+06:00",
  "gates": {"G1":"pass","G2":"pass","G3":"pass","G4":"pass"},
  "evidence": ["actual CI run, staging check and physical acceptance references"]
}
```
Никогда не заполнять примерные значения или G3/G4 pass без доказательств/разрешения; JSON не доказывает личность согласовавшего. Техническая проверка связывает решение и точный артефакт, а не самостоятельно утверждает его.
5. При PASS оператор открывает PR в widgets, ожидает Publication candidate integrity и выполняет только согласованный squash одного commit. Проверить, что landed commit имеет ожидаемого parent и дерево кандидата; source main синхронизируется только согласованными файлами по release protocol. Если refs сдвинулись — остановиться и повторить gate от актуального baseline. Проверить Pages success и фактический эфир; при дефекте rollback новым коммитом, сохраняя staging и погодные данные.

## 4. Границы автоматизации
- Пока publication steps выполняются оператором, не workflow. Read-only workflow не обладает возможностью изменения refs; поэтому случайный запуск или тест не изменит эфир. Запрещено публиковать вручную в обход gate; **branch protection/обязательные PR status checks** пока не настроены. Это означает, что администратор технически может обойти регламент прямым push. Проверочный workflow установлен и испытан, осталось сделать check обязательным через правила GitHub. Не выдавать текущую автоматику за непреодолимую защиту.
- Не включать auto-deploy из development, auto merge, GITHUB_TOKEN push в Pages или хранение долгоживущего PAT. Погодный workflow независим.
- Нет автоматической физической приёмки или proof-of-play: обязательны Lab/оператор/HUIDU evidence. Стадийные тесты не меняют программы в HUIDU.

## 5. PR-барьер публикации (установлен, обязательность пока не включена)
`.github/workflows/dce-publication-pr.yml` и команда `release-gate.py verify-pr --base <actual-widgets-base> --candidate <PR-head>` установлены в widgets после изолированных GitHub smoke-тестов. Они не изменяют refs, Pages или HUIDU. Проверка Publication candidate integrity выполняется на PR в widgets, но пока не обязательна на уровне ruleset; она дополняет ручной release gate.

- Проверка классифицирует PR по точным Git-деревьям, а не названию: изменение только staging проходит verify-staging, изменение production — verify-production с фактическим staging SHA и approval. Один parent = актуальный base; пустой PR, смешанное обновление staging/production, чужие файлы, невалидный manifest, отсутствие approval и устаревший base отклоняются.
- Workflow проверяет только PR из этого репозитория, сверяет актуальные refs, запускает verifier с base commit (не исполняет кандидатный код), требует последний успешный push-run DCE CI для точного source SHA на main/development из GitHub Actions API. Нет contents:write, provider calls или deploy.
- При внедрении PR-механизма нужен linear history и одно-коммитный candidate; squash меняет commit SHA даже при идентичном дереве. Следующий production approval обязан ссылаться на фактический landed staging SHA, а post-merge gate проверяет идентичность дерева. Не использовать merge-коммит как staging SHA.
- **Осталось на уровне GitHub Settings**: включить правила обязательного PR и проверки Publication candidate integrity на widgets, Source validation на main, strict up-to-date, linear history/squash и запрет force-push/deletion. Не применять эти правила к weather-data. Настроить review для изменения workflow/проверочного кода; если есть независимый reviewer, требовать его approval, не создавать блокировку единственного администратора. Проверки GitHub Actions подтверждены на head SHA, поэтому подготовительные работы завершены. Изменения защиты требуют отдельной административной операции. PR check не является доказательством физической приёмки, а файл approval не удостоверяет личность сам по себе.
- Текущий срок жизни артефакта и HUIDU Hold/Refresh не меняются. Использовать PR + разделы 1–4; не делать прямое продвижение в обход проверки. Правила не обеспечивают защиту от владельца, который изменит настройки; сохранять ограниченные права, явное одобрение и контроль.

## 6. Аварийный rollback проверенного runtime
`python3 scripts/release-gate.py verify-pr --base <current-pages-sha> --candidate <rollback-candidate-sha>` автоматически распознаёт rollback по изменению `release/rollback.json`.
- Цель — только `previousProductionCommit` последнего применённого корректного approval, ancestor текущего Pages; действующий runtime обязан совпадать с этим утверждением. Для исторического 0.8.6-alpha trial без нового approval разрешён исключительно документированный снимок 0.8.5-alpha из release protocol, если текущий scope точно совпадает с опубликованным trial и история подтверждается. Новые версии не проходят через это исключение.
- Один commit на актуальный base, полный scope по blob SHA и mode восстанавливается из target; существующие staging, погодные данные, другие форматы, workflows и approval не изменяются. Предыдущий approval остаётся исторической записью, повторный rollback с устаревшим approval блокируется.
- PR-проверка exact-source CI для rollback заменяется проверкой уже утверждённого предыдущего baseline. Никакой новый runtime через rollback не допускается. Нужны явное одобрение оператора, причина, время, evidence; не подставлять вымышленные записи. Пример схемы (плейсхолдеры, не разрешение):
```json
{
  "schemaVersion": 1,
  "status": "approved",
  "fromCommit": "CURRENT_PAGES_SHA",
  "restoreCommit": "APPROVED_PREVIOUS_BASELINE_SHA",
  "approvedBy": "operator",
  "approvedAt": "YYYY-MM-DDTHH:mm:ss+06:00",
  "reason": "described incident",
  "evidence": ["actual incident and baseline record"]
}
```
Контроль после rollback: Pages success, реальный виджет и экран, статус данных; не откатывать weather-data, не делать force-push.

## 7. Непубликуемый интеграционный тест
`ci/publication-gate-test` — исторический непубликуемый тестовый fixture для GitHub PR check; восстанавливать под точным именем из проверенного архивного тега только при необходимости (см. [BRANCH-LIFECYCLE.md](BRANCH-LIFECYCLE.md)); runtime не привязан к GitHub Pages. Можно создать candidate PR только в неё. Проверять метаданные Pages/source перед любым тестом; не сливать test PR в widgets/main. Тестовая ветка и PR не подменяют G3/G4. Для будущего расширения форматов scope пересматривается при добавлении первого нового content widget, с тестом всех потребителей shared runtime; не включать prototype/diagnostics автоматически.

### Результаты инженерной приёмки 18.12.2026
| Проверка | Результат |
|---|---|
| Source CI и staging artifact, 23 unit tests | [PASS](https://github.com/geometry8x8/geometry-widgets/actions/runs/50259416303) |
| Staging PR, неизменный root, точный source CI | [PASS](https://github.com/geometry8x8/geometry-widgets/actions/runs/50259649780) |
| Rollback PR, реальный исторический baseline, синтетическая запись на sandbox | [PASS](https://github.com/geometry8x8/geometry-widgets/actions/runs/50259829619) |
| PR с лишним commit | [BLOCKED as expected](https://github.com/geometry8x8/geometry-widgets/actions/runs/50260034779): PR must be one commit on current Pages base |
| Установка исключительно служебных файлов в widgets | [ee0204a](https://github.com/geometry8x8/geometry-widgets/commit/ee0204a775e2033e60d719769782f8a0313519be), 140 старых файлов неизменны, только +workflow, +verifier, -obsolete importer |
| Pages после инженерной установки | [PASS](https://github.com/geometry8x8/geometry-widgets/actions/runs/50260208369) |
PR #1 и #2 закрыты без merge в production. Точные исходные вершины `ci/publication-gate-test` и `ci/publication-gate-candidate` зафиксированы в карте архивирования как воспроизводимые непубликуемые evidence; последняя содержит намеренно ошибочный тест. Не использовать их для эфира и не переносить синтетический approval/rollback record в widgets. Физическая приёмка не проводилась; runtime и погодный workflow не изменены. Дальнейшая работа над новыми форматами — development.

## Независимый Staging консоли (0.14.0-alpha)
`dashboard/console-release.json` задаёт отдельную версию консоли и закреплённую версию Atmosphere. Подготовка: `python3 scripts/release-gate.py prepare --isolated-console --source <SHA> --baseline <Pages SHA> --out <new-directory>`. Результат — только `staging/console/` с dashboard, копией scoped runtime и собственным release.json. Проверка: `verify-console-staging --source <SHA> --baseline <Pages SHA> --staging <SHA>`, либо стандартный `verify-pr --base <SHA> --candidate <SHA>`. PR классифицируется как staging и требует успешный точный source CI. Любые изменения вне нового префикса запрещены. Не заменяет существующую процедуру релиза эфирного runtime и не даёт разрешения на Production. Инженерное обновление gate на ветке widgets проводится отдельно, с проверкой неизменности runtime.
