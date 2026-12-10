# Skill Router and Workflow Orchestration: Design

- **Date:** 2026-12-09
- **Status:** Proposed (needs the owner's review before implementation)
- **Scope:** this repository only. Nothing outside it is created or changed.

## Goal

When an agent (Claude Code) works in this repository, it should be able to:

- work out which skill, or short chain of skills, a request needs;
- load only that context;
- pass findings from one skill to the next.

The router must not change how any skill works on its own, and must not
create skills just to fill the architecture.

## 1. Audit: what exists today

### In this repository

- **No agent skills.** There is no `.claude/` directory, `CLAUDE.md` or
  root `AGENTS.md`.
- **`apps/web/AGENTS.md`** holds only the rules that Next.js generates itself.
  Read the bundled Next.js docs before writing code; follow the upgrade
  reminders.
- **Conventions an agent must respect:**
  - ADRs in `docs/adr/` for every decision that is expensive to reverse.
  - No fabricated data (ADR 0003).
  - Append-only snapshots (ADR 0002).
  - The licensing and cost register in `docs/DATA-SOURCES.md`.
- **Roadmap issues use a fixed structure:**
  - Every issue has Objective, Scope, Technical Considerations, Acceptance
    Criteria, Dependencies and Testing Requirements.
  - Research spikes add an Evaluate table and a Decision Output.
- **Tests and CI:**
  - Tests use vitest (`apps/web`) and plain `node` scripts (`landing`).
  - CI has three jobs: `landing`, `web`, and `e2e` (the `e2e` job arrives with
    PR #148).

### Skills available to an agent here (installed on the owner's machine)

The router can recommend these by name only. It never copies, edits or
installs them, and this repository does not depend on their source.

| Kind | Skills |
| --- | --- |
| Claude Code built-ins | `code-review`, `security-review`, `simplify`, `run`, `init`, `claude-api` |
| Plugins | `agentsystem-core:ship`, `nateherk-design:scroll-craft`, `caveman:caveman-review` |
| Personal skills | `design-taste-frontend` (taste-skill); project-management skills (backlog, sizing, sprint, release notes, license audit, tech debt, postmortem, onboarding) |

### How discovery works now

Claude Code already loads context progressively:

- every installed skill's description is always in context;
- the full `SKILL.md` loads only when the skill is invoked;
- references load when the skill's own instructions say to.

What is missing:

- no shared view of which skill to use for this repository's kinds of work;
- no relationships between skills;
- no record of what has been loaded or produced;
- no tests of routing decisions.

### Gaps

The workflows in the request are this repository's daily work:

- issue analysis and planning from roadmap issues;
- PR review;
- security review;
- architecture decisions (ADRs);
- research spikes;
- testing strategy;
- frontend and accessibility.

Only some of these are covered by installed skills (`code-review`,
`security-review`, `design-taste-frontend`). The rest have none (see D3).

## 2. Design principles

1. **Layer, don't replace.** Native description matching stays the fast path.
   A request one skill clearly owns never goes through the router.
2. **Routing data only.** The registry holds metadata, never skill
   instructions.
3. **The model judges; the script constrains.**
   - A deterministic script shortlists candidates and enforces hard rules:
     mode ceiling, boundaries, duplicates.
   - It is testable.
   - The model makes the final pick from the shortlisted descriptions.
4. **Files carry findings.** Each step's output is a file the next step reads.
5. **Approvals never chain.** Every step that writes to GitHub or to code keeps
   its own approval.
6. **No new dependencies.** The script is Node (the version CI already uses),
   with no packages, and it is tested with `node --test`.

## 3. Layout

```
.claude/skills/skill-router/
  SKILL.md                 # when and how to route; orchestration rules
  registry.json            # routing metadata for every skill (no instructions)
  workflows.json           # reusable, optional multi-skill templates
  references/
    routing-rules.md       # signals, scoring, ambiguity and conflict rules
    orchestration.md       # ledger format, hand-off contract, approvals
    repo-context.md        # pointers to ADRs, issue format, test commands
  scripts/route.mjs        # list | match | plan | ledger | validate
  test/
    registry.test.mjs
    route.test.mjs
    workflows.test.mjs
    ledger.test.mjs
    cases.json             # golden routing cases
```

- **Install:** `.claude/skills/` is project scope, so Claude Code discovers
  it automatically in this repo; there's nothing to install.
- **CI:** gets a small `skills` job that runs
  `node --test .claude/skills/skill-router/test`.

## 4. Registry

There is one entry per skill. Each entry carries:

- `name`, `source` (`project` | `builtin` | `plugin` | `personal`);
- `categories`, `responsibility`, `intents`, `objects`, `mode`;
- `use_when`, `not_for` (each with an owner);
- `inputs`, `outputs`, `references` (required/optional), `requires`;
- typed `edges`.

```json
{
  "code-review": {
    "source": "builtin",
    "categories": ["code-review"],
    "responsibility": "Find correctness bugs in a diff or PR",
    "intents": ["review"],
    "objects": ["pr", "diff", "branch"],
    "mode": "read-only",
    "use_when": ["review PR", "check my diff"],
    "not_for": [{"what": "security-specific review", "owner": "security-review"}],
    "outputs": ["review findings"],
    "edges": [
      {"type": "escalates", "to": "security-review",
       "when": "diff touches auth, sessions, secrets, API routes or SQL",
       "carries": "the flagged files"}
    ]
  }
}
```

- **`mode` (ceiling):**
  - `read-only`
  - `local-draft` (local files only)
  - `gated-write` (GitHub or code, behind approval)
- **`intents`:** a closed vocabulary: analyze, plan, review, audit, design,
  implement, test, report, document. Intents are what separate "make a plan"
  from "do it".
- **Categories:**
  - can be many-to-many;
  - only organize discovery;
  - adding one is a JSON edit.
  - Starting set: Software Development, Code Review & Quality, Architecture &
    System Design, Frontend & UI/UX, Backend & Infrastructure, Testing &
    Debugging, Project Management, Documentation & Research, Data & Licensing.
- **Only `project` entries are owned here.** The other sources are routing
  hints. Validation checks that they are installed when it can, and gives a
  warning, never a failure, so CI does not depend on the owner's machine.

**Validation (`route.mjs validate`, also run in CI):**

- Every directory in `.claude/skills/*/SKILL.md` has an entry, and names
  match the frontmatter.
- Every reference path exists.
- Every edge and every `not_for` owner is a known skill.
- Every intent is in the vocabulary.
- No two skills claim the same primary `(intent, object)` pair unless one
  lists the other in `not_for`. This is the duplicate-responsibility check.

## 5. Routing

`route.mjs match "<request>"` returns a JSON shortlist. It never decides on
its own.

1. **Signals.** It extracts:
   - intent verbs, mapped to the vocabulary;
   - objects (PR, issue, ADR, migration, page, provider…);
   - a requested ceiling. "Plan", "analyze" and "don't change anything" cap it;
     "implement", "fix" and "open a PR" raise it.
2. **Score.**
   - Points come from intent match, object match, `use_when` match and
     category match.
   - It subtracts when a `not_for` matches, and when the skill's mode is above
     the ceiling.
   - A skill needs an intent **and** an object match to be shortlisted, so no
     single keyword can carry it.
3. **Result:**
   - `single`: one clear winner.
   - `chain`: the request asks for something reached through an edge.
   - `clarify`: the top two are within the margin and joined by a `not_for`
     edge. Both boundary sentences are returned.
   - `none`: nothing clears the floor.
4. **The model decides.** It reads only the shortlisted descriptions, picks,
   and states the choice and the reason in one line.

**Rules:**

- **Planning never turns into implementation.** With a `plan` ceiling, no
  `gated-write` step runs. The chain stops at the plan and names the next
  step.
- **`clarify` means one question.** The router never picks silently.
- **`none` means saying so.** The router then works without a skill. It never
  stretches a skill past its `not_for`.
- **Supporting skills only on evidence.** An edge's `when` must be true for
  the request or for findings so far. Example: a PR review loads
  `security-review` only after the diff shows auth or SQL changes.

## 6. Progressive disclosure

| Stage | Loaded | Trigger |
| --- | --- | --- |
| 1. Discovery | Router `SKILL.md` + `route.mjs list` (one line per skill) | Native trigger or `/skill-router` |
| 2. Selection | Full `SKILL.md` of the primary skill only | Skill tool |
| 3. References | The primary's required references, when its workflow says so; repo context (ADRs, issue) only as named in `repo-context.md` | The skill |
| 4. Execution | Supporting skill or optional reference, when a finding triggers an edge | Router rules + ledger |

## 7. Orchestration

### The ledger

The ledger is `.skill-run.json`, kept in the working directory and ignored by
git. It records:

- the objective, quoted verbatim;
- the ceiling;
- the skills loaded;
- the references read (by path);
- the artifacts produced (path plus the step that produced it);
- the approvals (step, scope, time);
- open conflicts.

`route.mjs ledger add-ref` reports when a reference is already loaded, so
nothing is read twice. Each step re-reads the objective before it starts.

### Hand-off

A step's input is the previous step's artifact, named in the edge's
`carries`. The next step does not redo the earlier work.

### Workflow templates

These are optional, and any step can be dropped. Each is grounded in this
repo's flow.

| Workflow | Steps |
| --- | --- |
| `issue-to-plan` | issue analysis (reads roadmap issue + ADRs) → plan; stops there |
| `issue-to-pr` | issue analysis → implement → test → `code-review` (→ `security-review` if triggered) |
| `pr-review` | `code-review` → `security-review` (conditional) → final recommendation |
| `research-spike` | research → ADR draft → licensing and cost register update |
| `frontend-change` | `design-taste-frontend` → implement → e2e smoke + accessibility check |

Steps without an installed skill are done by the agent directly, following
`repo-context.md`, until a project skill exists (D3).

### Conflicts

- A skill's own rules always hold within its own step.
- When skills disagree, the router records the conflict in the ledger and
  asks the user.
- Repo rules (ADR 0003 no fabricated data, append-only snapshots) override any
  skill.

## 8. Changes to existing things

- **No changes to any installed skill.**
- **README:** a short "Agent skills" section that links here.
- **`.gitignore`:** add `.skill-run.json`.
- **CI:** add a `skills` job (Node only, no database).

## 9. Testing

- **`registry.test.mjs`:**
  - discovery;
  - categories;
  - reference paths;
  - edges;
  - the duplicate-responsibility check;
  - a missing external skill gives a warning, not a failure.
- **`route.test.mjs`:** about 40 golden cases from real work in this repo.
  Examples:
  - "review PR 148" → `single` `code-review`.
  - "review the auth PR" → `code-review`, with `security-review` allowed.
  - "analyze #7 and give me a plan" → plan ceiling; implement forbidden.
  - "implement #7" → `chain`.
  - "polish the landing hero" → `design-taste-frontend` or `scroll-craft`,
    which returns `clarify`.
  - "what shipped this sprint" → project-management skill.
  - "make it better" → `none` or `clarify`.
- **`workflows.test.mjs`:**
  - steps follow edges;
  - steps can be dropped;
  - the plan ceiling truncates before the first `gated-write`.
- **`ledger.test.mjs`:**
  - duplicate reference loads are caught;
  - artifacts are reused;
  - approvals are scoped per step and never inherited;
  - the objective is preserved.

**Known limit:** these tests cover the shortlist and the rules, not the
model's final pick. An optional later step is a model-in-the-loop evaluation
over the same `cases.json`.

## 10. Implementation order (after review)

Each step is one commit on this branch, with tests green.

1. `registry.json` + `validate` + registry tests.
2. `list` / `match` + golden cases.
3. `workflows.json` + `plan` + truncation tests.
4. Ledger + tests.
5. Router `SKILL.md` + references.
6. README section, `.gitignore`, CI `skills` job.

## Decisions needed

- **D1 — Skills outside this repo.** List the installed built-in, plugin and
  personal skills as recommend-only entries? Recommended: yes for built-ins
  and plugins. For the personal project-management skills, your call. They
  live in another organization's repo; listing them only names them, and
  nothing there is touched.
- **D2 — When the router triggers.** Automatically only for multi-step,
  ambiguous or "which skill" requests, plus `/skill-router`. Recommended: yes.
- **D3 — Project skills for this repo's workflows.**
  - Candidates: `issue-analysis` (roadmap issue format plus ADR awareness),
    `adr-writer` and `research-spike` (Evaluate table, licensing register).
  - Recommended: build them later as separate PRs, one per skill.
  - Version 1 of the router routes to the agent directly for those steps.
