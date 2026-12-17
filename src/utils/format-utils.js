import { getSettings } from "./settings-utils.js";

const SLUG_MAX_LENGTH = 50;

const CYRILLIC = {
  а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ye",
  ж: "zh", з: "z", и: "y", і: "i", ї: "yi", й: "y", к: "k", л: "l",
  м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u",
  ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "",
  ю: "yu", я: "ya", ё: "yo", э: "e", ы: "y", ъ: "",
};

export function transliterate(value) {
  return Array.from(value || "").map((char) => {
    const mapped = CYRILLIC[char.toLowerCase()];
    return mapped === undefined ? char : mapped;
  }).join("");
}

export function slugify(value, maxLength = SLUG_MAX_LENGTH) {
  const slug = transliterate(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!slug) return "untitled-task";
  if (slug.length <= maxLength) return slug;

  const cut = slug.slice(0, maxLength);
  const dash = cut.lastIndexOf("-");
  const shortened = (dash >= 20 ? cut.slice(0, dash) : cut).replace(/-+$/g, "");
  return shortened || "untitled-task";
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function matchWorkItemType(typeText, typePrefixes) {
  const text = (typeText || "").toLowerCase();
  const entries = (typePrefixes || [])
    .filter((entry) => entry?.type)
    .sort((a, b) => b.type.length - a.type.length);

  return entries.find((entry) => {
    const type = entry.type.toLowerCase();
    const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(type)}([^a-z0-9]|$)`);
    return pattern.test(text);
  }) || null;
}

export function fillTemplate(template, values) {
  return (template || "").replace(/\$\{(\w+)\}/g, (match, key) => {
    if (!Object.prototype.hasOwnProperty.call(values, key)) return match;
    return String(values[key] ?? "");
  });
}

export function toGitRef(name) {
  const branch = String(name || "").trim();
  if (!branch) return "";
  if (branch.startsWith("refs/")) return branch;
  return `refs/heads/${branch}`;
}

export function checkoutCommand(branchName) {
  const branch = String(branchName || "");
  const plain = /^[A-Za-z0-9._/-]+$/.test(branch);
  const quoted = plain ? branch : `'${branch.replace(/'/g, `'\\''`)}'`;
  return `git checkout -b ${quoted}`;
}

async function describeTask({ typeText, id, title }) {
  const settings = await getSettings();
  const match = matchWorkItemType(typeText, settings.typePrefixes);
  const prefix = match?.prefix || settings.defaultPrefix || "misc";
  const slug = slugify(title);
  return {
    settings,
    prefix,
    id,
    slug,
    title: slug.replace(/-/g, " "),
    action: prefix === "fix" ? "Fixes" : "Implements",
  };
}

export async function createBranchName(info) {
  const task = await describeTask(info);
  return fillTemplate(task.settings.branchNameStructure, task);
}

export async function createDefaultCommitMessage(info) {
  const task = await describeTask(info);
  return fillTemplate(task.settings.commitMessageStructure, task);
}
