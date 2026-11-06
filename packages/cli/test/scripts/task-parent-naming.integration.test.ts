/**
 * Integration tests for the Story parent naming contract in task.py.
 *
 * The test stamps the shipped Python templates into a fresh repository and
 * exercises the real `create --parent` and `add-subtask` command paths.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const TEMPLATE_SCRIPTS = path.resolve(
  __dirname,
  "../../src/templates/trellis/scripts",
);
const DEVELOPER = "tester";
const sessionEnvKeys = [
  "TRELLIS_CONTEXT_ID",
  "PI_SESSION_ID",
  "CODEX_SESSION_ID",
  "CODEX_THREAD_ID",
  "CLAUDE_SESSION_ID",
  "OPENCODE_RUN_ID",
  "CURSOR_SESSION_ID",
];

function hasPython(): boolean {
  try {
    execFileSync("python3", ["--version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function setupRepo(tmp: string): void {
  fs.mkdirSync(tmp, { recursive: true });
  fs.cpSync(TEMPLATE_SCRIPTS, path.join(tmp, ".trellis", "scripts"), {
    recursive: true,
  });
  const taskStorePath = path.join(
    tmp,
    ".trellis",
    "scripts",
    "common",
    "task_store.py",
  );
  const taskStore = fs.readFileSync(taskStorePath, "utf-8");
  const patchedTaskStore = taskStore
    .replace("import re\n", "import os\nimport re\n")
    .replace(
      "from .io import describe_json_read_failure, read_json, read_json_checked, write_json",
      "from .io import describe_json_read_failure, read_json, read_json_checked, write_json as _write_json",
    )
    .replace(
      "\n\n# =============================================================================\n# Helper Functions",
      `

_test_write_json_calls = 0


def write_json(path: Path, data: dict) -> bool:
    """Fail one write only when the integration fixture requests it."""
    global _test_write_json_calls
    _test_write_json_calls += 1
    fail_on = os.environ.get("TRELLIS_TEST_FAIL_WRITE_JSON_CALL")
    if fail_on == str(_test_write_json_calls):
        return False
    return _write_json(path, data)


# =============================================================================
# Helper Functions`,
    );
  if (patchedTaskStore === taskStore) {
    throw new Error("task_store fixture injection did not match its source");
  }
  fs.writeFileSync(taskStorePath, patchedTaskStore, "utf-8");
  const result = spawnSync(
    "python3",
    [".trellis/scripts/init_developer.py", DEVELOPER],
    { cwd: tmp, encoding: "utf-8" },
  );
  if (result.status !== 0) {
    throw new Error(`init_developer failed: ${result.stderr}`);
  }
}

function runTask(repo: string, ...args: string[]) {
  return runTaskWithEnv(repo, {}, ...args);
}

function runTaskWithEnv(
  repo: string,
  env: NodeJS.ProcessEnv,
  ...args: string[]
) {
  const commandArgs = args[0] === "create"
    ? [args[0], args[1], "--description", "Verify Story parent naming", ...args.slice(2)]
    : args;
  return spawnSync("python3", [".trellis/scripts/task.py", ...commandArgs], {
    cwd: repo,
    encoding: "utf-8",
    env: { ...process.env, ...env },
  });
}

function degradedEnv(): NodeJS.ProcessEnv {
  const env = { ...process.env };
  for (const key of sessionEnvKeys) Reflect.deleteProperty(env, key);
  return env;
}

function findTaskDir(repo: string, slug: string): string {
  const dir = fs
    .readdirSync(path.join(repo, ".trellis", "tasks"))
    .find((name) => name.endsWith(`-${slug}`));
  if (!dir) {
    throw new Error(`task directory not found for ${slug}`);
  }
  return dir;
}

function readTaskJson(repo: string, dir: string): Record<string, unknown> {
  return JSON.parse(
    fs.readFileSync(
      path.join(repo, ".trellis", "tasks", dir, "task.json"),
      "utf-8",
    ),
  );
}

function makeTask(
  repo: string,
  dir: string,
  data: Record<string, unknown>,
): void {
  const taskDir = path.join(repo, ".trellis", "tasks", dir);
  fs.mkdirSync(taskDir, { recursive: true });
  fs.writeFileSync(path.join(taskDir, "prd.md"), "# task\n");
  fs.writeFileSync(path.join(taskDir, "task.json"), JSON.stringify(data));
}

describe.skipIf(!hasPython())("task.py Story parent naming", () => {
  let tmp: string;

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), "trellis-story-parent-test-"));
    setupRepo(tmp);
  });

  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it("creates a child only when its parent has a story slug", () => {
    expect(
      runTask(
        tmp,
        "create",
        "release Story",
        "--slug",
        "story-release-diff",
        "--no-start",
      ).status,
    ).toBe(0);
    const parentDir = findTaskDir(tmp, "story-release-diff");

    const childResult = runTask(
      tmp,
      "create",
      "compare outputs",
      "--slug",
      "compare-outputs",
      "--parent",
      `.trellis/tasks/${parentDir}`,
      "--no-start",
    );
    expect(childResult.status).toBe(0);

    const childDir = findTaskDir(tmp, "compare-outputs");
    expect(readTaskJson(tmp, childDir).parent).toBe(parentDir);
    expect(readTaskJson(tmp, parentDir).children).toEqual([childDir]);
  });

  it("rejects create --parent before creating a child for a non-Story parent", () => {
    expect(
      runTask(
        tmp,
        "create",
        "ordinary task",
        "--slug",
        "ordinary-task",
        "--no-start",
      ).status,
    ).toBe(0);
    const parentDir = findTaskDir(tmp, "ordinary-task");

    const result = runTask(
      tmp,
      "create",
      "blocked child",
      "--slug",
      "blocked-child",
      "--parent",
      `.trellis/tasks/${parentDir}`,
      "--no-start",
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("story-<business-short-name>");
    expect(fs.readdirSync(path.join(tmp, ".trellis", "tasks"))).not.toContain(
      expect.stringMatching(/blocked-child$/),
    );
    expect(readTaskJson(tmp, parentDir).children).toEqual([]);
  });

  it("rejects a bare story prefix as a parent slug", () => {
    expect(
      runTask(
        tmp,
        "create",
        "unfinished Story",
        "--slug",
        "story-",
        "--no-start",
      ).status,
    ).toBe(0);
    const parentDir = findTaskDir(tmp, "story-");

    const result = runTask(
      tmp,
      "create",
      "blocked child",
      "--slug",
      "blocked-child",
      "--parent",
      `.trellis/tasks/${parentDir}`,
      "--no-start",
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("story-<business-short-name>");
  });

  it("cannot bypass the naming contract through add-subtask", () => {
    expect(
      runTask(
        tmp,
        "create",
        "ordinary task",
        "--slug",
        "ordinary-task",
        "--no-start",
      ).status,
    ).toBe(0);
    expect(
      runTask(
        tmp,
        "create",
        "candidate child",
        "--slug",
        "candidate-child",
        "--no-start",
      ).status,
    ).toBe(0);
    const parentDir = findTaskDir(tmp, "ordinary-task");
    const childDir = findTaskDir(tmp, "candidate-child");

    const result = runTask(
      tmp,
      "add-subtask",
      `.trellis/tasks/${parentDir}`,
      `.trellis/tasks/${childDir}`,
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("story-<business-short-name>");
    expect(readTaskJson(tmp, parentDir).children).toEqual([]);
    expect(readTaskJson(tmp, childDir).parent).toBeNull();
  });

  it("links an existing child through add-subtask for a Story parent", () => {
    expect(
      runTask(
        tmp,
        "create",
        "release Story",
        "--slug",
        "story-release-diff",
        "--no-start",
      ).status,
    ).toBe(0);
    expect(
      runTask(
        tmp,
        "create",
        "candidate child",
        "--slug",
        "candidate-child",
        "--no-start",
      ).status,
    ).toBe(0);
    const parentDir = findTaskDir(tmp, "story-release-diff");
    const childDir = findTaskDir(tmp, "candidate-child");

    const result = runTask(
      tmp,
      "add-subtask",
      `.trellis/tasks/${parentDir}`,
      `.trellis/tasks/${childDir}`,
    );
    expect(result.status).toBe(0);
    expect(readTaskJson(tmp, parentDir).children).toEqual([childDir]);
    expect(readTaskJson(tmp, childDir).parent).toBe(parentDir);
  });

  it("refuses to rename a Story parent with children to a non-Story slug", () => {
    expect(
      runTask(
        tmp,
        "create",
        "release Story",
        "--slug",
        "story-release-rename",
        "--no-start",
      ).status,
    ).toBe(0);
    const parentDir = findTaskDir(tmp, "story-release-rename");
    expect(
      runTask(
        tmp,
        "create",
        "candidate child",
        "--slug",
        "rename-child",
        "--parent",
        `.trellis/tasks/${parentDir}`,
        "--no-start",
      ).status,
    ).toBe(0);
    const childDir = findTaskDir(tmp, "rename-child");

    const renamed = runTask(tmp, "rename", `.trellis/tasks/${parentDir}`, "ordinary-parent");

    expect(renamed.status).toBe(1);
    expect(renamed.stderr).toContain("story-<business-short-name>");
    expect(fs.existsSync(path.join(tmp, ".trellis", "tasks", parentDir))).toBe(true);
    expect(
      fs.readdirSync(path.join(tmp, ".trellis", "tasks")),
    ).not.toContain(expect.stringMatching(/ordinary-parent$/));
    expect(readTaskJson(tmp, parentDir).id).toBe("story-release-rename");
    expect(readTaskJson(tmp, parentDir).children).toEqual([childDir]);
    expect(readTaskJson(tmp, childDir).parent).toBe(parentDir);
  });

  it("refuses a Story parent legacy subtasks rename without rewriting references", () => {
    expect(
      runTask(
        tmp,
        "create",
        "release Story",
        "--slug",
        "story-legacy-rename",
        "--no-start",
      ).status,
    ).toBe(0);
    const parentDir = findTaskDir(tmp, "story-legacy-rename");
    expect(
      runTask(
        tmp,
        "create",
        "candidate child",
        "--slug",
        "legacy-rename-child",
        "--parent",
        `.trellis/tasks/${parentDir}`,
        "--no-start",
      ).status,
    ).toBe(0);
    const childDir = findTaskDir(tmp, "legacy-rename-child");
    const parentJsonPath = path.join(tmp, ".trellis", "tasks", parentDir, "task.json");
    const legacyParent = readTaskJson(tmp, parentDir);
    legacyParent.children = [];
    legacyParent.subtasks = [childDir];
    fs.writeFileSync(parentJsonPath, `${JSON.stringify(legacyParent)}\n`, "utf-8");

    const renamed = runTask(tmp, "rename", `.trellis/tasks/${parentDir}`, "ordinary-parent");

    expect(renamed.status).toBe(1);
    expect(renamed.stderr).toContain("story-<business-short-name>");
    expect(fs.existsSync(path.join(tmp, ".trellis", "tasks", parentDir))).toBe(true);
    expect(readTaskJson(tmp, parentDir)).toMatchObject({
      children: [],
      subtasks: [childDir],
    });
    expect(readTaskJson(tmp, childDir).parent).toBe(parentDir);
  });

  it("allows Story-to-Story parent rename and ordinary rename without children", () => {
    expect(
      runTask(
        tmp,
        "create",
        "release Story",
        "--slug",
        "story-before-rename",
        "--no-start",
      ).status,
    ).toBe(0);
    const storyParent = findTaskDir(tmp, "story-before-rename");
    expect(
      runTask(
        tmp,
        "create",
        "candidate child",
        "--slug",
        "story-rename-child",
        "--parent",
        `.trellis/tasks/${storyParent}`,
        "--no-start",
      ).status,
    ).toBe(0);
    const childDir = findTaskDir(tmp, "story-rename-child");
    expect(
      runTask(tmp, "rename", `.trellis/tasks/${storyParent}`, "story-after-rename").status,
    ).toBe(0);
    const renamedParent = findTaskDir(tmp, "story-after-rename");
    expect(readTaskJson(tmp, renamedParent).children).toEqual([childDir]);
    expect(readTaskJson(tmp, childDir).parent).toBe(renamedParent);

    expect(
      runTask(
        tmp,
        "create",
        "ordinary task",
        "--slug",
        "ordinary-before-rename",
        "--no-start",
      ).status,
    ).toBe(0);
    const ordinaryTask = findTaskDir(tmp, "ordinary-before-rename");
    expect(
      runTask(tmp, "rename", `.trellis/tasks/${ordinaryTask}`, "ordinary-after-rename").status,
    ).toBe(0);
    const renamedOrdinary = findTaskDir(tmp, "ordinary-after-rename");
    expect(readTaskJson(tmp, renamedOrdinary).children).toEqual([]);
    expect(readTaskJson(tmp, renamedOrdinary).id).toBe("ordinary-after-rename");
  });

  it.each(["en", "zh"])(
    "keeps the child unlinked when parent write_json fails in %s",
    (language) => {
      expect(
        runTaskWithEnv(
          tmp,
          { TRELLIS_LANGUAGE: language },
          "create",
          "release Story",
          "--slug",
          "story-write-parent",
          "--no-start",
        ).status,
      ).toBe(0);
      const parentDir = findTaskDir(tmp, "story-write-parent");

      const failed = runTaskWithEnv(
        tmp,
        {
          TRELLIS_LANGUAGE: language,
          // The child process writes its initial task.json first, then parent.
          TRELLIS_TEST_FAIL_WRITE_JSON_CALL: "2",
        },
        "create",
        "candidate child",
        "--slug",
        "parent-write-failure",
        "--parent",
        `.trellis/tasks/${parentDir}`,
        "--no-start",
      );

      expect(failed.status).toBe(1);
      expect(failed.stdout).toBe("");
      const childDir = findTaskDir(tmp, "parent-write-failure");
      expect(readTaskJson(tmp, parentDir).children).toEqual([]);
      expect(readTaskJson(tmp, childDir).parent).toBeNull();
      expect(failed.stderr).toContain("Failed to write");
      if (language === "en") {
        expect(failed.stderr).toContain(
          `The task exists at .trellis/tasks/${childDir}`,
        );
        expect(failed.stderr).toContain(
          `Re-link with: task.py add-subtask ${parentDir} ${childDir}`,
        );
      } else {
        expect(failed.stderr).toContain(
          `任务已创建于 .trellis/tasks/${childDir}，但尚未关联到 ${parentDir}`,
        );
        expect(failed.stderr).toContain(
          `请执行：task.py add-subtask ${parentDir} ${childDir}`,
        );
        expect(failed.stderr).toMatch(/[\u3400-\u9fff]/);
        expect(failed.stderr).not.toContain("task_store.parent_link_write_failed");
      }
    },
  );

  it.each(["en", "zh"])(
    "reports and preserves the recoverable half-link when child write_json fails in %s",
    (language) => {
      expect(
        runTaskWithEnv(
          tmp,
          { TRELLIS_LANGUAGE: language },
          "create",
          "release Story",
          "--slug",
          "story-write-child",
          "--no-start",
        ).status,
      ).toBe(0);
      const parentDir = findTaskDir(tmp, "story-write-child");

      const failed = runTaskWithEnv(
        tmp,
        {
          TRELLIS_LANGUAGE: language,
          // Initial child, parent link, then child parent-pointer write.
          TRELLIS_TEST_FAIL_WRITE_JSON_CALL: "3",
        },
        "create",
        "candidate child",
        "--slug",
        "child-write-failure",
        "--parent",
        `.trellis/tasks/${parentDir}`,
        "--no-start",
      );

      expect(failed.status).toBe(1);
      expect(failed.stdout).toBe("");
      const childDir = findTaskDir(tmp, "child-write-failure");
      expect(readTaskJson(tmp, parentDir).children).toEqual([childDir]);
      expect(readTaskJson(tmp, childDir).parent).toBeNull();
      expect(failed.stderr).toContain("Failed to write");
      if (language === "en") {
        expect(failed.stderr).toContain(
          `Link is half-written: ${parentDir} now lists '${childDir}' as a child`,
        );
        expect(failed.stderr).toContain("the new task does not record its parent");
      } else {
        expect(failed.stderr).toContain(
          `关联只完成了一半：${parentDir} 已将“${childDir}”列为 child`,
        );
        expect(failed.stderr).toContain("新任务尚未记录其 parent");
        expect(failed.stderr).toMatch(/[\u3400-\u9fff]/);
        expect(failed.stderr).not.toContain("task_store.child_parent_write_failed");
      }
    },
  );

  it.each([
    ...["en", "zh"].flatMap((language) => [
      { language, record: "missing", session: "normal" },
      { language, record: "malformed", session: "normal" },
      { language, record: "non-object", session: "normal" },
      { language, record: "missing", session: "degraded" },
      { language, record: "malformed", session: "degraded" },
      { language, record: "non-object", session: "degraded" },
    ]),
  ])(
    "refuses a $record task record before any $session-mode $language start side effect",
    ({ language, record, session }) => {
      expect(
        runTask(
          tmp,
          "create",
          "start record probe",
          "--slug",
          `start-${record}-${session}`,
          "--no-start",
        ).status,
      ).toBe(0);
      const taskDir = findTaskDir(tmp, `start-${record}-${session}`);
      const taskJsonPath = path.join(tmp, ".trellis", "tasks", taskDir, "task.json");
      const invalidContent = record === "malformed" ? "{not valid JSON" : "[]";
      if (record === "missing") {
        fs.rmSync(taskJsonPath);
      } else {
        fs.writeFileSync(taskJsonPath, invalidContent, "utf-8");
      }

      const env = session === "normal"
        ? {
            TRELLIS_CONTEXT_ID: `invalid-start-${record}-${language}`,
            TRELLIS_LANGUAGE: language,
          }
        : { ...degradedEnv(), TRELLIS_LANGUAGE: language };
      const started = runTaskWithEnv(
        tmp,
        env,
        "start",
        `.trellis/tasks/${taskDir}`,
      );

      expect(started.status).toBe(1);
      expect(started.stdout).toBe("");
      expect(fs.existsSync(path.join(tmp, ".trellis", ".runtime"))).toBe(false);
      if (record === "missing") {
        expect(fs.existsSync(taskJsonPath)).toBe(false);
      } else {
        expect(fs.readFileSync(taskJsonPath, "utf-8")).toBe(invalidContent);
      }
      if (language === "zh") {
        expect(started.stderr).toMatch(/[\u3400-\u9fff]/);
        for (const staleEnglish of [
          "file not found",
          "not valid JSON",
          "Pass an existing task directory",
          "Fix the syntax",
        ]) {
          expect(started.stderr).not.toContain(staleEnglish);
        }
        expect(started.stderr).not.toContain("task.start_json_");
      } else {
        expect(started.stderr).toContain("Error: Cannot start task because");
        expect(started.stderr).not.toContain("task.start_json_");
      }
    },
  );

  it("continues to list an existing non-Story tree without migration", () => {
    makeTask(tmp, "01-01-legacy-parent", {
      id: "legacy-parent",
      name: "legacy-parent",
      title: "legacy parent",
      status: "planning",
      priority: "P2",
      createdAt: "2026-01-01",
      assignee: DEVELOPER,
      creator: DEVELOPER,
      children: ["01-01-legacy-child"],
      parent: null,
    });
    makeTask(tmp, "01-01-legacy-child", {
      id: "legacy-child",
      name: "legacy-child",
      title: "legacy child",
      status: "planning",
      priority: "P2",
      createdAt: "2026-01-01",
      assignee: DEVELOPER,
      creator: DEVELOPER,
      children: [],
      parent: "01-01-legacy-parent",
    });

    const result = runTask(tmp, "list");
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("01-01-legacy-parent/");
    expect(result.stdout).toContain("01-01-legacy-child/");
  });
});
