# Research: data-developer local features

- Query: Which `data-developer` changes after the shared `v0.6.17` baseline are substantive local features that must be preserved while integrating `v0.7.0-beta.4` into `main`?
- Scope: internal Git history and repository source only.
- Date: 2026-11-06

## Baseline and method

- Shared baseline: `833a5846d18ad7a5ccd8c41c876d89cc936f5fd9` (`v0.6.17`).
- Local branch head: `f3665be883534079f65bc6ea28ecb1d6e259c7a3` (`data-developer`).
- The branch contains 38 commits after the baseline. Its three-dot diff includes 1,447 files, `+31,299/-174,283`; this is not an acceptable direct merge scope.
- The apparent bulk deletion comes from `1a9159a8` (1,110 files, `-173,587`) and `2e6c2535` (task files only). They remove historical `.trellis/tasks` / `.trellis/workspace` data, not runtime behavior. Do not reproduce these deletions on `main`.
- Excluding `.trellis/tasks`, `.trellis/workspace`, `docs-site`, and `marketplace`, the remaining diff has 137 additions, 115 modifications, and one deletion. The only remaining deleted user-facing source file is `packages/cli/src/templates/copilot/prompts/before-dev.prompt.md`, removed as part of the PRD-contract restructuring in `d3f34d60`; retain that intended removal only after confirming it remains compatible with beta's Copilot template structure.

## Retain: Chinese localization as one dependent feature set

Retain the combined i18n chain, not isolated template files:

1. `cc3e1d7d` — introduces CLI locale parsing, i18n utility, Chinese workflow template, runtime string modules, and `i18n:check`.
2. `bf5a6718` — completes locale propagation through all platform configurators, runtime `.trellis` scripts, common skills and documentation, adds 99+ Chinese template counterparts and parity/content tests.
3. `3e908cb1` — adds Chinese Channel, session-insight, and meta bundled-skill materials.
4. `de76e2da` — adds Chinese PRD skeleton generation through `task_store.py` and its mirror.
5. `218112f5` — adds Chinese Trellis Channel agent/config templates and update/init coverage.

Key retained paths include `packages/cli/src/utils/i18n.ts`, `packages/cli/scripts/check-i18n-drift.js`, `packages/cli/src/templates/**/**/*.zh.*`, both source and template mirrors of `i18n.py` / `i18n_strings/{en,zh}.py`, and the i18n-specific tests under `packages/cli/test/`.

Dependency note: beta has no equivalent localization infrastructure. Its newly introduced English templates and runtime messages must be added to this framework rather than taking beta's files wholesale. The sensitive merge points are `task_store.py`, `task.py`, `workflow_phase.py`, template registries, platform configurators, `workflow.md`, and their `.zh` counterparts.

## Retain: task behavior and project workflow extensions

These post-baseline commits create independently observable behavior and should be semantically ported after beta integration:

| Commit | Local behavior to retain | Principal code / validation surface |
| --- | --- | --- |
| `d3f34d60` | Human-readable PRD contract, including contract data, validation script, init/update compatibility, and bilingual workflow/skill guidance. | `packages/cli/scripts/check-prd-contract.mjs`, `templates/common/prd-contract.json`, `task_store.py`, `workflow.md`, `packages/cli/test/templates/prd-contract.test.ts` |
| `426932c3` | Planning and prototype gates before task activation, with localized output and integration coverage. | `.trellis/scripts/common/{planning_gate,prototype_gate}.py` and template mirrors; `planning-gate.integration.test.ts`, `prototype-gate.integration.test.ts` |
| `a53e40f8` | Removes external docs/marketplace mirror state as a root validation gate; preserves local contract checking without requiring those mirrors. | `.husky/pre-commit`, `check-prd-contract.mjs`, `prd-contract` and Trellis template tests |
| `b7deb9e6` | Task worktree delivery lifecycle, including delivery-state model and finish/archive guidance. | `.trellis/scripts/common/delivery.py`, `task.py`, template mirror, `task-archive.integration.test.ts` |
| `551533da` | Enforces parent naming for Story/task hierarchy and includes bilingual errors/workflow guidance. | `task_store.py`, `workflow(.zh).md`, `task-parent-naming.integration.test.ts` |

## Local changes intentionally not carried as runtime features

- `d81ab656` introduced a reviewable-document experiment, but `aa795627` immediately removed its `document_metrics.py`, integration test, fixtures, and task artifacts. The final `data-developer` state retains only the associated bilingual skill/task wording changes. Do not revive the removed metrics runtime or test.
- `1a9159a8` and `2e6c2535` are history cleanup. Keep the target branch's task/workspace records unless a separate retention decision authorizes deletion.
- Journal commits and task archive commits (`5b7c8018`, `6d99c39d`, `443b6319`, `8a144da8`, `b006a3d9`, `fb6ac586`, `c96f631a`, `58ccb958`, `7212df35`, `e0c45eb3`, `9d12cbfe`, `8b1f5c49`) are evidence/history only; they are not product functionality.
- `da89d11f` and `371d9d73` are documentation-only. Preserve only if the target branch needs their content after a document-by-document comparison; neither blocks runtime compatibility.

## Integration order implied by dependencies

1. Merge beta behavior into `main`, resolving beta's own submodule decision first.
2. Port the full i18n foundation as a dependency-aware set, then adapt beta additions to it: DSH role templates and docs, per-task workflow selection, path-scoped spec injection prompts/errors, and changed platform Hook/configuration messaging.
3. Port the five final local behavior sets above. For every Python runtime change, update the corresponding `packages/cli/src/templates/trellis` mirror in the same change.
4. Reconcile `.template-hashes.json` from generated/validated template output; it is not safe to choose an entire side.
5. Validate beta regression tests, local behavior tests, i18n drift/parity/content tests, then full lint, typecheck, build, and test. Only then merge the resulting `main` into `data-developer`; resolve that second merge by preserving the already-tested `main` behavior and only branch-specific task history that remains intentionally retained.

## Related specs

- `.trellis/spec/cli/backend/index.md` requires matching runtime/template behavior, appropriate integration tests, and `pnpm lint && pnpm typecheck` after backend changes.
- `.trellis/spec/cli/backend/workflow-state-contract.md` applies to workflow state and lifecycle changes.
- `.trellis/spec/cli/backend/commands-workflow.md` applies to beta's workflow selection integration.
- `.trellis/spec/cli/backend/platform-integration.md` applies to platform hooks/configurator/template changes.

## Caveats / Not Found

- This report identifies final branch behavior and commit dependencies; it does not claim that every local documentation wording change is still correct for beta. Those documents need an English/Chinese parity review after the beta merge.
- `docs-site` and `marketplace` are independent Git submodules and require their own ancestry/merge decisions. They are intentionally excluded from this report.
- The user asked to retain all local functionality. That request includes the finalized behavior listed above, but it cannot be interpreted as restoring code deliberately removed by `aa795627` or retaining historical task data deliberately deleted by cleanup commits without a separate explicit retention decision.
