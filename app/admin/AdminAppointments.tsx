"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Clock,
  FileText,
  MapPin,
  MessageCircle,
  Mail,
  Phone,
  RefreshCw
} from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import {
  formatDateLong,
  formatTime,
  getBogotaNow
} from "../lib/datetime";
import {
  PAYMENT_METHOD_LABELS,
  type Appointment,
  type AppointmentStatus
} from "../lib/types";

type Filter =
  | "active"
  | "review"
  | "confirmed"
  | "today"
  | "history"
  | "all";

const FILTER_LABELS: Record<Filter, string> = {
  active: "Activas",
  review: "Por revisar",
  confirmed: "Confirmadas",
  today: "Hoy",
  history: "Historial",
  all: "Todas"
};

const ACTIVE_STATUSES: AppointmentStatus[] = [
  "pending_payment",
  "pending_confirmation",
  "payment_review",
  "confirmed"
];

const HISTORY_STATUSES: AppointmentStatus[] = [
  "completed",
  "cancelled",
  "expired"
];

function dateParts(dateStr: string) {
  const date = new Date(`${dateStr}T12:00:00Z`);
  return {
    day: new Intl.DateTimeFormat("es-CO", { day: "numeric", timeZone: "UTC" }).format(date),
    month: new Intl.DateTimeFormat("es-CO", { month: "short", timeZone: "UTC" })
      .format(date)
      .replace(".", "")
  };
}

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function formatExpiry(iso: string) {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(iso));
}

function formatVerified(iso: string) {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(iso));
}

export default function AdminAppointments() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("active");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busyId, setBusyId] = useState("");
  const [receiptBusyId, setReceiptBusyId] = useState("");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await fetch("/api/admin/appointments", {
        cache: "no-store"
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "No se pudieron cargar las citas.");
      }
      setAppointments((data.appointments ?? []) as Appointment[]);
      if (!silent) setError("");
    } catch (loadError) {
      if (!silent) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "No se pudieron cargar las citas."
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

  const today = getBogotaNow().date;

  const counts = useMemo(() => {
    const result: Record<Filter, number> = {
      active: 0,
      review: 0,
      confirmed: 0,
      today: 0,
      history: 0,
      all: appointments.length
    };
    for (const appointment of appointments) {
      if (ACTIVE_STATUSES.includes(appointment.status)) result.active += 1;
      if (appointment.status === "payment_review" || appointment.status === "pending_confirmation") {
        result.review += 1;
      }
      if (appointment.status === "confirmed") result.confirmed += 1;
      if (appointment.appointment_date === today) result.today += 1;
      if (HISTORY_STATUSES.includes(appointment.status)) result.history += 1;
    }
    return result;
  }, [appointments, today]);

  const filtered = useMemo(() => {
    const query = normalize(search.trim());
    const list = appointments.filter((appointment) => {
      let matchesFilter = true;
      if (filter === "active") {
        matchesFilter = ACTIVE_STATUSES.includes(appointment.status);
      } else if (filter === "review") {
        matchesFilter =
          appointment.status === "payment_review" ||
          appointment.status === "pending_confirmation";
      } else if (filter === "confirmed") {
        matchesFilter = appointment.status === "confirmed";
      } else if (filter === "today") {
        matchesFilter = appointment.appointment_date === today;
      } else if (filter === "history") {
        matchesFilter = HISTORY_STATUSES.includes(appointment.status);
      }

      if (!matchesFilter) return false;
      if (!query) return true;

      const patient = appointment.profiles;
      const haystack = normalize(
        [
          appointment.service_name,
          appointment.city,
          appointment.payment_reference ?? "",
          patient?.full_name ?? "",
          patient?.email ?? "",
          patient?.phone ?? ""
        ].join(" ")
      );
      return haystack.includes(query);
    });

    const ascending = ["active", "review", "confirmed", "today"].includes(filter);
    return list.sort((a, b) => {
      const left = `${a.appointment_date}T${a.start_time}`;
      const right = `${b.appointment_date}T${b.start_time}`;
      return ascending ? left.localeCompare(right) : right.localeCompare(left);
    });
  }, [appointments, filter, search, today]);

  const runAction = async (
    appointment: Appointment,
    action: "confirm" | "reject_receipt" | "complete" | "cancel" | "note"
  ) => {
    if (action === "cancel") {
      const confirmed = window.confirm(
        "¿Cancelar esta cita? El horario se liberará para otra paciente."
      );
      if (!confirmed) return;
    }
    if (action === "reject_receipt") {
      const confirmed = window.confirm(
        "¿Rechazar este comprobante? La paciente podrá subir uno nuevo."
      );
      if (!confirmed) return;
    }

    setBusyId(appointment.id);
    setError("");
    setInfo("");

    try {
      const adminNotes = (noteDrafts[appointment.id] ?? "").trim();
      const response = await fetch(`/api/admin/appointments/${appointment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          adminNotes: adminNotes || undefined
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "No se pudo actualizar la cita.");
        return;
      }

      const updated = data.appointment as Appointment;
      setAppointments((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      if (action !== "note") {
        setNoteDrafts((current) => ({ ...current, [appointment.id]: "" }));
      } else {
        setNoteDrafts((current) => ({ ...current, [appointment.id]: "" }));
      }

      const messages: Record<typeof action, string> = {
        confirm: "La cita quedó confirmada.",
        reject_receipt:
          "Comprobante rechazado. La paciente tiene 2 horas para subir uno nuevo.",
        complete: "La cita quedó marcada como atendida.",
        cancel: "La cita fue cancelada.",
        note: "Nota guardada."
      };
      setInfo(messages[action]);
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setBusyId("");
    }
  };

  const viewReceipt = async (appointment: Appointment) => {
    setError("");
    setReceiptBusyId(appointment.id);
    try {
      const response = await fetch(
        `/api/admin/appointments/${appointment.id}/receipt`,
        { cache: "no-store" }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) {
        setError(data.error || "No se pudo abrir el comprobante.");
        return;
      }
      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch {
      setError("No se pudo abrir el comprobante.");
    } finally {
      setReceiptBusyId("");
    }
  };

  return (
    <div className="admin-stack">
      <div className="admin-toolbar">
        <div className="admin-filter-row" role="group" aria-label="Filtrar citas">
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
            placeholder="Buscar paciente, servicio, ciudad…"
            aria-label="Buscar citas"
          />
          <button
            type="button"
            className="admin-icon-button"
            onClick={() => load()}
            aria-label="Actualizar citas"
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
          <span className="spinner" aria-hidden="true" /> Cargando citas…
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-card admin-empty">
          <CalendarIcon />
          <h3>No hay citas en esta vista</h3>
          <p>
            {search.trim()
              ? "Prueba con otra búsqueda o cambia el filtro."
              : "Cuando una paciente reserve, aparecerá aquí automáticamente."}
          </p>
        </div>
      ) : (
        <div className="admin-appt-list">
          {filtered.map((appointment) => {
            const patient = appointment.profiles;
            const parts = dateParts(appointment.appointment_date);
            const phone = patient?.phone ?? "";
            const digits = phone.replace(/\D/g, "");
            const waNumber =
              digits.length >= 10
                ? digits.startsWith("57")
                  ? digits
                  : `57${digits}`
                : "";
            const firstName = (patient?.full_name ?? "").split(" ")[0] || "paciente";
            const waText = encodeURIComponent(
              `Hola ${firstName}, te escribo de la agenda de la Dra. Tania Andrade sobre tu cita de ${appointment.service_name} del ${formatDateLong(appointment.appointment_date)} a las ${formatTime(appointment.start_time)}.`
            );
            const isBusy = busyId === appointment.id;
            const noteValue = noteDrafts[appointment.id] ?? "";
            const canConfirm = [
              "pending_payment",
              "pending_confirmation",
              "payment_review",
              "expired"
            ].includes(appointment.status);
            const canCancel = !["completed", "cancelled"].includes(
              appointment.status
            );

            return (
              <article
                className={`admin-appt admin-appt-${appointment.status}`}
                key={appointment.id}
              >
                <div className="admin-appt-head">
                  <div className="admin-appt-when">
                    <span className="admin-date-badge" aria-hidden="true">
                      <strong>{parts.day}</strong>
                      <small>{parts.month}</small>
                    </span>
                    <div>
                      <strong>{formatDateLong(appointment.appointment_date)}</strong>
                      <span>
                        <Clock size={13} aria-hidden="true" />{" "}
                        {formatTime(appointment.start_time)} –{" "}
                        {formatTime(appointment.end_time)} ·{" "}
                        {appointment.service_duration} min
                      </span>
                    </div>
                  </div>
                  <StatusBadge status={appointment.status} />
                </div>

                <div className="admin-appt-body">
                  <div className="admin-appt-info">
                    <h3>{appointment.service_name}</h3>
                    <p className="admin-location">
                      <MapPin size={13} aria-hidden="true" /> {appointment.city}
                    </p>

                    <div className="admin-patient">
                      <strong>{patient?.full_name || "Paciente sin nombre"}</strong>
                      <div className="admin-contact-links">
                        {digits.length >= 7 && (
                          <>
                            <a href={`tel:${phone}`}>
                              <Phone size={13} /> {phone}
                            </a>
                            {waNumber && (
                              <a
                                href={`https://wa.me/${waNumber}?text=${waText}`}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <MessageCircle size={13} /> WhatsApp
                              </a>
                            )}
                          </>
                        )}
                        {patient?.email && (
                          <a href={`mailto:${patient.email}`}>
                            <Mail size={13} /> {patient.email}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="admin-payment-block">
                    <h4>Pago</h4>
                    {appointment.status === "pending_confirmation" ? (
                      <p className="muted-note">
                        Sin seña en línea. Pendiente de tu confirmación.
                      </p>
                    ) : appointment.payment_method ? (
                      <p>
                        <strong>
                          {PAYMENT_METHOD_LABELS[appointment.payment_method]}
                        </strong>
                        {appointment.payment_reference
                          ? ` · Ref. ${appointment.payment_reference}`
                          : ""}
                      </p>
                    ) : (
                      <p className="muted-note">Sin comprobante aún.</p>
                    )}

                    {appointment.status === "pending_payment" &&
                      appointment.expires_at && (
                        <p className="admin-warning">
                          Reserva válida hasta {formatExpiry(appointment.expires_at)}
                        </p>
                      )}

                    {appointment.payment_verified_at && (
                      <p className="admin-verified">
                        Pago verificado el{" "}
                        {formatVerified(appointment.payment_verified_at)}
                      </p>
                    )}

                    {appointment.payment_receipt_path && (
                      <button
                        type="button"
                        className="button button-outline button-sm"
                        disabled={receiptBusyId === appointment.id}
                        onClick={() => viewReceipt(appointment)}
                      >
                        <FileText size={15} />{" "}
                        {receiptBusyId === appointment.id
                          ? "Abriendo…"
                          : "Ver comprobante"}
                      </button>
                    )}
                  </div>
                </div>

                {appointment.patient_notes && (
                  <div className="admin-note admin-note-patient">
                    <span>Notas de la paciente</span>
                    <p>{appointment.patient_notes}</p>
                  </div>
                )}

                {appointment.admin_notes && (
                  <div className="admin-note admin-note-internal">
                    <span>Notas internas</span>
                    <p>{appointment.admin_notes}</p>
                  </div>
                )}

                <div className="admin-appt-actions">
                  <input
                    type="text"
                    className="admin-note-input"
                    value={noteValue}
                    onChange={(event) =>
                      setNoteDrafts((current) => ({
                        ...current,
                        [appointment.id]: event.target.value
                      }))
                    }
                    placeholder="Nota interna (opcional)"
                    maxLength={1200}
                    aria-label="Nota interna"
                  />
                  <div className="admin-action-buttons">
                    {canConfirm && (
                      <button
                        type="button"
                        className="button button-primary button-sm"
                        disabled={isBusy}
                        onClick={() => runAction(appointment, "confirm")}
                      >
                        {appointment.status === "pending_confirmation"
                          ? "Confirmar cita"
                          : "Confirmar pago"}
                      </button>
                    )}
                    {appointment.status === "payment_review" && (
                      <button
                        type="button"
                        className="button button-ghost button-sm"
                        disabled={isBusy}
                        onClick={() => runAction(appointment, "reject_receipt")}
                      >
                        Rechazar comprobante
                      </button>
                    )}
                    {appointment.status === "confirmed" && (
                      <button
                        type="button"
                        className="button button-outline button-sm"
                        disabled={isBusy}
                        onClick={() => runAction(appointment, "complete")}
                      >
                        Marcar atendida
                      </button>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        className="button button-ghost button-sm"
                        disabled={isBusy}
                        onClick={() => runAction(appointment, "cancel")}
                      >
                        Cancelar cita
                      </button>
                    )}
                    {noteValue.trim() && (
                      <button
                        type="button"
                        className="button button-outline button-sm"
                        disabled={isBusy}
                        onClick={() => runAction(appointment, "note")}
                      >
                        Guardar nota
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}
