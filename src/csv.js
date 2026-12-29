// Client names and card titles are untrusted spreadsheet text.
export function csvCell(value) {
  const text = String(value).replace(/[\u0000-\u001f\u007f]/g, " ");
  const prefix = /^[\s\u200B-\u200F\u2060]*[=+@\-＝＋＠－]/u.test(text)
    ? "'"
    : "";
  return '"' + prefix + text.replaceAll('"', '""') + '"';
}
