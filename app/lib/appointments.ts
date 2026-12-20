export function appendAdminNote(
  existing: string | null | undefined,
  next: string,
  prefix?: string
) {
  const stamp = new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    dateStyle: "short",
    timeStyle: "short"
  }).format(new Date());
  const line = `${stamp} · ${prefix ? `${prefix}: ` : ""}${next}`;
  return existing ? `${existing}\n${line}` : line;
}
