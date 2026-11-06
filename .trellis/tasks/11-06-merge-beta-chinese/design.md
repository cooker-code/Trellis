# Integration design

## Boundaries and order

Use the confirmed immutable commits as inputs; verify branch tips and clean working state immediately before mutation. Integrate beta into `main`, then port all substantive `data-developer` functionality and localization using the reviewed inventory in `research/local-features.md`; preserve `main` task and workspace history rather than importing bulk historical deletion. Resolve conflicting generated sources and runtime copies semantically. Retain current user history rather than indiscriminately accepting historical cleanup. Complete translation and tests on `main`; then merge the verified result into `data-developer` and verify ancestry and content. No remote push or publication.

## Localization contract

Retain existing language selection, translation maps, registration and generated template paths. Compare changed and new English user-facing files against their Chinese counterparts. Translate new workflow selection, spec injection, platform integrations and DSH sub-agent material as applicable; ensure message keys and placeholders match, and preserve technical identifiers and executable syntax. Check both locale modes through generated artifacts and runtime behavior. Do not translate internal protocol identifiers or assume every code string is user-facing.

## Submodules

For `docs-site`, merge beta `ec975c35` with data `d3457004` (beta already contains main). For `marketplace`, merge beta `62a77c9b` with data `c8edc0c1` (data already contains main). Review merged content in each submodule and commit locally. Preserve unrelated work and use only local commits unless later explicitly authorized to push. Verify final gitlinks and document whether the chosen commits exist on a remote; local-only gitlinks limit portability. Do not select one side merely to remove a conflict.

## Safety and verification

Keep branch tips and submodule starting states recorded for recovery. Refresh GitNexus and run impact analysis before editing symbols, warning on HIGH/CRITICAL; run detect-changes before relevant commits. A temporary OpenSSL 3 runtime was used to rebuild the current main index; use the invocation in `research/integration-evidence.md` and account for graph truncation and cross-language gaps. Validate localization parity and changed functional paths, then lint, typecheck, build and full tests; examine discrepancies rather than treating clean textual merges as semantic proof. Verify the second merge and report the actual checked scope.
