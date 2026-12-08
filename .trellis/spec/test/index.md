---
id: trellis-spec-test.index
type: trellis-spec
title: Trellis Repository Test Workflow
status: draft
---

# Trellis Repository Test Workflow

> Project-wide rules for selecting, writing, running, and reporting tests in this repository.

## Scope and the source of truth

This document is the repository-wide entry for general testing decisions. The
CLI's concrete Vitest rules remain authoritative for CLI code: see
[CLI unit-test index](../cli/unit-test/index.md),
[conventions](../cli/unit-test/conventions.md),
[mock strategies](../cli/unit-test/mock-strategies.md), and
[integration patterns](../cli/unit-test/integration-patterns.md). Do not
duplicate those detailed conventions here.

This repository uses pnpm workspaces. Root `pnpm test` runs core and CLI test
suites; `pnpm test:cli` runs `@mindfoldhq/trellis`'s Vitest suite; the CLI
package defines `pnpm test`, `pnpm test:watch`, and `pnpm test:coverage`.
Use package-specific working directories and commands only where their package
configuration supports them. A configured command is not evidence that it was
run or passed for the current revision.

Repository CI is checked in under `.github/workflows/ci.yml`: on the configured
main push and pull-request paths it installs pnpm dependencies, checks Python
3.9 syntax, typechecks TypeScript and Python, lints, builds, runs `pnpm test`,
and verifies build output. This documents repository configuration only; it
does not prove the hosted job, branch protection, or a particular current
revision has passed. Release workflow behavior remains a separate project fact.

Use [discovery.md](./discovery.md) when adding or maintaining projects with a
different technology stack; normal repository Tasks read this guide and the
applicable package guidance instead of redoing discovery.

## Test method

Static checks inspect source/types/build inputs; dynamic checks execute code and
observe behavior. Unit tests validate independent behavior. Integration tests
validate real module, command, API, storage, or service handoffs. System/E2E
tests validate assembled paths when the change requires them. Feature,
regression, and smoke are purposes or selected collections, so one useful test
may serve more than one purpose without being duplicated.

For a deterministic behavior, select normal cases, required boundaries, and
failure conditions; assert observable values or public state rather than
implementation detail. Isolate external network, time, randomness, or service
dependencies without mocking away the core rule. For reproducible defects or
deterministic rules, use TDD when useful: write a test that fails for the
intended reason, make it pass with the smallest change, then refactor if needed.
TDD is not required for every edit, and changing an expectation merely to pass
is not a successful test result.

Example: a time-formatting rule that requires one o'clock in the afternoon to
display as `13:00` should assert that output and requirement-relevant boundaries
such as midnight or missing input. It does not need an unrelated order database.

For integration, let the handoff being claimed actually occur. A fully mocked
command-to-filesystem or API-to-storage path is not verified integration. Use
isolated data and temporary directories. Define setup and cleanup so that
success, assertion failure, timeout, and cancellation release only resources
owned by the test. Report cleanup failure separately from behavior assertions.

Example: a duplicate order submission test should let its request-to-storage
handoff occur, then assert that the same repeated request returns the same order
and persistent storage contains one row. A changed-payload or concurrency case
belongs only where the requirement makes it relevant.

## Selecting verification for a Task

Before each check, identify the failure it could reveal and why the change can
cause it. Inspect changed behavior, callers, interfaces, and actual test
assertions. An applicable fresh dependency graph can suggest candidates; it is
not proof of coverage. Without one, use source references and framework
capabilities. File names alone do not establish a test layer or coverage.

Run or update tests for changed behavior and direct effects. Reuse a previous
result only if relevant code, configuration, environment, and target revision
are unchanged and no contrary evidence exists. Expand to shared regression,
system, or E2E checks only for a concrete shared impact, failure, or acceptance
requirement. Template-only documentation changes normally use focused content,
metadata, distribution, and regression checks rather than unrelated new unit
tests; see the CLI conventions for the repository's detailed boundary.

## Development and CI stages

| Stage | Appropriate work | End condition |
| --- | --- | --- |
| Requirement shaping | Existing Task material records expected behavior, necessary boundaries, and validation; complex risk adds an execution plan. | It is possible to judge the outcome; no application regression is implied. |
| Development | Focused unit/integration checks for current behavior and direct impact; TDD where useful. | Enough local feedback exists to continue. |
| Development complete (feature branch complete) | Check the feature against its requirement, use a necessary real entry point, and reuse still-valid results. Where existing project CI has an applicable fast check, the candidate revision uses configured static checks, build, unit/integration tests, and stable key paths. | Actual results cover the feature and direct effect. |
| Integration merge | Test the real merged/merge-candidate revision for altered handoffs and needed smoke paths. | The tested revision is recorded; source-branch results are not substituted. |
| Release candidate | Run project-agreed regression plus affected critical system/E2E and risk checks. | Required automatic and manual verification is complete without duplicating the same smoke/regression case. |

The checked-in CI configuration is a project fact, not a replacement for
local selection or an assertion that remote CI has run. Deployment checks need
their own established process and authorization.

TDD's tight failure→pass→refactor loop is primarily local development. Existing
CI can automatically run its configured static, build, unit, and integration
checks; use its results only for their real revision and scope, and do not
narrow or bypass an existing project gate. Requirement judgment, visual review,
exploratory work, and other unstable/non-automated scenarios remain human or
independently verified work when required.

## Task use and completion

Read this document and relevant package specs before planning or code changes.
Normal Tasks state expected result and verification in existing PRD/task
materials; complex risks add selected checks, environment, and dependencies to
the existing design or implementation plan. Do not create a separate test Task,
mandatory matrix, or standalone evidence system.

Run selected commands against the intended revision and record actual outcome,
scope, unverified items, and cleanup status. Reading injected spec content does
not execute tests. Fix relevant failures and rerun affected checks as needed.
For missing environments, zero tests, all-skipped results, unavailable runners,
or unrelated historical failures, report the gap and its impact. Unrelated debt
does not automatically enlarge the Task, but a required verification cannot be
reported as complete.
