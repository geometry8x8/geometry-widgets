# Branch lifecycle (L2, source repository only)

## Permanent branches (exactly five)
| Branch | Role | Mutation rule |
|---|---|---|
| main | approved production source; scheduled collector definition | scoped reviewed change only |
| development | canonical engineering source and AI context | PR and exact-head CI |
| widgets | GitHub Pages: broadcast, Staging, director console | scoped publication PR + existing gate only |
| weather-data | collector-generated JSON | collector only |
| product/portable-1.0.0 | versioned delivery snapshot / portable product (name retained for continuity) | no deployment; new product snapshot only by explicit approval; archive prior exact tip |

Branch names are routing, not proof of deployed version. See PROJECT-MANIFEST.json for version records. No new permanent branch without explicit approval. GitHub branch-protection/auto-delete settings are not modified by this policy.

## Temporary branches
- Create from the correct current base, name by task (`feat/`, `fix/`, `docs/`, `release/`, `release-candidate/`, `ci/`), one scoped task/PR, no direct publication.
- Before cleanup: inspect exact tip, reachable commits (compare with all permanent refs), PRs including open heads/bases, workflow refs/triggers and publication settings. Squash merge does not preserve the original commit object.
- For significant releases, unmerged work, CI fixtures and rollback baselines: archive exact original tip under a non-moving tag `archive/YYYY-MM-DD/<original-branch>`. Verify tag resolves to expected SHA remotely, then delete only the exact unchanged temporary ref. Never overwrite tags or delete/move permanent branches. Close a superseded/open PR only upon explicit authorization and after preservation; never merge it as cleanup.
- For routine merged branches where the exact tip is reachable from a permanent ref, delete after PR/CI and absence of dependencies; tag only if historical significance warrants. Check auto-delete after merge as repository setting, do not assume enabled.
- If verification fails, stop, leave branch intact and report. Do not publish CI/test artifacts or run historical workflows. Keep historical evidence out of portable branch.

## 25 Dec 2026 audit and archive map (L4)
[Exact 46 original branches, 41 tag targets, pairwise comparison and PR evidence](archive/branch-cleanup-20261225.json). This inventory is **pre-cleanup evidence**, not live state. Forty original temporary tips are not reachable from any permanent ref; one rollback tip is reachable. 37 temporary branches have a merged PR; one has open PR #21, three have no head PR. All 41 are designated for archive (including original negative-test fixtures and the superseded 0.10.0 candidate). No new releases or runtime code are implied by tags. Verify remotely before reporting completion.

- Historical `production/v0.8.5`: SHA `77c210317ca4eee3efa540abae52df5a8ebae255`; tag `archive/2026-12-25/production/v0.8.5`.
- `ci/publication-gate-test` is still named by the existing publication PR verifier. This is an on-demand **test fixture**, not active production, staging, weather or scheduled automation. If reproducing tests, restore exact original branch name from its verified archive tag; remove after testing. Never point Pages to it. No workflow change needed.
- PR #21: archive exact head and close unmerged; no changes to main. Later runtime work is independently delivered; historical work is recoverable irrespective of overlap.
- Restore archived work only in a new temporary branch from exact tag: `git switch -c <new-task> archive/2026-12-25/<original-branch>` after fetching tags. Do not deploy or merge historical state without normal review.
