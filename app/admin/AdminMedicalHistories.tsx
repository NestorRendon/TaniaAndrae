"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Check,
  ClipboardList,
  Mail,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  UserRound,
  X
} from "lucide-react";
import { medicalHistoryToInput } from "../lib/medical";
import {
  DIAGNOSIS_TYPE_LABELS,
  DIAGNOSIS_TYPE_OPTIONS,
  DOCUMENT_TYPE_LABELS,
  DOCUMENT_TYPE_OPTIONS,
  GENERAL_APPEARANCE_LABELS,
  GENERAL_APPEARANCE_OPTIONS,
  MARITAL_STATUS_LABELS,
  MARITAL_STATUS_OPTIONS,
  PREGNANCY_LABELS,
  PREGNANCY_OPTIONS,
  SEX_LABELS,
  SEX_OPTIONS,
  type MedicalHistory,
  type MedicalHistoryInput
} from "../lib/types";

type PatientWithHistory = {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string | null;
  history: MedicalHistory | null;
};

type Filter = "all" | "complete" | "pending";

const FILTER_LABELS: Record<Filter, string> = {
  all: "Todas",
  complete: "Con historia",
  pending: "Pendientes"
};

const DEFAULT_PROFESSIONAL_NAME = "Tania Elizabeth Andrade Estrada";

const ROS_FIELDS: Array<{
  field: keyof MedicalHistoryInput;
  historyKey: keyof MedicalHistory;
  label: string;
}> = [
  {
    field: "rosSenses",
    historyKey: "ros_senses",
    label: "Órganos de los sentidos"
  },
  {
    field: "rosCardiorespiratory",
    historyKey: "ros_cardiorespiratory",
    label: "Cardiorrespiratorio"
  },
  {
    field: "rosGastrointestinal",
    historyKey: "ros_gastrointestinal",
    label: "Gastrointestinal"
  },
  {
    field: "rosGenitourinary",
    historyKey: "ros_genitourinary",
    label: "Genitourinario"
  },
  {
    field: "rosMusculoskeletal",
    historyKey: "ros_musculoskeletal",
    label: "Osteomuscular"
  },
  {
    field: "rosNeurological",
    historyKey: "ros_neurological",
    label: "Neurológico"
  },
  {
    field: "rosDermatological",
    historyKey: "ros_dermatological",
    label: "Dermatológico"
  }
];

function localDateISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function localTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
}

function createEmptyForm(): MedicalHistoryInput {
  return {
    recordNumber: "",
    consultationDate: localDateISO(),
    consultationTime: localTime(),
    birthDate: "",
    documentType: "",
    documentNumber: "",
    sex: "",
    maritalStatus: "",
    occupation: "",
    educationLevel: "",
    address: "",
    municipality: "",
    allergies: "",
    conditions: "",
    medications: "",
    surgeries: "",
    traumaticHistory: "",
    gynecologicalHistory: "",
    lastMenstrualPeriod: "",
    gravida: "",
    para: "",
    abortions: "",
    cesareans: "",
    livingChildren: "",
    familyHistory: "",
    aestheticHistory: "",
    aestheticProducts: "",
    aestheticDatesComplications: "",
    pregnancyStatus: "",
    habits: "",
    emergencyContactName: "",
    emergencyContactRelationship: "",
    emergencyContactPhone: "",
    additionalNotes: "",
    chiefComplaint: "",
    currentIllness: "",
    rosSenses: false,
    rosCardiorespiratory: false,
    rosGastrointestinal: false,
    rosGenitourinary: false,
    rosMusculoskeletal: false,
    rosNeurological: false,
    rosDermatological: false,
    rosObservations: "",
    vitalBp: "",
    vitalHr: "",
    vitalRr: "",
    vitalTemp: "",
    vitalSpo2: "",
    weightKg: "",
    heightCm: "",
    bmi: "",
    generalAppearance: "",
    consciousness: "",
    headNeck: "",
    thorax: "",
    abdomen: "",
    extremities: "",
    neurologicalExam: "",
    clinicalAnalysis: "",
    primaryDiagnosisCode: "",
    primaryDiagnosisType: "",
    relatedDiagnosisCode: "",
    relatedDiagnosisType: "",
    treatmentPlan: "",
    requestedExams: "",
    recommendations: "",
    warningSigns: "",
    professionalName: DEFAULT_PROFESSIONAL_NAME,
    professionalLicense: ""
  };
}

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function formatDate(value: string | null) {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "long",
    timeZone: "UTC"
  }).format(date);
}

function calculateAge(value: string | null) {
  if (!value) return "";
  const birth = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(birth.getTime())) return "";
  const today = new Date();
  let age = today.getUTCFullYear() - birth.getUTCFullYear();
  const monthDiff = today.getUTCMonth() - birth.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getUTCDate() < birth.getUTCDate())
  ) {
    age -= 1;
  }
  return age >= 0 ? `${age} años` : "";
}

function valueOrDash(value: string | null | undefined) {
  return value && value.trim() ? value : "No registra";
}

function FormSection({
  title,
  children
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="clinical-section">
      <h3>{title}</h3>
      <div className="form-stack">{children}</div>
    </section>
  );
}

function ViewSection({
  title,
  children
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="clinical-view-section">
      <h4>{title}</h4>
      <div className="admin-history-grid">{children}</div>
    </section>
  );
}

function InfoItem({
  label,
  value
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div className="admin-history-item">
      <span>{label}</span>
      <p>{valueOrDash(value)}</p>
    </div>
  );
}

export default function AdminMedicalHistories() {
  const [patients, setPatients] = useState<PatientWithHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState("");
  const [drafts, setDrafts] = useState<Record<string, MedicalHistoryInput>>({});
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [showNewPatient, setShowNewPatient] = useState(false);
  const [newPatientName, setNewPatientName] = useState("");
  const [newPatientPhone, setNewPatientPhone] = useState("");
  const [creating, setCreating] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await fetch("/api/admin/medical-histories", {
        cache: "no-store"
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error || "No se pudieron cargar las historias clínicas."
        );
      }
      setPatients((data.patients ?? []) as PatientWithHistory[]);
      if (!silent) setError("");
    } catch (loadError) {
      if (!silent) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "No se pudieron cargar las historias clínicas."
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const interval = setInterval(() => load(true), 45000);
    return () => clearInterval(interval);
  }, [load]);

  const counts = useMemo(() => {
    const complete = patients.filter((patient) => patient.history).length;
    return {
      all: patients.length,
      complete,
      pending: patients.length - complete
    };
  }, [patients]);

  const filtered = useMemo(() => {
    const query = normalize(search.trim());
    return patients.filter((patient) => {
      if (filter === "complete" && !patient.history) return false;
      if (filter === "pending" && patient.history) return false;
      if (!query) return true;

      const history = patient.history;
      const haystack = normalize(
        [
          patient.full_name ?? "",
          patient.email ?? "",
          patient.phone ?? "",
          history?.record_number ?? "",
          history?.document_number ?? "",
          history?.allergies ?? "",
          history?.conditions ?? "",
          history?.medications ?? "",
          history?.chief_complaint ?? "",
          history?.current_illness ?? "",
          history?.clinical_analysis ?? "",
          history?.primary_diagnosis_code ?? "",
          history?.related_diagnosis_code ?? ""
        ].join(" ")
      );
      return haystack.includes(query);
    });
  }, [patients, filter, search]);

  const startEditing = (patient: PatientWithHistory) => {
    setInfo("");
    setError("");
    setEditingId(patient.id);

    const draft = patient.history
      ? medicalHistoryToInput(patient.history)
      : createEmptyForm();
    if (!draft.professionalName) {
      draft.professionalName = DEFAULT_PROFESSIONAL_NAME;
    }

    setDrafts((current) => ({
      ...current,
      [patient.id]: draft
    }));
  };

  const cancelEditing = () => {
    setEditingId("");
    setError("");
  };

  const updateDraft = (
    patientId: string,
    field: keyof MedicalHistoryInput,
    value: string | boolean
  ) => {
    setDrafts((current) => {
      const base = current[patientId] ?? createEmptyForm();
      const next = { ...base, [field]: value } as MedicalHistoryInput;

      if (field === "weightKg" || field === "heightCm") {
        const weight = Number(
          field === "weightKg" ? value : next.weightKg ?? ""
        );
        const height = Number(
          field === "heightCm" ? value : next.heightCm ?? ""
        );
        if (weight > 0 && height > 0) {
          next.bmi = (weight / Math.pow(height / 100, 2)).toFixed(1);
        }
      }

      return { ...current, [patientId]: next };
    });
  };

  const createPatient = async () => {
    setError("");
    setInfo("");

    if (newPatientName.trim().length < 2) {
      setError("Escribe el nombre completo de la paciente.");
      return;
    }
    if (newPatientPhone.replace(/\D/g, "").length < 7) {
      setError("Escribe un número de teléfono válido.");
      return;
    }

    setCreating(true);
    try {
      const response = await fetch("/api/admin/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: newPatientName,
          phone: newPatientPhone
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "No se pudo crear la paciente.");
        return;
      }

      const created = data.patient as PatientWithHistory;
      setPatients((current) =>
        [...current, created].sort((a, b) =>
          (a.full_name ?? "").localeCompare(b.full_name ?? "", "es")
        )
      );
      setNewPatientName("");
      setNewPatientPhone("");
      setShowNewPatient(false);
      setFilter("all");
      setSearch("");
      setEditingId(created.id);
      setDrafts((current) => ({
        ...current,
        [created.id]: createEmptyForm()
      }));
      setInfo(
        "Paciente creada. Completa su historia clínica y pulsa «Guardar historia»."
      );
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setCreating(false);
    }
  };

  const saveHistory = async (patient: PatientWithHistory) => {
    const draft = drafts[patient.id] ?? createEmptyForm();
    setBusyId(patient.id);
    setError("");
    setInfo("");

    try {
      const response = await fetch(
        `/api/admin/medical-histories/${patient.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ medicalHistory: draft })
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "No se pudo guardar la historia clínica.");
        return;
      }

      setPatients((current) =>
        current.map((item) =>
          item.id === patient.id
            ? {
                ...item,
                history: (data.medicalHistory ?? null) as MedicalHistory | null
              }
            : item
        )
      );
      setEditingId("");
      setInfo("Historia clínica guardada.");
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="admin-stack">
      <div className="admin-toolbar">
        <div className="admin-filter-row" role="group" aria-label="Filtrar historias">
          {(Object.keys(FILTER_LABELS) as Filter[]).map((item) => (
            <button
              key={item}
              type="button"
              className={`admin-filter ${filter === item ? "is-active" : ""}`}
              onClick={() => setFilter(item)}
            >
              {FILTER_LABELS[item]}
              <span>{counts[item]}</span>
            </button>
          ))}
        </div>
        <div className="admin-toolbar-right">
          <button
            type="button"
            className="button button-primary button-sm"
            onClick={() => {
              setShowNewPatient((visible) => !visible);
              setError("");
            }}
            aria-expanded={showNewPatient}
          >
            <Plus size={15} /> Nueva paciente
          </button>
          <input
            type="search"
            className="admin-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar paciente, documento, diagnóstico…"
            aria-label="Buscar historias clínicas"
          />
          <button
            type="button"
            className="admin-icon-button"
            onClick={() => load()}
            aria-label="Actualizar historias clínicas"
            title="Actualizar"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {showNewPatient && (
        <form
          className="admin-history-card new-patient-card"
          onSubmit={(event) => {
            event.preventDefault();
            createPatient();
          }}
        >
          <div className="new-patient-head">
            <strong>Nueva paciente</strong>
            <small>
              Se crea sin correo ni cuenta de acceso: solo tú puedes ver y
              editar su historia clínica desde el panel.
            </small>
          </div>
          <div className="form-grid two">
            <label className="field">
              <span>Nombre completo</span>
              <input
                type="text"
                value={newPatientName}
                onChange={(event) => setNewPatientName(event.target.value)}
                maxLength={120}
                placeholder="Nombre y apellidos"
                autoFocus
              />
            </label>
            <label className="field">
              <span>Teléfono</span>
              <input
                type="tel"
                value={newPatientPhone}
                onChange={(event) => setNewPatientPhone(event.target.value)}
                maxLength={30}
                placeholder="Ej. 310 000 0000"
              />
            </label>
          </div>
          <div className="admin-action-buttons">
            <button
              type="submit"
              className="button button-primary button-sm"
              disabled={creating}
            >
              <Check size={14} />
              {creating ? "Creando…" : "Crear paciente"}
            </button>
            <button
              type="button"
              className="button button-ghost button-sm"
              disabled={creating}
              onClick={() => {
                setShowNewPatient(false);
                setNewPatientName("");
                setNewPatientPhone("");
              }}
            >
              <X size={14} /> Cancelar
            </button>
          </div>
        </form>
      )}

      {info && (
        <p className="form-info" role="status">
          {info}
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="loading-row">
          <span className="spinner" aria-hidden="true" /> Cargando historias
          clínicas…
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-card admin-empty">
          <ClipboardList size={26} aria-hidden="true" />
          <h3>No hay pacientes en esta vista</h3>
          <p>
            {search.trim()
              ? "Prueba con otra búsqueda o cambia el filtro."
              : "Cuando una paciente cree su cuenta o la agregues con «Nueva paciente» aparecerá aquí para consultar o llenar su historia clínica."}
          </p>
        </div>
      ) : (
        <div className="admin-history-list">
          {filtered.map((patient) => {
            const history = patient.history;
            const isEditing = editingId === patient.id;
            const isBusy = busyId === patient.id;
            const draft = drafts[patient.id] ?? createEmptyForm();
            const phone = patient.phone ?? "";
            const digits = phone.replace(/\D/g, "");
            const update = (
              field: keyof MedicalHistoryInput,
              value: string | boolean
            ) => updateDraft(patient.id, field, value);

            return (
              <article className="admin-history-card" key={patient.id}>
                <div className="admin-history-head">
                  <div className="admin-history-person">
                    <span className="admin-history-avatar" aria-hidden="true">
                      <UserRound size={18} />
                    </span>
                    <div>
                      <strong>
                        {patient.full_name || "Paciente sin nombre"}
                      </strong>
                      <div className="admin-contact-links">
                        {digits.length >= 7 && (
                          <a href={`tel:${phone}`}>
                            <Phone size={13} /> {phone}
                          </a>
                        )}
                        {patient.email && (
                          <a href={`mailto:${patient.email}`}>
                            <Mail size={13} /> {patient.email}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="admin-history-head-right">
                    <span
                      className={`admin-history-status ${
                        history ? "is-complete" : "is-pending"
                      }`}
                    >
                      {history ? "Historia registrada" : "Historia pendiente"}
                    </span>
                    {!isEditing && (
                      <button
                        type="button"
                        className="button button-outline button-sm"
                        onClick={() => startEditing(patient)}
                      >
                        {history ? (
                          <>
                            <Pencil size={14} /> Editar historia
                          </>
                        ) : (
                          <>
                            <ClipboardList size={14} /> Llenar historia
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="admin-history-form">
                    <FormSection title="1. Identificación y datos de la consulta">
                      <div className="form-grid three">
                        <label className="field">
                          <span>N.° de historia</span>
                          <input
                            type="text"
                            value={draft.recordNumber ?? ""}
                            onChange={(event) =>
                              update("recordNumber", event.target.value)
                            }
                            maxLength={60}
                            placeholder="Número interno"
                          />
                        </label>
                        <label className="field">
                          <span>Fecha de la consulta</span>
                          <input
                            type="date"
                            value={draft.consultationDate ?? ""}
                            onChange={(event) =>
                              update("consultationDate", event.target.value)
                            }
                          />
                        </label>
                        <label className="field">
                          <span>Hora</span>
                          <input
                            type="time"
                            value={draft.consultationTime ?? ""}
                            onChange={(event) =>
                              update("consultationTime", event.target.value)
                            }
                          />
                        </label>
                      </div>

                      <div className="form-grid two">
                        <label className="field">
                          <span>Tipo de documento</span>
                          <select
                            value={draft.documentType ?? ""}
                            onChange={(event) =>
                              update("documentType", event.target.value)
                            }
                          >
                            <option value="">Sin registrar</option>
                            {DOCUMENT_TYPE_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="field">
                          <span>Número de documento</span>
                          <input
                            type="text"
                            value={draft.documentNumber ?? ""}
                            onChange={(event) =>
                              update("documentNumber", event.target.value)
                            }
                            maxLength={40}
                          />
                        </label>
                      </div>

                      <div className="form-grid two">
                        <label className="field">
                          <span>Fecha de nacimiento</span>
                          <input
                            type="date"
                            value={draft.birthDate ?? ""}
                            onChange={(event) =>
                              update("birthDate", event.target.value)
                            }
                            max={localDateISO()}
                          />
                        </label>
                        <label className="field">
                          <span>Sexo</span>
                          <select
                            value={draft.sex ?? ""}
                            onChange={(event) =>
                              update("sex", event.target.value)
                            }
                          >
                            <option value="">Sin registrar</option>
                            {SEX_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="form-grid two">
                        <label className="field">
                          <span>Estado civil</span>
                          <select
                            value={draft.maritalStatus ?? ""}
                            onChange={(event) =>
                              update("maritalStatus", event.target.value)
                            }
                          >
                            <option value="">Sin registrar</option>
                            {MARITAL_STATUS_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="field">
                          <span>Ocupación</span>
                          <input
                            type="text"
                            value={draft.occupation ?? ""}
                            onChange={(event) =>
                              update("occupation", event.target.value)
                            }
                            maxLength={120}
                          />
                        </label>
                      </div>

                      <div className="form-grid two">
                        <label className="field">
                          <span>Escolaridad</span>
                          <input
                            type="text"
                            value={draft.educationLevel ?? ""}
                            onChange={(event) =>
                              update("educationLevel", event.target.value)
                            }
                            maxLength={120}
                          />
                        </label>
                        <label className="field">
                          <span>Municipio</span>
                          <input
                            type="text"
                            value={draft.municipality ?? ""}
                            onChange={(event) =>
                              update("municipality", event.target.value)
                            }
                            maxLength={120}
                          />
                        </label>
                      </div>

                      <label className="field">
                        <span>Dirección de residencia</span>
                        <input
                          type="text"
                          value={draft.address ?? ""}
                          onChange={(event) =>
                            update("address", event.target.value)
                          }
                          maxLength={240}
                        />
                      </label>

                      <div className="form-grid three">
                        <label className="field">
                          <span>Contacto de emergencia</span>
                          <input
                            type="text"
                            value={draft.emergencyContactName ?? ""}
                            onChange={(event) =>
                              update(
                                "emergencyContactName",
                                event.target.value
                              )
                            }
                            maxLength={120}
                          />
                        </label>
                        <label className="field">
                          <span>Parentesco</span>
                          <input
                            type="text"
                            value={draft.emergencyContactRelationship ?? ""}
                            onChange={(event) =>
                              update(
                                "emergencyContactRelationship",
                                event.target.value
                              )
                            }
                            maxLength={80}
                          />
                        </label>
                        <label className="field">
                          <span>Teléfono de emergencia</span>
                          <input
                            type="tel"
                            value={draft.emergencyContactPhone ?? ""}
                            onChange={(event) =>
                              update(
                                "emergencyContactPhone",
                                event.target.value
                              )
                            }
                            maxLength={30}
                          />
                        </label>
                      </div>
                    </FormSection>

                    <FormSection title="2. Motivo de consulta y enfermedad actual">
                      <label className="field">
                        <span>Motivo de consulta</span>
                        <textarea
                          value={draft.chiefComplaint ?? ""}
                          onChange={(event) =>
                            update("chiefComplaint", event.target.value)
                          }
                          rows={2}
                          maxLength={500}
                          placeholder="Cita textual de la paciente."
                        />
                      </label>
                      <label className="field">
                        <span>Enfermedad actual</span>
                        <textarea
                          value={draft.currentIllness ?? ""}
                          onChange={(event) =>
                            update("currentIllness", event.target.value)
                          }
                          rows={4}
                          maxLength={2000}
                          placeholder="Inicio, evolución, localización, intensidad 1–10, carácter, agravantes/atenuantes y síntomas asociados."
                        />
                      </label>
                    </FormSection>

                    <FormSection title="3. Antecedentes personales y familiares">
                      <div className="form-grid two">
                        <label className="field">
                          <span>Patológicos</span>
                          <textarea
                            value={draft.conditions ?? ""}
                            onChange={(event) =>
                              update("conditions", event.target.value)
                            }
                            rows={2}
                            maxLength={1000}
                            placeholder="Diabetes, hipertensión, tiroides, psoriasis…"
                          />
                        </label>
                        <label className="field">
                          <span>Quirúrgicos</span>
                          <textarea
                            value={draft.surgeries ?? ""}
                            onChange={(event) =>
                              update("surgeries", event.target.value)
                            }
                            rows={2}
                            maxLength={800}
                            placeholder="Cirugías, hospitalizaciones o procedimientos."
                          />
                        </label>
                      </div>

                      <div className="form-grid two">
                        <label className="field">
                          <span>Farmacológicos</span>
                          <textarea
                            value={draft.medications ?? ""}
                            onChange={(event) =>
                              update("medications", event.target.value)
                            }
                            rows={2}
                            maxLength={800}
                            placeholder="Medicamentos actuales, dosis y frecuencia."
                          />
                        </label>
                        <label className="field">
                          <span>Alergias / tóxicos</span>
                          <textarea
                            value={draft.allergies ?? ""}
                            onChange={(event) =>
                              update("allergies", event.target.value)
                            }
                            rows={2}
                            maxLength={800}
                            placeholder="Medicamentos, anestesias, látex, alimentos…"
                          />
                        </label>
                      </div>

                      <div className="form-grid two">
                        <label className="field">
                          <span>Traumáticos</span>
                          <textarea
                            value={draft.traumaticHistory ?? ""}
                            onChange={(event) =>
                              update("traumaticHistory", event.target.value)
                            }
                            rows={2}
                            maxLength={800}
                          />
                        </label>
                        <label className="field">
                          <span>Familiares</span>
                          <textarea
                            value={draft.familyHistory ?? ""}
                            onChange={(event) =>
                              update("familyHistory", event.target.value)
                            }
                            rows={2}
                            maxLength={800}
                          />
                        </label>
                      </div>

                      <label className="field">
                        <span>Gineco-obstétricos</span>
                        <textarea
                          value={draft.gynecologicalHistory ?? ""}
                          onChange={(event) =>
                            update("gynecologicalHistory", event.target.value)
                          }
                          rows={2}
                          maxLength={800}
                          placeholder="Hallazgos, método anticonceptivo, menopausia u otros."
                        />
                      </label>

                      <div className="form-grid three">
                        <label className="field">
                          <span>FUM</span>
                          <input
                            type="date"
                            value={draft.lastMenstrualPeriod ?? ""}
                            onChange={(event) =>
                              update(
                                "lastMenstrualPeriod",
                                event.target.value
                              )
                            }
                            max={localDateISO()}
                          />
                        </label>
                        <label className="field">
                          <span>Gestaciones (G)</span>
                          <input
                            type="number"
                            min={0}
                            max={30}
                            value={draft.gravida ?? ""}
                            onChange={(event) =>
                              update("gravida", event.target.value)
                            }
                          />
                        </label>
                        <label className="field">
                          <span>Partos (P)</span>
                          <input
                            type="number"
                            min={0}
                            max={30}
                            value={draft.para ?? ""}
                            onChange={(event) =>
                              update("para", event.target.value)
                            }
                          />
                        </label>
                        <label className="field">
                          <span>Abortos (A)</span>
                          <input
                            type="number"
                            min={0}
                            max={30}
                            value={draft.abortions ?? ""}
                            onChange={(event) =>
                              update("abortions", event.target.value)
                            }
                          />
                        </label>
                        <label className="field">
                          <span>Cesáreas (C)</span>
                          <input
                            type="number"
                            min={0}
                            max={30}
                            value={draft.cesareans ?? ""}
                            onChange={(event) =>
                              update("cesareans", event.target.value)
                            }
                          />
                        </label>
                        <label className="field">
                          <span>Hijos vivos (V)</span>
                          <input
                            type="number"
                            min={0}
                            max={30}
                            value={draft.livingChildren ?? ""}
                            onChange={(event) =>
                              update("livingChildren", event.target.value)
                            }
                          />
                        </label>
                      </div>

                      <label className="field">
                        <span>Antecedentes estéticos — procedimientos previos</span>
                        <textarea
                          value={draft.aestheticHistory ?? ""}
                          onChange={(event) =>
                            update("aestheticHistory", event.target.value)
                          }
                          rows={2}
                          maxLength={1000}
                          placeholder="Rellenos, toxina botulínica, láser, bioestimuladores…"
                        />
                      </label>

                      <div className="form-grid two">
                        <label className="field">
                          <span>Producto / marca / toxina / relleno</span>
                          <textarea
                            value={draft.aestheticProducts ?? ""}
                            onChange={(event) =>
                              update("aestheticProducts", event.target.value)
                            }
                            rows={2}
                            maxLength={500}
                          />
                        </label>
                        <label className="field">
                          <span>Fecha de aplicación / complicaciones</span>
                          <textarea
                            value={draft.aestheticDatesComplications ?? ""}
                            onChange={(event) =>
                              update(
                                "aestheticDatesComplications",
                                event.target.value
                              )
                            }
                            rows={2}
                            maxLength={500}
                          />
                        </label>
                      </div>

                      <div className="form-grid two">
                        <label className="field">
                          <span>Embarazo o lactancia</span>
                          <select
                            value={draft.pregnancyStatus ?? ""}
                            onChange={(event) =>
                              update("pregnancyStatus", event.target.value)
                            }
                          >
                            <option value="">Sin registrar</option>
                            {PREGNANCY_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="field">
                          <span>Hábitos</span>
                          <input
                            type="text"
                            value={draft.habits ?? ""}
                            onChange={(event) =>
                              update("habits", event.target.value)
                            }
                            maxLength={500}
                            placeholder="Tabaco, alcohol, actividad física…"
                          />
                        </label>
                      </div>

                      <label className="field">
                        <span>Observaciones adicionales</span>
                        <textarea
                          value={draft.additionalNotes ?? ""}
                          onChange={(event) =>
                            update("additionalNotes", event.target.value)
                          }
                          rows={2}
                          maxLength={1500}
                        />
                      </label>
                    </FormSection>

                    <FormSection title="4. Revisión por sistemas">
                      <div className="clinical-check-grid">
                        {ROS_FIELDS.map((item) => (
                          <label key={item.field} className="clinical-check">
                            <input
                              type="checkbox"
                              checked={Boolean(draft[item.field])}
                              onChange={(event) =>
                                update(item.field, event.target.checked)
                              }
                            />
                            <span>{item.label}</span>
                          </label>
                        ))}
                      </div>
                      <label className="field">
                        <span>Observaciones</span>
                        <textarea
                          value={draft.rosObservations ?? ""}
                          onChange={(event) =>
                            update("rosObservations", event.target.value)
                          }
                          rows={3}
                          maxLength={1000}
                          placeholder="Describe los hallazgos positivos marcados arriba."
                        />
                      </label>
                    </FormSection>

                    <FormSection title="5. Examen físico y signos vitales">
                      <div className="form-grid four">
                        <label className="field">
                          <span>PA (mmHg)</span>
                          <input
                            type="text"
                            value={draft.vitalBp ?? ""}
                            onChange={(event) =>
                              update("vitalBp", event.target.value)
                            }
                            maxLength={30}
                            placeholder="120/80"
                          />
                        </label>
                        <label className="field">
                          <span>FC (bpm)</span>
                          <input
                            type="text"
                            value={draft.vitalHr ?? ""}
                            onChange={(event) =>
                              update("vitalHr", event.target.value)
                            }
                            maxLength={30}
                          />
                        </label>
                        <label className="field">
                          <span>FR (rpm)</span>
                          <input
                            type="text"
                            value={draft.vitalRr ?? ""}
                            onChange={(event) =>
                              update("vitalRr", event.target.value)
                            }
                            maxLength={30}
                          />
                        </label>
                        <label className="field">
                          <span>T. (°C)</span>
                          <input
                            type="number"
                            step="0.1"
                            min={30}
                            max={45}
                            value={draft.vitalTemp ?? ""}
                            onChange={(event) =>
                              update("vitalTemp", event.target.value)
                            }
                          />
                        </label>
                        <label className="field">
                          <span>SpO2 (%)</span>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={draft.vitalSpo2 ?? ""}
                            onChange={(event) =>
                              update("vitalSpo2", event.target.value)
                            }
                          />
                        </label>
                        <label className="field">
                          <span>Peso (kg)</span>
                          <input
                            type="number"
                            step="0.1"
                            min={0.5}
                            max={500}
                            value={draft.weightKg ?? ""}
                            onChange={(event) =>
                              update("weightKg", event.target.value)
                            }
                          />
                        </label>
                        <label className="field">
                          <span>Talla (cm)</span>
                          <input
                            type="number"
                            step="0.1"
                            min={30}
                            max={250}
                            value={draft.heightCm ?? ""}
                            onChange={(event) =>
                              update("heightCm", event.target.value)
                            }
                          />
                        </label>
                        <label className="field">
                          <span>IMC (kg/m²)</span>
                          <input
                            type="number"
                            step="0.1"
                            min={5}
                            max={100}
                            value={draft.bmi ?? ""}
                            onChange={(event) =>
                              update("bmi", event.target.value)
                            }
                          />
                        </label>
                      </div>

                      <div className="form-grid two">
                        <label className="field">
                          <span>Aspecto general</span>
                          <select
                            value={draft.generalAppearance ?? ""}
                            onChange={(event) =>
                              update("generalAppearance", event.target.value)
                            }
                          >
                            <option value="">Sin registrar</option>
                            {GENERAL_APPEARANCE_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="field">
                          <span>Estado de conciencia</span>
                          <input
                            type="text"
                            value={draft.consciousness ?? ""}
                            onChange={(event) =>
                              update("consciousness", event.target.value)
                            }
                            maxLength={200}
                          />
                        </label>
                      </div>

                      <div className="form-grid two">
                        <label className="field">
                          <span>Cabeza y cuello</span>
                          <textarea
                            value={draft.headNeck ?? ""}
                            onChange={(event) =>
                              update("headNeck", event.target.value)
                            }
                            rows={2}
                            maxLength={500}
                          />
                        </label>
                        <label className="field">
                          <span>Tórax (cardiopulmonar)</span>
                          <textarea
                            value={draft.thorax ?? ""}
                            onChange={(event) =>
                              update("thorax", event.target.value)
                            }
                            rows={2}
                            maxLength={500}
                          />
                        </label>
                      </div>

                      <div className="form-grid two">
                        <label className="field">
                          <span>Abdomen</span>
                          <textarea
                            value={draft.abdomen ?? ""}
                            onChange={(event) =>
                              update("abdomen", event.target.value)
                            }
                            rows={2}
                            maxLength={500}
                          />
                        </label>
                        <label className="field">
                          <span>Extremidades</span>
                          <textarea
                            value={draft.extremities ?? ""}
                            onChange={(event) =>
                              update("extremities", event.target.value)
                            }
                            rows={2}
                            maxLength={500}
                          />
                        </label>
                      </div>

                      <label className="field">
                        <span>Neurológico</span>
                        <textarea
                          value={draft.neurologicalExam ?? ""}
                          onChange={(event) =>
                            update("neurologicalExam", event.target.value)
                          }
                          rows={2}
                          maxLength={500}
                        />
                      </label>
                    </FormSection>

                    <FormSection title="6. Análisis y diagnósticos">
                      <label className="field">
                        <span>Análisis clínico / juicio médico</span>
                        <textarea
                          value={draft.clinicalAnalysis ?? ""}
                          onChange={(event) =>
                            update("clinicalAnalysis", event.target.value)
                          }
                          rows={4}
                          maxLength={2000}
                        />
                      </label>

                      <div className="form-grid two">
                        <label className="field">
                          <span>Diagnóstico principal — CIE-10</span>
                          <input
                            type="text"
                            value={draft.primaryDiagnosisCode ?? ""}
                            onChange={(event) =>
                              update(
                                "primaryDiagnosisCode",
                                event.target.value
                              )
                            }
                            maxLength={20}
                            placeholder="Ej. L57.0"
                          />
                        </label>
                        <label className="field">
                          <span>Tipo de diagnóstico</span>
                          <select
                            value={draft.primaryDiagnosisType ?? ""}
                            onChange={(event) =>
                              update(
                                "primaryDiagnosisType",
                                event.target.value
                              )
                            }
                          >
                            <option value="">Sin registrar</option>
                            {DIAGNOSIS_TYPE_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="form-grid two">
                        <label className="field">
                          <span>Diagnóstico relacionado — CIE-10</span>
                          <input
                            type="text"
                            value={draft.relatedDiagnosisCode ?? ""}
                            onChange={(event) =>
                              update(
                                "relatedDiagnosisCode",
                                event.target.value
                              )
                            }
                            maxLength={20}
                          />
                        </label>
                        <label className="field">
                          <span>Tipo de diagnóstico</span>
                          <select
                            value={draft.relatedDiagnosisType ?? ""}
                            onChange={(event) =>
                              update(
                                "relatedDiagnosisType",
                                event.target.value
                              )
                            }
                          >
                            <option value="">Sin registrar</option>
                            {DIAGNOSIS_TYPE_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </FormSection>

                    <FormSection title="7. Plan de manejo y tratamiento">
                      <label className="field">
                        <span>Plan terapéutico / medicamentos</span>
                        <textarea
                          value={draft.treatmentPlan ?? ""}
                          onChange={(event) =>
                            update("treatmentPlan", event.target.value)
                          }
                          rows={3}
                          maxLength={2000}
                          placeholder="Dosis, vía, frecuencia y duración."
                        />
                      </label>
                      <label className="field">
                        <span>Exámenes / procedimientos solicitados</span>
                        <textarea
                          value={draft.requestedExams ?? ""}
                          onChange={(event) =>
                            update("requestedExams", event.target.value)
                          }
                          rows={2}
                          maxLength={1000}
                        />
                      </label>
                      <label className="field">
                        <span>Recomendaciones / educación</span>
                        <textarea
                          value={draft.recommendations ?? ""}
                          onChange={(event) =>
                            update("recommendations", event.target.value)
                          }
                          rows={3}
                          maxLength={1500}
                        />
                      </label>
                      <label className="field">
                        <span>Signos de alarma / cuándo consultar a urgencias</span>
                        <textarea
                          value={draft.warningSigns ?? ""}
                          onChange={(event) =>
                            update("warningSigns", event.target.value)
                          }
                          rows={2}
                          maxLength={1000}
                        />
                      </label>
                    </FormSection>

                    <FormSection title="8. Firma y datos del profesional">
                      <div className="form-grid two">
                        <label className="field">
                          <span>Nombre del médico</span>
                          <input
                            type="text"
                            value={draft.professionalName ?? ""}
                            onChange={(event) =>
                              update("professionalName", event.target.value)
                            }
                            maxLength={120}
                          />
                        </label>
                        <label className="field">
                          <span>Registro médico / T.P. N.°</span>
                          <input
                            type="text"
                            value={draft.professionalLicense ?? ""}
                            onChange={(event) =>
                              update("professionalLicense", event.target.value)
                            }
                            maxLength={60}
                          />
                        </label>
                      </div>
                    </FormSection>

                    <div className="admin-action-buttons">
                      <button
                        type="button"
                        className="button button-primary button-sm"
                        disabled={isBusy}
                        onClick={() => saveHistory(patient)}
                      >
                        <Check size={14} />
                        {isBusy ? "Guardando…" : "Guardar historia"}
                      </button>
                      <button
                        type="button"
                        className="button button-ghost button-sm"
                        disabled={isBusy}
                        onClick={cancelEditing}
                      >
                        <X size={14} /> Cancelar
                      </button>
                    </div>
                  </div>
                ) : history ? (
                  <>
                    <div className="admin-history-grid">
                      <InfoItem
                        label="N.° de historia"
                        value={history.record_number}
                      />
                      <InfoItem
                        label="Última consulta"
                        value={[
                          formatDate(history.consultation_date),
                          history.consultation_time?.slice(0, 5)
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      />
                      <InfoItem
                        label="Documento"
                        value={
                          history.document_number
                            ? `${
                                history.document_type
                                  ? DOCUMENT_TYPE_LABELS[history.document_type]
                                  : "Documento"
                              } ${history.document_number}`
                            : ""
                        }
                      />
                      <InfoItem
                        label="Edad / sexo"
                        value={[
                          calculateAge(history.birth_date),
                          history.sex ? SEX_LABELS[history.sex] : ""
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      />
                      <InfoItem label="Alergias" value={history.allergies} />
                      <InfoItem
                        label="Condiciones médicas"
                        value={history.conditions}
                      />
                      <InfoItem
                        label="Medicamentos"
                        value={history.medications}
                      />
                      <InfoItem
                        label="Contacto de emergencia"
                        value={
                          history.emergency_contact_name
                            ? `${history.emergency_contact_name}${
                                history.emergency_contact_relationship
                                  ? ` (${history.emergency_contact_relationship})`
                                  : ""
                              }${
                                history.emergency_contact_phone
                                  ? ` · ${history.emergency_contact_phone}`
                                  : ""
                              }`
                            : ""
                        }
                      />
                    </div>

                    <details className="admin-history-full">
                      <summary>Ver historia clínica completa</summary>

                      <ViewSection title="1. Identificación">
                        <InfoItem
                          label="Documento"
                          value={
                            history.document_number
                              ? `${
                                  history.document_type
                                    ? DOCUMENT_TYPE_LABELS[
                                        history.document_type
                                      ]
                                    : "Documento"
                                } ${history.document_number}`
                              : ""
                          }
                        />
                        <InfoItem
                          label="Fecha de nacimiento"
                          value={formatDate(history.birth_date)}
                        />
                        <InfoItem
                          label="Edad / sexo"
                          value={[
                            calculateAge(history.birth_date),
                            history.sex ? SEX_LABELS[history.sex] : ""
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        />
                        <InfoItem
                          label="Estado civil"
                          value={
                            history.marital_status
                              ? MARITAL_STATUS_LABELS[history.marital_status]
                              : ""
                          }
                        />
                        <InfoItem label="Ocupación" value={history.occupation} />
                        <InfoItem
                          label="Escolaridad"
                          value={history.education_level}
                        />
                        <InfoItem label="Dirección" value={history.address} />
                        <InfoItem
                          label="Municipio"
                          value={history.municipality}
                        />
                        <InfoItem
                          label="Contacto de emergencia"
                          value={
                            history.emergency_contact_name
                              ? `${history.emergency_contact_name}${
                                  history.emergency_contact_relationship
                                    ? ` (${history.emergency_contact_relationship})`
                                    : ""
                                }${
                                  history.emergency_contact_phone
                                    ? ` · ${history.emergency_contact_phone}`
                                    : ""
                                }`
                              : ""
                          }
                        />
                      </ViewSection>

                      <ViewSection title="2. Motivo y enfermedad actual">
                        <InfoItem
                          label="Motivo de consulta"
                          value={history.chief_complaint}
                        />
                        <InfoItem
                          label="Enfermedad actual"
                          value={history.current_illness}
                        />
                      </ViewSection>

                      <ViewSection title="3. Antecedentes">
                        <InfoItem
                          label="Patológicos"
                          value={history.conditions}
                        />
                        <InfoItem
                          label="Quirúrgicos"
                          value={history.surgeries}
                        />
                        <InfoItem
                          label="Farmacológicos"
                          value={history.medications}
                        />
                        <InfoItem
                          label="Alergias / tóxicos"
                          value={history.allergies}
                        />
                        <InfoItem
                          label="Traumáticos"
                          value={history.traumatic_history}
                        />
                        <InfoItem
                          label="Familiares"
                          value={history.family_history}
                        />
                        <InfoItem
                          label="Gineco-obstétricos"
                          value={history.gynecological_history}
                        />
                        <InfoItem
                          label="FUM"
                          value={formatDate(history.last_menstrual_period)}
                        />
                        <InfoItem
                          label="G / P / A / C / V"
                          value={
                            [
                              history.gravida,
                              history.para,
                              history.abortions,
                              history.cesareans,
                              history.living_children
                            ].some((value) => value !== null)
                              ? [
                                  history.gravida ?? "—",
                                  history.para ?? "—",
                                  history.abortions ?? "—",
                                  history.cesareans ?? "—",
                                  history.living_children ?? "—"
                                ].join(" / ")
                              : ""
                          }
                        />
                        <InfoItem
                          label="Procedimientos estéticos"
                          value={history.aesthetic_history}
                        />
                        <InfoItem
                          label="Producto / marca / toxina / relleno"
                          value={history.aesthetic_products}
                        />
                        <InfoItem
                          label="Fecha de aplicación / complicaciones"
                          value={history.aesthetic_dates_complications}
                        />
                        <InfoItem
                          label="Embarazo o lactancia"
                          value={
                            history.pregnancy_status
                              ? PREGNANCY_LABELS[history.pregnancy_status]
                              : ""
                          }
                        />
                        <InfoItem label="Hábitos" value={history.habits} />
                        <InfoItem
                          label="Observaciones adicionales"
                          value={history.additional_notes}
                        />
                      </ViewSection>

                      <ViewSection title="4. Revisión por sistemas">
                        <InfoItem
                          label="Hallazgos positivos"
                          value={
                            ROS_FIELDS.filter((item) =>
                              Boolean(history[item.historyKey])
                            )
                              .map((item) => item.label)
                              .join(", ") || "Sin hallazgos positivos"
                          }
                        />
                        <InfoItem
                          label="Observaciones"
                          value={history.ros_observations}
                        />
                      </ViewSection>

                      <ViewSection title="5. Examen físico y signos vitales">
                        <InfoItem
                          label="PA"
                          value={
                            history.vital_bp ? `${history.vital_bp} mmHg` : ""
                          }
                        />
                        <InfoItem
                          label="FC"
                          value={
                            history.vital_hr ? `${history.vital_hr} bpm` : ""
                          }
                        />
                        <InfoItem
                          label="FR"
                          value={
                            history.vital_rr ? `${history.vital_rr} rpm` : ""
                          }
                        />
                        <InfoItem
                          label="Temperatura"
                          value={
                            history.vital_temp !== null
                              ? `${history.vital_temp} °C`
                              : ""
                          }
                        />
                        <InfoItem
                          label="SpO2"
                          value={
                            history.vital_spo2 !== null
                              ? `${history.vital_spo2} %`
                              : ""
                          }
                        />
                        <InfoItem
                          label="Peso"
                          value={
                            history.weight_kg !== null
                              ? `${history.weight_kg} kg`
                              : ""
                          }
                        />
                        <InfoItem
                          label="Talla"
                          value={
                            history.height_cm !== null
                              ? `${history.height_cm} cm`
                              : ""
                          }
                        />
                        <InfoItem
                          label="IMC"
                          value={
                            history.bmi !== null
                              ? `${history.bmi} kg/m²`
                              : ""
                          }
                        />
                        <InfoItem
                          label="Aspecto general"
                          value={
                            history.general_appearance
                              ? GENERAL_APPEARANCE_LABELS[
                                  history.general_appearance
                                ]
                              : ""
                          }
                        />
                        <InfoItem
                          label="Estado de conciencia"
                          value={history.consciousness}
                        />
                        <InfoItem
                          label="Cabeza y cuello"
                          value={history.head_neck}
                        />
                        <InfoItem label="Tórax" value={history.thorax} />
                        <InfoItem label="Abdomen" value={history.abdomen} />
                        <InfoItem
                          label="Extremidades"
                          value={history.extremities}
                        />
                        <InfoItem
                          label="Neurológico"
                          value={history.neurological_exam}
                        />
                      </ViewSection>

                      <ViewSection title="6. Análisis y diagnósticos">
                        <InfoItem
                          label="Análisis clínico"
                          value={history.clinical_analysis}
                        />
                        <InfoItem
                          label="Diagnóstico principal (CIE-10)"
                          value={
                            history.primary_diagnosis_code
                              ? `${
                                  history.primary_diagnosis_code
                                }${
                                  history.primary_diagnosis_type
                                    ? ` · ${
                                        DIAGNOSIS_TYPE_LABELS[
                                          history.primary_diagnosis_type
                                        ]
                                      }`
                                    : ""
                                }`
                              : ""
                          }
                        />
                        <InfoItem
                          label="Diagnóstico relacionado (CIE-10)"
                          value={
                            history.related_diagnosis_code
                              ? `${
                                  history.related_diagnosis_code
                                }${
                                  history.related_diagnosis_type
                                    ? ` · ${
                                        DIAGNOSIS_TYPE_LABELS[
                                          history.related_diagnosis_type
                                        ]
                                      }`
                                    : ""
                                }`
                              : ""
                          }
                        />
                      </ViewSection>

                      <ViewSection title="7. Plan de manejo">
                        <InfoItem
                          label="Plan terapéutico"
                          value={history.treatment_plan}
                        />
                        <InfoItem
                          label="Exámenes solicitados"
                          value={history.requested_exams}
                        />
                        <InfoItem
                          label="Recomendaciones"
                          value={history.recommendations}
                        />
                        <InfoItem
                          label="Signos de alarma"
                          value={history.warning_signs}
                        />
                      </ViewSection>

                      <ViewSection title="8. Profesional">
                        <InfoItem
                          label="Nombre del médico"
                          value={history.professional_name}
                        />
                        <InfoItem
                          label="Registro médico / T.P."
                          value={history.professional_license}
                        />
                      </ViewSection>
                    </details>
                  </>
                ) : (
                  <p className="admin-history-empty">
                    Esta paciente aún no tiene historia clínica. Puedes llenarla
                    tú desde aquí con la información que la paciente compartió al
                    reservar y los datos de la consulta.
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
