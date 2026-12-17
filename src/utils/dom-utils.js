const SPECIFIC_ICON_TYPES = [
  ["symbol-crown", "epic"],
  ["icon_crown", "epic"],
  ["icon-crown", "epic"],
  ["symbol-trophy", "feature"],
  ["icon_trophy", "feature"],
  ["icon-trophy", "feature"],
  ["symbol-book", "user story"],
  ["icon_book", "user story"],
  ["icon-book", "user story"],
  ["symbol-clipboard", "task"],
  ["icon_clipboard", "task"],
  ["symbol-task", "task"],
  ["symbol-impediment", "issue"],
  ["symbol-traffic", "issue"],
  ["symbol-ask", "issue"],
  ["symbol-list", "product"],
];

const BUG_ICON_TYPES = [
  ["symbol-bug", "bug"],
  ["icon_insect", "bug"],
  ["icon-insect", "bug"],
];

export function findWorkItemLink(root = document) {
  const header = root.querySelector?.(".work-item-form-header");
  if (!header) return null;
  const id = workItemIdFromLocation();
  if (id) {
    const match = header.querySelector(`a[href*="edit/${id}"]`);
    if (match) return match;
  }
  return header.querySelector('a[href*="_workitems/edit"]') || header.querySelector("a");
}

function workItemIdFromLocation() {
  const path = globalThis.location?.pathname || "";
  const search = globalThis.location?.search || "";
  return path.match(/\/edit\/(\d+)/)?.[1]
    || search.match(/[?&]id=(\d+)/)?.[1]
    || "";
}

function iconTokens(root) {
  if (!root) return "";
  const chunks = [root, ...root.querySelectorAll("[class], img, use, svg")].map((node) => {
    const src = node.getAttribute?.("src") || node.getAttribute?.("href") || "";
    return `${node.className || ""} ${src} ${node.getAttribute?.("alt") || ""}`;
  });
  return chunks.join(" ");
}

function typesFromIcons(root) {
  const tokens = iconTokens(root);
  const specific = SPECIFIC_ICON_TYPES
    .filter(([token]) => tokens.includes(token))
    .map(([, name]) => name);
  if (specific.length) return specific;
  return BUG_ICON_TYPES
    .filter(([token]) => tokens.includes(token))
    .map(([, name]) => name);
}

function iconLabels(root) {
  if (!root) return [];
  return [root, ...root.querySelectorAll("[aria-label], img[alt], [title]")]
    .flatMap((node) => [node.getAttribute("aria-label"), node.getAttribute("alt"), node.getAttribute("title")])
    .map((value) => value?.trim() || "")
    .filter(Boolean);
}

function typeScope(link) {
  return link?.closest(".work-item-form-header-control, .work-item-form-id, .work-item-form-header")
    || document.querySelector(".work-item-form-header");
}

export function extractTaskInfoFromDOM() {
  const title = document.querySelector('input[aria-label="Title field"]')?.value?.trim() || "untitled-task";
  const typeLink = findWorkItemLink(document);
  const scope = typeScope(typeLink);
  const linkText = typeLink?.textContent?.replace(/\s+/g, " ").trim() || "";
  const hrefId = typeLink?.getAttribute("href")?.match(/edit\/(\d+)/)?.[1] || "";
  const id = workItemIdFromLocation() || hrefId || linkText.match(/(\d+)/)?.[1] || "0000";
  const signals = [linkText, ...iconLabels(scope), ...typesFromIcons(scope)];
  const typeText = signals.filter(Boolean).join(" ") || "task";

  return { typeText, id, title };
}
