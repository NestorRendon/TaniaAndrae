export type UserRole = "patient" | "admin" | "superadmin";

export function isAdminRole(role: string | null | undefined): boolean {
  return role === "admin" || role === "superadmin";
}

export type AppointmentStatus =
  | "pending_confirmation"
  | "confirmed"
  | "completed"
  | "cancelled";

export type Profile = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  created_at?: string;
};

export type Service = {
  id: string;
  name: string;
  category: string | null;
  description: string | null;
  duration_minutes: number;
  price_cop: number | null;
  active: boolean;
  sort_order: number;
};

export type AvailabilityRule = {
  id: string;
  city: string;
  weekday: number;
  start_time: string;
  end_time: string;
  slot_minutes: number;
  active: boolean;
};

export type BlockedDate = {
  id: string;
  blocked_date: string;
  city: string | null;
  reason: string | null;
};

export type Appointment = {
  id: string;
  patient_id: string;
  service_id: string;
  service_name: string;
  service_duration: number;
  city: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: AppointmentStatus;
  patient_notes: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
  profiles?: {
    full_name: string | null;
    phone: string | null;
    email: string | null;
  } | null;
  services?: {
    name: string;
    category: string | null;
  } | null;
};

export type PregnancyStatus =
  | "no_aplica"
  | "no"
  | "embarazo"
  | "lactancia";

export type MedicalHistory = {
  patient_id: string;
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
  created_at?: string;
  updated_at?: string;
};

export type MedicalHistoryInput = {
  birthDate?: string;
  allergies?: string;
  conditions?: string;
  medications?: string;
  surgeries?: string;
  aestheticHistory?: string;
  pregnancyStatus?: string;
  habits?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  additionalNotes?: string;
};

export const PREGNANCY_LABELS: Record<PregnancyStatus, string> = {
  no_aplica: "No aplica",
  no: "No",
  embarazo: "Sí, embarazo",
  lactancia: "Sí, lactancia"
};

export const PREGNANCY_OPTIONS: Array<{
  value: PregnancyStatus;
  label: string;
}> = [
  { value: "no_aplica", label: "No aplica" },
  { value: "no", label: "No" },
  { value: "embarazo", label: "Sí, embarazo" },
  { value: "lactancia", label: "Sí, lactancia" }
];

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending_confirmation: "Pendiente de confirmación",
  confirmed: "Confirmada",
  completed: "Atendida",
  cancelled: "Cancelada"
};
