import type { PointDetail, PointDetailRow } from "@/types/charts";

/**
 * The `aria-label` for a chart point: its title, then its detail with any line
 * breaks joined by commas, since a screen reader would run separate lines
 * together. Shared by every interactive chart frame so they read alike.
 *
 * A table tooltip (`rows`, #267) reads the same way: the title and its
 * subtitle, then each row as "label value note", the footer last. The marker
 * and line sample are visual only; a caller that means something by them says
 * so in the row's note. Pure.
 */
export function pointAriaLabel(detail: PointDetail): string {
  const title = detail.subtitle ? `${detail.title}, ${detail.subtitle}` : detail.title;
  if (detail.rows) {
    const rows = [...detail.rows, ...(detail.footer ? [detail.footer] : [])].map(rowText);
    return rows.length > 0 ? `${title}. ${rows.join(", ")}` : title;
  }
  return detail.detail ? `${title}. ${detail.detail.replaceAll("\n", ", ")}` : title;
}

function rowText(row: PointDetailRow): string {
  return [row.label, row.value, row.note].filter(Boolean).join(" ");
}
