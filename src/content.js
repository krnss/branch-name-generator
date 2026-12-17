import { extractTaskInfoFromDOM, findWorkItemLink } from "./utils/dom-utils.js";
import { injectMain, injectGenerateButton, removeGeneratorUi } from "./ui-controls.js";
import { loadBranchName } from "./utils/storage-utils.js";
import { setupObserver } from "./utils/observer.js";
import { isEnabled, SETTINGS_KEY } from "./utils/settings-utils.js";

export async function runWhenLoaded(retries = 0) {
  if (!(await isEnabled())) {
    removeGeneratorUi();
    return;
  }

  const titleInput = document.querySelector('input[aria-label="Title field"]');
  const typeLink = findWorkItemLink(document);

  if (titleInput && typeLink) {
    const id = extractTaskInfoFromDOM().id;
    if (!id || id === "0000") return;

    const stored = loadBranchName(id);
    if (stored?.branch && stored?.savedAt) {
      injectMain(stored.branch, id, stored.savedAt);
    } else {
      injectGenerateButton(id);
    }
  } else if (retries < 10) {
    setTimeout(() => runWhenLoaded(retries + 1), 500);
  }
}

function watchSettings() {
  const storage = globalThis.chrome?.storage?.onChanged;
  if (!storage) return;

  storage.addListener((changes, area) => {
    if (area === "local" && changes[SETTINGS_KEY]) {
      runWhenLoaded(0);
    }
  });
}

setupObserver();
watchSettings();
runWhenLoaded();
