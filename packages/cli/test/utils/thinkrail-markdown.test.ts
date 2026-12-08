import { describe, expect, it } from "vitest";
import { withThinkRailMetadata } from "../../src/utils/thinkrail-markdown.js";

const fields = {
  id: "trellis-prd-example",
  type: "trellis-prd",
  title: '中文: "需求"',
} as const;

describe("Trellis ThinkRail Markdown generation", () => {
  it("adds native PRD identity without changing body or treating horizontal rules as YAML", () => {
    const body = "# 需求\n\n---\n\n正文\n\n---\n";
    const result = withThinkRailMetadata(body, fields);
    expect(result).toContain('type: "trellis-prd"\n');
    expect(result).toContain('status: "draft"\n');
    expect(result).toContain('title: "中文: \\"需求\\""\n');
    expect(result.endsWith(body)).toBe(true);
    expect(withThinkRailMetadata(result, fields)).toBe(result);
  });

  it("preserves authored identity, BOM, CRLF, nested YAML, routing fields and comments", () => {
    const original =
      "\uFEFF---\r\nid: authored\r\n# 用户说明\r\npaths:\r\n  - src/**\r\ncustom:\r\n  owner: 中文\r\n---\r\n# 完整正文\r\n";
    const result = withThinkRailMetadata(original, fields);
    expect(
      result.startsWith(
        "\uFEFF---\r\nid: authored\r\n# 用户说明\r\npaths:\r\n  - src/**\r\ncustom:\r\n  owner: 中文\r\n",
      ),
    ).toBe(true);
    expect(result.endsWith("---\r\n# 完整正文\r\n")).toBe(true);
    expect(result).not.toContain("trellis-prd-example");
  });

  it("rejects unclosed frontmatter", () => {
    expect(() => withThinkRailMetadata("---\nid: broken\n", fields)).toThrow(
      /not closed/,
    );
  });
});
