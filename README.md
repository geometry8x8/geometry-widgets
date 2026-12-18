# GEOMETRY DCE — Dynamic Content Engine

Платформа динамических HTML-виджетов для цифровых рекламных поверхностей «Геометрии» (DOOH / HUIDU). Виджеты размещаются отдельно от корпоративного сайта, работают через GitHub Pages; отдельный сервер и платные источники данных не требуются.

## Начать работу
- [Текущее состояние и следующий шаг](docs/PROJECT-STATE.md) — актуальный контекст разработки.
- [AGENTS.md](AGENTS.md) — обязательный рабочий маршрут ИИ и разработчика.
- [Реестр виджетов (JSON)](docs/widget-registry.json) — состав, разрешения, статус, входные файлы, лаборатории.
- [Архитектура и карта кода](docs/ARCHITECTURE.md) — что менять для конкретной задачи.
- [Стандарт инженерной работы](docs/ENGINEERING.md) — код, проверки, производительность, документация.
- [Аудит репозитория](docs/repository-audit-20261218.md) — кандидаты на очистку, технический долг.

## Виджеты и инженерные инструменты
| Назначение | Разрешение | Статус | Ссылка |
|---|---|---|---|
| Logo+ Atmosphere | 448×1344 | Основной виджет, контролируемая эксплуатация (alpha) | [Документация](widgets/448x1344/atmosphere/README.md) · [Test Lab](https://geometry8x8.github.io/geometry-widgets/widgets/448x1344/atmosphere/test-lab.html) · [Staging Lab](https://geometry8x8.github.io/geometry-widgets/staging/widgets/448x1344/atmosphere/test-lab.html) |
| Winter Atmosphere Clock | 480×1200 | Сохранённый ранний тестовый виджет | [Документация](widgets/480x1200/clock/README.md) · [Демо](https://geometry8x8.github.io/geometry-widgets/widgets/480x1200/clock/?tz=6&mode=random&preview=1) |
| HUIDU Diagnostics | 384×1152 | Инженерный инструмент, не эфирный контент | [Диагностика](https://geometry8x8.github.io/geometry-widgets/widgets/384x1152/diagnostics/) |

[Публичная галерея](https://geometry8x8.github.io/geometry-widgets/) содержит демонстрации; использовать **рабочий URL** виджета без тестовых параметров. Локальный часовой пояс, геоданные и бренд задаются по реальной поверхности; точные данные внутренних объектов здесь не публикуются.

## Эксплуатация
- [HUIDU Logo+ — настройка эфира](docs/logo-plus-deployment.md) (первичный пилот, применить текущие уточнения из PROJECT-STATE).
- [Приёмка на контроллерах](docs/huidu-acceptance.md).
- [Публикация staging, production и откат](docs/release-protocol.md).
- [Погодные данные](licenses/weather-data.md) · [визуальные ресурсы](licenses/atmosphere-assets.md) · [библиотека фотографий](licenses/visual-library.md).

Ветки: `main` — утверждённый исходник; `development` — разработка; `widgets` — GitHub Pages (production + staging); `weather-data` — автоматически обновляемый JSON. Архивный baseline указан в PROJECT-STATE. Текущая эксплуатационная версия не означает завершённую аппаратную приёмку.
