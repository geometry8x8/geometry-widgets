# Winter Atmosphere v1.0.0 · 480 × 1200

Production URL: `?tz=6&mode=hybrid`. All styles in the old collection are retired; existing clock URLs still load Winter Atmosphere.

- mode: digital (default), analog, hybrid, random (chosen on load)
- tz: fixed UTC offset, e.g. 6, -5, 5:30
- lat / lon: optional coordinates; default Bishkek (42.8746, 74.5698) for UTC+6, otherwise local-hour fallback unless both coordinates supplied; incomplete or invalid coordinate pairs are discarded. Solar elevation < -6° = night, ≥12° = day; intermediate values are dawn/dusk according to solar time. These are approximate artistic lighting bands, not an official sunrise table.
- phase: auto (default), dawn, day, dusk, night; explicit phase only for review or deliberate fixed background.
- year: countdown target January 1 (default 2027); countdown hidden once target reached.
- preview=1: fixed demonstration time only, never use for live broadcast.
- Time: HTTPS UTC APIs, monotonic timer, periodic resync, no system clock fallback; hide time after 60 min without synchronization.
- Photos are currently CDN-hosted, not vendored. Plain background if photo load fails, with retry every 30 seconds. For operational rollout, store licensed optimized copies locally and test on HUIDU.

## Photo credits
- Рассвет: [Ivan Stepanov](https://unsplash.com/photos/snow-covered-trees-at-sunrise-in-a-winter-landscape-ToNWYC-TWXk) — [Unsplash License](https://unsplash.com/license)
- День: [Rounak Ghosh](https://unsplash.com/photos/snow-covered-mountains-and-forest-during-daytime-uOq37t5wIVg) — [Unsplash License](https://unsplash.com/license)
- Закат: [Max Böttinger](https://unsplash.com/photos/winter-landscape-with-snow-covered-trees-at-sunset-sbVaOt_Wh54) — [Unsplash License](https://unsplash.com/license)
- Ночь: [Master Unknown](https://unsplash.com/photos/a-snow-covered-forest-under-a-night-sky-filled-with-stars-tAcA0skf7CQ) — [Unsplash License](https://unsplash.com/license)

## HUIDU — первичная настройка

Создать отдельную программу HTML на всю поверхность: X=0, Y=0, W=480, H=1200. Протокол HTTPS. При отдельном выборе протокола вводить URL без `https://`. Пример для Бишкека:

```text
geometry8x8.github.io/geometry-widgets/widgets/480x1200/clock/?tz=6&mode=hybrid&lat=42.8746&lon=74.5698
```

Начальная настройка Hold: 10–15 секунд; Refresh: 60 секунд (проверить поведение прошивки). Перед массовой публикацией проверить один экран с рекламными программами в одном цикле. Не включать `preview=1`. При одинаковом разрешении и географической зоне можно использовать одну программу на нескольких поверхностях.
