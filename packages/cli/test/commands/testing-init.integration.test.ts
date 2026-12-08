/**
 * Integration coverage for the shared testing-spec materialization contract.
 * These tests call init() against real temporary projects so they cover the
 * normal, monorepo, remote-template, locale, and preservation branches.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import inquirer from "inquirer";

vi.mock("figlet", () => ({
  default: { textSync: vi.fn(() => "TRELLIS") },
}));

vi.mock("inquirer", () => ({
  default: { prompt: vi.fn().mockResolvedValue({}) },
}));

vi.mock("node:child_process", () => ({
  execSync: vi.fn().mockImplementation((command: string) => {
    const python = process.platform === "win32" ? "python" : "python3";
    return command === `${python} --version` ? "Python 3.11.12" : "";
  }),
}));

const registryDownload = vi.hoisted(() => ({
  files: new Map<string, string>(),
}));

vi.mock("giget", async () => {
  const nodeFs = await import("node:fs");
  const nodePath = await import("node:path");
  return {
    downloadTemplate: vi.fn(
      async (_source: string, options: { dir: string }) => {
        for (const [relativePath, content] of registryDownload.files) {
          const target = nodePath.join(options.dir, relativePath);
          nodeFs.mkdirSync(nodePath.dirname(target), { recursive: true });
          nodeFs.writeFileSync(target, content, "utf-8");
        }
      },
    ),
  };
});

import { init } from "../../src/commands/init.js";
import { update } from "../../src/commands/update.js";
import { PATHS } from "../../src/constants/paths.js";

// eslint-disable-next-line @typescript-eslint/no-empty-function
const noop = (): void => {};

describe("init() shared testing specification", () => {
  let tmpDir: string;

  function testSpecPath(name: string): string {
    return path.join(tmpDir, PATHS.SPEC, "test", name);
  }

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "trellis-testing-init-"));
    vi.spyOn(process, "cwd").mockReturnValue(tmpDir);
    vi.spyOn(console, "log").mockImplementation(noop);
    vi.spyOn(console, "error").mockImplementation(noop);
    registryDownload.files.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("creates Chinese shared testing guidance and preserves an established entry on forced re-init", async () => {
    await init({
      yes: true,
      force: true,
      language: "zh",
      user: "测试开发者",
    });

    const indexPath = testSpecPath("index.md");
    const discoveryPath = testSpecPath("discovery.md");
    expect(fs.readFileSync(indexPath, "utf-8")).toContain("# 测试流程");
    expect(fs.readFileSync(indexPath, "utf-8")).toContain(
      'id: "trellis-spec-test.index"',
    );
    expect(fs.readFileSync(discoveryPath, "utf-8")).toContain("# 测试流程识别");
    const bootstrap = fs.readFileSync(
      path.join(tmpDir, PATHS.TASKS, "00-bootstrap-guidelines", "implement.md"),
      "utf-8",
    );
    expect(bootstrap).toContain(".trellis/spec/test/discovery.md");
    expect(bootstrap).toContain(".trellis/spec/test/index.md");

    const established = "# Team-owned testing rules\n\nDo not replace.\n";
    fs.writeFileSync(indexPath, established, "utf-8");
    await init({
      yes: true,
      force: true,
      language: "en",
      user: "测试开发者",
    });

    expect(fs.readFileSync(indexPath, "utf-8")).toBe(established);
    expect(fs.existsSync(discoveryPath)).toBe(true);
  });

  it("creates one root test entry for a monorepo without treating it as a package spec", async () => {
    fs.writeFileSync(
      path.join(tmpDir, "pnpm-workspace.yaml"),
      "packages:\n  - 'packages/*'\n",
    );
    for (const [directory, name] of [
      ["packages/web", "@app/web"],
      ["packages/api", "@app/api"],
    ]) {
      const packageDir = path.join(tmpDir, directory);
      fs.mkdirSync(packageDir, { recursive: true });
      fs.writeFileSync(
        path.join(packageDir, "package.json"),
        JSON.stringify({ name }),
      );
    }

    await init({ yes: true, force: true });

    expect(fs.existsSync(testSpecPath("index.md"))).toBe(true);
    expect(fs.existsSync(path.join(tmpDir, PATHS.SPEC, "web"))).toBe(true);
    expect(fs.existsSync(path.join(tmpDir, PATHS.SPEC, "api"))).toBe(true);
    expect(fs.existsSync(path.join(tmpDir, PATHS.SPEC, "test", "test"))).toBe(
      false,
    );
  });

  it("creates shared testing guidance when a remote spec replaces local starter specs", async () => {
    registryDownload.files.set("index.md", "# Remote project specification\n");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ status: 404, ok: false }),
    );

    await init({
      yes: true,
      force: true,
      overwrite: true,
      registry: "gitlab:local/registry/spec",
    });

    expect(
      fs.readFileSync(path.join(tmpDir, PATHS.SPEC, "index.md"), "utf-8"),
    ).toBe("# Remote project specification\n");
    expect(fs.existsSync(testSpecPath("index.md"))).toBe(true);
    expect(fs.existsSync(testSpecPath("discovery.md"))).toBe(true);
  });

  it("preserves both project-owned test files when a remote spec is explicitly overwritten", async () => {
    await init({ yes: true, force: true });
    const indexPath = testSpecPath("index.md");
    const discoveryPath = testSpecPath("discovery.md");
    // A BOM is meaningful document bytes: preservation must not normalize
    // frontmatter, line endings, or the encoding marker while restoring.
    const establishedIndex = "\uFEFF# Project-owned test procedure\n";
    const establishedDiscovery = "\uFEFF# Project-owned test discovery\n";
    fs.writeFileSync(indexPath, establishedIndex, "utf-8");
    fs.writeFileSync(discoveryPath, establishedDiscovery, "utf-8");

    registryDownload.files.set("index.md", "# Remote project specification\n");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ status: 404, ok: false }),
    );
    await init({
      yes: true,
      force: true,
      overwrite: true,
      registry: "gitlab:local/registry/spec",
    });

    expect(fs.readFileSync(indexPath, "utf-8")).toBe(establishedIndex);
    expect(fs.readFileSync(discoveryPath, "utf-8")).toBe(establishedDiscovery);
  });

  it("preserves both test files when an interactive direct-registry user chooses Overwrite", async () => {
    await init({ yes: true, force: true });
    const indexPath = testSpecPath("index.md");
    const discoveryPath = testSpecPath("discovery.md");
    const establishedIndex = "# Interactive project test procedure\n";
    const establishedDiscovery = "# Interactive project test discovery\n";
    fs.writeFileSync(indexPath, establishedIndex, "utf-8");
    fs.writeFileSync(discoveryPath, establishedDiscovery, "utf-8");

    registryDownload.files.set("index.md", "# Remote project specification\n");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ status: 404, ok: false }),
    );
    vi.mocked(inquirer.prompt)
      .mockResolvedValueOnce({ tools: ["claude"] })
      .mockResolvedValueOnce({ action: "overwrite" });

    await init({
      force: true,
      user: "alice",
      registry: "gitlab:local/registry/spec",
    });

    expect(fs.readFileSync(indexPath, "utf-8")).toBe(establishedIndex);
    expect(fs.readFileSync(discoveryPath, "utf-8")).toBe(establishedDiscovery);
  });

  it("leaves a project-owned testing entry unchanged during update", async () => {
    await init({ yes: true, force: true });
    const indexPath = testSpecPath("index.md");
    const established = "# Project-owned test procedure\n";
    fs.writeFileSync(indexPath, established, "utf-8");

    await update({ force: true });

    expect(fs.readFileSync(indexPath, "utf-8")).toBe(established);
  });
});
