# HUIDU pilot acceptance · v0.1.0

Record controller model, firmware, screen dimensions, connection type and observed results locally (do not commit internal identifiers in a public repo).

| Test | Expected result |
|---|---|
| HTTPS | Page loads; HTTPS OK |
| Viewport | Actual browser viewport displayed; ideally 384 × 1152; 4 yellow corners visible |
| JS | OK, ticks increment, clock updates once per second |
| Clock | Compare with independent Bishkek time |
| Text | Russian and Kyrgyz characters readable |
| Color | Red, green, blue, white, black visibly distinct |
| CSS | White square moves back and forth |
| JSON | OK; same-origin XHR works |
| External API | OK; failure needs separate diagnosis |
| Rotation | Test separately with a non-production video + HTML; no visible browser UI |
| Refresh | Repeat with refresh enabled, 15 seconds, hold at least 45 seconds; observe whether startup identifier changes |
| Loss/recovery | In isolated pilot, disconnect/reconnect network; note blank/frozen/recovered state and recovery time |

Do not accept production rollout until the controller reliably recovers and rotates media. Capture a photo/video of the screen for each stage. No claims of hardware compatibility are made before testing.
