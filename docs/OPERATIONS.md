# Operations runbook (L2)

## Existing service
Open the director's complete URL supplied privately by operator (not committed). Check Overview, Widgets, Weather, Diagnostics, Automation and Versions. Native matrix is browser execution only. If no key/decryption failure, verify exact private link and HTTPS; do not send the key to support/logs. Staging/local import is separate.

## HUIDU
Approved direct path widgets/<width>x<height>/atmosphere/ with lat, lon, optional alt/azimuth, IANA tz, location, clock=segment, quality=max, brand=geometriya, region=kgz. Actual values belong in private registry. HUIDU separate full-screen HTML program, native dimensions, X=0/Y=0, desktop, Hold 10s, Refresh 120s. No preview, diagnostics, at, weather, light test overrides in broadcast. Existing names/URLs preserved; external copy/open of a working URL can reveal its query values. Use approved configuration, not a guessed location.

## Registry refresh (operator-approved)
1. Reconcile source 03 and active IDs in private workspace; reject duplicates, missing IDs/invalid fields; no fabricated records. Compare aggregate count/format coverage. Validate array records: id, city, name, address, type, point (strings); lat/lon finite within geographic ranges; az null or [0,360); w/h integer 1..16384. Limits and schema ultimately dashboard/index.html validateInventory.
2. Encrypt UTF-8 JSON with approved key (32 random bytes), fresh unique random 12-byte IV, AAD UTF-8 literal DCE Director Registry v1, AES-256-GCM (ciphertext includes authentication tag); unpadded base64url strings. Envelope fields schemaVersion=1, algorithm=AES-256-GCM, iv, ciphertext. Retain key in approved private storage, never scripts/logs/CI. Same key -> link remains stable; if key lost, reencrypt with new key and distribute new link. Do not reuse IV.
3. Update only source envelope dashboard/director-registry.enc.json. CI synthetic data, exact tested SHA; generate director candidate under console/ via existing release-gate.py, compare protected tree, PR to widgets, require green publication integrity, explicit approved scope. No direct upload of plaintext; no need to touch Production, main, Staging or weather-data. Use source director/README.md and current release gate source for actual command syntax.
4. Confirm Pages deployment and browser fail-closed/no manual import/aggregate counts with private link. Reconcile state/manifest if versions or counts changed. Do not automatically publish from portable branch.

## Weather/time and troubleshooting
Check timestamp, stale state, provider status, Actions last successful run, weather data branch and respective runtime configuration. Collector fetches MET, clients read shared snapshot; avoid calling provider for routine tests. All current published runtime configs use exact-point weather-points.json; verify old releases separately. UTC provider failure: holdover/unknown based on runtime, no manual fake signal. Network/offline cold startup not guaranteed.

## Release / rollback
Engineer reads development docs/CI-CD.md, docs/release-protocol.md and scripts/release-gate.py (exact current code). Development PR + source CI; widgets PR gate runs verifier from base, locks exact tested source SHA and protected tree. No bypass, no release from product branch. For director rollback use only console scope, exact previous release or first-release disable manifest; live rollback requires operator approval. For broadcast restore only exact former approved baseline, after scoped approval. Historical manifests and Git refs retained. Never change unrelated release or weather branch.

## Operational observation
Record browser/OS, viewport, time, FPS if exposed, memory/CPU, network, errors, visible/hidden lifecycle and recovery; run ≥24h on actual workstation before claiming completed; distinct actual HUIDU acceptance for playback. No SLA promised. See PROJECT-STATE for accepted evidence.
