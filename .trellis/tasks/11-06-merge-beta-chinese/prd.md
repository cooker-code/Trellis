# Integrate 0.7.0-beta.4 and local features

## Goal

Integrate Trellis 0.7.0-beta.4 into the local `main` branch while preserving `data-developer`'s Chinese localization and local functionality. Then merge the verified `main` result into the local `data-developer` branch.

## Confirmed baseline

- `main`: `f089cb3286071199e84118dee86b6d76aab032f1`.
- `data-developer`: `f3665be883534079f65bc6ea28ecb1d6e259c7a3`.
- Beta source `v0.7.0-beta.4`: `be9e19b269c25cb2787489eb81062bf96619442c`.
- The branches share the v0.6.17 baseline `833a5846d18ad7a5ccd8c41c876d89cc936f5fd9`. The 0.6.15–0.6.17 stable changes are not new beta features relative to `data-developer`.

## Requirements

1. Preserve beta behavior as well as the Chinese locale mechanism, translations, and local functionality from `data-developer` in `main`.
2. Extend Chinese localization to newly added user-facing functionality, templates and documentation, following the existing locale mechanism and keeping English functional.
3. Preserve unrelated user data and history; evaluate divergent task/archive changes explicitly instead of blindly accepting bulk removals.
4. Integrate `docs-site` and `marketplace` submodules without silently dropping required content from either side.
5. After verification of `main`, merge that result into `data-developer` and verify the branch relationship and resulting behavior.
6. Explain the beta's problem-solving changes and Trellis's important functions based on the resulting source, distinguishing checks from user acceptance.

## Acceptance criteria

- The resulting local `main` includes the exact beta source as an ancestor and contains the documented inventory of retained local functions and Chinese localization; added user-facing beta content is localized and locale selection works.
- Existing English and Chinese template registration, locale propagation, placeholders, and runtime output remain coherent; localized generated templates and source templates agree.
- Submodule pointers refer to commits containing the required work, and their availability and any unpublished local commits are disclosed.
- Relevant localization and beta regressions, full project checks, and targeted integration checks pass, or any unresolved failure is reported with evidence and impact.
- The resulting `main` is an ancestor of local `data-developer`; both branches preserve the required features and no unrelated user changes are lost.
- Report actual branches, commit IDs, check results and unverified items. No push or publication is implied.
