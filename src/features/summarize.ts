/** Joins logged items for a checklist row's detail line, with an ellipsis past `max` chars. */
export function summarize(items: readonly string[], max = 80): string {
  const text = items.join(', ');
  return text.length > max ? `${text.slice(0, max - 1).replace(/[,\s]+$/, '')}…` : text;
}
