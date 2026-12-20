import { NextResponse } from "next/server";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function readJson<T = Record<string, unknown>>(
  request: Request
): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

export function isConfigError(error: unknown) {
  return (
    error instanceof Error &&
    (error.message === "SUPABASE_NOT_CONFIGURED" ||
      error.message.includes("supabaseUrl is required") ||
      error.message.includes("supabaseKey is required"))
  );
}

export function routeError(error: unknown, fallbackMessage: string) {
  if (isConfigError(error)) {
    return jsonError(
      "La agenda todavía no está configurada. Falta conectar Supabase en las variables de entorno.",
      503
    );
  }
  console.error(error);
  return jsonError(fallbackMessage, 500);
}

export function cleanText(value: unknown, maxLength: number) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, maxLength);
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
