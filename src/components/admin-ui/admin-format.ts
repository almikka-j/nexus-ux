// ----------------------------------------------------------------------
// The one date format for admin screens (2026-11-14): MM/DD/YYYY, from an
// ISO timestamp or a yyyy-mm-dd date — local day, not the UTC one. With
// `time`, "MM/DD/YYYY · 3:05 PM". Printed report documents that mirror a
// paper form (Credit Approval, CI Report preview) keep their long dates.
// ----------------------------------------------------------------------

export function formatAdminDate(value: string | null | undefined, options: { time?: boolean } = {}): string {
  if (!value) return '';
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (dateOnly) return `${dateOnly[2]}/${dateOnly[3]}/${dateOnly[1]}`;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = date.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
  if (!options.time) return day;
  return `${day} · ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
}
