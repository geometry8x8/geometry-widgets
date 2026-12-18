# GEOMETRY DCE — актуальное состояние проекта

**Срез: 18.12.2026 (Asia/Bishkek).** Обновлять при смене статуса, релиза, архитектурного решения, приёмки или следующего шага. Не превращать в журнал всех коммитов. Состав: [widget-registry.json](widget-registry.json).

## Где остановились
- Production: Atmosphere 0.9.1-alpha на 448×1344, 480×1200 и 480×1440. Исправлено согласование дней, часов и минут с числом, сохранены ведущие нули, ширина колонок стабильна. Оператор подтвердил проверку всех трёх форматов на HUIDU и согласовал выпуск 18.12.2026. [PR выпуска](https://github.com/geometry8x8/geometry-widgets/pull/13). Полные измерения, длительность прогона и прошивки не зафиксированы.
- Геометрия: 480×1200 — пять кабинетов, 480×1440 — шесть кабинетов по 480×240, один из которых выделен под логотип. История предыдущих выпусков: [PR #5](https://github.com/geometry8x8/geometry-widgets/pull/5), [PR #9](https://github.com/geometry8x8/geometry-widgets/pull/9).
- Дизайн Logo+ одобрен оператором/Адилетом: верх 448×192 только логотип, основной экран 448×1152; 5 стилей времени (в эфирном профиле segment), дата с годом, погода и прогноз на два дня, компактный источник/время обновления, сезонная сцена, эффекты осадков/света, оригинальная ёлка Адилета. Countdown 1–31 декабря; ёлка 1 декабря–15 января включительно; салют 1 января 00:00–01:00 по локальному времени. Иные праздники предусмотрены реестром, пока выключены.
- Лаборатория текущего виджета работает: сценарии, диагностические показатели, отдельные проверки часов, иконок, погоды, фонов, салюта, генератор URL, локальная запись и экспорт приёмки. В будущем универсальная оболочка для всех виджетов, не замена действующей лаборатории сейчас.

## Релиз и окружения (Git-аудит)
| Ref | Роль / состояние на момент аудита до документационных коммитов |
|---|---|
| main | `fec5a4d05ebcd34bf5b513429a71d9c3556a4428` — утверждённый trial |
| development | `1c8ad02bb372c4b428a9e7d26db23a6f71d2f59f` — 0.8.6-alpha; runtime совпадает с main, история разошлась |
| widgets | `ada362e1ca6112e7fb37966c1feed6c87c9f0fe9` — корень совпадал с main, staging — 0.8.6-alpha |
| production/v0.8.5 | `77c210317ca4eee3efa540abae52df5a8ebae255` — предыдущий baseline, сохранённая ветка, не перемещать |
| weather-data | Автогенерируемые README.md и weather.json, изменяется независимо |

Выпуск 0.9.0-alpha: исходник `92a44ce029c64c432539c2cb0e37b79617ed151b`, staging `7bc14073277adf174d100a26ea5d60fbfe550004`, публикация `9cb34e7e04994a496159170da162ad6d38c03097`, предыдущий production для отката `70434682591e04f210f83da29c905cf7de99ff00`. [Проверка PR](https://github.com/geometry8x8/geometry-widgets/actions/runs/50270697704).

Выпуск формата 480×1440: исходник `6112b7594327afc34a9801613e5d510766176c09`, staging `f070d9675d4967a36f0e6fd55f4c2b657663fdbd`, публикация `0873931f9fa142297f1c23b39fcdfbe7f6515bfa`, предыдущий production для отката `13fc7591ebc044d072413bce0fa376eee1a55330`.

Выпуск 0.9.1-alpha: исходник `b45962d85574010431f9a785c7f859ff0a1db93e`, staging `5f5c6222e4805426102b2ff7fa0d6e7371a69a40`, публикация `9107177600b47bf14d49b41d278b0d9152b6a4b2`, предыдущий production для отката `0873931f9fa142297f1c23b39fcdfbe7f6515bfa`. [Проверка PR](https://github.com/geometry8x8/geometry-widgets/actions/runs/50337679137).

Версия runtime — `config/atmosphere.json.version` плюс согласованные JS/HTML/Lab cache tokens. Доказательство утверждения: [trial 17.12](production-v0.8.6-alpha-trial-20261217.md). Последующее изменение только документации в main/development не означает новый runtime или публикацию; SHA фактических веток проверять перед изменениями. Staging manifest относится к своей проверке, а не к разрешению эфира. Не сливать разошедшиеся ветки вслепую.

## Рабочие контракты
- Эфирные пути после `https://geometry8x8.github.io/geometry-widgets/`: `widgets/448x1344/atmosphere/`, `widgets/480x1200/atmosphere/` и `widgets/480x1440/atmosphere/`; стабильный query: lat, lon, alt (опционально), azimuth (опционально), tz (IANA, например Asia/Bishkek), location (город), clock=segment, quality=max, brand=geometriya, region=kgz. URL целиком формировать из внутреннего реестра поверхности; не вставлять данные в публичные docs. Имя HUIDU: `WGT-<Width>x<Height>-ATMOSPHERE-<SurfaceID>`.
- HUIDU: отдельная полноэкранная программа в нативном разрешении поверхности, X=0/Y=0, HTTPS, Hold 10 с, Refresh 120 с, desktop, без дополнительного масштабирования/компенсации; проверять соответствие прошивке и реальному экрану. Не смешивать рекламные области ради виджета. Без preview, diagnostics, at, weather, light и других тестовых override в эфире.
- MET Norway: 6 существующих укрупнённых клеток 0.05° в config/weather-zones.json. Действительные координаты управляют светом/временем в URL, погодные данные выбираются по клетке и её представительному altitude. Новые регионы/клетки добавляются до развёртывания; автоматического импорта закрытого инвентаря нет.
- Actions проверяет :10/:40; обращение к MET не раньше 60 мин по клетке с учётом заголовков и блокировок источника; клиент читает общий JSON раз в 5 мин, retry 60 с. Не отправляет запросы в MET. Проверка не равна гарантированному обновлению. Время — внешние UTC HTTPS источники + monotonic holdover; без подмены системным временем. Если достоверных данных нет, скрывать, не подставлять демонстрационные.

## Доказательства / незакрытые задачи
- [Симуляция старта](startup-optimization.md) и [браузерная проверка](startup-browser-check-20261217.md) от 17.12: повторный браузерный старт ~589–736 мс; не измерение LED. Цель ~300–500 мс, не достигнута по имеющимся измерениям. Физические холодный/тёплый старт, 10-секундные циклы, 24 ч, сеть/офлайн и оба контроллера ещё требуют записи.
- 18.12 при аудите последний видимый запуск weather-snapshot: [50211325420](https://github.com/geometry8x8/geometry-widgets/actions/runs/50211325420), 08:41 местного времени, success, 6 клеток status ok; между последними запусками наблюдаются многочасовые интервалы. Это снимок проверки, не SLA. Следить за freshness, не уменьшать период произвольно.
- Реалистичные фазы пока реализованы художественным grading, не полноценным набором реальных фото рассвета/дня/заката/ночи. 2.5D Canvas — перспективная визуализация, не физическая volumetric simulation. Spring-02 исключена из автоматического выбора; оригинальная ёлка закреплена. Утверждение визуалов оператором зафиксировано, атрибуцию сохранять.
- Ветка не защищена политикой GitHub; CI, read-only release gate и проверенный PR workflow установлены (см. [CI-CD.md](CI-CD.md)). Устаревший workflow импорта с direct push удалён из исходных веток и ветки публикации, ручной importer сохранён. Осталась отдельная административная операция — включить rulesets, не затрагивая weather-data.

## Новые обязательные решения от 18.12.2026
- Runtime изменения проходят G0–G6: разработка, автоматические/функциональные проверки, staging, физическая приёмка при изменении эфирного поведения, freeze RC и явное одобрение, production, постпроверка/откат. См. [release-protocol.md](release-protocol.md). CI и read-only release gates реализованы; branch protection пока не включена; действующий runtime не изменён.
- Уточнён контракт: одна постоянная точка входа на разрешение; `widget=<id>` — всегда один конкретный виджет, `widget=random` — один случайный совместимый эфирный виджет на новый показ. Hold/Refresh задаются в HUIDU Cloud, никакой продолжительности/переключения внутри слота в DCE. Целевой контракт, пока не реализован; [COMPOSITION.md](COMPOSITION.md). Существующие прямые URL сохраняются, lifecycle HUIDU измерить.

## Очистка исходников 18.12.2026
Удалён старый importer workflow из main/development (без изменений weather-data или Pages); ручной importer оставлен. В development удалён подтверждённый orphan `assets/backgrounds/kgz/imported/new-year-01.webp`; main и widgets сохраняют файл до визуальной проверки staging и отдельного утверждения. Синтаксис JS/Python, JSON и Node VM regression — PASS; аппаратного теста не проводилось. См. [аудит](repository-audit-20261218.md).

## Следующий шаг (приоритет)
1. Не менять рабочие ссылки и функциональность. Оформить результаты реальной эксплуатации 0.8.6-alpha: измерения старта, диагностика, 10-секундный эфир, сеть, 24-часовой тест по [чек-листу](huidu-acceptance.md), затем решить статус релиза.
2. Отдельно включить обязательную защиту веток, когда доступно управление настройками; подготовка и интеграционные проверки PR-барьера завершены. Очистка legacy asset в development не требует немедленного переноса в эфир; любые публичные удаления по [реестру аудита](repository-audit-20261218.md) проходят release protocol.
3. Переходить к разработке нового формата/виджета в development, не ожидая изменения действующего production. Проверка HUIDU lifecycle нужна до включения random; при втором виджете расширить release scope, реестр и лабораторию. Не строить универсальный конструктор раньше понятных требований.

## CI/CD — этап 18.12.2026
Добавлены DCE CI и DCE release gate, локальная static/dependency/version проверка, Node VM regression и 7 синтетических Git release gate тестов — PASS. Новый release gate read-only: артефакт, exact SHA/tree/approval verification; не меняет refs. Первый CI успешно завершён в [development](https://github.com/geometry8x8/geometry-widgets/actions/runs/50253630456) и [main](https://github.com/geometry8x8/geometry-widgets/actions/runs/50253724784). Добавлена автоматическая подготовка staging artifact после зелёного CI development (read-only). Branch protections пока не настроены; публикация оператором только после положительного gate и физической приёмки. См. [CI-CD.md](CI-CD.md). Production, staging, weather-data, HUIDU не изменены.

## PR-барьер и rollback — инженерная работа завершена 18.12.2026
23 синтетических Git gate теста и [source CI/artifact](https://github.com/geometry8x8/geometry-widgets/actions/runs/50259416303) — PASS. Реальный изолированный PR staging [PASS](https://github.com/geometry8x8/geometry-widgets/actions/runs/50259649780), rollback [PASS](https://github.com/geometry8x8/geometry-widgets/actions/runs/50259829619), многокоммитный candidate [BLOCKED as expected](https://github.com/geometry8x8/geometry-widgets/actions/runs/50260034779). Тестовые PR закрыты; ветки ci/publication-gate-test и ci/publication-gate-candidate содержат только инженерное evidence, не эфир. В widgets установлен read-only PR check [ee0204a](https://github.com/geometry8x8/geometry-widgets/commit/ee0204a775e2033e60d719769782f8a0313519be); 140 исходных файлов, включая runtime, все лаборатории, staging и weather workflow, неизменны; удалён старый importer workflow. [Pages build/deploy](https://github.com/geometry8x8/geometry-widgets/actions/runs/50260208369) — PASS. Правила GitHub пока не enforced, обязательность check не активирована; код проверен и установлен. Следующие новые форматы — только development. [CI-CD.md](CI-CD.md) — детали и оставшаяся настройка.
