# Staging 0.8.6-alpha — browser smoke test 2026-12-17 (Asia/Bishkek)

> Историческая запись этапа; статус и эксплуатационные параметры на сегодня проверять по актуальному состоянию. [Актуальное состояние проекта](PROJECT-STATE.md).
Runtime source: 88ff932ba8c65384261fe89bff7622ef3de4b6e4
Pages publication: 887c97bb387ff89c1dbfb2ae5a46383359249cce; run 49979889754 completed successfully.
Production baseline 77c210317ca4eee3efa540abae52df5a8ebae255 is unchanged; all 106 non-staging entries match previous Pages tree. Production read-only browser check reported 0.8.5-alpha and matching live weather/forecast.
## Observed browser diagnostics
Times in ms since iframe navigation. The first sample was first opening during this session, not a verified cold cache. Values mark DOM update/image load, not physical LED pixels.
| Scenario | Config | Clock/date | Weather | Forecast | Background | Logo | Weather requests |
|---|---:|---:|---:|---:|---:|---:|---:|
| First opening, lab default zone | 815 | 1407 | 1417 | 1417 | 1691 | 1192 | 1 |
| Repeat, lab default zone | 470 | 599 | 604 | 604 | 575 | 471 | 0 |
| Hotel direction | 599 | 730 | 736 | 736 | 705 | 600 | 1 |
| BC Status direction | 457 | 584 | 589 | 589 | 560 | 458 | 0 |
| Third 10 s on / 5 s off browser cycle, Status direction | 443 | 605 | 610 | 610 | 579 | 444 | 0 |
Both locations: zone 42.85,74.60; synchronized exact-time; date 17 декабря 2026; weather and forecast shown. Visual check in lab confirmed logo, segmented clock, full date, weather, holiday background, countdown and forecasts. Three iframe restarts observed; final cycle rendered and cycle stopped.
## Limitations and next gate
Actual warm start observed ~589–736 ms, above 300–500 ms target. Actual baseline has no startup timestamp instrumentation, so only synthetic test provides controlled baseline comparison. Browser quality adapted during inspection (including cinematic/lite; FPS varied), not a reliable physical throughput result. No hardware/long-duration acceptance yet. Do not promote to production until a safe spare-device/physical controller check is recorded and operator approves.
