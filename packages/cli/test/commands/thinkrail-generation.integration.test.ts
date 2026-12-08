import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createWorkflowStructure } from "../../src/configurators/workflow.js";

const fixtures: string[] = [];
afterEach(() => {
  for (const root of fixtures.splice(0)) {
    fs.rmSync(root, { recursive: true, force: true });
    expect(fs.existsSync(root)).toBe(false);
  }
});

function fixture(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "trellis-thinkrail-"));
  fixtures.push(root);
  return root;
}

function markdownFiles(directory: string): string[] {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory()
      ? markdownFiles(file)
      : file.endsWith(".md")
        ? [file]
        : [];
  });
}

describe("native ThinkRail-compatible Trellis generation", () => {
  it("preserves the task and PRD when metadata validation or the atomic Markdown write fails", async () => {
    const root = fixture();
    await createWorkflowStructure(root, { projectType: "backend" });
    const run = (...args: string[]): ReturnType<typeof spawnSync> =>
      spawnSync("python3", args, {
        cwd: root,
        encoding: "utf8",
        env: { ...process.env, TRELLIS_DEVELOPER: "tester" },
        timeout: 10000,
      });
    const create = run(
      ".trellis/scripts/task.py",
      "create",
      "Write failure",
      "--description",
      "Preserve task state on Markdown failures",
      "--slug",
      "write-failure",
      "--no-start",
    );
    expect(create.status, String(create.stderr)).toBe(0);
    const name =
      fs
        .readdirSync(path.join(root, ".trellis/tasks"))
        .find((value) => value.endsWith("-write-failure")) ?? "";
    const taskPath = path.join(root, ".trellis/tasks", name, "task.json"),
      prdPath = path.join(root, ".trellis/tasks", name, "prd.md");
    const originalTask = JSON.parse(
      fs.readFileSync(taskPath, "utf8"),
    ) as Record<string, unknown>;
    const originalPrd = fs.readFileSync(prdPath, "utf8");
    fs.writeFileSync(prdPath, "---\nid: unclosed\n");
    const invalid = run(
      ".trellis/scripts/task.py",
      "archive",
      name,
      "--no-commit",
      "--skip-branch-validation",
    );
    expect(invalid.status).toBe(1);
    expect(JSON.parse(fs.readFileSync(taskPath, "utf8"))).toEqual(originalTask);
    expect(fs.readFileSync(prdPath, "utf8")).toBe("---\nid: unclosed\n");
    fs.writeFileSync(prdPath, originalPrd);
    const failedWrite = run(
      "-c",
      'import sys; sys.path.insert(0,".trellis/scripts"); import argparse; from common import task_store; task_store.write_text_atomic=lambda path,text: False; sys.exit(task_store.cmd_archive(argparse.Namespace(name=sys.argv[1], no_commit=True, skip_branch_validation=True)))',
      name,
    );
    expect(failedWrite.status).toBe(1);
    expect(JSON.parse(fs.readFileSync(taskPath, "utf8"))).toEqual(originalTask);
    expect(fs.readFileSync(prdPath, "utf8")).toBe(originalPrd);
  });
  it.each(["en", "zh"])(
    "generates uniquely identified specs in %s, including packages",
    async (language) => {
      const root = fixture();
      await createWorkflowStructure(root, {
        projectType: "fullstack",
        language,
        packages: [
          { name: "api", path: "apps/api", type: "backend" },
          { name: "web", path: "apps/web", type: "frontend" },
        ],
      });
      const files = markdownFiles(path.join(root, ".trellis/spec"));
      const ids = files.map((file) => {
        const content = fs.readFileSync(file, "utf8");
        expect(content).toMatch(/^---\n/);
        expect(content).toContain('type: "trellis-spec"\n');
        expect(content).toContain('status: "draft"\n');
        expect(content).toMatch(/^title: .+/m);
        return /^id: (.+)$/m.exec(content)?.[1];
      });
      expect(files.length).toBeGreaterThan(10);
      expect(new Set(ids).size).toBe(files.length);
      expect(ids.some((id) => id?.includes("api.backend.index"))).toBe(true);
      expect(ids.some((id) => id?.includes("web.frontend.index"))).toBe(true);
    },
  );

  it("creates a native PRD without lifecycle hooks or project-specific parent IDs", async () => {
    const root = fixture();
    await createWorkflowStructure(root, {
      projectType: "backend",
      language: "zh",
    });
    const result = spawnSync(
      "python3",
      [
        ".trellis/scripts/task.py",
        "create",
        "中文需求",
        "--description",
        "验证 PRD 原生兼容",
        "--slug",
        "native-prd",
        "--no-start",
      ],
      {
        cwd: root,
        encoding: "utf8",
        env: {
          ...process.env,
          TRELLIS_DEVELOPER: "tester",
          TRELLIS_CONTEXT_ID: "codex:native-metadata-test",
        },
        timeout: 10000,
      },
    );
    expect(result.status, result.stderr).toBe(0);
    const taskName = fs
      .readdirSync(path.join(root, ".trellis/tasks"))
      .find((name) => name.endsWith("-native-prd"));
    expect(taskName).toBeDefined();
    const content = fs.readFileSync(
      path.join(root, ".trellis/tasks", taskName ?? "", "prd.md"),
      "utf8",
    );
    expect(content).toMatch(/^---\n/);
    expect(content).toContain('type: "trellis-prd"\n');
    expect(content).toContain('status: "draft"\n');
    expect(content).toContain('title: "中文需求"\n');
    expect(content).toContain("## 用户可见结果");
    expect(content).not.toContain("cooker-");
    const taskDir = path.join(root, ".trellis/tasks", taskName ?? "");
    const taskPath = path.join(taskDir, "task.json");
    const taskData = JSON.parse(fs.readFileSync(taskPath, "utf8")) as Record<
      string,
      unknown
    >;
    taskData.status = "in_progress";
    fs.writeFileSync(taskPath, JSON.stringify(taskData));
    const authored = (
      "\uFEFF" +
      content.replace(
        "---\n",
        "---\n# preserved comment\ncustom:\n  owner: 中文\n",
      )
    ).replaceAll("\n", "\r\n");
    fs.writeFileSync(path.join(taskDir, "prd.md"), authored);
    const archive = spawnSync(
      "python3",
      [
        ".trellis/scripts/task.py",
        "archive",
        taskName ?? "",
        "--no-commit",
        "--skip-branch-validation",
      ],
      { cwd: root, encoding: "utf8", timeout: 10000 },
    );
    expect(archive.status, archive.stderr).toBe(0);
    const archiveRoot = path.join(root, ".trellis/tasks/archive");
    const archived = markdownFiles(archiveRoot).find((file) =>
      file.endsWith("/prd.md"),
    );
    const implemented = fs.readFileSync(archived ?? "", "utf8");
    expect(implemented).toContain("status: implemented\r\n");
    expect(implemented).toContain(
      "# preserved comment\r\ncustom:\r\n  owner: 中文\r\n",
    );
    expect(implemented.startsWith("\uFEFF---\r\n")).toBe(true);
    expect(implemented.split("---\r\n").slice(2).join("---\r\n")).toBe(
      authored.split("---\r\n").slice(2).join("---\r\n"),
    );
  });
});
