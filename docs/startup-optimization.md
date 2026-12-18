# 0.8.6-alpha startup optimization — staging only

> Историческая запись этапа; статус и эксплуатационные параметры на сегодня проверять по актуальному состоянию. [Актуальное состояние проекта](PROJECT-STATE.md).
## Changes
- Prefetch standard configuration JSON files concurrently; deduplicate within each boot, use authoritative paths from atmosphere.json. Same-version immutable config and brand metadata are read from the isolated versioned cache first; cache miss/error falls back to network.
- Every config change must bump the release version and all references. Do not edit immutable versioned config in place. The weather cache, its freshness checks, collector and time service remain unchanged.
- Schedule a render on validated weather arrival, instead of waiting for the next seconds tick. Trusted time remains mandatory.
- Show the first loaded background without opacity transition; existing later transitions remain. Reuse timezone formatter and aggregate the two forecast days in a single pass.
- Startup diagnostic marks in milliseconds from navigation: configReady, clockReady, weatherReady, forecastReady, backgroundReady (image load, not measured LED pixels), logoReady. Lab saves recent marks in exported records.
## Deterministic regression
Run from the source tree: node scripts/test-startup.cjs .
Compare against checked-out 0.8.5 source: node scripts/test-startup.cjs /path/to/baseline .
Node VM simulates DOM, image load (170 ms), configuration XHR (120 ms), trusted time XHR (220 ms), weather XHR (350 ms), and existing first-image fade (700 ms pinned). It exercises actual player/time/weather/rules, not the actual browser renderer, effects canvas, network or LED controller. Times exclude document and JS downloads, real decoding, rendering and scheduling.

| Event | 0.8.5 cold | 0.8.6 cold | 0.8.5 warm | 0.8.6 warm |
|---|---:|---:|---:|---:|
| Clock/date | 460 | 340 | 460 | 220 |
| Weather/forecast | 1240 | 690 | 460 | 220 |
| Background decoded | 630 | 510 | 630 | 390 |
| Modelled final background opacity | 1330 | 510 | 1330 | 390 |
| Logo loaded | 530 | 410 | 530 | 170 |
| Total XHR requests | 9 | 9 | 8 | 2 |

Same date and forecast fixture verified; cached valid weather with config/weather network failure (time service still reachable), absent/expired snapshot hidden, no trusted time hides clock/weather, backup trusted time, both location directions and New Year preview verified. JS syntax checked.
## Remaining release gates
Actual browser and HUIDU measurements, visual checks with real weather/images, physical 10-second cycle and long-running test, and operator approval are required before production promotion. The numbers above are not observed network or display latency. The test uses synthetic weather only in the isolated VM; no live data was changed.
