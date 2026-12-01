const richTagPattern = /<\/?(?:blockquote|br|h[1-3]|li|ol|p|ul)\b[^>]*>/i;

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** @param {string} content */
function toEditorHtml(content) {
  if (richTagPattern.test(content)) return content;

  return content
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\r?\n/g, "<br>")}</p>`)
    .join("");
}

exports.toEditorHtml = toEditorHtml;
