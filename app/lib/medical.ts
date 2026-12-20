import type { PregnancyStatus } from "./types";

export type SanitizedMedicalHistory = {
  birth_date: string | null;
  allergies: string | null;
  conditions: string | null;
  medications: string | null;
  surgeries: string | null;
  aesthetic_history: string | null;
  pregnancy_status: PregnancyStatus | null;
  habits: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  additional_notes: string | null;
};

export const EMPTY_MEDICAL_HISTORY: SanitizedMedicalHistory = {
  birth_date: null,
  allergies: null,
  conditions: null,
  medications: null,
  surgeries: null,
  aesthetic_history: null,
  pregnancy_status: null,
  habits: null,
  emergency_contact_name: null,
  emergency_contact_phone: null,
  additional_notes: null
};

const PREGNANCY_VALUES: PregnancyStatus[] = [
  "no_aplica",
  "no",
  "embarazo",
  "lactancia"
];

function text(value: unknown, maxLength: number) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function validBirthDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  const year = parsed.getUTCFullYear();
  const now = new Date();
  const maxYear = now.getUTCFullYear();
  if (year < 1900 || year > maxYear) return false;
  return parsed.getTime() <= now.getTime();
}

export function parseMedicalHistoryInput(raw: unknown): {
  fields: SanitizedMedicalHistory;
  hasAny: boolean;
  error: string | null;
} {
  const body =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  const birthDateRaw = text(body.birthDate, 10);
  if (birthDateRaw && !validBirthDate(birthDateRaw)) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: "Revisa la fecha de nacimiento."
    };
  }

  const pregnancyRaw = text(body.pregnancyStatus, 20);
  let pregnancyStatus: PregnancyStatus | null = null;
  if (pregnancyRaw) {
    if (!PREGNANCY_VALUES.includes(pregnancyRaw as PregnancyStatus)) {
      return {
        fields: EMPTY_MEDICAL_HISTORY,
        hasAny: false,
        error: "Selecciona una opción válida de embarazo o lactancia."
      };
    }
    pregnancyStatus = pregnancyRaw as PregnancyStatus;
  }

  const fields: SanitizedMedicalHistory = {
    birth_date: birthDateRaw,
    allergies: text(body.allergies, 500),
    conditions: text(body.conditions, 800),
    medications: text(body.medications, 500),
    surgeries: text(body.surgeries, 500),
    aesthetic_history: text(body.aestheticHistory, 800),
    pregnancy_status: pregnancyStatus,
    habits: text(body.habits, 500),
    emergency_contact_name: text(body.emergencyContactName, 120),
    emergency_contact_phone: text(body.emergencyContactPhone, 30),
    additional_notes: text(body.additionalNotes, 1000)
  };

  const hasAny = Object.values(fields).some((value) => value !== null);
  return { fields, hasAny, error: null };
}

export function medicalHistoryToInput(history: {
  birth_date?: string | null;
  allergies?: string | null;
  conditions?: string | null;
  medications?: string | null;
  surgeries?: string | null;
  aesthetic_history?: string | null;
  pregnancy_status?: string | null;
  habits?: string | null;
  emergency_contact_name?: string | null;
  emergency_contact_phone?: string | null;
  additional_notes?: string | null;
}) {
  return {
    birthDate: history.birth_date ?? "",
    allergies: history.allergies ?? "",
    conditions: history.conditions ?? "",
    medications: history.medications ?? "",
    surgeries: history.surgeries ?? "",
    aestheticHistory: history.aesthetic_history ?? "",
    pregnancyStatus: history.pregnancy_status ?? "",
    habits: history.habits ?? "",
    emergencyContactName: history.emergency_contact_name ?? "",
    emergencyContactPhone: history.emergency_contact_phone ?? "",
    additionalNotes: history.additional_notes ?? ""
  };
}
