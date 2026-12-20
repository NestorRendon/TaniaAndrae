export function normalizeEnvValue(value: string | undefined) {
  const trimmed = (value ?? "").trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function normalizeSupabaseUrl(value: string | undefined) {
  let url = normalizeEnvValue(value).replace(/\/+$/, "");
  url = url.replace(/\/rest\/v1$/i, "").replace(/\/+$/, "");
  return url;
}
