import { createAdminClient } from "./supabase/admin";

export async function expireStaleAppointments(patientId?: string) {
  const admin = createAdminClient();
  let query = admin
    .from("appointments")
    .update({ status: "expired" })
    .eq("status", "pending_payment")
    .not("expires_at", "is", null)
    .lt("expires_at", new Date().toISOString());

  if (patientId) {
    query = query.eq("patient_id", patientId);
  }

  const { error } = await query;
  if (error) {
    console.error("No se pudieron vencer las reservas expiradas:", error.message);
  }
}

export function resolveDeposit(
  serviceDeposit: number | null | undefined,
  defaultDeposit: number
) {
  if (serviceDeposit === null || serviceDeposit === undefined) {
    return defaultDeposit;
  }
  return serviceDeposit;
}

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
