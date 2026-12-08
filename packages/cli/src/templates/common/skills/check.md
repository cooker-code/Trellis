# Code Quality Check

Comprehensive quality verification for recently written code. Combines spec compliance, cross-layer safety, and pre-commit checks.

---

## Step 1: Identify What Changed

```bash
git diff --name-only HEAD
git status
```

## Step 2: Read Task Artifacts and Applicable Specs

Read the current task artifacts in order:

- `prd.md`
- `design.md` if present
- `implement.md` if present

```bash
python3 ./.trellis/scripts/get_context.py --mode packages
```

For each changed package/layer, read the spec index and follow its **Quality Check** section:

```bash
cat .trellis/spec/<package>/<layer>/index.md
```

Read the specific guideline files referenced — the index is a pointer, not the goal.

Also read `.trellis/spec/test/index.md` when it exists. It supplies the project-level test rules and known commands; it is not proof that a command was run. If the entry is missing, broken, truncated, or contradicted by a relevant test/config/CI change, use `discovery.md` and the project evidence only to resolve that concrete gap. A missing test entry falls back to the project's existing test documentation and must be reported rather than silently treated as coverage.

## Step 3: Run Project Checks

Select the smallest sufficient project checks from the task contract, changed behavior, and test rule: new/changed tests plus directly affected existing tests. When a current GitNexus index is available, use it to find candidate callers/tests; then inspect actual assertions and boundaries. Without a usable graph, use source references and the test framework's own selection mechanisms. Candidates alone do not prove coverage; consider dynamic registration, configuration, database, and cross-process contracts when the change reaches them.

Run the selected lint, type-check, build, and test commands. Reuse a prior result only when its tested version and relevant inputs are unchanged; rerun affected checks after a relevant change. Report each command's tested version/range, result, and actual scope. A required check that cannot run, has zero tests, skips all applicable tests, lacks required environment, or fails must remain unverified/failed with its impact and cleanup outcome — never report all checks passed.

## Step 4: Review Against Checklist

Alongside code quality, check ordinary Trellis Markdown created or changed in this task: stable unique `id`, role-appropriate use of the three types, clear `title`, truthful `status`, real relation targets, duplicate IDs, and parent cycles. `trellis-prd` is only for `prd.md`; `trellis-spec` is for durable specs and guides; `trellis-doc` is for designs, plans, research, reports, and work records. Fix and re-check determinate problems; report a blocker instead of inventing metadata. Skills and tool-protocol files keep their existing frontmatter.

### Code Quality

- [ ] Linter passes?
- [ ] Type checker passes (if applicable)?
- [ ] Tests pass?
- [ ] No debug logging left in?
- [ ] No suppressed warnings or type-safety bypasses?

### Test Selection and Evidence

- [ ] Is each changed behavior covered by a new, changed, or directly affected existing test where the project rules and risk require one?
- [ ] Were candidate tests checked for assertions of the behavior/contract rather than selected only by path or name?
- [ ] Are skipped, zero-test, unavailable-environment, and failed checks reported with scope and impact?
- [ ] Did test fixtures, processes, databases, files, and other resources owned by this run get cleaned up after success, failure, timeout, or cancellation?

### Spec Sync

- [ ] Does `.trellis/spec/` need updates? (new patterns, conventions, lessons learned)

> "If I fixed a bug or discovered something non-obvious, should I document it so future me won't hit the same issue?" → If YES, update the relevant spec doc.

### Document Complexity and Correctness

- [ ] Does each planning document keep decision content, agent-only detail, and audit evidence in their appropriate layers?
- [ ] Was every removable item checked against: user decision need, clearer table/diagram/invariant, `implement.md` for agent detail, `research/` for audit evidence, and impact on decision/execution/acceptance?
- [ ] Were explicit user requests, safety boundaries, compatibility requirements, acceptance criteria, and necessary evidence preserved?
- [ ] For `reviewable` PRDs, is the approval surface marked and are resolved questions absent?
- [ ] Are requirement coverage, acceptance checks, and implementation checks still complete? A smaller document alone is not success.

### Scope Discipline

- [ ] Any tidying of code the task did not require?
- [ ] Any abstraction, config or extension point added for a case that does not exist yet?
- [ ] Any speculative fallback for a state that cannot occur?
- [ ] Any file changed that the acceptance criteria do not mention?
- [ ] Any workaround added at the caller instead of a fix where the behavior actually lives?

## Step 5: Cross-Layer Dimensions (if applicable)

Skip this step if your change is confined to a single layer.

### A. Data Flow (changes touch 3+ layers)

- [ ] Read flow traces correctly: Storage → Service → API → UI
- [ ] Write flow traces correctly: UI → API → Service → Storage
- [ ] Types/schemas correctly passed between layers?
- [ ] Errors properly propagated to caller?

### B. Code Reuse (modifying constants, creating utilities)

- [ ] Searched for existing similar code before creating new?
  ```bash
  grep -r "pattern" src/
  ```
- [ ] If the same value repeats, does it represent one stable concept whose callers must change together? Extract only then — two literals that merely happen to match today should stay separate.
- [ ] After batch modification, all occurrences updated?

### C. Import/Dependency (creating new files)

- [ ] Correct import paths (relative vs absolute)?
- [ ] No circular dependencies?

### D. Same-Layer Consistency

- [ ] Other places using the same concept are consistent?

---

## Step 6: Report and Fix

Report every violation you find. Then:

- Mechanical and local (lint nit, missing type, wrong import, dead branch, failing assertion) → fix in place, then re-run project checks.
- Design or judgment (naming a shared concept, moving a module boundary, changing a public interface, reassigning where behavior lives) → record the evidence and your recommendation, and stop. Do not rewrite it silently.

If a fix would touch files outside the current task's scope, say so and stop instead of widening the change.
