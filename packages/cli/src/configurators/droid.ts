import { AI_TOOLS } from "../types/ai-tools.js";
import { DEFAULT_LANGUAGE, type SupportedLanguage } from "../utils/i18n.js";
import {
  resolvePlaceholders,
  collectBothTemplates,
  collectSharedHooks,
} from "./shared.js";
import { getAllDroids, getSettingsTemplate } from "../templates/droid/index.js";

/**
 * The Factory Droid file set — written at init and diffed by `trellis update`.
 * - commands/trellis/ — start + finish-work as slash commands
 * - skills/trellis-{name}/SKILL.md — auto-triggered skills from `common/skills/`
 * - droids/{name}.md — sub-agent definitions (Droid calls them "droids")
 * - hooks/*.py — shared hook scripts
 * - settings.json — hook configuration
 */
export function collectDroidTemplates(
  language: SupportedLanguage = DEFAULT_LANGUAGE,
): Map<string, string> {
  const files = collectBothTemplates(
    AI_TOOLS.droid.templateContext,
    (n) => `.factory/commands/trellis/${n}.md`,
    ".factory/skills",
    language,
  );
  for (const droid of getAllDroids(language)) {
    files.set(`.factory/droids/${droid.name}.md`, droid.content);
  }
  for (const [k, v] of collectSharedHooks(".factory/hooks", "droid")) {
    files.set(k, v);
  }
  const settings = getSettingsTemplate();
  files.set(
    `.factory/${settings.targetPath}`,
    resolvePlaceholders(settings.content),
  );
  return files;
}
