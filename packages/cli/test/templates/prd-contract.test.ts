import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { configurePlatform } from "../../src/configurators/index.js";

const repoRoot = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  "../../../..",
);
const checker = path.join(
  repoRoot,
  "packages/cli/scripts/check-prd-contract.mjs",
);
const temporaryRoots: string[] = [];

function copyContractFixture(language: "en" | "zh" = "en"): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "trellis-prd-contract-"));
  temporaryRoots.push(root);
  for (const source of ["packages", ".trellis"]) {
    fs.cpSync(path.join(repoRoot, source), path.join(root, source), {
      recursive: true,
      filter: (name) =>
        !name.includes("node_modules") && !name.includes("dist"),
    });
  }
  const configPath = path.join(root, ".trellis/config.yaml");
  const config = fs.readFileSync(configPath, "utf8");
  fs.writeFileSync(
    configPath,
    config.replace(/^language:\s*(?:en|zh)\s*$/m, `language: ${language}`),
    "utf8",
  );
  fs.copyFileSync(
    path.join(
      root,
      language === "zh"
        ? "packages/cli/src/templates/trellis/workflow.zh.md"
        : "packages/cli/src/templates/trellis/workflow.md",
    ),
    path.join(root, ".trellis/workflow.md"),
  );
  return root;
}

function check(root: string): void {
  execFileSync(process.execPath, [checker, "--check"], {
    env: { ...process.env, PRD_CONTRACT_ROOT: root },
    stdio: "pipe",
  });
}

function expectRejected(
  root: string,
  relativePath: string,
  from: string,
  to: string,
): void {
  const target = path.join(root, relativePath);
  fs.writeFileSync(
    target,
    fs.readFileSync(target, "utf8").replaceAll(from, to),
    "utf8",
  );
  expect(() => check(root)).toThrow();
}

function expectContractRejected(
  root: string,
  mutate: (contract: Record<string, unknown>) => void,
): void {
  const contractPath = path.join(
    root,
    "packages/cli/src/templates/common/prd-contract.json",
  );
  const contract = JSON.parse(fs.readFileSync(contractPath, "utf8")) as Record<
    string,
    unknown
  >;
  mutate(contract);
  fs.writeFileSync(contractPath, JSON.stringify(contract, null, 2), "utf8");
  expect(() => check(root)).toThrow();
}

const planningProfileArgs = [
  "--interaction-change",
  "false",
  "--data-model-change",
  "false",
  "--public-contract-change",
  "false",
  "--cross-layer-change",
  "false",
  "--state-lifecycle-change",
  "false",
  "--security-compatibility-rollout-change",
  "false",
  "--technical-tradeoff",
  "false",
];

function generatedSkill(
  root: string,
  name: string,
  relativePath = "SKILL.md",
): string {
  return fs.readFileSync(
    path.join(root, ".agents", "skills", name, relativePath),
    "utf8",
  );
}

function fencedMarkdownExample(content: string): string {
  const match = /```markdown\n([\s\S]*?)\n```/.exec(content);
  if (!match)
    throw new Error(
      "spec bootstrap planning reference has no markdown example",
    );
  return match[1];
}

afterEach(() => {
  for (const root of temporaryRoots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});

describe("PRD contract checker", () => {
  it.each(["en", "zh"] as const)(
    "accepts the generated %s root workflow contract block",
    (language) => {
      expect(() => check(copyContractFixture(language))).not.toThrow();
    },
  );

  it("accepts a quoted Chinese language setting for the root workflow", () => {
    const root = copyContractFixture("zh");
    const configPath = path.join(root, ".trellis/config.yaml");
    fs.writeFileSync(
      configPath,
      fs
        .readFileSync(configPath, "utf8")
        .replace("language: zh", 'language: "zh" # project locale'),
      "utf8",
    );
    expect(() => check(root)).not.toThrow();
  });

  it.each([
    [
      "section order",
      "packages/cli/src/templates/trellis/scripts/common/task_store.py",
      "## Requirements",
      "## User-visible Outcomes\n\n- TBD\n\n## Requirements",
    ],
    [
      "legacy acceptance heading",
      "packages/cli/src/templates/trellis/scripts/common/task_store.py",
      "## User-visible Outcomes",
      "## Acceptance Criteria",
    ],
    [
      "technical boundary",
      "packages/cli/src/templates/trellis/workflow.md",
      "technical requirements",
      "product requirements",
    ],
    [
      "UI approval gate",
      "packages/cli/src/templates/trellis/workflow.md",
      "task.py prototype-status <task>",
      "task.py prototype-pending <task>",
    ],
    [
      "numbered requirements",
      "packages/cli/src/templates/trellis/scripts/common/task_store.py",
      "### R1 Add",
      "### Add",
    ],
    [
      "mapped outcomes",
      "packages/cli/src/templates/trellis/scripts/common/task_store.py",
      "**O1 (R1.1)**",
      "**O1**",
    ],
    [
      "Mermaid changed class",
      "packages/cli/src/templates/common/skills/brainstorm.md",
      "classDef changed",
      "classDef emphasis",
    ],
    [
      "Mermaid red link",
      "packages/cli/src/templates/common/skills/brainstorm.md",
      "linkStyle 0 stroke:#dc2626",
      "linkStyle 0 stroke:#000000",
    ],
    [
      "legacy root PRD definition",
      ".trellis/workflow.md",
      "Goals are ordered lists",
      "requirements, constraints, and acceptance criteria",
    ],
  ])("rejects %s drift", (_name, relativePath, from, to) => {
    expectRejected(copyContractFixture(), relativePath, from, to);
  });

  it("rejects drift in the localized root PRD contract block", () => {
    expectRejected(
      copyContractFixture("zh"),
      ".trellis/workflow.md",
      "目标使用有序列表",
      "目标使用未编号列表",
    );
  });

  it.each([
    [
      "UI approval",
      (contract: Record<string, unknown>) => {
        contract.uiPrototypeApprovalRequired = false;
      },
    ],
    [
      "UI prototype start gate",
      (contract: Record<string, unknown>) => {
        contract.uiPrototype = {};
      },
    ],
    [
      "planning profile",
      (contract: Record<string, unknown>) => {
        (contract.planningProfile as Record<string, unknown>).allFalseTier =
          "complex";
      },
    ],
    [
      "requirement numbering",
      (contract: Record<string, unknown>) => {
        (contract.requirements as Record<string, unknown>).emptyGroupsAllowed =
          true;
      },
    ],
    [
      "Mermaid red link",
      (contract: Record<string, unknown>) => {
        (
          contract.interactionDiagram as Record<string, unknown>
        ).requiredLinkStyle = "stroke:#000000";
      },
    ],
    [
      "database comments",
      (contract: Record<string, unknown>) => {
        (
          contract.databaseDesign as Record<string, unknown>
        ).fieldCommentsRequired = false;
      },
    ],
    [
      "technical boundary",
      (contract: Record<string, unknown>) => {
        (contract.technicalDetailTargets as Record<string, string[]>).design = [
          "product copy",
        ];
      },
    ],
  ])("rejects invalid contract %s", (_name, mutate) => {
    expectContractRejected(copyContractFixture(), mutate);
  });

  it.each([
    ["en", "Goal", "Requirements", "User-visible Outcomes"],
    ["zh", "目标", "需求", "用户可见结果"],
  ])(
    "creates a real %s PRD skeleton",
    (language, goal, requirements, outcomes) => {
      const root = copyContractFixture();
      execFileSync("git", ["init", "-q"], { cwd: root });
      const result = spawnSync(
        process.platform === "win32" ? "python" : "python3",
        [
          ".trellis/scripts/task.py",
          "create",
          "PRD probe",
          "--description",
          "Verify the generated PRD contract",
          "--slug",
          `prd-${language}`,
          "--assignee",
          "probe",
          "--no-start",
        ],
        {
          cwd: root,
          encoding: "utf8",
          env: { ...process.env, TRELLIS_LANGUAGE: language },
        },
      );
      expect(result.status, result.stderr).toBe(0);
      const taskDir = fs
        .readdirSync(path.join(root, ".trellis/tasks"))
        .find((name) => name.endsWith(`prd-${language}`));
      expect(taskDir).toBeDefined();
      if (!taskDir)
        throw new Error("task.py create did not create the PRD probe task");
      const prd = fs.readFileSync(
        path.join(root, ".trellis/tasks", taskDir, "prd.md"),
        "utf8",
      );
      const taskData = JSON.parse(
        fs.readFileSync(
          path.join(root, ".trellis/tasks", taskDir, "task.json"),
          "utf8",
        ),
      );
      expect(prd.indexOf(`## ${goal}`)).toBeLessThan(
        prd.indexOf(`## ${requirements}`),
      );
      expect(prd.indexOf(`## ${requirements}`)).toBeLessThan(
        prd.indexOf(`## ${outcomes}`),
      );
      expect(prd).toMatch(/\n1\. /);
      expect(prd).toMatch(/\n### R1 /);
      expect(prd).toMatch(/\n- \*\*R1\.1/);
      expect(prd).toMatch(/\n- \[ \] \*\*O1\s*[（(]R1\.1[）)]/);
      expect(prd).toMatch(/\n- \[ \]/);
      expect(taskData.meta).toMatchObject({
        planning_contract_version: "2",
        planning_tier: "pending",
      });
    },
  );

  it.each([
    {
      language: "en" as const,
      headings: ["Goal", "Requirements", "User-visible Outcomes"],
      profile: "task.py set-planning-profile <task>",
      profileStatus: "task.py planning-status <task>",
      prototypeStatus: "task.py prototype-status <task>",
      prototypeApproval: "task.py approve-prototype <task> <approval-evidence>",
      complexityGuard: "Document Complexity Guardrail",
      complexityCheck: "Document Complexity and Correctness",
      criticalPaths: "Mermaid Critical Paths",
    },
    {
      language: "zh" as const,
      headings: ["目标", "需求", "用户可见结果"],
      profile: "task.py set-planning-profile <task>",
      profileStatus: "task.py planning-status <task>",
      prototypeStatus: "task.py prototype-status <task>",
      prototypeApproval: "task.py approve-prototype <task> <approval-evidence>",
      complexityGuard: "文档复杂度护栏",
      complexityCheck: "文档复杂度与正确性",
      criticalPaths: "关键路径图",
    },
  ])(
    "writes a semantically complete $language planning surface through the Codex configurator",
    async (contract) => {
      const root = copyContractFixture();
      await configurePlatform("codex", root, { language: contract.language });

      // These are installed artifacts, not source-template reads: a configurator
      // must preserve the planning contract for each locale when it materializes
      // the shared .agents skill tree.
      const continueSkill = generatedSkill(root, "trellis-continue");
      const beforeDev = generatedSkill(root, "trellis-before-dev");
      const brainstorm = generatedSkill(root, "trellis-brainstorm");
      const checkSkill = generatedSkill(root, "trellis-check");
      const taskSystem = generatedSkill(
        root,
        "trellis-meta",
        "references/local-architecture/task-system.md",
      );
      const specPlanning = generatedSkill(
        root,
        "trellis-spec-bootstrap",
        "references/spec-task-planning.md",
      );

      // Resume guidance must use the persisted profile and prototype state, and
      // must not strand a checked task before the spec-update/commit phases.
      for (const value of [
        contract.profileStatus,
        contract.prototypeStatus,
        contract.prototypeApproval,
        "3.3",
        "3.4",
      ])
        expect(continueSkill).toContain(value);

      // PRD shape is a user-facing contract. The planning skill must state all
      // three fixed sections and preserve both R/O numbering schemes.
      for (const heading of contract.headings)
        expect(brainstorm).toContain(heading);
      expect(brainstorm).toContain("R1/R1.1");
      expect(brainstorm).toContain("O1");
      for (const value of [
        contract.profile,
        contract.prototypeStatus,
        contract.prototypeApproval,
        contract.criticalPaths,
        contract.complexityGuard,
      ])
        expect(brainstorm).toContain(value);

      // The supporting planning surfaces must retain the same operational rules,
      // rather than relying on the brainstorm source alone.
      expect(beforeDev).toContain("prd.md");
      expect(beforeDev).toContain("design.md");
      expect(beforeDev).toContain("implement.md");
      expect(checkSkill).toContain(contract.complexityCheck);
      for (const value of [
        contract.profile,
        contract.profileStatus,
        contract.prototypeStatus,
        contract.prototypeApproval,
      ])
        expect(taskSystem).toContain(value);

      // The bootstrap example is executable planning guidance, not illustrative
      // prose. Put the configured locale's example in a real v2 task, persist a
      // complete profile, then use the existing planning-status gate to parse it.
      const taskCreate = spawnSync(
        process.platform === "win32" ? "python" : "python3",
        [
          ".trellis/scripts/task.py",
          "create",
          "Spec planning probe",
          "--description",
          "Validate the bootstrap planning example",
          "--slug",
          `spec-bootstrap-${contract.language}`,
          "--assignee",
          "probe",
          "--no-start",
        ],
        {
          cwd: root,
          encoding: "utf8",
          env: { ...process.env, TRELLIS_LANGUAGE: contract.language },
        },
      );
      expect(taskCreate.status, taskCreate.stderr).toBe(0);
      const taskDirName = fs
        .readdirSync(path.join(root, ".trellis/tasks"))
        .find((name) => name.endsWith(`spec-bootstrap-${contract.language}`));
      expect(taskDirName).toBeDefined();
      if (!taskDirName)
        throw new Error("task.py create did not create a bootstrap probe task");
      const taskDir = path.join(root, ".trellis/tasks", taskDirName);
      fs.writeFileSync(
        path.join(taskDir, "prd.md"),
        fencedMarkdownExample(specPlanning),
        "utf8",
      );
      const profile = spawnSync(
        process.platform === "win32" ? "python" : "python3",
        [
          ".trellis/scripts/task.py",
          "set-planning-profile",
          taskDir,
          ...planningProfileArgs,
        ],
        {
          cwd: root,
          encoding: "utf8",
          env: { ...process.env, TRELLIS_LANGUAGE: contract.language },
        },
      );
      expect(profile.status, profile.stderr).toBe(0);
      const status = spawnSync(
        process.platform === "win32" ? "python" : "python3",
        [".trellis/scripts/task.py", "planning-status", taskDir],
        {
          cwd: root,
          encoding: "utf8",
          env: { ...process.env, TRELLIS_LANGUAGE: contract.language },
        },
      );
      expect(status.status, status.stdout + status.stderr).toBe(0);
      expect(JSON.parse(status.stdout)).toMatchObject({
        valid: true,
        errors: [],
      });
    },
  );
});
