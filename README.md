# GEOMETRY DCE — Dynamic Content Engine

Платформа динамических HTML-виджетов для цифровых рекламных поверхностей «Геометрии» (DOOH / HUIDU). Виджеты размещаются отдельно от корпоративного сайта, работают через GitHub Pages; отдельный сервер и платные источники данных не требуются.

## Начать работу
- [Текущее состояние и следующий шаг](https://github.com/geometry8x8/geometry-widgets/blob/development/docs/PROJECT-STATE.md) — актуальный контекст разработки.
- [AGENTS.md](https://github.com/geometry8x8/geometry-widgets/blob/development/AGENTS.md) — обязательный рабочий маршрут ИИ и разработчика.
- [Реестр виджетов (JSON)](https://github.com/geometry8x8/geometry-widgets/blob/development/docs/widget-registry.json) — состав, разрешения, статус, входные файлы, лаборатории.
- [Архитектура и карта кода](https://github.com/geometry8x8/geometry-widgets/blob/development/docs/ARCHITECTURE.md) — что менять для конкретной задачи.
- [Стандарт инженерной работы](https://github.com/geometry8x8/geometry-widgets/blob/development/docs/ENGINEERING.md) — код, проверки, производительность, документация.
- [Аудит репозитория](https://github.com/geometry8x8/geometry-widgets/blob/development/docs/repository-audit-20261218.md) — кандидаты на очистку, технический долг.

## Виджеты и инженерные инструменты

**Logo+ — только 448×1344:** верхний кабинет 448×192 физически отделён от основной части 448×1152. Один логический кадр 448×1344; физический зазор не входит в видеопоток. Остальные разрешения — цельные LED-экраны. Актуальная инженерная документация и AI-контекст находятся в [development](https://github.com/geometry8x8/geometry-widgets/tree/development); `main` сохраняет утверждённый исходник эфира.

| Назначение | Разрешение | Статус | Ссылка |
|---|---|---|---|
| Logo+ Atmosphere | 448×1344 | Основной виджет, контролируемая эксплуатация (alpha) | [Документация](https://github.com/geometry8x8/geometry-widgets/blob/development/widgets/448x1344/atmosphere/README.md) · [Test Lab](https://geometry8x8.github.io/geometry-widgets/widgets/448x1344/atmosphere/test-lab.html) · [Staging Lab](https://geometry8x8.github.io/geometry-widgets/staging/widgets/448x1344/atmosphere/test-lab.html) |
| LED Atmosphere | 480×1200 | Контролируемая эксплуатация (alpha) | [Документация](https://github.com/geometry8x8/geometry-widgets/blob/development/widgets/480x1200/atmosphere/README.md) · [Виджет](https://geometry8x8.github.io/geometry-widgets/widgets/480x1200/atmosphere/) · [Staging Lab](https://geometry8x8.github.io/geometry-widgets/staging/widgets/480x1200/atmosphere/test-lab.html) |
| LED Atmosphere | 480×1440 | Контролируемая эксплуатация (alpha) | [Документация](https://github.com/geometry8x8/geometry-widgets/blob/development/widgets/480x1440/atmosphere/README.md) · [Виджет](https://geometry8x8.github.io/geometry-widgets/widgets/480x1440/atmosphere/) · [Staging Lab](https://geometry8x8.github.io/geometry-widgets/staging/widgets/480x1440/atmosphere/test-lab.html) |

[Публичная галерея](https://geometry8x8.github.io/geometry-widgets/) содержит ссылки на виджет и лаборатории; использовать **рабочий URL** виджета без тестовых параметров. Локальный часовой пояс, геоданные и бренд задаются по реальной поверхности; точные данные внутренних объектов здесь не публикуются.

## Эксплуатация
- [HUIDU Logo+ — настройка эфира](docs/logo-plus-deployment.md) (первичный пилот, применить текущие уточнения из PROJECT-STATE).
- [Приёмка на контроллерах](docs/huidu-acceptance.md).
- [Публикация staging, production и откат](docs/release-protocol.md).
- [Погодные данные](licenses/weather-data.md) · [визуальные ресурсы](licenses/atmosphere-assets.md) · [библиотека фотографий](licenses/visual-library.md).

Ветки: `main` — утверждённый исходник; `development` — разработка; `widgets` — GitHub Pages (production + staging); `weather-data` — автоматически обновляемый JSON; `product/portable-1.0.0` — переносимый комплект. Архивный baseline указан в PROJECT-STATE. Текущая эксплуатационная версия не означает завершённую аппаратную приёмку.
