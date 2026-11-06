/**
 * Locale round-trip coverage for the real init/update materialization flow.
 *
 * The managed paths deliberately remain canonical while their source
 * templates change language: no `*.zh.*` runtime filenames are valid output.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

vi.mock("figlet", () => ({
  default: { textSync: vi.fn(() => "TRELLIS") },
}));

vi.mock("inquirer", () => ({
  default: { prompt: vi.fn().mockResolvedValue({ proceed: true }) },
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
  const fs = await import("node:fs");
  const path = await import("node:path");
  return {
    downloadTemplate: vi.fn(
      async (_source: string, options: { dir: string }) => {
        for (const [relativePath, content] of registryDownload.files) {
          const target = path.join(options.dir, relativePath);
          fs.mkdirSync(path.dirname(target), { recursive: true });
          fs.writeFileSync(target, content, "utf-8");
        }
      },
    ),
  };
});

import { init } from "../../src/commands/init.js";
import { update } from "../../src/commands/update.js";
import { DIR_NAMES, PATHS } from "../../src/constants/paths.js";

// eslint-disable-next-line @typescript-eslint/no-empty-function
const noop = () => {};

describe("init/update locale materialization", () => {
  let tmpDir: string;
  let originalLanguage: string | undefined;

  function projectFile(relativePath: string): string {
    return path.join(tmpDir, relativePath);
  }

  function readProjectFile(relativePath: string): string {
    return fs.readFileSync(projectFile(relativePath), "utf-8");
  }

  beforeEach(() => {
    originalLanguage = process.env.TRELLIS_LANGUAGE;
    delete process.env.TRELLIS_LANGUAGE;
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "trellis-i18n-roundtrip-"));
    vi.spyOn(process, "cwd").mockReturnValue(tmpDir);
    vi.spyOn(console, "log").mockImplementation(noop);
    vi.spyOn(console, "error").mockImplementation(noop);
    registryDownload.files.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false }),
    );
  });

  afterEach(() => {
    if (originalLanguage === undefined) delete process.env.TRELLIS_LANGUAGE;
    else process.env.TRELLIS_LANGUAGE = originalLanguage;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("keeps canonical paths while init en → update zh → update en replaces localized config, channel agents, and bundled skills", async () => {
    const configPath = `${DIR_NAMES.WORKFLOW}/config.yaml`;
    const agentPaths = [
      `${PATHS.AGENTS}/check.md`,
      `${PATHS.AGENTS}/implement.md`,
    ];
    const skillPaths = [
      ".claude/skills/trellis-channel/SKILL.md",
      ".claude/skills/trellis-session-insight/SKILL.md",
    ];
    const managedPaths = [configPath, ...agentPaths, ...skillPaths];

    await init({ yes: true, force: true, claude: true, language: "en" });

    const english = new Map(
      managedPaths.map((relativePath) => [
        relativePath,
        readProjectFile(relativePath),
      ]),
    );
    expect(english.get(configPath)).toContain("# Trellis Configuration");
    expect(english.get(`${PATHS.AGENTS}/check.md`)).toContain("Trellis");
    expect(english.get(".claude/skills/trellis-channel/SKILL.md")).toContain(
      "local multi-agent collaboration runtime",
    );
    expect(
      english.get(".claude/skills/trellis-session-insight/SKILL.md"),
    ).toContain("past AI conversation history");

    await update({ force: true, language: "zh" });

    expect(readProjectFile(configPath)).toContain("# Trellis 配置");
    for (const agentPath of agentPaths) {
      expect(readProjectFile(agentPath)).toMatch(/[\u4e00-\u9fff]/);
    }
    expect(
      readProjectFile(".claude/skills/trellis-channel/SKILL.md"),
    ).toContain("本地多智能体协作运行时");
    expect(
      readProjectFile(".claude/skills/trellis-session-insight/SKILL.md"),
    ).toContain("跨会话记忆来源");
    for (const relativePath of managedPaths) {
      expect(fs.existsSync(projectFile(relativePath))).toBe(true);
      const localizedFilename = relativePath.endsWith(".md")
        ? relativePath.replace(/\.md$/, ".zh.md")
        : relativePath.replace(/\.yaml$/, ".zh.yaml");
      expect(fs.existsSync(projectFile(localizedFilename))).toBe(false);
    }

    await update({ force: true, language: "en" });

    for (const relativePath of managedPaths) {
      expect(readProjectFile(relativePath)).toBe(english.get(relativePath));
    }
  });
});
