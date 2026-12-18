# 0.8.6-alpha — controlled production trial (2026-12-17, Asia/Bishkek)
Operator approved promoting the tested runtime to the working links for immediate field verification. This is an alpha field trial, not a stable or long-duration hardware acceptance.
- Approved runtime source: 88ff932ba8c65384261fe89bff7622ef3de4b6e4.
- Tested Pages staging publication: 887c97bb387ff89c1dbfb2ae5a46383359249cce.
- Previous production baseline: 77c210317ca4eee3efa540abae52df5a8ebae255; preserved by production/v0.8.5.
- Browser acceptance record: docs/startup-browser-check-20261217.md. Browser warm startup approximately 589–736 ms; physical controller and sustained stability not yet measured.
- Preserve the two existing HUIDU program URLs, screen settings, staging subtree, weather service/snapshot, collector and workflows. No HUIDU configuration changes.
- Check actual displays after Pages deployment. If regressions appear (missing or incorrect clock, weather, background, date, countdown, unexpected freezes) restore the exact previous production tree with a new rollback commit on main/widgets, preserving staging and weather-data. Do not force push.
- Do not label the release stable or expand beyond current pilot screens until field verification is recorded.
