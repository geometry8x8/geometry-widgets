# Logo+ Atmosphere — Pilot deployment

> Историческая запись этапа; статус и эксплуатационные параметры на сегодня проверять по актуальному состоянию. [Актуальное состояние проекта](PROJECT-STATE.md).
**Release:** 0.8.0-alpha. Visual design approved by Adilet as reported by the operator on 2026-12-16. Physical acceptance not yet recorded. Approved code baseline: eaac8ab4859da4757e03454be3719b5317c710a4.

## 1. Scope
Native logical screen 448 × 1344, portrait. Brand cabinet 448 × 192; main content 448 × 1152. Use the actual full canvas, including the brand cabinet. Do not stretch onto other resolutions or replace the existing 480 × 1200 clock.
The inventory checked on 2026-12-16 contains no active 448 × 1344 records; therefore the following links are **zone-based pilot examples**, not verified device assignments. Do not publish internal surface IDs, addresses or exact inventory coordinates in this public repository.

## 2. URLs
Use a permanent HTTPS webpage URL (not a video or a local HTML upload). For each physical Logo+ surface enter its actual lat/lon, optional surveyed altitude and azimuth, local IANA timezone, city, brand and region. Use the Test Lab to generate a clean working URL. No preview, at, weather, light or diagnostics parameters in broadcast URLs. Keep quality=max initially (adaptive); change to cinematic or lite if measured device performance requires it. Segment clock selected for a consistent pilot.

| City | Weather cell | Pilot link |
|---|---|---|
| Бишкек | 42.85,74.60 | [Open](https://geometry8x8.github.io/geometry-widgets/widgets/448x1344/atmosphere/?lat=42.85&lon=74.6&tz=Asia%2FBishkek&location=%D0%91%D0%B8%D1%88%D0%BA%D0%B5%D0%BA&clock=segment&quality=max&brand=geometriya&region=kgz) |
| Бишкек | 42.95,74.60 | [Open](https://geometry8x8.github.io/geometry-widgets/widgets/448x1344/atmosphere/?lat=42.95&lon=74.6&tz=Asia%2FBishkek&location=%D0%91%D0%B8%D1%88%D0%BA%D0%B5%D0%BA&clock=segment&quality=max&brand=geometriya&region=kgz) |
| Чолпон-Ата | 42.65,77.15 | [Open](https://geometry8x8.github.io/geometry-widgets/widgets/448x1344/atmosphere/?lat=42.65&lon=77.15&tz=Asia%2FBishkek&location=%D0%A7%D0%BE%D0%BB%D0%BF%D0%BE%D0%BD-%D0%90%D1%82%D0%B0&clock=segment&quality=max&brand=geometriya&region=kgz) |
| Чолпон-Ата | 42.65,77.10 | [Open](https://geometry8x8.github.io/geometry-widgets/widgets/448x1344/atmosphere/?lat=42.65&lon=77.1&tz=Asia%2FBishkek&location=%D0%A7%D0%BE%D0%BB%D0%BF%D0%BE%D0%BD-%D0%90%D1%82%D0%B0&clock=segment&quality=max&brand=geometriya&region=kgz) |
| Балыкчы | 42.45,76.20 | [Open](https://geometry8x8.github.io/geometry-widgets/widgets/448x1344/atmosphere/?lat=42.45&lon=76.2&tz=Asia%2FBishkek&location=%D0%91%D0%B0%D0%BB%D1%8B%D0%BA%D1%87%D1%8B&clock=segment&quality=max&brand=geometriya&region=kgz) |
| Бишкек | 42.85,74.55 | [Open](https://geometry8x8.github.io/geometry-widgets/widgets/448x1344/atmosphere/?lat=42.85&lon=74.55&tz=Asia%2FBishkek&location=%D0%91%D0%B8%D1%88%D0%BA%D0%B5%D0%BA&clock=segment&quality=max&brand=geometriya&region=kgz) |

[Generate a working URL](https://geometry8x8.github.io/geometry-widgets/widgets/448x1344/atmosphere/test-lab.html)

## 3. HUIDU LED Cloud
Use a test program or copy of the existing program, preserve the previous playlist, select webpage/HTML URL media, position at x=0/y=0 and width=448/height=1344 on the native full canvas. Use HTTPS, desktop rendering where available, no additional scaling or compensation, 10-second slot and 120-second refresh as initial values based on the previously working 480 × 1200 setup. Exact menu labels and options vary with firmware. These settings are a starting point, not verified Logo+ controller results. Avoid changing controller hardware mapping. Publish only to a selected pilot device after checking its resolution and connectivity. Cloud preview alone is not proof of physical playback.

## 4. Gate before expansion
Verify time, location, original tree, forecast, icons and animation physically; verify 10-second repeated slots and network recovery, then record HD-A3L/HD-A5L firmware and actual FPS. Use diagnostics=1 only on a test program. Complete the acceptance checklist (including 24h stability) before broad rollout. Rollback by restoring the previous program. No claim of production acceptance yet.
Weather is fetched from the static MET snapshot. If the actual surface falls outside configured zones, add a coarse cell and obtain a fresh snapshot before accepting weather display. No separate hosting or server required.

## Weather update schedule (0.8.2-alpha)
GitHub Actions checks eligibility at :10 and :40 each hour. MET Norway requests no earlier than 60 minutes after the last successful check and provider cache limits. Widget checks JSON every 5 minutes; failures retry after 60 seconds. On-screen update time is the last successful provider check, including HTTP 304, not the model generation time. Scheduled jobs can be delayed. Existing HUIDU Hold/Refresh settings and permanent URLs are unchanged.
