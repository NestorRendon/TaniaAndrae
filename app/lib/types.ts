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

export type DocumentType = "CC" | "CE" | "PA" | "TI" | "OTRO";

export type Sex = "F" | "M" | "OTRO";

export type MaritalStatus =
  | "soltera"
  | "casada"
  | "union_libre"
  | "separada"
  | "viuda"
  | "otro";

export type GeneralAppearance = "buen" | "regular" | "mal";

export type DiagnosisType = "impresion" | "nuevo" | "repetido";

export type MedicalHistory = {
  patient_id: string;
  record_number: string | null;
  consultation_date: string | null;
  consultation_time: string | null;
  birth_date: string | null;
  document_type: DocumentType | null;
  document_number: string | null;
  sex: Sex | null;
  marital_status: MaritalStatus | null;
  occupation: string | null;
  education_level: string | null;
  address: string | null;
  municipality: string | null;
  allergies: string | null;
  conditions: string | null;
  medications: string | null;
  surgeries: string | null;
  traumatic_history: string | null;
  gynecological_history: string | null;
  last_menstrual_period: string | null;
  gravida: number | null;
  para: number | null;
  abortions: number | null;
  cesareans: number | null;
  living_children: number | null;
  family_history: string | null;
  aesthetic_history: string | null;
  aesthetic_products: string | null;
  aesthetic_dates_complications: string | null;
  pregnancy_status: PregnancyStatus | null;
  habits: string | null;
  emergency_contact_name: string | null;
  emergency_contact_relationship: string | null;
  emergency_contact_phone: string | null;
  additional_notes: string | null;
  chief_complaint: string | null;
  current_illness: string | null;
  ros_senses: boolean;
  ros_cardiorespiratory: boolean;
  ros_gastrointestinal: boolean;
  ros_genitourinary: boolean;
  ros_musculoskeletal: boolean;
  ros_neurological: boolean;
  ros_dermatological: boolean;
  ros_observations: string | null;
  vital_bp: string | null;
  vital_hr: string | null;
  vital_rr: string | null;
  vital_temp: number | null;
  vital_spo2: number | null;
  weight_kg: number | null;
  height_cm: number | null;
  bmi: number | null;
  general_appearance: GeneralAppearance | null;
  consciousness: string | null;
  head_neck: string | null;
  thorax: string | null;
  abdomen: string | null;
  extremities: string | null;
  neurological_exam: string | null;
  clinical_analysis: string | null;
  primary_diagnosis_code: string | null;
  primary_diagnosis_type: DiagnosisType | null;
  related_diagnosis_code: string | null;
  related_diagnosis_type: DiagnosisType | null;
  treatment_plan: string | null;
  requested_exams: string | null;
  recommendations: string | null;
  warning_signs: string | null;
  professional_name: string | null;
  professional_license: string | null;
  created_at?: string;
  updated_at?: string;
};

export type MedicalHistoryInput = {
  recordNumber?: string;
  consultationDate?: string;
  consultationTime?: string;
  birthDate?: string;
  documentType?: string;
  documentNumber?: string;
  sex?: string;
  maritalStatus?: string;
  occupation?: string;
  educationLevel?: string;
  address?: string;
  municipality?: string;
  allergies?: string;
  conditions?: string;
  medications?: string;
  surgeries?: string;
  traumaticHistory?: string;
  gynecologicalHistory?: string;
  lastMenstrualPeriod?: string;
  gravida?: string;
  para?: string;
  abortions?: string;
  cesareans?: string;
  livingChildren?: string;
  familyHistory?: string;
  aestheticHistory?: string;
  aestheticProducts?: string;
  aestheticDatesComplications?: string;
  pregnancyStatus?: string;
  habits?: string;
  emergencyContactName?: string;
  emergencyContactRelationship?: string;
  emergencyContactPhone?: string;
  additionalNotes?: string;
  chiefComplaint?: string;
  currentIllness?: string;
  rosSenses?: boolean;
  rosCardiorespiratory?: boolean;
  rosGastrointestinal?: boolean;
  rosGenitourinary?: boolean;
  rosMusculoskeletal?: boolean;
  rosNeurological?: boolean;
  rosDermatological?: boolean;
  rosObservations?: string;
  vitalBp?: string;
  vitalHr?: string;
  vitalRr?: string;
  vitalTemp?: string;
  vitalSpo2?: string;
  weightKg?: string;
  heightCm?: string;
  bmi?: string;
  generalAppearance?: string;
  consciousness?: string;
  headNeck?: string;
  thorax?: string;
  abdomen?: string;
  extremities?: string;
  neurologicalExam?: string;
  clinicalAnalysis?: string;
  primaryDiagnosisCode?: string;
  primaryDiagnosisType?: string;
  relatedDiagnosisCode?: string;
  relatedDiagnosisType?: string;
  treatmentPlan?: string;
  requestedExams?: string;
  recommendations?: string;
  warningSigns?: string;
  professionalName?: string;
  professionalLicense?: string;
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

export const DOCUMENT_TYPE_OPTIONS: Array<{
  value: DocumentType;
  label: string;
}> = [
  { value: "CC", label: "CC — Cédula de ciudadanía" },
  { value: "CE", label: "CE — Cédula de extranjería" },
  { value: "PA", label: "PA — Pasaporte" },
  { value: "TI", label: "TI — Tarjeta de identidad" },
  { value: "OTRO", label: "Otro documento" }
];

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  CC: "Cédula de ciudadanía",
  CE: "Cédula de extranjería",
  PA: "Pasaporte",
  TI: "Tarjeta de identidad",
  OTRO: "Otro documento"
};

export const SEX_OPTIONS: Array<{ value: Sex; label: string }> = [
  { value: "F", label: "Femenino" },
  { value: "M", label: "Masculino" },
  { value: "OTRO", label: "Otro" }
];

export const SEX_LABELS: Record<Sex, string> = {
  F: "Femenino",
  M: "Masculino",
  OTRO: "Otro"
};

export const MARITAL_STATUS_OPTIONS: Array<{
  value: MaritalStatus;
  label: string;
}> = [
  { value: "soltera", label: "Soltera" },
  { value: "casada", label: "Casada" },
  { value: "union_libre", label: "Unión libre" },
  { value: "separada", label: "Separada" },
  { value: "viuda", label: "Viuda" },
  { value: "otro", label: "Otro" }
];

export const MARITAL_STATUS_LABELS: Record<MaritalStatus, string> = {
  soltera: "Soltera",
  casada: "Casada",
  union_libre: "Unión libre",
  separada: "Separada",
  viuda: "Viuda",
  otro: "Otro"
};

export const GENERAL_APPEARANCE_OPTIONS: Array<{
  value: GeneralAppearance;
  label: string;
}> = [
  { value: "buen", label: "Buen estado" },
  { value: "regular", label: "Regular estado" },
  { value: "mal", label: "Mal estado" }
];

export const GENERAL_APPEARANCE_LABELS: Record<GeneralAppearance, string> = {
  buen: "Buen estado",
  regular: "Regular estado",
  mal: "Mal estado"
};

export const DIAGNOSIS_TYPE_OPTIONS: Array<{
  value: DiagnosisType;
  label: string;
}> = [
  { value: "impresion", label: "Impresión" },
  { value: "nuevo", label: "Nuevo" },
  { value: "repetido", label: "Repetido" }
];

export const DIAGNOSIS_TYPE_LABELS: Record<DiagnosisType, string> = {
  impresion: "Impresión",
  nuevo: "Nuevo",
  repetido: "Repetido"
};


export const STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending_confirmation: "Pendiente de confirmación",
  confirmed: "Confirmada",
  completed: "Atendida",
  cancelled: "Cancelada"
};
