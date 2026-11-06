import { AI_TOOLS } from "../types/ai-tools.js";
import { DEFAULT_LANGUAGE, type SupportedLanguage } from "../utils/i18n.js";
import { collectBothTemplates } from "./shared.js";

/**
 * The Devin (formerly Windsurf) file set — written at init and diffed by
 * `trellis update`.
 * - workflows/ — start + finish-work as slash commands
 * - skills/trellis-{name}/SKILL.md — auto-triggered skills from `common/skills/`
 */
export function collectDevinTemplates(
  language: SupportedLanguage = DEFAULT_LANGUAGE,
): Map<string, string> {
  return collectBothTemplates(
    AI_TOOLS.devin.templateContext,
    (n) => `.devin/workflows/trellis-${n}.md`,
    ".devin/skills",
    language,
  );
}
