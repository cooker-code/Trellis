import { AI_TOOLS } from "../types/ai-tools.js";
import { DEFAULT_LANGUAGE, type SupportedLanguage } from "../utils/i18n.js";
import {
  resolvePlaceholders,
  collectBothTemplates,
  collectSharedHooks,
} from "./shared.js";
import {
  getAllAgents,
  getSettingsTemplate,
} from "../templates/codebuddy/index.js";

/**
 * The CodeBuddy file set — written at init and diffed by `trellis update`.
 * - commands/trellis/ — start + finish-work as slash commands
 * - skills/trellis-{name}/SKILL.md — auto-triggered skills from `common/skills/`
 * - agents/{name}.md — sub-agent definitions
 * - hooks/*.py — shared hook scripts
 * - settings.json — hook configuration
 */
export function collectCodebuddyTemplates(
  language: SupportedLanguage = DEFAULT_LANGUAGE,
): Map<string, string> {
  const files = collectBothTemplates(
    AI_TOOLS.codebuddy.templateContext,
    (n) => `.codebuddy/commands/trellis/${n}.md`,
    ".codebuddy/skills",
    language,
  );
  for (const agent of getAllAgents(language)) {
    files.set(`.codebuddy/agents/${agent.name}.md`, agent.content);
  }
  for (const [k, v] of collectSharedHooks(".codebuddy/hooks", "codebuddy")) {
    files.set(k, v);
  }
  const settings = getSettingsTemplate();
  files.set(
    `.codebuddy/${settings.targetPath}`,
    resolvePlaceholders(settings.content),
  );
  return files;
}
