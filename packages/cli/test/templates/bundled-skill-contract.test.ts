import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { collectCodexTemplates } from "../../src/configurators/codex.js";
import { collectKimiTemplates } from "../../src/configurators/kimi.js";
import { collectOpenCodeTemplates } from "../../src/configurators/opencode.js";
import { CHANNEL_EVENT_KINDS } from "@mindfoldhq/trellis-core/channel";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../..",
);
const cliBin = path.join(repoRoot, "packages/cli/bin/trellis.js");

type Locale = "en" | "zh";

function runCli(...args: string[]): string {
  const result = spawnSync(process.execPath, [cliBin, ...args], {
    cwd: repoRoot,
    encoding: "utf-8",
  });
  expect(result.status, result.stderr).toBe(0);
  return result.stdout;
}

function bundledSkill(
  templates: Map<string, string>,
  name: string,
  root = ".agents/skills",
): string {
  const prefix = `${root}/${name}/`;
  const files = [...templates]
    .filter(([filePath]) => filePath.startsWith(prefix))
    .map(([, content]) => content);
  expect(files.length, `missing generated ${name} skill`).toBeGreaterThan(0);
  return files.join("\n");
}

function generatedSkill(locale: Locale, name: string): string {
  return bundledSkill(collectCodexTemplates(locale), name);
}

describe("bundled skill CLI contracts", () => {
  it("keeps channel examples within the executable command grammar", () => {
    const help = {
      send: runCli("channel", "send", "--help"),
      wait: runCli("channel", "wait", "--help"),
      messages: runCli("channel", "messages", "--help"),
      forum: runCli("channel", "forum", "--help"),
      thread: runCli("channel", "thread", "--help"),
      contextList: runCli("channel", "context", "list", "--help"),
    };
    for (const output of [help.send, help.wait, help.messages]) {
      expect(output).not.toMatch(/--tag\b/);
    }
    expect(help.forum).toContain("<name>");
    expect(help.thread).toMatch(/<name>\s+<thread>/);
    expect(help.contextList).toContain("<name>");

    for (const locale of ["en", "zh"] as const) {
      const channel = generatedSkill(locale, "trellis-channel");
      expect(channel).toContain("channel forum <board>");
      expect(channel).toContain("channel thread <board> <thread>");
      expect(channel).toContain("channel context list <board>");
      expect(channel).not.toMatch(
        /channel\s+(?:send|wait|messages)\b[^\n`]*--tag\b/,
      );
    }
  });

  it("documents interrupt events and Codex sandbox exactly as runtime supports them", () => {
    const spawnHelp = runCli("channel", "spawn", "--help");
    const interruptHelp = runCli("channel", "interrupt", "--help");
    const sandboxValues = [
      "read-only",
      "workspace-write",
      "danger-full-access",
    ];
    expect(interruptHelp).toContain("Interrupt a worker turn");
    expect(CHANNEL_EVENT_KINDS.has("interrupt_requested")).toBe(true);
    expect(CHANNEL_EVENT_KINDS.has("interrupted")).toBe(true);
    for (const value of sandboxValues) expect(spawnHelp).toContain(value);
    expect(spawnHelp).toMatch(/codex-only/i);
    expect(spawnHelp).toMatch(/default\s+workspace-write/i);

    for (const locale of ["en", "zh"] as const) {
      const channel = generatedSkill(locale, "trellis-channel");
      expect(channel).toContain("interrupt_requested");
      expect(channel).toContain("interrupted");
      expect(channel).not.toMatch(/--kind\s+interrupt\b/);
      expect(channel).toMatch(/Codex|仅 Codex/);
      expect(channel).toMatch(
        /workspace-write[\s\S]{0,120}(?:default|默认)|(?:default|默认)[\s\S]{0,120}workspace-write/,
      );
      for (const value of sandboxValues) expect(channel).toContain(value);
    }
  });

  it("ships Kimi and OpenCode behavior through the generated locale outputs", () => {
    const memHelp = runCli("mem", "extract", "--help");
    expect(memHelp).toMatch(/OpenCode warns \+ returns all/);
    expect(memHelp).toMatch(
      /--include-children[\s\S]*OpenCode sub-agent sessions/,
    );

    for (const locale of ["en", "zh"] as const) {
      const kimi = collectKimiTemplates(locale);
      for (const name of [
        "trellis-research",
        "trellis-implement",
        "trellis-check",
      ]) {
        expect(kimi.get(`.kimi-code/agents/${name}.md`), name).toBeTruthy();
        expect(
          kimi.get(`.kimi-code/skills/${name}/SKILL.md`),
          name,
        ).toBeTruthy();
      }

      const meta = generatedSkill(locale, "trellis-meta");
      const insight = bundledSkill(
        collectOpenCodeTemplates(locale),
        "trellis-session-insight",
        ".opencode/skills",
      );
      expect(meta).toContain(".kimi-code/agents/");
      expect(meta).not.toMatch(/Windsurf|公斤/);
      expect(insight).toMatch(
        /OpenCode[\s\S]{0,180}(?:warn|警告)[\s\S]{0,180}(?:all|完整)/i,
      );
      expect(insight).toMatch(
        /--include-children[\s\S]{0,180}(?:OpenCode|子 agent|sub-agent)/i,
      );
    }
  });

  it("distinguishes tolerant JSONL reading from strict task validation", () => {
    for (const locale of ["en", "zh"] as const) {
      const meta = generatedSkill(locale, "trellis-meta");
      // Generated documentation must preserve the intentional asymmetry:
      // hooks skip rows without `file`, while `task.py validate` rejects an
      // old `_example` seed so it cannot silently survive task creation.
      expect(meta).toMatch(
        /(?:without\s+(?:a\s+)?`?file`?[\s\S]{0,100}skip|(?:没有|不含)[\s\S]{0,60}`?file`?[\s\S]{0,100}(?:reader[\s\S]{0,40})?跳过|(?:reader|读取器)[\s\S]{0,40}(?:skip|跳过|忽略)[\s\S]{0,80}(?:没有|不含)[\s\S]{0,40}`?file`?)/i,
      );
      expect(meta).toMatch(
        /_example[\s\S]{0,140}(?:(?:validate|验证)[\s\S]{0,140}(?:reject|拒绝|删除)|(?:reject|拒绝|删除)[\s\S]{0,140}(?:validate|验证))/i,
      );
    }
  });
});
