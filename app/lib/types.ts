export type UserRole = "patient" | "admin" | "superadmin";

export function isAdminRole(role: string | null | undefined): boolean {
  return role === "admin" || role === "superadmin";
}

export type AppointmentStatus =
  | "pending_payment"
  | "pending_confirmation"
  | "payment_review"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "expired";

export type PaymentMethod = "bancolombia" | "nequi";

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
  deposit_cop: number | null;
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

export type ClinicSettings = {
  id: number;
  nequi_number: string;
  nequi_holder: string;
  bancolombia_account_type: string;
  bancolombia_account_number: string;
  bancolombia_holder: string;
  bancolombia_key: string;
  default_deposit_cop: number;
  payment_instructions: string;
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
  payment_method: PaymentMethod | null;
  payment_reference: string | null;
  payment_receipt_path: string | null;
  payment_verified_at: string | null;
  expires_at: string | null;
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

export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending_payment: "Pendiente de pago",
  pending_confirmation: "Pendiente de confirmar",
  payment_review: "Comprobante en revisión",
  confirmed: "Confirmada",
  completed: "Atendida",
  cancelled: "Cancelada",
  expired: "Reserva vencida"
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bancolombia: "Transferencia Bancolombia",
  nequi: "Nequi"
};
