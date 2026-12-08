---
id: trellis-spec-test.discovery
type: trellis-spec
title: Trellis Cross-Stack Test Discovery
status: draft
---

# Trellis Cross-Stack Test Discovery

> Use this guide when a project needs its real test workflow identified or refreshed.

Use discovery during onboarding, when `.trellis/spec/test/index.md` lacks
project facts, or when tooling/rules change. It keeps durable project knowledge;
it does not create a separate testing lifecycle and does not select every check
for a daily Task.

1. Read existing project docs and Spec index; establish module/package scope.
2. Find candidate test documentation, build/test configuration, wrappers, CI,
   and representative tests. Treat filenames and dependencies as clues only.
3. Trace a documented/CI/wrapper command to its actual runner; record working
   directory, arguments, environment, scope, and cleanup.
4. Inspect representative assertions and real data boundaries before calling a
   suite unit, integration, system, or E2E.
5. Execute a representative command only when it resolves a current uncertainty
   and its side effects are safe. Listing/collecting can still load code or
   download dependencies. Record discovered-not-run separately from passed.
6. Write/link resulting facts in `test/index.md`, including unknowns, and stop;
   do not default to full regression or CI redesign.

| Stack | Evidence and confirmation | Do not infer |
| --- | --- | --- |
| Node/TypeScript | Trace `package.json` scripts, lockfile/workspace, runner config and CI; distinguish run from watch and verify package directory. | `package.json` means tests exist; `npm test` is universal; typecheck is a unit test. |
| Python | Inspect project environment/wrapper, pytest/unittest configuration, tests, and CI; collect only after checking side effects. | `pyproject.toml` means pytest, marker means required stage, collection means tests passed. |
| Maven | Inspect POM/modules/wrapper, Surefire/Failsafe bindings and profiles; configured Failsafe normally needs project `verify` lifecycle. | `mvn test` ran integrations; Failsafe exists; partial lifecycle verified cleanup. |
| Gradle | Inspect `gradlew`, actual Test/custom tasks, source sets, task graph, filters, and CI. | `integrationTest` exists; `check` includes every test. |
| Go | Inspect module/workspace, packages/tags, `*_test.go`, wrappers and representative tests. | Filename/external package identifies layer; `go test ./...` covers all modules/env. |
| Rust | Inspect workspace/package/features/targets/aliases and representative `src`/`tests` tests. | `cargo test` covers every feature/platform; `tests/` uses real storage; no-run passed. |
| .NET | Inspect solutions/projects, SDK/runner/runsettings/filter and actual project command. | `*Tests` project name proves layer; runner parameters are portable. |
| CMake/CTest | Inspect CMake registration, preset/build dir, labels/fixtures/env; `ctest -N` only lists an existing build. | CMake means tests registered; list means execution/pass. |
| Custom tools | Trace docs, Make/Task/Just and CI to the true runner and its conditions. | Unlisted stack is unsupported; a generic guessed command is valid. |

For CI, inspect repository configuration and its called scripts for triggers,
working directories, commands, dependencies, and cleanup. A repository remote
does not prove hosted CI. A checked-in CI file proves configuration text, not
remote execution or merge protection. Without server evidence, record “not
verified” rather than guessing.

Record package/work directory, purpose, real command, configuration evidence,
dependencies/scope, and status such as not established, discovered-not-run,
failed (setup or assertion), skipped, or passed. When documents/config/CI
conflict, trace the call path; fix demonstrably stale facts, and escalate only a
real unresolved product decision that affects current use. Do not turn unrelated
coverage gaps, restructuring, or CI redesign into automatic onboarding work.
