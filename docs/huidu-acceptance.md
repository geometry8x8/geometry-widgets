# Logo+ acceptance checklist (v0.8.0-alpha)

> Чек-лист применяется и к будущим версиям; номера версии и первоначальные условия относятся к исходному пилоту. [Актуальное состояние проекта](PROJECT-STATE.md).
Test HD-A3L and HD-A5L separately with the actual firmware/webview and 448×1344 layout. Use real URL with diagnostics=1; separately use preview=1&weather=heavysnow and rain/fog scenarios. No extra servers.
1. Baseline: clock, Adilet tree, current and two-day icons, date and countdown; verify no clipping at native pixels.
2. Observe diagnostics at least 5 min for each quality; record actual FPS, draw duration, quality changes, heap if available, visible stutter. Initial targets (not measured): lite >=12 FPS, cinematic >=18 FPS, max >=24 FPS, no reset or progressive heap growth.
3. Run production slot sequence for 60 min, confirm page reload vs pause, weather fetch count/cache retention and clock API behavior. Check HTTP cache and localStorage survival separately.
4. Disconnect WAN after successful time/data sync. Existing open page should keep monotonic clock up to 6 h, weather only within valid model/check ages. Restore WAN; weather retry within ~60 s after failed fetch, time retry ~90 s or online event. Cold offline startup is not guaranteed.
5. Stress 24 h on representative controller. Record firmware, controller, URL, time, observed failures, restart counts, FPS, network usage and screenshots. Test actual countdown transition using preview dates (not production clock modification).
6. Verify hourly GitHub Actions history and weather-data freshness. Scheduler may be delayed. No contractual SLA.
Do not call v1.0 accepted before on-device evidence. Remove diagnostics parameter for broadcast. Preserve original 480×1200 widget.

## DCE Test Lab
Open https://geometry8x8.github.io/geometry-widgets/widgets/448x1344/atmosphere/test-lab.html. Select scenario, coordinates, quality and clock; use diagnostic URL on the controller and record device firmware and observed metrics. The browser iframe is a separate preflight; its automatic telemetry is not remote device evidence. Save results locally, export JSON, attach screenshots/recordings separately. The 10 s / 5 s cyclic test is an iframe reload simulation, not the actual advertising schedule. All manual acceptance criteria must be observed on both controller models. Test fixed boundary scenarios separately (00:00, 01:00, Jan 16); no alteration of production clock. Do not mark passed solely from browser measurements.
