import type {
  DiagnosisType,
  DocumentType,
  GeneralAppearance,
  MaritalStatus,
  MedicalHistory,
  MedicalHistoryInput,
  PregnancyStatus,
  Sex
} from "./types";

export type SanitizedMedicalHistory = {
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
};

export const EMPTY_MEDICAL_HISTORY: SanitizedMedicalHistory = {
  record_number: null,
  consultation_date: null,
  consultation_time: null,
  birth_date: null,
  document_type: null,
  document_number: null,
  sex: null,
  marital_status: null,
  occupation: null,
  education_level: null,
  address: null,
  municipality: null,
  allergies: null,
  conditions: null,
  medications: null,
  surgeries: null,
  traumatic_history: null,
  gynecological_history: null,
  last_menstrual_period: null,
  gravida: null,
  para: null,
  abortions: null,
  cesareans: null,
  living_children: null,
  family_history: null,
  aesthetic_history: null,
  aesthetic_products: null,
  aesthetic_dates_complications: null,
  pregnancy_status: null,
  habits: null,
  emergency_contact_name: null,
  emergency_contact_relationship: null,
  emergency_contact_phone: null,
  additional_notes: null,
  chief_complaint: null,
  current_illness: null,
  ros_senses: false,
  ros_cardiorespiratory: false,
  ros_gastrointestinal: false,
  ros_genitourinary: false,
  ros_musculoskeletal: false,
  ros_neurological: false,
  ros_dermatological: false,
  ros_observations: null,
  vital_bp: null,
  vital_hr: null,
  vital_rr: null,
  vital_temp: null,
  vital_spo2: null,
  weight_kg: null,
  height_cm: null,
  bmi: null,
  general_appearance: null,
  consciousness: null,
  head_neck: null,
  thorax: null,
  abdomen: null,
  extremities: null,
  neurological_exam: null,
  clinical_analysis: null,
  primary_diagnosis_code: null,
  primary_diagnosis_type: null,
  related_diagnosis_code: null,
  related_diagnosis_type: null,
  treatment_plan: null,
  requested_exams: null,
  recommendations: null,
  warning_signs: null,
  professional_name: null,
  professional_license: null
};

const PREGNANCY_VALUES: PregnancyStatus[] = [
  "no_aplica",
  "no",
  "embarazo",
  "lactancia"
];

const DOCUMENT_TYPES: DocumentType[] = ["CC", "CE", "PA", "TI", "OTRO"];
const SEX_VALUES: Sex[] = ["F", "M", "OTRO"];
const MARITAL_STATUS_VALUES: MaritalStatus[] = [
  "soltera",
  "casada",
  "union_libre",
  "separada",
  "viuda",
  "otro"
];
const GENERAL_APPEARANCE_VALUES: GeneralAppearance[] = [
  "buen",
  "regular",
  "mal"
];
const DIAGNOSIS_TYPES: DiagnosisType[] = ["impresion", "nuevo", "repetido"];

function text(value: unknown, maxLength: number) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function rawNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return false;
  const year = parsed.getUTCFullYear();
  const now = new Date();
  const maxYear = now.getUTCFullYear();
  if (year < 1900 || year > maxYear) return false;
  return parsed.getTime() <= now.getTime();
}

function enumValue<T extends string>(
  value: unknown,
  allowed: readonly T[],
  label: string
): { value: T | null; error: string | null } {
  const raw = text(value, 40);
  if (!raw) return { value: null, error: null };
  if (!allowed.includes(raw as T)) {
    return {
      value: null,
      error: `Selecciona un valor válido para ${label}.`
    };
  }
  return { value: raw as T, error: null };
}

function numberValue(
  value: unknown,
  min: number,
  max: number,
  label: string,
  integer = false
): { value: number | null; error: string | null } {
  const raw = rawNumber(value);
  if (raw === null) return { value: null, error: null };
  const parsed = Number(raw.replace(",", "."));
  if (
    !Number.isFinite(parsed) ||
    parsed < min ||
    parsed > max ||
    (integer && !Number.isInteger(parsed))
  ) {
    return { value: null, error: `Revisa ${label}.` };
  }
  return { value: parsed, error: null };
}

export function parseMedicalHistoryInput(raw: unknown): {
  fields: SanitizedMedicalHistory;
  hasAny: boolean;
  error: string | null;
} {
  const body =
    raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  const birthDateRaw = text(body.birthDate, 10);
  if (birthDateRaw && !validDate(birthDateRaw)) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: "Revisa la fecha de nacimiento."
    };
  }

  const consultationDateRaw = text(body.consultationDate, 10);
  if (consultationDateRaw && !validDate(consultationDateRaw)) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: "Revisa la fecha de la consulta."
    };
  }

  const consultationTimeRaw = text(body.consultationTime, 8);
  if (
    consultationTimeRaw &&
    !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(consultationTimeRaw)
  ) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: "Revisa la hora de la consulta."
    };
  }

  const lastMenstrualPeriodRaw = text(body.lastMenstrualPeriod, 10);
  if (lastMenstrualPeriodRaw && !validDate(lastMenstrualPeriodRaw)) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: "Revisa la fecha de la última menstruación."
    };
  }

  const documentType = enumValue(
    body.documentType,
    DOCUMENT_TYPES,
    "el tipo de documento"
  );
  if (documentType.error) {
    return { fields: EMPTY_MEDICAL_HISTORY, hasAny: false, error: documentType.error };
  }

  const sex = enumValue(body.sex, SEX_VALUES, "el sexo");
  if (sex.error) {
    return { fields: EMPTY_MEDICAL_HISTORY, hasAny: false, error: sex.error };
  }

  const maritalStatus = enumValue(
    body.maritalStatus,
    MARITAL_STATUS_VALUES,
    "el estado civil"
  );
  if (maritalStatus.error) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: maritalStatus.error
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

  const generalAppearance = enumValue(
    body.generalAppearance,
    GENERAL_APPEARANCE_VALUES,
    "el estado general"
  );
  if (generalAppearance.error) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: generalAppearance.error
    };
  }

  const primaryDiagnosisType = enumValue(
    body.primaryDiagnosisType,
    DIAGNOSIS_TYPES,
    "el tipo de diagnóstico principal"
  );
  if (primaryDiagnosisType.error) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: primaryDiagnosisType.error
    };
  }

  const relatedDiagnosisType = enumValue(
    body.relatedDiagnosisType,
    DIAGNOSIS_TYPES,
    "el tipo de diagnóstico relacionado"
  );
  if (relatedDiagnosisType.error) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: relatedDiagnosisType.error
    };
  }

  const gravida = numberValue(body.gravida, 0, 30, "las gestaciones", true);
  if (gravida.error) {
    return { fields: EMPTY_MEDICAL_HISTORY, hasAny: false, error: gravida.error };
  }
  const para = numberValue(body.para, 0, 30, "los partos", true);
  if (para.error) {
    return { fields: EMPTY_MEDICAL_HISTORY, hasAny: false, error: para.error };
  }
  const abortions = numberValue(body.abortions, 0, 30, "los abortos", true);
  if (abortions.error) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: abortions.error
    };
  }
  const cesareans = numberValue(body.cesareans, 0, 30, "las cesáreas", true);
  if (cesareans.error) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: cesareans.error
    };
  }
  const livingChildren = numberValue(
    body.livingChildren,
    0,
    30,
    "los hijos vivos",
    true
  );
  if (livingChildren.error) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: livingChildren.error
    };
  }

  const vitalTemp = numberValue(body.vitalTemp, 30, 45, "la temperatura");
  if (vitalTemp.error) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: vitalTemp.error
    };
  }
  const vitalSpo2 = numberValue(body.vitalSpo2, 0, 100, "la SpO2", true);
  if (vitalSpo2.error) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: vitalSpo2.error
    };
  }
  const weightKg = numberValue(body.weightKg, 0.5, 500, "el peso");
  if (weightKg.error) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: weightKg.error
    };
  }
  const heightCm = numberValue(body.heightCm, 30, 250, "la talla");
  if (heightCm.error) {
    return {
      fields: EMPTY_MEDICAL_HISTORY,
      hasAny: false,
      error: heightCm.error
    };
  }
  const bmi = numberValue(body.bmi, 5, 100, "el IMC");
  if (bmi.error) {
    return { fields: EMPTY_MEDICAL_HISTORY, hasAny: false, error: bmi.error };
  }

  const fields: SanitizedMedicalHistory = {
    record_number: text(body.recordNumber, 60),
    consultation_date: consultationDateRaw,
    consultation_time: consultationTimeRaw,
    birth_date: birthDateRaw,
    document_type: documentType.value,
    document_number: text(body.documentNumber, 40),
    sex: sex.value,
    marital_status: maritalStatus.value,
    occupation: text(body.occupation, 120),
    education_level: text(body.educationLevel, 120),
    address: text(body.address, 240),
    municipality: text(body.municipality, 120),
    allergies: text(body.allergies, 800),
    conditions: text(body.conditions, 1000),
    medications: text(body.medications, 800),
    surgeries: text(body.surgeries, 800),
    traumatic_history: text(body.traumaticHistory, 800),
    gynecological_history: text(body.gynecologicalHistory, 800),
    last_menstrual_period: lastMenstrualPeriodRaw,
    gravida: gravida.value,
    para: para.value,
    abortions: abortions.value,
    cesareans: cesareans.value,
    living_children: livingChildren.value,
    family_history: text(body.familyHistory, 800),
    aesthetic_history: text(body.aestheticHistory, 1000),
    aesthetic_products: text(body.aestheticProducts, 500),
    aesthetic_dates_complications: text(
      body.aestheticDatesComplications,
      500
    ),
    pregnancy_status: pregnancyStatus,
    habits: text(body.habits, 500),
    emergency_contact_name: text(body.emergencyContactName, 120),
    emergency_contact_relationship: text(
      body.emergencyContactRelationship,
      80
    ),
    emergency_contact_phone: text(body.emergencyContactPhone, 30),
    additional_notes: text(body.additionalNotes, 1500),
    chief_complaint: text(body.chiefComplaint, 500),
    current_illness: text(body.currentIllness, 2000),
    ros_senses: body.rosSenses === true,
    ros_cardiorespiratory: body.rosCardiorespiratory === true,
    ros_gastrointestinal: body.rosGastrointestinal === true,
    ros_genitourinary: body.rosGenitourinary === true,
    ros_musculoskeletal: body.rosMusculoskeletal === true,
    ros_neurological: body.rosNeurological === true,
    ros_dermatological: body.rosDermatological === true,
    ros_observations: text(body.rosObservations, 1000),
    vital_bp: text(body.vitalBp, 30),
    vital_hr: text(body.vitalHr, 30),
    vital_rr: text(body.vitalRr, 30),
    vital_temp: vitalTemp.value,
    vital_spo2: vitalSpo2.value,
    weight_kg: weightKg.value,
    height_cm: heightCm.value,
    bmi: bmi.value,
    general_appearance: generalAppearance.value,
    consciousness: text(body.consciousness, 200),
    head_neck: text(body.headNeck, 500),
    thorax: text(body.thorax, 500),
    abdomen: text(body.abdomen, 500),
    extremities: text(body.extremities, 500),
    neurological_exam: text(body.neurologicalExam, 500),
    clinical_analysis: text(body.clinicalAnalysis, 2000),
    primary_diagnosis_code: text(body.primaryDiagnosisCode, 20),
    primary_diagnosis_type: primaryDiagnosisType.value,
    related_diagnosis_code: text(body.relatedDiagnosisCode, 20),
    related_diagnosis_type: relatedDiagnosisType.value,
    treatment_plan: text(body.treatmentPlan, 2000),
    requested_exams: text(body.requestedExams, 1000),
    recommendations: text(body.recommendations, 1500),
    warning_signs: text(body.warningSigns, 1000),
    professional_name: text(body.professionalName, 120),
    professional_license: text(body.professionalLicense, 60)
  };

  const hasAny = Object.values(fields).some(
    (value) => value !== null && value !== false
  );
  return { fields, hasAny, error: null };
}

export function parseMedicalBasicInput(raw: unknown): {
  fields: Partial<SanitizedMedicalHistory>;
  hasAny: boolean;
  error: string | null;
} {
  const parsed = parseMedicalHistoryInput(raw);
  if (parsed.error) {
    return { fields: {}, hasAny: false, error: parsed.error };
  }

  const source = parsed.fields;
  const fields: Partial<SanitizedMedicalHistory> = {
    birth_date: source.birth_date,
    document_type: source.document_type,
    document_number: source.document_number,
    sex: source.sex,
    marital_status: source.marital_status,
    occupation: source.occupation,
    education_level: source.education_level,
    address: source.address,
    municipality: source.municipality,
    allergies: source.allergies,
    conditions: source.conditions,
    medications: source.medications,
    surgeries: source.surgeries,
    aesthetic_history: source.aesthetic_history,
    aesthetic_products: source.aesthetic_products,
    aesthetic_dates_complications: source.aesthetic_dates_complications,
    pregnancy_status: source.pregnancy_status,
    habits: source.habits,
    emergency_contact_name: source.emergency_contact_name,
    emergency_contact_relationship: source.emergency_contact_relationship,
    emergency_contact_phone: source.emergency_contact_phone,
    additional_notes: source.additional_notes
  };

  const hasAny = Object.values(fields).some(
    (value) => value !== null && value !== false
  );
  return { fields, hasAny, error: null };
}

export function medicalHistoryToInput(
  history: Partial<MedicalHistory>
): MedicalHistoryInput {
  const stringValue = (value: string | null | undefined) => value ?? "";
  const numberValue = (value: number | null | undefined) =>
    typeof value === "number" ? String(value) : "";
  const booleanValue = (value: boolean | null | undefined) => value === true;

  return {
    recordNumber: stringValue(history.record_number),
    consultationDate: stringValue(history.consultation_date),
    consultationTime: (history.consultation_time ?? "").slice(0, 5),
    birthDate: stringValue(history.birth_date),
    documentType: stringValue(history.document_type),
    documentNumber: stringValue(history.document_number),
    sex: stringValue(history.sex),
    maritalStatus: stringValue(history.marital_status),
    occupation: stringValue(history.occupation),
    educationLevel: stringValue(history.education_level),
    address: stringValue(history.address),
    municipality: stringValue(history.municipality),
    allergies: stringValue(history.allergies),
    conditions: stringValue(history.conditions),
    medications: stringValue(history.medications),
    surgeries: stringValue(history.surgeries),
    traumaticHistory: stringValue(history.traumatic_history),
    gynecologicalHistory: stringValue(history.gynecological_history),
    lastMenstrualPeriod: stringValue(history.last_menstrual_period),
    gravida: numberValue(history.gravida),
    para: numberValue(history.para),
    abortions: numberValue(history.abortions),
    cesareans: numberValue(history.cesareans),
    livingChildren: numberValue(history.living_children),
    familyHistory: stringValue(history.family_history),
    aestheticHistory: stringValue(history.aesthetic_history),
    aestheticProducts: stringValue(history.aesthetic_products),
    aestheticDatesComplications: stringValue(
      history.aesthetic_dates_complications
    ),
    pregnancyStatus: stringValue(history.pregnancy_status),
    habits: stringValue(history.habits),
    emergencyContactName: stringValue(history.emergency_contact_name),
    emergencyContactRelationship: stringValue(
      history.emergency_contact_relationship
    ),
    emergencyContactPhone: stringValue(history.emergency_contact_phone),
    additionalNotes: stringValue(history.additional_notes),
    chiefComplaint: stringValue(history.chief_complaint),
    currentIllness: stringValue(history.current_illness),
    rosSenses: booleanValue(history.ros_senses),
    rosCardiorespiratory: booleanValue(history.ros_cardiorespiratory),
    rosGastrointestinal: booleanValue(history.ros_gastrointestinal),
    rosGenitourinary: booleanValue(history.ros_genitourinary),
    rosMusculoskeletal: booleanValue(history.ros_musculoskeletal),
    rosNeurological: booleanValue(history.ros_neurological),
    rosDermatological: booleanValue(history.ros_dermatological),
    rosObservations: stringValue(history.ros_observations),
    vitalBp: stringValue(history.vital_bp),
    vitalHr: stringValue(history.vital_hr),
    vitalRr: stringValue(history.vital_rr),
    vitalTemp: numberValue(history.vital_temp),
    vitalSpo2: numberValue(history.vital_spo2),
    weightKg: numberValue(history.weight_kg),
    heightCm: numberValue(history.height_cm),
    bmi: numberValue(history.bmi),
    generalAppearance: stringValue(history.general_appearance),
    consciousness: stringValue(history.consciousness),
    headNeck: stringValue(history.head_neck),
    thorax: stringValue(history.thorax),
    abdomen: stringValue(history.abdomen),
    extremities: stringValue(history.extremities),
    neurologicalExam: stringValue(history.neurological_exam),
    clinicalAnalysis: stringValue(history.clinical_analysis),
    primaryDiagnosisCode: stringValue(history.primary_diagnosis_code),
    primaryDiagnosisType: stringValue(history.primary_diagnosis_type),
    relatedDiagnosisCode: stringValue(history.related_diagnosis_code),
    relatedDiagnosisType: stringValue(history.related_diagnosis_type),
    treatmentPlan: stringValue(history.treatment_plan),
    requestedExams: stringValue(history.requested_exams),
    recommendations: stringValue(history.recommendations),
    warningSigns: stringValue(history.warning_signs),
    professionalName: stringValue(history.professional_name),
    professionalLicense: stringValue(history.professional_license)
  };
}
