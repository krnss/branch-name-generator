export const SETTINGS_KEY = "branchNameGeneratorSettings";

export const DEFAULT_TYPE_PREFIXES = [
  { type: "user story", prefix: "story" },
  { type: "suggestion", prefix: "suggestion" },
  { type: "hotfix", prefix: "hotfix" },
  { type: "feature", prefix: "feat" },
  { type: "product", prefix: "item" },
  { type: "issue", prefix: "issue" },
  { type: "bug for epic", prefix: "fix" },
  { type: "epic", prefix: "epic" },
  { type: "task", prefix: "task" },
  { type: "bug", prefix: "fix" },
];

export const DEFAULT_SETTINGS = {
  enabled: true,
  branchNameStructure: "${prefix}/TP-${id}-${slug}",
  commitMessageStructure: "${prefix}: ${title}\n\n${action}: #${id}",
  typePrefixes: DEFAULT_TYPE_PREFIXES,
  defaultPrefix: "misc",
  repositories: [
    { name: "timepoint-etimeplus", targetRef: "develop" },
  ],
  lastUsedRepo: "timepoint-etimeplus",
};

export function normalizeSettings(stored) {
  const source = stored && typeof stored === "object" ? stored : {};
  const merged = { ...DEFAULT_SETTINGS, ...source };

  const storedTypes = Array.isArray(source.typePrefixes)
    ? source.typePrefixes.map((entry) => ({
        type: String(entry?.type || "").trim().toLowerCase(),
        prefix: String(entry?.prefix || "").trim(),
      })).filter((entry) => entry.type && entry.prefix)
    : [];
  const seenTypes = new Set(storedTypes.map((entry) => entry.type));
  const missingTypes = DEFAULT_TYPE_PREFIXES
    .filter((entry) => !seenTypes.has(entry.type))
    .map((entry) => ({ ...entry }));
  merged.typePrefixes = storedTypes.length
    ? [...storedTypes, ...missingTypes]
    : DEFAULT_TYPE_PREFIXES.map((entry) => ({ ...entry }));

  merged.repositories = Array.isArray(source.repositories)
    ? source.repositories.map((repo) => ({
        name: repo?.name || "",
        targetRef: repo?.targetRef || "develop",
      }))
    : DEFAULT_SETTINGS.repositories.map((repo) => ({ ...repo }));

  if (typeof merged.branchNameStructure !== "string" || !merged.branchNameStructure.trim()) {
    merged.branchNameStructure = DEFAULT_SETTINGS.branchNameStructure;
  }
  if (typeof merged.commitMessageStructure !== "string") {
    merged.commitMessageStructure = DEFAULT_SETTINGS.commitMessageStructure;
  }
  if (typeof merged.defaultPrefix !== "string" || !merged.defaultPrefix.trim()) {
    merged.defaultPrefix = DEFAULT_SETTINGS.defaultPrefix;
  }

  return merged;
}

export async function getSettings() {
  try {
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
      const result = await chrome.storage.local.get(SETTINGS_KEY);
      if (result[SETTINGS_KEY]) {
        return normalizeSettings(result[SETTINGS_KEY]);
      }
    } else if (typeof localStorage !== "undefined") {
      const stored = localStorage.getItem(SETTINGS_KEY);
      if (stored) {
        return normalizeSettings(JSON.parse(stored));
      }
    }
  } catch (error) {
    console.warn("Failed to load settings:", error);
  }
  return normalizeSettings(null);
}

export async function saveSettings(settings) {
  try {
    const normalized = normalizeSettings(settings);
    if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.local) {
      await chrome.storage.local.set({ [SETTINGS_KEY]: normalized });
    }
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalized));
    }
    return true;
  } catch (error) {
    console.error("Failed to save settings:", error);
    return false;
  }
}

export async function updateSetting(key, value) {
  const currentSettings = await getSettings();
  const newSettings = { ...currentSettings, [key]: value };
  return await saveSettings(newSettings);
}

export async function isEnabled() {
  const settings = await getSettings();
  return settings.enabled !== false;
}
