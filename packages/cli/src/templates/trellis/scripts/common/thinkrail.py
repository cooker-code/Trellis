"""ThinkRail metadata for native Trellis Markdown generation (stdlib only)."""

from __future__ import annotations

import json
import re

from .trellis_config import _strip_inline_comment, _unquote


def with_prd_metadata(content: str, task_id: str, title: str) -> str:
    """Preserve existing identity, YAML and body while filling missing fields."""
    newline = "\r\n" if "\r\n" in content else "\n"
    head = re.match(r"^\ufeff?---\r?\n(.*?)^---[ \t]*(?:\r?\n|$)", content, re.S | re.M)
    if re.match(r"^\ufeff?---(?:\r?\n|$)", content) and head is None:
        raise ValueError("Trellis Markdown frontmatter is not closed")
    header = head[1] if head else ""
    fields = {"id": "trellis-prd-" + task_id, "type": "trellis-prd", "title": title, "status": "draft"}
    missing = "".join(
        key + ": " + json.dumps(value, ensure_ascii=False) + newline
        for key, value in fields.items()
        if not re.search(r"^" + key + r":", header, re.M)
    )
    if not missing:
        return content
    body = content[head.end():] if head else content.removeprefix("\ufeff")
    bom = "\ufeff" if content.startswith("\ufeff") else ""
    if header and not header.endswith("\n"):
        header += newline
    return bom + "---" + newline + header + missing + "---" + newline + body


def implemented_prd_metadata(content: str, task_id: str, title: str) -> str:
    """Mark a completed Trellis PRD implemented without rewriting other YAML or body."""
    rendered = with_prd_metadata(content, task_id, title)
    head = re.match(r"^\ufeff?---\r?\n(.*?)^---[ \t]*(?:\r?\n|$)", rendered, re.S | re.M)
    assert head is not None
    fields = {}
    for match in re.finditer(r"^([A-Za-z_][\w-]*):[ \t]*([^\r\n]*)", head[1], re.M):
        key, value = match.groups()
        if key in fields:
            raise ValueError("Duplicate Markdown field: " + key)
        fields[key] = value
    if _unquote(_strip_inline_comment(fields["type"]).strip()) != "trellis-prd":
        return content
    value = fields["status"]
    scalar = _strip_inline_comment(value)
    if scalar.strip()[:1] in {"|", ">", "&", "*", "[", "{"}:
        raise ValueError("Trellis PRD status must be a single-line scalar")
    comment = value[len(scalar):]
    header = re.sub(
        r"^status:[^\r\n]*",
        lambda _: "status: implemented" + (" " + comment if comment else ""),
        head[1],
        count=1,
        flags=re.M,
    )
    return rendered[:head.start(1)] + header + rendered[head.end(1):]
