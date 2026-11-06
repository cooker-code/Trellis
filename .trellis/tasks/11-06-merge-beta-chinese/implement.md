# Implementation and verification plan

1. Record exact branch and submodule state; refresh source references and make sure there are no unrelated working changes. Review research inventory and select an integration sequence that retains every local feature.
2. Use the rebuilt GitNexus index and temporary OpenSSL runtime; perform and report required symbol impact analysis before edits, refreshing the index after relevant changes. Resolve any HIGH/CRITICAL findings deliberately.
3. Integrate beta into `main`, then port the complete final local feature inventory from `data-developer`, resolving submodule, runtime/template and configuration conflicts semantically. Preserve main task and workspace history, and do not reintroduce withdrawn experimental code.
4. Bring new user-facing beta content into the existing Chinese localization scheme, preserve English, and synchronize generated templates. Add or adjust meaningful regression tests for locale selection, template parity and changed beta functionality.
5. Verify submodule content and commit availability; run i18n checks, targeted regressions, project lint, typecheck, build and tests. Run the independent full-scope Trellis check and GitNexus change detection before committing the reviewed result.
6. Complete and verify local `main`, then merge it into local `data-developer`; verify ancestry, submodule state, clean/remaining changes, and any checks affected by the second merge.
7. Report both local commits, actual tests, portability limitations, beta changes and a source-backed Trellis explanation. Do not push.

Rollback: preserve the original branch tips and pre-existing submodule state; do not reset or overwrite user-owned work. If a merge cannot be safely completed, stop at the specific failure and report its scope.
