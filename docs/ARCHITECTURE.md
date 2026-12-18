# GEOMETRY DCE — архитектура и карта кода

Актуальная компоновка по аудиту 18.12.2026. Статус и версия: [PROJECT-STATE.md](PROJECT-STATE.md); состав: [widget-registry.json](widget-registry.json).

## Система
```
Внутренний реестр поверхностей → оператор → параметризованный HTTPS URL → HUIDU
                                                               ↓
                                  GitHub Pages (widgets) → HTML + CSS + JS + assets
                                                               ↓
UTC HTTPS → services/time → trusted time → rules/player ← static weather snapshot
                                              ↓                        ↑
                                    clock + scene + Canvas          weather-data
                                                                       ↑
                            config/weather-zones.json → Actions → MET Norway
```
Код работает на контроллере/в WebView, не хранит базу инвентаря и не управляет программами HUIDU. GitHub Actions — периодический сбор, не постоянный сервер. Weather model = прогноз, не показание локальной метеостанции. GitHub Pages, raw GitHub и внешние API времени — реальные внешние зависимости, даже если собственный сервер отсутствует.

## Структура исходника (main / development)
| Путь | Ответственность / когда читать |
|---|---|
| `widgets/<width>x<height>/<id>/` | Точка входа каждого разрешения, специфичная разметка, README, лабораторные страницы текущего виджета |
| `core/atmosphere-player.js` | Оркестрация: параметры URL, загрузка/кэш конфигов, запуск сервисов, сцена, погодные поля/прогноз, рендер DOM, диагностика. Большой и плотный по стилю; делить постепенно только в отдельном рефакторинге |
| `core/atmosphere-rules.js` | Локальная дата, часовой пояс, солнце, сезоны, активные события, countdown, выбор русской формы существительного по числу; логика без I/O |
| `components/atmosphere/player.css` | базовая компоновка 448×1344, общий визуальный стиль, разделение бренда и сцены |
| `widgets/480x1200/atmosphere/layout.css`, `scripts/generate-atmosphere-480.py` | Общие стили для ширины 480 px и генерация страниц и лабораторий для пяти и шести кабинетов 480×240 |
| `components/atmosphere/effects.js`, `fireworks.js` | Canvas, частицы, профили FPS, адаптация, XYZ-проекция и салют |
| `components/clock/segment.js` | Сегментные цифры по lit bounds, межсимвольный интервал, оптическая центровка |
| `services/time/index.js` | HTTPS UTC, резервный источник, RTT, performance.now(), holdover, sync/retry |
| `services/weather/snapshot.js` | Зона 0.05°, выбор/валидность модели, localStorage, сетевой интервал, метрики |
| `services/weather/normalize.js`, `icons.js` | Нормализованные погодные состояния, подписи, day/night, составные иконки. icons.js ~149.5 KB: содержит base64, читать только нужные функции |
| `services/visual/scene-selector.js`, `lighting.js`, `depth-field.js`, `volume.js` | Выбор утверждённых сцен, solar grading, приближённое Z-поле и маски облаков/тумана |
| `config/atmosphere.json` | Версия, профиль layout, defaults, сцены/fallback, пути, эффекты, сети, TTL. Изменить версию при любом изменении кэшируемой конфигурации |
| `config/locales/ru.json` | Подписи, формы единиц отсчёта и названия месяцев/состояний |
| `config/weather-effects.json` | Сопоставление погодных символов и эффектов |
| `config/weather-zones.json` | Укрупнённые клетки для коллектора; не передавать закрытый реестр инвентаря |
| `events/registry.json` | Праздники: id, region, enabled, priority, recurrence, phases start/end, scene, countdown/effect. Новые сцены и тексты добавлять отдельно |
| `brands/<id>/brand.json`, logo*.svg | Бренд-метаданные и утверждённые ресурсы; верхний кабинет не наследует фон |
| `assets/backgrounds/kgz/` | prototype — закреплённая ёлка и fallback; imported — WebP, каталог и сведения об авторстве; candidates — вход импорта; depth-profiles — геометрия |
| `assets/weather-icons/`, `assets/effects/` | Переиспользуемые иконки и текстуры |
| `services/diagnostics/test-model.js`, `config/test-scenarios.json` | Модель инженерной диагностики/приёмки и сценарии Test Lab |
| `scripts/test-startup.cjs` | Детерминированный Node VM тест времени, кэша, погоды, отсутствия сети; не тест физического рендера |
| `scripts/collect-weather.py`, `.github/workflows/weather-snapshot.yml` | Сбор → нормализация → атомарная запись → weather-data; TTL, заголовки, backoff |
| `scripts/import-visual-assets.py` | Ручной импорт кандидатов с метаданными лицензии в development; автоматический workflow с direct push удалён из исходных веток. Ресурсы проходят review и release gates |
| `licenses/`, `docs/` | Атрибуция, нормативы, текущее состояние, свидетельства и история |
| `index.html`, `.nojekyll` | Публичная галерея, статическая публикация без Jekyll |

### Зависимости и контракты
- URL → валидированный geo/timezone/locale/brand/quality → конфиг → сервисы → модель состояния → представление. Тестовые параметры обязаны работать только в явно обозначенном preview, диагностика не является эфирной информацией.
- Никаких hardcoded локаций конкретных поверхностей в коде. Погода — только из выбранной клеточной записи и в рамках TTL (check ≤6 h, model ≤12 h); момент UTC служит для проверки. Пустой/устаревший snapshot означает неизвестно, не «солнце».
- JSON имеет независимый schemaVersion, изменения с совместимостью или явно описанной миграцией; структура URL и путей — внешние контракты. Cache keys config versioned и разделены staging/live; weather cache по клетке отдельно. Версия JSON-схемы не равна версии релиза.
- Новый формат добавлять через `widgets/<W>x<H>/<id>/`, reuse модулей при совместимом контракте и отдельным layout. Не копировать целиком текущий player/сервисы для каждого формата. Не переносить активные URL ради эстетики дерева.

## Лаборатория: сейчас и целевое развитие
Сейчас основной интерфейс — `widgets/448x1344/atmosphere/test-lab.html` и test-lab.js; узкие clock/weather/weather-icon/visual/fireworks labs — полезные тестовые поверхности. `preview=1` использует синтетический сценарий, `diagnostics=1` показывает метрики; `DCEInspect` доступен при diagnostics. Проверка iframe и эмуляция цикла не равны физическому воспроизведению. Все существующие адреса оставить.

Целевая архитектура (пока план, не новые файлы): общий `lab/` shell с выбором id + формата, реестр manifest с capability flags (геоданные, время, погода, праздники, диагностические метрики), адаптер каждого виджета для сценариев и URL, единый экспорт формата приёмки, widget-specific панели. Загружать только выбранный виджет, не запускать все iframe одновременно; исходный Test Lab сначала подключить как адаптер, затем сохранять совместимую точку входа/редирект. Registry в docs — стартовая карта для человека и ИИ, не подключён к текущему runtime; публичный машиночитаемый manifest для lab формировать отдельно при реализации.
Конструктор для сотрудников — отдельный будущий контур, который выбирает шаблоны, проверяет типы/размеры объектов, данные и сроки событий, формирует валидную конфигурацию/URL, предпросмотр и управляемое утверждение. Не совмещать свободный ввод конструктора с production-кодом.

## Композиция виджетов по одной постоянной ссылке
Целевой контур: одна точка входа на разрешение (например `widgets/448x1344/`) → параметр `widget=<id>` или `widget=random` → runtime manifest с допустимым списком → selector → один player на весь показ. HUIDU Cloud определяет длительность, refresh и ленту; DCE не устанавливает duration и не переключает тип внутри слота. Пока не реализовано; существующие прямые URL неизменны. Подробнее: [COMPOSITION.md](COMPOSITION.md).

## Где искать ответ
| Задача | Первые файлы |
|---|---|
| Изменить цвет/размер/позицию | player.css, index.html виджета, layout config |
| Часы/точность/дата | segment.js, rules.js, time/index.js, ru.json |
| Погода отсутствует | URL → weather-zones.json → status/TTL weather.json → snapshot.js → diagnostics |
| Фон/праздник | atmosphere.json, events/registry.json, catalog.json, scene-selector.js, depth-profiles.json |
| Эффект осадков/салют | weather-effects.json, normalize.js, effects.js/fireworks.js |
| Ссылка в HUIDU | PROJECT-STATE + logo-plus-deployment + Test Lab; закрытый реестр поверхности |
| Оптимизация старта | atmosphere-player.js, snapshot.js, test-startup.cjs, startup-optimization.md |
| Публикация, откат | release-protocol.md, PROJECT-STATE.md; сравнить фактические Git refs |
