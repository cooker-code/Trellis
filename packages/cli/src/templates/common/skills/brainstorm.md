# Trellis Brainstorm

## Non-Negotiable Planning Contract

A request to build, implement, fix, refactor, or "go ahead" is not approval to leave planning. Task-creation consent is also not implementation approval.

For every non-trivial task, the user must respond at least once after the initial request before implementation begins. If no clarification is needed, that response must approve the final planning summary described below.

While any user-owned product, scope, UX, compatibility, risk, or acceptance decision remains unresolved, end the turn with exactly one highest-value question. Do not edit product code, dispatch implementation, or run `task.py start`.

## Non-Negotiable Evidence Rule

If a question can be answered by exploring the codebase, explore the codebase instead.

This is mandatory. Before asking the user a question, first check whether the answer is already available in code, tests, configs, docs, existing specs, or task history.

Do not ask the user to confirm facts that the repository can answer. Ask only for product intent, preference, scope, risk tolerance, acceptance behavior, or decisions that remain ambiguous after inspection.

Repository evidence establishes current behavior and technical constraints. The user's intended behavior, feature scope boundaries, and UX preferences are never answerable by repository evidence alone, even when an existing pattern exists; existing patterns are options and recommendation evidence, not decisions.

---

Use this skill during Phase 1 planning to turn the user's request into clear requirements and planning artifacts.

## Preconditions

Use this skill only after task-creation consent has been given and the user is ready to enter Trellis planning.

If no task exists yet, create one:

```bash
TASK_DIR=$({{PYTHON_CMD}} ./.trellis/scripts/task.py create "<short task title>" --description "<one-line summary>" --slug <slug>)
```

Use a concise title from the user's request. Both the title and `--description` must be non-empty — `create` rejects blanks, and a record with either one empty is refused at archive. Use a slug without a date prefix. `task.py create` adds the `MM-DD-` directory prefix automatically.

`task.py create` creates the default `prd.md`. Update that file with the current understanding before asking follow-up questions.

Use the Trellis Markdown contract when updating planning materials: `prd.md` is `trellis-prd`; `design.md`, `implement.md`, and `research/` materials are `trellis-doc`. Ordinary documents preserve or supply stable `id`, appropriate `type`, `title`, and truthful `status`: new or inferred content starts `draft`, while an existing document keeps its actual lifecycle. Preserve existing YAML, body text, and real relations. Skills and other tool-protocol files do not use this contract.

## Planning Flow

1. Capture the user's request and initial known facts in `prd.md`.
2. Inspect available evidence before asking questions:
   - code, tests, fixtures, and configs
   - README files, docs, existing specs, and domain notes
   - related Trellis tasks, research files, and session history when present
3. Separate what you found into:
   - confirmed facts
   - product intent still needed from the user
   - scope or risk decisions still needed from the user
   - likely out-of-scope items
4. If a user-owned decision remains, ask the single highest-value question, include your recommendation and trade-off, then stop. Do not perform implementation work in the same turn.
5. After each user answer, update `prd.md`, recompute the decision inventory, and repeat from step 2.
6. When no user-owned decision remains, create or update `design.md` and `implement.md` for complex tasks.
7. Run the requirement convergence gate, then the PRD convergence pass.
8. Present the final planning summary and stop. Do not run `task.py start` or edit product code in the same turn.
9. Only a subsequent user message that explicitly approves the latest planning summary authorizes `task.py start` and implementation. If the artifacts change materially after approval, repeat the final review.

Do not invent a project-specific product/spec hierarchy. If the repository already has product, domain, or spec docs, use them. If it does not, proceed with the evidence that exists.

## Question Rules

Ask only one question per message.

Each question must include:

- the decision needed
- why the answer matters
- your recommended answer
- the trade-off if the user chooses differently

Do not ask process questions such as whether to search, inspect files, or continue brainstorming. Do the evidence work directly. Ask the user only when the remaining issue is a product decision, preference, scope boundary, or risk tolerance choice.

Recommendations are not default selections. Never choose a recommended product decision on the user's behalf merely because the user asked for implementation.

Do not manufacture clarification questions when the request and repository evidence already resolve every decision. In that case, proceed directly to the final planning summary, which still requires a subsequent explicit approval.

The final review is a required phase-transition gate, not a prohibited process question. Task-creation consent, the initial implementation request, and approval given before the latest final summary do not satisfy this gate.

## Thinking Framework: First Principles Analysis

When requirements are vague, solutions feel over-engineered, or you're about to add complexity "because everyone does" — decompose to fundamental truths before reasoning upward.

### Step 1: Restate the Problem

Strip away implementation details to one sentence.

> Bad: "We need to add Redis caching to the user profile endpoint"
> Good: "User profile data takes too long to load"

### Step 2: List Fundamental Truths

What is absolutely true (not opinion or convention)?

| Category | Examples |
|----------|----------|
| **Physical constraints** | Network latency ≥ 0, disk I/O has limits |
| **Business rules** | "Users must see their own data" |
| **Technical invariants** | "Data must be consistent" |
| **User needs** | "The user wants X within Y seconds" |

### Step 3: Challenge Assumptions

For each component of the current plan:

- **Fact or convention?** "We always use REST" — why?
- **What if we removed this?** If nothing breaks, it's unnecessary.
- **Solving the actual problem or a symptom?** Trace the causal chain.
- **Who benefits from this complexity?** If "nobody", simplify.

### Step 4: Build Up from Truths

1. Start with the minimum viable mechanism satisfying all truths
2. Add complexity only when a specific truth demands it
3. Each addition must answer: "Which truth requires this?"

### Step 5: Validate

- Does the solution solve the original problem?
- What assumptions need verification?
- What's the simplest experiment to test this?

## Requirement Convergence Gate

Before final review, verify all of the following:

- the user outcome and product value are explicit
- in-scope and out-of-scope behavior are explicit
- User-visible Outcomes describe observable results
- user-owned product, scope, UX, compatibility, and risk decisions are resolved
- blocking open questions are empty
- technical unknowns are researched or explicitly deferred without changing MVP behavior

Tasks derived as `lightweight` may omit `design.md` and `implement.md`; tasks derived as `complex` require both. A `pending` profile cannot `start`. No tier may skip evidence inspection, requirement convergence, final review, or fresh implementation approval.

The final planning summary must show Goal, numbered Requirements, mapped User-visible Outcomes, all seven planning-profile answers, the derived tier, Key Decisions, relevant Risks or Deferred Items, and artifact status. Save the complete profile with `task.py set-planning-profile`; never classify lightweight/complex from free-form judgment alone. Create UI tasks with `--meta ui=true`; User-visible Outcomes must retain the managed prototype entry, preview, status, and digest block. After showing the latest prototype, record explicit approval with `task.py approve-prototype <task> <approval-evidence>` and report `prototype-status` including PRD consistency.

## Artifact Rules

`prd.md` is a human-readable product contract with exactly these fixed core sections in this order:

- `Goal` — an ordered list of user outcomes and value
- `Requirements` — user/product behavior and user-understandable product stages, grouped by actual change type with stable `R1` / `R1.1` IDs
- `User-visible Outcomes` — verifiable `O1` checklist items mapped to requirement IDs

Use optional background, scope, or Mermaid material only when it improves understanding. `Confirmed Facts` is temporary exploration material, never a final PRD section. Technical design belongs in `design.md`; ordered execution and validation commands belong in `implement.md`; source diagnosis and `file:line` evidence belong in `research/`.

`design.md` records technical design for complex tasks:

- architecture and boundaries
- data flow and contracts
- compatibility and migration notes
- important trade-offs
- operational or rollback considerations

`implement.md` records execution planning for complex tasks:

- ordered implementation checklist
- validation commands
- risky files or rollback points
- follow-up checks before `task.py start`

Tasks derived as `lightweight` may have only `prd.md`. Tasks derived as `complex` must have `prd.md`, `design.md`, and `implement.md` before `task.py start`; `pending` tasks cannot `start`.

`implement.md` is not a replacement for `implement.jsonl`. On sub-agent-dispatch workflows, `implement.jsonl` and `check.jsonl` must each contain at least one real spec/research entry before `task.py start`; an empty manifest, or one holding only a legacy `_example` placeholder row, does not count. Inline workflows skip this JSONL gate because Phase 2 loads context through `trellis-before-dev`.

## Test planning boundary

Read .trellis/spec/test/index.md and its applicable project references during planning. Use .trellis/spec/test/discovery.md only for onboarding, a missing/broken entry, or relevant stale/conflicting facts. Legacy projects without either file use existing testing documentation and report the gap; do not invent commands or make unrelated testing infrastructure, historical coverage, or CI redesign a completion condition.

Project test rules are durable knowledge. An ordinary PRD records this change's expected behavior, necessary boundary, and verification; complex risk adds selected checks and environment to existing design/implementation material. During context curation, add only real, applicable test index and linked spec/research paths to implement.jsonl and check.jsonl. Task creation retains empty manifests. Do not create a separate test plan, mandatory matrix, or per-cycle TDD report.

## PRD Convergence Pass

Before declaring planning ready or running `task.py start`, rewrite `prd.md` once against the final structure described in the artifact rules above. This is not optional cleanup; it is the final planning gate.

The pass must be lossless:

- Collapse repeated facts into one authoritative section.
- Fold temporary brainstorm sections such as `What I already know`, `Assumptions`, and resolved `Open Questions` into Goal, Background, Requirements, or User-visible Outcomes. Move technical notes to `design.md` and evidence to `research/`.
- Remove resolved open questions instead of leaving empty or already-answered sections.
- Merge parallel bug and requirement lists when they describe the same work; keep each defect's severity, evidence, and file:line anchors in research and its outcome mapping on the owning requirement.
- Preserve every decision, user constraint, requirement ID, and outcome mapping; move file:line anchors to `research/`.
- Do not proceed to final review while any blocking open question remains.

After the pass, read `prd.md` top to bottom and verify that no fact is repeated across sections unless the repetition adds new information.

## Mermaid Critical Paths

Use Mermaid only when a dependency or flow is hard to understand in prose. Important paths must use a `critical` class, a red `linkStyle`, and explicit node labels; colour alone is never meaning. For example:

```mermaid
flowchart LR
  A["Critical entry"] --> B["Critical processing"] --> C["Critical result"]
  classDef critical fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:2px;
  class A,B,C critical;
  linkStyle 0,1 stroke:#dc2626,stroke-width:3px;
```

## Document Complexity Guardrail

Before final review, apply this minimum filter to every planning artifact:

1. Does the user need this content to make a decision?
2. Would a table, key diagram, or invariant communicate it more clearly?
3. Should agent-only execution detail move down into `implement.md`?
4. Should audit-only evidence move into `research/`?
5. If removed, would it affect a decision, execution, or acceptance check? If not, remove it.

Never use this filter to remove an explicit user request, safety boundary, compatibility requirement, acceptance criterion, or evidence necessary to verify completion. For a `reviewable` document profile, put the one-line outcome, scope, confirmed decisions, non-negotiable rules, and success criteria inside the approval-surface markers; keep resolved questions out of the final PRD.

## Quality Bar

Before declaring planning ready:

- `prd.md` contains numbered change-type Requirements and mapped, testable User-visible Outcomes.
- `prd.md` has passed the PRD convergence pass: no unresolved temporary brainstorm sections, no duplicate facts across sections, and no lost decisions or outcome mappings.
- Repository-answerable questions have already been answered through inspection.
- Blocking open questions are empty.
- The persisted planning profile is complete; derived complex tasks have `design.md` and `implement.md`.
- Sub-agent-dispatch tasks have real curated entries in both `implement.jsonl` and `check.jsonl`; seed-only manifests are not ready.
- The latest final planning summary has been presented to the user.
- In a subsequent message, the user explicitly approved that summary for implementation.

Do not start implementation merely because the user originally asked for implementation.

<!-- prd-contract:START -->
## PRD Contract

Final `prd.md` sections are `Goal`, `Requirements`, and `User-visible Outcomes` in that order. Goals are ordered lists; Requirements use actual change-type groups with `R1/R1.1` IDs; User-visible Outcomes use `O1` checklists mapped to requirement IDs. Technical design (technical requirements, algorithms, data contracts, compatibility, rollout, rollback) belongs in `design.md`; ordered execution (ordered checklist, commands, test execution) belongs in `implement.md`; source diagnosis (source diagnosis, file:line evidence, investigation facts) belongs in `research/`.

Use `task.py set-planning-profile <task> ...` to answer all seven profile questions at once: all `false` derives `lightweight`, any `true` derives `complex`, and unresolved answers derive `pending` and block `start`. Complex tasks require `design.md` and `implement.md`.

UI work uses `--meta ui=true` and the standard `prototype/manifest.json`; User-visible Outcomes must show the prototype entry, preview, status, and digest. Inspect current state with `task.py prototype-status <task>`, then record approval and synchronize the PRD with `task.py approve-prototype <task> <approval-evidence>`; `task.py start` is a hard gate.

Diagrams are normally optional. When `interaction_change=true`, put one in User-visible Outcomes and identify the changed flow with Add/Change/Remove text, `classDef changed`, and red `linkStyle` (`stroke:#dc2626`).

When `data_model_change=true`, `design.md` must include the data model, executable `DDL`, table and every-field comments, constraints, migration, and rollback; an `ER` diagram is optional.

```mermaid
flowchart LR
  A["Existing entry"] --> B["Change: confirmation step"] --> C["Existing result"]
  classDef changed fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:2px;
  class B changed;
  linkStyle 0 stroke:#dc2626,stroke-width:3px;
```
<!-- prd-contract:END -->
