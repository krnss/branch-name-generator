export function extractTaskInfoFromDOM() {
  const title = document.querySelector('input[aria-label="Title field"]')?.value?.trim() || "untitled-task";
  const typeLink = document.querySelector(".work-item-form-header a");
  const typeText = typeLink?.textContent?.trim() || "task";
  const idMatch = typeText.match(/(\d+)/);
  const id = idMatch ? idMatch[1] : "0000";

  return { typeText, id, title };
}
