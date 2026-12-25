# Accepted architecture decisions (L2)

| ID | Decision | Reason / consequences |
|---|---|---|
| D01 | Static HTML/CSS/JS, GitHub Pages hosted; no paid backend | Low operational cost; external HTTPS dependencies remain |
| D02 | Separate production root, staging, director console and weather-data | Independent release scopes; preserve existing on-air links |
| D03 | HUIDU owns Hold/Refresh; one widget per slot | No internal scheduler; composition/random remains a proposal |
| D04 | Shared time/weather/cache and native visible mounts in console | Avoid duplicate engines, iframes and invisible resource use |
| D05 | Real signals only; N/A/unknown instead of fabrication | Browser preview != physical LED health |
| D06 | Compact corporate matrix, two-level groups, Russian UI | Surface-centric, scalable; active instance count internal only |
| D07 | Protected registry encrypted client-side, access link fragment | No login/server/manual import; capability link risk accepted, not identity-based auth |
| D08 | Exact-source CI + read-only publication PR gate | Verify correct candidate and protected tree; explicit approval for broadcast; no direct release from development |
| D09 | Separate documentation snapshot and portable static branch | Minimize AI context, preserve immutable evidence and existing deployments; no arbitrary file deletion |
| D10 | Finish current product; maintenance rather than automatic feature development | User can use stable now; observation/unsupported formats remain distinct |

Prior decisions/evidence are retained in Git; chronology in CHANGELOG, detailed historic records via archive. Current version and state never derive from historical text.
