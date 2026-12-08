/** Add ThinkRail identity to generated Trellis documents, preserving authored YAML. */
export function withThinkRailMetadata(
  content: string,
  fields: { id: string; type: "trellis-prd" | "trellis-spec"; title: string },
): string {
  const newline = content.includes("\r\n") ? "\r\n" : "\n";
  const candidate = /^(\uFEFF?)---\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m.exec(
    content,
  );
  const head = candidate?.index === 0 ? candidate : null;
  if (/^\uFEFF?---(?:\r?\n|$)/.test(content) && !head) {
    throw new Error("Trellis Markdown frontmatter is not closed");
  }
  const header = head?.[2] ?? "";
  const missing = Object.entries({ ...fields, status: "draft" })
    .filter(([key]) => !new RegExp(`^${key}:`, "m").test(header))
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}${newline}`)
    .join("");
  if (!missing) return content;
  const body = head
    ? content.slice(head[0].length)
    : content.replace(/^\uFEFF/, "");
  const bom = content.startsWith("\uFEFF") ? "\uFEFF" : "";
  const separated =
    header && !header.endsWith("\n") ? header + newline : header;
  return `${bom}---${newline}${separated}${missing}---${newline}${body}`;
}
