"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  Clock,
  LogOut,
  MapPin,
  MessageCircle,
  Plus
} from "lucide-react";
import StatusBadge from "../components/StatusBadge";
import {
  buildGoogleCalendarUrl,
  formatDateLong,
  formatTime,
  getBogotaNow
} from "../lib/datetime";
import { buildWhatsAppUrl } from "../lib/links";
import type { AppointmentStatus } from "../lib/types";

type PatientAppointment = {
  id: string;
  service_name: string;
  service_duration: number;
  city: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: AppointmentStatus;
};

type MeResponse = {
  user: { id: string; email: string | null } | null;
  profile: { full_name: string | null; role: string } | null;
};

function dateBlock(dateStr: string) {
  const date = new Date(`${dateStr}T12:00:00Z`);
  return {
    day: new Intl.DateTimeFormat("es-CO", { day: "numeric", timeZone: "UTC" }).format(date),
    month: new Intl.DateTimeFormat("es-CO", { month: "short", timeZone: "UTC" })
      .format(date)
      .replace(".", ""),
    weekday: new Intl.DateTimeFormat("es-CO", { weekday: "short", timeZone: "UTC" })
      .format(date)
      .replace(".", "")
  };
}

export default function AccountClient() {
  const router = useRouter();
  const [state, setState] = useState<"loading" | "unauth" | "ready" | "error">(
    "loading"
  );
  const [me, setMe] = useState<MeResponse | null>(null);
  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [cancellingId, setCancellingId] = useState("");

  const loadAppointments = useCallback(async () => {
    const response = await fetch("/api/appointments", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "No se pudieron cargar tus citas.");
    setAppointments(data.appointments ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const meResponse = await fetch("/api/auth/me", { cache: "no-store" });
        const meData: MeResponse = await meResponse.json();
        if (!active) return;
        if (!meData.user) {
          router.replace("/ingresar?next=/cuenta");
          return;
        }
        setMe(meData);
        await loadAppointments();
        if (active) setState("ready");
      } catch (loadError) {
        if (!active) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "No se pudieron cargar tus citas."
        );
        setState("error");
      }
    })();
    return () => {
      active = false;
    };
  }, [loadAppointments, router]);

  const today = getBogotaNow().date;

  const { activeAppointments, history } = useMemo(() => {
    const activeStatuses: AppointmentStatus[] = [
      "pending_confirmation",
      "confirmed"
    ];
    const activeList = appointments
      .filter(
        (appointment) =>
          appointment.appointment_date >= today &&
          activeStatuses.includes(appointment.status)
      )
      .sort((a, b) =>
        `${a.appointment_date}${a.start_time}`.localeCompare(
          `${b.appointment_date}${b.start_time}`
        )
      );
    const historyList = appointments
      .filter((appointment) => !activeList.some((item) => item.id === appointment.id))
      .sort((a, b) =>
        `${b.appointment_date}${b.start_time}`.localeCompare(
          `${a.appointment_date}${a.start_time}`
        )
      );
    return { activeAppointments: activeList, history: historyList };
  }, [appointments, today]);

  const handleCancel = async (appointment: PatientAppointment) => {
    const confirmed = window.confirm(
      "¿Seguro que quieres cancelar esta cita? El horario se liberará para otra paciente."
    );
    if (!confirmed) return;

    setActionMessage("");
    setCancellingId(appointment.id);
    try {
      const response = await fetch(`/api/appointments/${appointment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" })
      });
      const data = await response.json();
      if (!response.ok) {
        setActionMessage(data.error || "No se pudo cancelar la cita.");
        return;
      }
      await loadAppointments();
      setActionMessage("La cita fue cancelada.");
    } catch {
      setActionMessage("No se pudo conectar con el servidor.");
    } finally {
      setCancellingId("");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.dispatchEvent(new Event("auth-changed"));
    router.push("/");
  };

  const renderCard = (appointment: PatientAppointment, isHistory = false) => {
    const block = dateBlock(appointment.appointment_date);
    const canCancel =
      !isHistory && appointment.status === "pending_confirmation";

    return (
      <article className="account-card" key={appointment.id}>
        <div className="account-date" aria-hidden="true">
          <span>{block.weekday}</span>
          <strong>{block.day}</strong>
          <small>{block.month}</small>
        </div>

        <div className="account-card-body">
          <div className="account-card-top">
            <StatusBadge status={appointment.status} />
            <span className="account-city">
              <MapPin size={13} aria-hidden="true" /> {appointment.city}
            </span>
          </div>
          <h3>{appointment.service_name}</h3>
          <p className="account-when">
            <Clock size={14} aria-hidden="true" />{" "}
            {formatDateLong(appointment.appointment_date)} ·{" "}
            {formatTime(appointment.start_time)} – {formatTime(appointment.end_time)}
          </p>

          {appointment.status === "pending_confirmation" && (
            <p className="account-info">
              Tu cita está pendiente de confirmación por la Dra. Tania. Te
              escribirá por WhatsApp para confirmar el horario y compartirte la
              dirección.
            </p>
          )}
          {appointment.status === "confirmed" && (
            <p className="account-success">
              ¡Tu cita está confirmada! La dirección exacta se comparte al
              confirmar la cita.
            </p>
          )}
        </div>

        <div className="account-card-actions">
          {appointment.status === "confirmed" && !isHistory && (
            <>
              <a
                className="button button-outline button-sm"
                href={buildGoogleCalendarUrl({
                  title: `${appointment.service_name} · Dra. Tania Andrade`,
                  date: appointment.appointment_date,
                  startTime: appointment.start_time,
                  endTime: appointment.end_time,
                  details: "Cita confirmada con la Dra. Tania Andrade.",
                  location: appointment.city
                })}
                target="_blank"
                rel="noreferrer"
              >
                <CalendarDays size={15} /> Google Calendar
              </a>
              <a
                className="button button-ghost button-sm"
                href={buildWhatsAppUrl(
                  `Hola, Dra. Tania. Tengo una consulta sobre mi cita de ${appointment.service_name} el ${formatDateLong(appointment.appointment_date)} a las ${formatTime(appointment.start_time)}.`
                )}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={15} /> WhatsApp
              </a>
            </>
          )}
          {canCancel && (
            <button
              type="button"
              className="button button-ghost button-sm"
              disabled={cancellingId === appointment.id}
              onClick={() => handleCancel(appointment)}
            >
              {cancellingId === appointment.id ? "Cancelando…" : "Cancelar cita"}
            </button>
          )}
        </div>
      </article>
    );
  };

  return (
    <main className="subpage">
      <section className="page-hero account-hero">
        <div className="container account-hero-inner">
          <div>
            <div className="kicker">Mi cuenta</div>
            <h1>
              {me?.profile?.full_name
                ? `Hola, ${me.profile.full_name.split(" ")[0]}.`
                : "Tus citas"}{" "}
              <em>Todo en un solo lugar.</em>
            </h1>
            <p className="page-hero-lead">
              Consulta tus próximas citas y revisa tu historial.
            </p>
          </div>
          <div className="account-hero-actions">
            <Link className="button button-primary" href="/agendar">
              <Plus size={16} /> Agendar nueva cita
            </Link>
            <button type="button" className="button button-ghost" onClick={handleLogout}>
              <LogOut size={15} /> Cerrar sesión
            </button>
          </div>
        </div>
      </section>

      <section className="section account-section">
        <div className="container">
          {state === "loading" && (
            <div className="loading-row">
              <span className="spinner" aria-hidden="true" /> Cargando tus
              citas…
            </div>
          )}

          {state === "error" && (
            <div className="inline-alert" role="alert">
              <strong>No se pudieron cargar tus citas.</strong>
              <span>{error}</span>
              <button
                type="button"
                className="text-link"
                onClick={() => window.location.reload()}
              >
                Reintentar
              </button>
            </div>
          )}

          {state === "ready" && (
            <>
              {actionMessage && (
                <p className="form-info" role="status">
                  {actionMessage}
                </p>
              )}

              <div className="account-section-head">
                <h2>Próximas citas</h2>
                <span>{activeAppointments.length} activa(s)</span>
              </div>

              {activeAppointments.length === 0 ? (
                <div className="empty-card">
                  <CalendarDays size={26} aria-hidden="true" />
                  <h3>Aún no tienes citas activas</h3>
                  <p>
                    Reserva tu valoración en la ciudad y el horario que prefieras.
                  </p>
                  <Link className="button button-primary" href="/agendar">
                    Agendar valoración <ArrowRight size={15} />
                  </Link>
                </div>
              ) : (
                <div className="account-list">
                  {activeAppointments.map((appointment) =>
                    renderCard(appointment)
                  )}
                </div>
              )}

              <div className="account-section-head account-history-head">
                <h2>Historial</h2>
                <span>{history.length} cita(s)</span>
              </div>

              {history.length === 0 ? (
                <p className="muted-note">
                  Aquí verás tus citas atendidas o canceladas.
                </p>
              ) : (
                <div className="account-list">
                  {history.map((appointment) =>
                    renderCard(appointment, true)
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
