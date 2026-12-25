# Historical evidence (L4 only)

The original 89 KB state record, with all release stages, measurement reports, historical risks and links, is preserved unmodified in [development snapshot 6a5c1e2](https://github.com/geometry8x8/geometry-widgets/blob/6a5c1e2d9a8535341333f32d58a79ddf94beed40/docs/PROJECT-STATE.md). The old architecture and README also remain in that same immutable snapshot. Do not read them for ordinary task initialization.

Source historical reports: docs/repository-audit-20261218.md, startup-browser-check-20261217.md, production-v0.8.6-alpha-trial-20261217.md, startup-optimization.md, visual-depth.md, logo-plus-deployment.md; preserved in development. Engineering guidance: docs/ENGINEERING.md, CI-CD.md, release-protocol.md, COMPOSITION.md; some historic versions mentioned there are superseded by the manifest. For portable copy, these documents remain available at the exact linked development snapshot and are not required for startup.

[branch-inventory.json](branch-inventory.json) records every branch audited before finalization, with head/tree entry/blob counts and category. It is provenance, not a live branch list or authorization to merge/delete them.

[branch-cleanup-20261225.json](branch-cleanup-20261225.json) is the more recent pre-cleanup branch/ref/PR audit and exact archive mapping. The lifecycle policy is [../BRANCH-LIFECYCLE.md](../BRANCH-LIFECYCLE.md). Verify tag/ref existence live before restoration.
