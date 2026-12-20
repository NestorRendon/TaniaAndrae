"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  ClipboardList,
  Mail,
  Pencil,
  Phone,
  RefreshCw,
  UserRound,
  X
} from "lucide-react";
import { medicalHistoryToInput } from "../lib/medical";
import {
  PREGNANCY_LABELS,
  PREGNANCY_OPTIONS,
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
  complete: "Completas",
  pending: "Pendientes"
};

const EMPTY_FORM: MedicalHistoryInput = {
  birthDate: "",
  allergies: "",
  conditions: "",
  medications: "",
  surgeries: "",
  aestheticHistory: "",
  pregnancyStatus: "",
  habits: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  additionalNotes: ""
};

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function formatBirthDate(value: string | null) {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "long",
    timeZone: "UTC"
  }).format(date);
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

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await fetch("/api/admin/medical-histories", {
        cache: "no-store"
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error || "No se pudieron cargar las historias médicas."
        );
      }
      setPatients((data.patients ?? []) as PatientWithHistory[]);
      if (!silent) setError("");
    } catch (loadError) {
      if (!silent) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "No se pudieron cargar las historias médicas."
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
          history?.allergies ?? "",
          history?.conditions ?? "",
          history?.medications ?? ""
        ].join(" ")
      );
      return haystack.includes(query);
    });
  }, [patients, filter, search]);

  const startEditing = (patient: PatientWithHistory) => {
    setInfo("");
    setError("");
    setEditingId(patient.id);
    setDrafts((current) => ({
      ...current,
      [patient.id]: patient.history
        ? medicalHistoryToInput(patient.history)
        : { ...EMPTY_FORM }
    }));
  };

  const cancelEditing = () => {
    setEditingId("");
    setError("");
  };

  const updateDraft = (
    patientId: string,
    field: keyof MedicalHistoryInput,
    value: string
  ) => {
    setDrafts((current) => ({
      ...current,
      [patientId]: {
        ...(current[patientId] ?? EMPTY_FORM),
        [field]: value
      }
    }));
  };

  const saveHistory = async (patient: PatientWithHistory) => {
    const draft = drafts[patient.id] ?? EMPTY_FORM;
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
        setError(data.error || "No se pudo guardar la historia médica.");
        return;
      }

      setPatients((current) =>
        current.map((item) =>
          item.id === patient.id
            ? { ...item, history: (data.medicalHistory ?? null) as MedicalHistory | null }
            : item
        )
      );
      setEditingId("");
      setInfo("Historia médica guardada.");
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
          <input
            type="search"
            className="admin-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar paciente, alergia, condición…"
            aria-label="Buscar historias médicas"
          />
          <button
            type="button"
            className="admin-icon-button"
            onClick={() => load()}
            aria-label="Actualizar historias médicas"
            title="Actualizar"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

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
          médicas…
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-card admin-empty">
          <ClipboardList size={26} aria-hidden="true" />
          <h3>No hay pacientes en esta vista</h3>
          <p>
            {search.trim()
              ? "Prueba con otra búsqueda o cambia el filtro."
              : "Cuando una paciente cree su cuenta aparecerá aquí para consultar o llenar su historia médica."}
          </p>
        </div>
      ) : (
        <div className="admin-history-list">
          {filtered.map((patient) => {
            const history = patient.history;
            const isEditing = editingId === patient.id;
            const isBusy = busyId === patient.id;
            const draft = drafts[patient.id] ?? EMPTY_FORM;
            const phone = patient.phone ?? "";
            const digits = phone.replace(/\D/g, "");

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
                      {history ? "Historia completa" : "Historia pendiente"}
                    </span>
                    {!isEditing && (
                      <button
                        type="button"
                        className="button button-outline button-sm"
                        onClick={() => startEditing(patient)}
                      >
                        {history ? (
                          <>
                            <Pencil size={14} /> Editar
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
                  <div className="admin-history-form form-stack">
                    <div className="form-grid two">
                      <label className="field">
                        <span>Fecha de nacimiento</span>
                        <input
                          type="date"
                          value={draft.birthDate ?? ""}
                          onChange={(event) =>
                            updateDraft(
                              patient.id,
                              "birthDate",
                              event.target.value
                            )
                          }
                          max={new Date().toISOString().slice(0, 10)}
                        />
                      </label>
                      <label className="field">
                        <span>Embarazo o lactancia</span>
                        <select
                          value={draft.pregnancyStatus ?? ""}
                          onChange={(event) =>
                            updateDraft(
                              patient.id,
                              "pregnancyStatus",
                              event.target.value
                            )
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
                    </div>

                    <label className="field">
                      <span>Alergias</span>
                      <textarea
                        value={draft.allergies ?? ""}
                        onChange={(event) =>
                          updateDraft(patient.id, "allergies", event.target.value)
                        }
                        rows={2}
                        maxLength={500}
                        placeholder="Medicamentos, anestesias, látex, alimentos…"
                      />
                    </label>

                    <div className="form-grid two">
                      <label className="field">
                        <span>Enfermedades o condiciones médicas</span>
                        <textarea
                          value={draft.conditions ?? ""}
                          onChange={(event) =>
                            updateDraft(
                              patient.id,
                              "conditions",
                              event.target.value
                            )
                          }
                          rows={2}
                          maxLength={800}
                          placeholder="Diabetes, hipertensión, tiroides, psoriasis…"
                        />
                      </label>
                      <label className="field">
                        <span>Medicamentos actuales</span>
                        <textarea
                          value={draft.medications ?? ""}
                          onChange={(event) =>
                            updateDraft(
                              patient.id,
                              "medications",
                              event.target.value
                            )
                          }
                          rows={2}
                          maxLength={500}
                          placeholder="Nombre y dosis."
                        />
                      </label>
                    </div>

                    <div className="form-grid two">
                      <label className="field">
                        <span>Cirugías o procedimientos previos</span>
                        <textarea
                          value={draft.surgeries ?? ""}
                          onChange={(event) =>
                            updateDraft(patient.id, "surgeries", event.target.value)
                          }
                          rows={2}
                          maxLength={500}
                        />
                      </label>
                      <label className="field">
                        <span>Tratamientos estéticos previos</span>
                        <textarea
                          value={draft.aestheticHistory ?? ""}
                          onChange={(event) =>
                            updateDraft(
                              patient.id,
                              "aestheticHistory",
                              event.target.value
                            )
                          }
                          rows={2}
                          maxLength={800}
                        />
                      </label>
                    </div>

                    <div className="form-grid two">
                      <label className="field">
                        <span>Hábitos</span>
                        <input
                          type="text"
                          value={draft.habits ?? ""}
                          onChange={(event) =>
                            updateDraft(patient.id, "habits", event.target.value)
                          }
                          maxLength={500}
                          placeholder="Tabaco, alcohol, actividad física…"
                        />
                      </label>
                      <label className="field">
                        <span>Contacto de emergencia</span>
                        <input
                          type="text"
                          value={draft.emergencyContactName ?? ""}
                          onChange={(event) =>
                            updateDraft(
                              patient.id,
                              "emergencyContactName",
                              event.target.value
                            )
                          }
                          maxLength={120}
                          placeholder="Nombre completo"
                        />
                      </label>
                    </div>

                    <div className="form-grid two">
                      <label className="field">
                        <span>Teléfono de emergencia</span>
                        <input
                          type="tel"
                          value={draft.emergencyContactPhone ?? ""}
                          onChange={(event) =>
                            updateDraft(
                              patient.id,
                              "emergencyContactPhone",
                              event.target.value
                            )
                          }
                          maxLength={30}
                        />
                      </label>
                      <label className="field">
                        <span>Observaciones adicionales</span>
                        <input
                          type="text"
                          value={draft.additionalNotes ?? ""}
                          onChange={(event) =>
                            updateDraft(
                              patient.id,
                              "additionalNotes",
                              event.target.value
                            )
                          }
                          maxLength={1000}
                        />
                      </label>
                    </div>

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
                  <div className="admin-history-grid">
                    <div className="admin-history-item">
                      <span>Fecha de nacimiento</span>
                      <p>{formatBirthDate(history.birth_date) || "No registra"}</p>
                    </div>
                    <div className="admin-history-item">
                      <span>Embarazo o lactancia</span>
                      <p>
                        {history.pregnancy_status
                          ? PREGNANCY_LABELS[history.pregnancy_status]
                          : "No registra"}
                      </p>
                    </div>
                    <div className="admin-history-item">
                      <span>Alergias</span>
                      <p>{history.allergies || "No registra"}</p>
                    </div>
                    <div className="admin-history-item">
                      <span>Enfermedades o condiciones médicas</span>
                      <p>{history.conditions || "No registra"}</p>
                    </div>
                    <div className="admin-history-item">
                      <span>Medicamentos actuales</span>
                      <p>{history.medications || "No registra"}</p>
                    </div>
                    <div className="admin-history-item">
                      <span>Cirugías o procedimientos previos</span>
                      <p>{history.surgeries || "No registra"}</p>
                    </div>
                    <div className="admin-history-item">
                      <span>Tratamientos estéticos previos</span>
                      <p>{history.aesthetic_history || "No registra"}</p>
                    </div>
                    <div className="admin-history-item">
                      <span>Hábitos</span>
                      <p>{history.habits || "No registra"}</p>
                    </div>
                    <div className="admin-history-item">
                      <span>Contacto de emergencia</span>
                      <p>
                        {history.emergency_contact_name || "No registra"}
                        {history.emergency_contact_phone
                          ? ` · ${history.emergency_contact_phone}`
                          : ""}
                      </p>
                    </div>
                    <div className="admin-history-item">
                      <span>Observaciones adicionales</span>
                      <p>{history.additional_notes || "No registra"}</p>
                    </div>
                  </div>
                ) : (
                  <p className="admin-history-empty">
                    Esta paciente aún no ha completado su historia médica. Puedes
                    llenarla tú desde aquí para tenerla disponible en su próxima
                    cita.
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
