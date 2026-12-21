"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ClipboardList,
  Clock,
  LockKeyhole,
  MapPin,
  MessageCircle,
  ShieldCheck,
  UserRound
} from "lucide-react";
import { medicalHistoryToInput } from "../lib/medical";
import {
  formatDateLong,
  formatTime
} from "../lib/datetime";
import {
  CITIES,
  WHATSAPP_URL,
  buildWhatsAppUrl
} from "../lib/links";
import {
  DOCUMENT_TYPE_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  PREGNANCY_OPTIONS,
  SEX_OPTIONS,
  type MedicalHistoryInput,
  type Profile,
  type Service
} from "../lib/types";

type PublicService = Service;

type Slot = { time: string; endTime: string; label: string };
type BookingDay = {
  date: string;
  weekday: number;
  weekdayLabel: string;
  slots: Slot[];
};

type SessionData = {
  user: { id: string; email: string | null };
  profile: Profile;
};

type AuthMode = "signup" | "login";

const EMPTY_MEDICAL_FORM: MedicalHistoryInput = {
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

function dateCardParts(dateStr: string) {
  const date = new Date(`${dateStr}T12:00:00Z`);
  const weekday = new Intl.DateTimeFormat("es-CO", {
    weekday: "short",
    timeZone: "UTC"
  })
    .format(date)
    .replace(".", "");
  const day = new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    timeZone: "UTC"
  }).format(date);
  const month = new Intl.DateTimeFormat("es-CO", {
    month: "short",
    timeZone: "UTC"
  })
    .format(date)
    .replace(".", "");
  return { weekday, day, month };
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export default function BookingClient({
  initialCity = ""
}: {
  initialCity?: string;
}) {
  const router = useRouter();

  const [services, setServices] = useState<PublicService[]>([]);
  const [servicesState, setServicesState] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [servicesError, setServicesError] = useState("");

  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [city, setCity] = useState(initialCity);

  const [days, setDays] = useState<BookingDay[]>([]);
  const [configured, setConfigured] = useState(true);
  const [daysState, setDaysState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [availabilityError, setAvailabilityError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");

  const [session, setSession] = useState<SessionData | null | undefined>(
    undefined
  );
  const [authMode, setAuthMode] = useState<AuthMode>("signup");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authInfo, setAuthInfo] = useState("");

  const [notes, setNotes] = useState("");
  const [medicalOpen, setMedicalOpen] = useState(false);
  const [medicalHasExisting, setMedicalHasExisting] = useState(false);
  const [medical, setMedical] =
    useState<MedicalHistoryInput>(EMPTY_MEDICAL_FORM);
  const [consent, setConsent] = useState(false);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingError, setBookingError] = useState("");

  const refreshSession = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (!response.ok) {
        setSession(null);
        return null;
      }
      const data = await response.json();
      if (data.user && data.profile) {
        setSession(data as SessionData);
        setFullName((current) => current || data.profile.full_name || "");
        setPhone((current) => current || data.profile.phone || "");
        return data as SessionData;
      }
      setSession(null);
      return null;
    } catch {
      setSession(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetch("/api/services", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "No se pudieron cargar los servicios.");
        if (!active) return;
        const list = (data.services ?? []) as PublicService[];
        setServices(list);
        setServicesState("ready");
        setSelectedServiceId((current) => current || list[0]?.id || "");
      })
      .catch((error: Error) => {
        if (!active) return;
        setServicesState("error");
        setServicesError(error.message);
      });

    refreshSession();

    return () => {
      active = false;
    };
  }, [refreshSession]);

  useEffect(() => {
    if (!session?.user?.id) {
      setMedical(EMPTY_MEDICAL_FORM);
      setMedicalHasExisting(false);
      setMedicalOpen(false);
      return;
    }

    let active = true;
    fetch("/api/medical-history", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return null;
        return response.json();
      })
      .then((data) => {
        if (!active || !data?.medicalHistory) return;
        setMedical(medicalHistoryToInput(data.medicalHistory));
        setMedicalHasExisting(true);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [session?.user?.id]);

  const updateMedical = (field: keyof MedicalHistoryInput, value: string) => {
    setMedical((current) => ({ ...current, [field]: value }));
  };

  useEffect(() => {
    if (!selectedServiceId || !city) {
      setDays([]);
      setDaysState("idle");
      return;
    }

    let cancelled = false;
    setDaysState("loading");
    setAvailabilityError("");
    setSelectedDate("");
    setSelectedTime("");

    const params = new URLSearchParams({
      city,
      serviceId: selectedServiceId,
      days: "30"
    });

    fetch(`/api/availability?${params.toString()}`, { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "No se pudo consultar la disponibilidad.");
        }
        if (cancelled) return;
        setDays((data.days ?? []) as BookingDay[]);
        setConfigured(data.configured !== false);
        setDaysState("ready");
      })
      .catch((error: Error) => {
        if (cancelled) return;
        setDays([]);
        setDaysState("error");
        setAvailabilityError(error.message);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedServiceId, city, refreshKey]);

  const selectedService = useMemo(
    () => services.find((service) => service.id === selectedServiceId) ?? null,
    [services, selectedServiceId]
  );
  const selectedDay = useMemo(
    () => days.find((day) => day.date === selectedDate) ?? null,
    [days, selectedDate]
  );
  const selectedSlot = useMemo(
    () => selectedDay?.slots.find((slot) => slot.time === selectedTime) ?? null,
    [selectedDay, selectedTime]
  );

  const isAuthenticated = Boolean(session?.user);

  const handleAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    setAuthError("");
    setAuthInfo("");

    const email = authEmail.trim().toLowerCase();
    if (!email || !authPassword) {
      setAuthError("Escribe tu correo y contraseña.");
      return;
    }
    if (authMode === "signup") {
      if (fullName.trim().length < 2) {
        setAuthError("Escribe tu nombre completo.");
        return;
      }
      if (digitsOnly(phone).length < 7) {
        setAuthError("Escribe un número de WhatsApp válido.");
        return;
      }
      if (authPassword.length < 8) {
        setAuthError("La contraseña debe tener al menos 8 caracteres.");
        return;
      }
    }

    setAuthBusy(true);
    try {
      const endpoint =
        authMode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload =
        authMode === "signup"
          ? {
              email,
              password: authPassword,
              fullName: fullName.trim(),
              phone: phone.trim()
            }
          : { email, password: authPassword };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();

      if (!response.ok) {
        setAuthError(data.error || "No se pudo continuar.");
        return;
      }

      if (data.requiresEmailConfirmation) {
        setAuthInfo(
          "Te enviamos un correo para confirmar tu cuenta. Confírmalo y luego inicia sesión aquí."
        );
        setAuthMode("login");
        return;
      }

      const activeSession = await refreshSession();
      window.dispatchEvent(new Event("auth-changed"));
      if (activeSession) {
        setAuthPassword("");
      } else {
        setAuthError("No se pudo iniciar la sesión. Inténtalo de nuevo.");
      }
    } catch {
      setAuthError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleBooking = async (event: React.FormEvent) => {
    event.preventDefault();
    setBookingError("");

    if (!selectedService || !selectedSlot || !selectedDate) {
      setBookingError("Completa servicio, ciudad, fecha y hora.");
      return;
    }
    if (fullName.trim().length < 2) {
      setBookingError("Escribe tu nombre completo.");
      return;
    }
    if (digitsOnly(phone).length < 7) {
      setBookingError("Escribe un número de WhatsApp válido.");
      return;
    }
    if (!consent) {
      setBookingError("Autoriza el tratamiento de tus datos para reservar la cita.");
      return;
    }

    setBookingBusy(true);
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: selectedService.id,
          city,
          date: selectedDate,
          start: selectedSlot.time,
          notes: notes.trim(),
          fullName: fullName.trim(),
          phone: phone.trim(),
          ...(medicalOpen ? { medicalHistory: medical } : {})
        })
      });
      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          setSession(null);
          window.dispatchEvent(new Event("auth-changed"));
          setBookingError("Tu sesión expiró. Inicia sesión de nuevo.");
          return;
        }
        if (response.status === 409) {
          setRefreshKey((value) => value + 1);
        }
        setBookingError(data.error || "No se pudo reservar el horario.");
        return;
      }

      if (data.appointment?.id) {
        router.push("/cuenta");
      } else {
        setBookingError("La cita se creó, pero no se pudo abrir tu cuenta. Revisa «Mi cuenta».");
      }
    } catch {
      setBookingError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
    } finally {
      setBookingBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setSession(null);
    setAuthPassword("");
    setAuthMode("login");
    setNotes("");
    setMedical(EMPTY_MEDICAL_FORM);
    setMedicalHasExisting(false);
    setMedicalOpen(false);
    window.dispatchEvent(new Event("auth-changed"));
  };

  const stepTwoEnabled = Boolean(selectedService && city);
  const stepThreeEnabled = Boolean(selectedSlot && selectedDate);

  return (
    <main className="subpage">
      <section className="page-hero booking-hero">
        <div className="container">
          <div className="kicker">Agenda en línea</div>
          <h1>
            Reserva tu <em>valoración.</em>
          </h1>
          <p className="page-hero-lead">
            Elige el tipo de valoración, la ciudad, el día y la hora. Tu
            horario queda reservado mientras la Dra. Tania confirma tu cita.
          </p>
          <ol className="booking-steps-strip" aria-label="Pasos para agendar">
            <li>
              <span>01</span> Servicio y ciudad
            </li>
            <li>
              <span>02</span> Fecha y hora
            </li>
            <li>
              <span>03</span> Tus datos
            </li>
            <li>
              <span>04</span> Confirmación
            </li>
          </ol>
        </div>
      </section>

      <section className="section booking-section">
        <div className="container booking-layout">
          <div className="booking-flow">
            {/* Paso 1 */}
            <article className="booking-card">
              <div className="booking-card-head">
                <span className="booking-card-number">01</span>
                <div>
                  <h2>¿Qué te gustaría valorar?</h2>
                  <p>
                    La primera consulta siempre es una valoración médica. Elige
                    el motivo principal de tu visita y la ciudad.
                  </p>
                </div>
              </div>

              {servicesState === "loading" && (
                <p className="muted-note">Cargando servicios…</p>
              )}

              {servicesState === "error" && (
                <div className="inline-alert" role="alert">
                  <strong>No se pudieron cargar los servicios.</strong>
                  <span>{servicesError}</span>
                  <a
                    className="text-link"
                    href={buildWhatsAppUrl(
                      "Hola, Dra. Tania. Quisiera agendar una valoración."
                    )}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Escribir por WhatsApp <MessageCircle size={14} />
                  </a>
                </div>
              )}

              {servicesState === "ready" && services.length === 0 && (
                <div className="inline-alert">
                  <strong>No hay servicios disponibles por ahora.</strong>
                  <span>
                    Escríbele a la Dra. Tania por WhatsApp para agendar tu cita.
                  </span>
                </div>
              )}

              {servicesState === "ready" && services.length > 0 && (
                <>
                  <div className="choice-grid service-choice-grid" role="radiogroup" aria-label="Servicio">
                    {services.map((service) => {
                      const active = service.id === selectedServiceId;
                      return (
                        <button
                          key={service.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`choice-card service-choice ${active ? "is-selected" : ""}`}
                          onClick={() => setSelectedServiceId(service.id)}
                        >
                          <span className="choice-check" aria-hidden="true">
                            {active && <Check size={14} />}
                          </span>
                          <span className="choice-body">
                            {service.category && (
                              <span className="choice-tag">{service.category}</span>
                            )}
                            <strong>{service.name}</strong>
                            {service.description && (
                              <span className="choice-description">
                                {service.description}
                              </span>
                            )}
                            <span className="choice-meta">
                              <span>
                                <Clock size={13} aria-hidden="true" />{" "}
                                {service.duration_minutes} min
                              </span>
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="city-choice-block">
                    <h3>
                      <MapPin size={17} aria-hidden="true" /> ¿En qué ciudad
                      quieres atenderte?
                    </h3>
                    <div className="city-choice-row" role="radiogroup" aria-label="Ciudad">
                      {CITIES.map((item) => {
                        const active = item === city;
                        return (
                          <button
                            key={item}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            className={`city-choice ${active ? "is-selected" : ""}`}
                            onClick={() => setCity(item)}
                          >
                            {item}
                          </button>
                        );
                      })}
                    </div>
                    <p className="field-hint">
                      La dirección exacta se comparte al confirmar tu cita.
                    </p>
                  </div>
                </>
              )}
            </article>

            {/* Paso 2 */}
            <article
              className={`booking-card ${!stepTwoEnabled ? "is-locked" : ""}`}
            >
              <div className="booking-card-head">
                <span className="booking-card-number">02</span>
                <div>
                  <h2>Elige fecha y hora</h2>
                  <p>
                    Se muestran los horarios disponibles para los próximos 30
                    días según la agenda de la Dra. Tania.
                  </p>
                </div>
              </div>

              {!stepTwoEnabled && (
                <p className="muted-note">
                  Primero selecciona un servicio y una ciudad.
                </p>
              )}

              {stepTwoEnabled && daysState === "loading" && (
                <div className="loading-row" aria-live="polite">
                  <span className="spinner" aria-hidden="true" />
                  Consultando disponibilidad…
                </div>
              )}

              {stepTwoEnabled && daysState === "error" && (
                <div className="inline-alert" role="alert">
                  <strong>No se pudo consultar la agenda.</strong>
                  <span>{availabilityError}</span>
                  <a
                    className="text-link"
                    href={buildWhatsAppUrl(
                      `Hola, Dra. Tania. Quisiera agendar una valoración en ${city}.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Escribir por WhatsApp <MessageCircle size={14} />
                  </a>
                </div>
              )}

              {stepTwoEnabled && daysState === "ready" && !configured && (
                <div className="inline-alert">
                  <strong>La agenda en línea está siendo configurada.</strong>
                  <span>
                    Escríbele a la Dra. Tania por WhatsApp para coordinar tu
                    cita en {city}.
                  </span>
                  <a
                    className="text-link"
                    href={buildWhatsAppUrl(
                      `Hola, Dra. Tania. Quisiera agendar una valoración en ${city}.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Escribir por WhatsApp <MessageCircle size={14} />
                  </a>
                </div>
              )}

              {stepTwoEnabled &&
                daysState === "ready" &&
                configured &&
                days.length === 0 && (
                  <div className="inline-alert">
                    <strong>No hay horarios disponibles por ahora.</strong>
                    <span>
                      No encontramos cupos libres en {city} para los próximos 30
                      días. Escríbele a la Dra. Tania para revisar nuevas
                      jornadas.
                    </span>
                    <a
                      className="text-link"
                      href={buildWhatsAppUrl(
                        `Hola, Dra. Tania. Quisiera agendar una valoración en ${city}; no veo horarios disponibles en la agenda.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Escribir por WhatsApp <MessageCircle size={14} />
                    </a>
                  </div>
                )}

              {stepTwoEnabled &&
                daysState === "ready" &&
                configured &&
                days.length > 0 && (
                  <>
                    <div className="field-block">
                      <span className="field-label">
                        <CalendarDays size={15} aria-hidden="true" /> Fechas
                        disponibles
                      </span>
                      <div className="date-strip" role="list">
                        {days.map((day) => {
                          const parts = dateCardParts(day.date);
                          const active = day.date === selectedDate;
                          return (
                            <button
                              key={day.date}
                              type="button"
                              role="listitem"
                              aria-pressed={active}
                              className={`date-card ${active ? "is-selected" : ""}`}
                              onClick={() => {
                                setSelectedDate(day.date);
                                setSelectedTime("");
                              }}
                            >
                              <span>{parts.weekday}</span>
                              <strong>{parts.day}</strong>
                              <small>{parts.month}</small>
                              <em>{day.slots.length} horarios</em>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {selectedDay && (
                      <div className="field-block">
                        <span className="field-label">
                          <Clock size={15} aria-hidden="true" /> Horarios del{" "}
                          {formatDateLong(selectedDay.date)}
                        </span>
                        <div className="slot-grid" role="radiogroup" aria-label="Hora">
                          {selectedDay.slots.map((slot) => {
                            const active = slot.time === selectedTime;
                            return (
                              <button
                                key={slot.time}
                                type="button"
                                role="radio"
                                aria-checked={active}
                                className={`slot-button ${active ? "is-selected" : ""}`}
                                onClick={() => setSelectedTime(slot.time)}
                              >
                                {slot.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}
            </article>

            {/* Paso 3 */}
            <article
              className={`booking-card ${!stepThreeEnabled ? "is-locked" : ""}`}
            >
              <div className="booking-card-head">
                <span className="booking-card-number">03</span>
                <div>
                  <h2>Tus datos y confirmación</h2>
                  <p>
                    Crea tu cuenta o inicia sesión para guardar la cita. Luego
                    podrás seguir su estado desde «Mi cuenta».
                  </p>
                </div>
              </div>

              {!stepThreeEnabled && (
                <p className="muted-note">
                  Selecciona una fecha y una hora para continuar.
                </p>
              )}

              {stepThreeEnabled && !isAuthenticated && (
                <div className="inline-auth">
                  <div className="auth-switch" role="tablist" aria-label="Acceso">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authMode === "signup"}
                      className={authMode === "signup" ? "is-active" : ""}
                      onClick={() => {
                        setAuthMode("signup");
                        setAuthError("");
                      }}
                    >
                      Crear cuenta
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authMode === "login"}
                      className={authMode === "login" ? "is-active" : ""}
                      onClick={() => {
                        setAuthMode("login");
                        setAuthError("");
                      }}
                    >
                      Ya tengo cuenta
                    </button>
                  </div>

                  <form className="form-stack" onSubmit={handleAuth}>
                    {authMode === "signup" && (
                      <div className="form-grid two">
                        <label className="field">
                          <span>Nombre completo *</span>
                          <input
                            type="text"
                            value={fullName}
                            onChange={(event) => setFullName(event.target.value)}
                            placeholder="Tu nombre y apellido"
                            autoComplete="name"
                            required
                          />
                        </label>
                        <label className="field">
                          <span>WhatsApp *</span>
                          <input
                            type="tel"
                            value={phone}
                            onChange={(event) => setPhone(event.target.value)}
                            placeholder="Ej. 310 000 0000"
                            autoComplete="tel"
                            required
                          />
                        </label>
                      </div>
                    )}

                    <div className="form-grid two">
                      <label className="field">
                        <span>Correo electrónico *</span>
                        <input
                          type="email"
                          value={authEmail}
                          onChange={(event) => setAuthEmail(event.target.value)}
                          placeholder="tucorreo@email.com"
                          autoComplete="email"
                          required
                        />
                      </label>
                      <label className="field">
                        <span>Contraseña *</span>
                        <input
                          type="password"
                          value={authPassword}
                          onChange={(event) =>
                            setAuthPassword(event.target.value)
                          }
                          placeholder={
                            authMode === "signup"
                              ? "Mínimo 8 caracteres"
                              : "Tu contraseña"
                          }
                          autoComplete={
                            authMode === "signup"
                              ? "new-password"
                              : "current-password"
                          }
                          minLength={authMode === "signup" ? 8 : undefined}
                          required
                        />
                      </label>
                    </div>

                    {authError && (
                      <p className="form-error" role="alert">
                        {authError}
                      </p>
                    )}
                    {authInfo && (
                      <p className="form-info" role="status">
                        {authInfo}
                      </p>
                    )}

                    <div className="inline-auth-actions">
                      <button
                        type="submit"
                        className="button button-primary"
                        disabled={authBusy}
                      >
                        {authBusy
                          ? "Procesando…"
                          : authMode === "signup"
                            ? "Crear cuenta y continuar"
                            : "Iniciar sesión y continuar"}
                        <ArrowRight size={16} />
                      </button>
                      <span className="secure-note">
                        <LockKeyhole size={14} aria-hidden="true" /> Tus datos
                        se usan solo para gestionar tu cita.
                      </span>
                    </div>
                  </form>
                </div>
              )}

              {stepThreeEnabled && isAuthenticated && session && (
                <form className="form-stack" onSubmit={handleBooking}>
                  <div className="session-chip">
                    <span>
                      <UserRound size={15} aria-hidden="true" /> Sesión
                      iniciada como <strong>{session.user.email}</strong>
                    </span>
                    <button type="button" className="link-button" onClick={handleLogout}>
                      Cerrar sesión
                    </button>
                  </div>

                  <div className="form-grid two">
                    <label className="field">
                      <span>Nombre completo *</span>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                        placeholder="Tu nombre y apellido"
                        autoComplete="name"
                        required
                      />
                    </label>
                    <label className="field">
                      <span>WhatsApp *</span>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                        placeholder="Ej. 310 000 0000"
                        autoComplete="tel"
                        required
                      />
                    </label>
                  </div>

                  <label className="field">
                    <span>
                      ¿Qué te gustaría mejorar o consultar? (opcional)
                    </span>
                    <textarea
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      rows={4}
                      maxLength={1000}
                      placeholder="Cuéntale a la Dra. Tania tus objetivos, antecedentes relevantes o tratamientos previos."
                    />
                  </label>

                  <div className="medical-box">
                    <label className="medical-toggle">
                      <input
                        type="checkbox"
                        checked={medicalOpen}
                        onChange={(event) => setMedicalOpen(event.target.checked)}
                      />
                      <span>
                        <strong>
                          <ClipboardList size={16} aria-hidden="true" /> Información
                          básica e historia médica <em>Opcional</em>
                        </strong>
                        <small>
                          {medicalHasExisting
                            ? "Ya tienes una historia registrada. Marca esta casilla si quieres actualizarla."
                            : "Complétala si lo deseas. Si la dejas en blanco, la Dra. Tania podrá ayudarte a llenarla en tu consulta."}
                        </small>
                      </span>
                    </label>

                    {medicalOpen && (
                      <div className="medical-fields">
                        <p className="medical-subhead">
                          Datos de identificación
                        </p>
                        <div className="form-grid two">
                          <label className="field">
                            <span>Fecha de nacimiento</span>
                            <input
                              type="date"
                              value={medical.birthDate ?? ""}
                              onChange={(event) =>
                                updateMedical("birthDate", event.target.value)
                              }
                              max={new Date().toISOString().slice(0, 10)}
                            />
                          </label>
                          <label className="field">
                            <span>Sexo</span>
                            <select
                              value={medical.sex ?? ""}
                              onChange={(event) =>
                                updateMedical("sex", event.target.value)
                              }
                            >
                              <option value="">Selecciona una opción</option>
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
                            <span>Tipo de documento</span>
                            <select
                              value={medical.documentType ?? ""}
                              onChange={(event) =>
                                updateMedical(
                                  "documentType",
                                  event.target.value
                                )
                              }
                            >
                              <option value="">Selecciona una opción</option>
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
                              value={medical.documentNumber ?? ""}
                              onChange={(event) =>
                                updateMedical(
                                  "documentNumber",
                                  event.target.value
                                )
                              }
                              maxLength={40}
                              placeholder="Número de identificación"
                            />
                          </label>
                        </div>

                        <div className="form-grid two">
                          <label className="field">
                            <span>Estado civil</span>
                            <select
                              value={medical.maritalStatus ?? ""}
                              onChange={(event) =>
                                updateMedical(
                                  "maritalStatus",
                                  event.target.value
                                )
                              }
                            >
                              <option value="">Selecciona una opción</option>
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
                              value={medical.occupation ?? ""}
                              onChange={(event) =>
                                updateMedical("occupation", event.target.value)
                              }
                              maxLength={120}
                              placeholder="Profesión u oficio"
                            />
                          </label>
                        </div>

                        <div className="form-grid two">
                          <label className="field">
                            <span>Escolaridad</span>
                            <input
                              type="text"
                              value={medical.educationLevel ?? ""}
                              onChange={(event) =>
                                updateMedical(
                                  "educationLevel",
                                  event.target.value
                                )
                              }
                              maxLength={120}
                              placeholder="Nivel educativo"
                            />
                          </label>
                          <label className="field">
                            <span>Municipio</span>
                            <input
                              type="text"
                              value={medical.municipality ?? ""}
                              onChange={(event) =>
                                updateMedical("municipality", event.target.value)
                              }
                              maxLength={120}
                              placeholder="Ciudad o municipio"
                            />
                          </label>
                        </div>

                        <label className="field">
                          <span>Dirección de residencia</span>
                          <input
                            type="text"
                            value={medical.address ?? ""}
                            onChange={(event) =>
                              updateMedical("address", event.target.value)
                            }
                            maxLength={240}
                            placeholder="Dirección completa"
                          />
                        </label>

                        <p className="medical-subhead">Antecedentes médicos</p>

                        <label className="field">
                          <span>Alergias</span>
                          <textarea
                            value={medical.allergies ?? ""}
                            onChange={(event) =>
                              updateMedical("allergies", event.target.value)
                            }
                            rows={2}
                            maxLength={500}
                            placeholder="Medicamentos, anestesias, látex, alimentos u otras alergias."
                          />
                        </label>

                        <div className="form-grid two">
                          <label className="field">
                            <span>Enfermedades o condiciones médicas</span>
                            <textarea
                              value={medical.conditions ?? ""}
                              onChange={(event) =>
                                updateMedical("conditions", event.target.value)
                              }
                              rows={2}
                              maxLength={800}
                              placeholder="Ej. diabetes, hipertensión, tiroides, psoriasis, lupus…"
                            />
                          </label>
                          <label className="field">
                            <span>Medicamentos actuales</span>
                            <textarea
                              value={medical.medications ?? ""}
                              onChange={(event) =>
                                updateMedical("medications", event.target.value)
                              }
                              rows={2}
                              maxLength={500}
                              placeholder="Nombre y dosis, si los tomas de forma frecuente."
                            />
                          </label>
                        </div>

                        <div className="form-grid two">
                          <label className="field">
                            <span>Cirugías o procedimientos previos</span>
                            <textarea
                              value={medical.surgeries ?? ""}
                              onChange={(event) =>
                                updateMedical("surgeries", event.target.value)
                              }
                              rows={2}
                              maxLength={500}
                              placeholder="Cirugías, hospitalizaciones o procedimientos relevantes."
                            />
                          </label>
                          <label className="field">
                            <span>Tratamientos estéticos previos</span>
                            <textarea
                              value={medical.aestheticHistory ?? ""}
                              onChange={(event) =>
                                updateMedical(
                                  "aestheticHistory",
                                  event.target.value
                                )
                              }
                              rows={2}
                              maxLength={800}
                              placeholder="Rellenos, toxina botulínica, láser, bioestimuladores, etc."
                            />
                          </label>
                        </div>

                        <div className="form-grid two">
                          <label className="field">
                            <span>Embarazo o lactancia</span>
                            <select
                              value={medical.pregnancyStatus ?? ""}
                              onChange={(event) =>
                                updateMedical(
                                  "pregnancyStatus",
                                  event.target.value
                                )
                              }
                            >
                              <option value="">Selecciona una opción</option>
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
                              value={medical.habits ?? ""}
                              onChange={(event) =>
                                updateMedical("habits", event.target.value)
                              }
                              maxLength={500}
                              placeholder="Tabaco, alcohol, actividad física…"
                            />
                          </label>
                        </div>

                        <div className="form-grid three">
                          <label className="field">
                            <span>Contacto de emergencia</span>
                            <input
                              type="text"
                              value={medical.emergencyContactName ?? ""}
                              onChange={(event) =>
                                updateMedical(
                                  "emergencyContactName",
                                  event.target.value
                                )
                              }
                              maxLength={120}
                              placeholder="Nombre completo"
                            />
                          </label>
                          <label className="field">
                            <span>Parentesco</span>
                            <input
                              type="text"
                              value={
                                medical.emergencyContactRelationship ?? ""
                              }
                              onChange={(event) =>
                                updateMedical(
                                  "emergencyContactRelationship",
                                  event.target.value
                                )
                              }
                              maxLength={80}
                              placeholder="Madre, pareja, hermano…"
                            />
                          </label>
                          <label className="field">
                            <span>Teléfono de emergencia</span>
                            <input
                              type="tel"
                              value={medical.emergencyContactPhone ?? ""}
                              onChange={(event) =>
                                updateMedical(
                                  "emergencyContactPhone",
                                  event.target.value
                                )
                              }
                              maxLength={30}
                              placeholder="Ej. 310 000 0000"
                            />
                          </label>
                        </div>

                        <label className="field">
                          <span>Observaciones adicionales</span>
                          <textarea
                            value={medical.additionalNotes ?? ""}
                            onChange={(event) =>
                              updateMedical(
                                "additionalNotes",
                                event.target.value
                              )
                            }
                            rows={2}
                            maxLength={1500}
                            placeholder="Cualquier otro dato que consideres importante."
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  <label className="checkbox-field">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(event) => setConsent(event.target.checked)}
                    />
                    <span>
                      Autorizo el tratamiento de mis datos personales y de salud
                      para gestionar esta cita con la Dra. Tania Andrade.
                    </span>
                  </label>

                  {bookingError && (
                    <p className="form-error" role="alert">
                      {bookingError}
                    </p>
                  )}

                  <div className="booking-submit-row">
                    <button
                      type="submit"
                      className="button button-primary"
                      disabled={bookingBusy || !consent}
                    >
                      {bookingBusy ? "Reservando horario…" : "Reservar horario"}
                      <ArrowRight size={16} />
                    </button>
                    <span className="secure-note">
                      <ShieldCheck size={15} aria-hidden="true" /> Tu cita queda
                      pendiente de confirmación por la Dra. Tania.
                    </span>
                  </div>
                </form>
              )}
            </article>
          </div>

          <aside className="booking-summary" aria-label="Resumen de tu reserva">
            <div className="summary-head">
              <span className="kicker">Tu reserva</span>
              <h3>Resumen</h3>
            </div>
            <dl className="summary-list">
              <div>
                <dt>Servicio</dt>
                <dd>{selectedService?.name ?? "Por elegir"}</dd>
              </div>
              <div>
                <dt>Ciudad</dt>
                <dd>{city || "Por elegir"}</dd>
              </div>
              <div>
                <dt>Fecha</dt>
                <dd>
                  {selectedDate ? formatDateLong(selectedDate) : "Por elegir"}
                </dd>
              </div>
              <div>
                <dt>Hora</dt>
                <dd>
                  {selectedSlot
                    ? `${selectedSlot.label} · ${selectedSlot.endTime ? `${formatTime(selectedSlot.endTime)} fin` : ""}`
                    : "Por elegir"}
                </dd>
              </div>
              <div>
                <dt>Duración</dt>
                <dd>
                  {selectedService
                    ? `${selectedService.duration_minutes} minutos`
                    : "—"}
                </dd>
              </div>
            </dl>

            <p className="summary-note">
              La cita queda pendiente de confirmación. La Dra. Tania revisará tu
              reserva y te confirmará por WhatsApp.
            </p>

            <div className="summary-links">
              <Link
                className="text-link"
                href={isAuthenticated ? "/cuenta" : "/ingresar?next=/agendar"}
              >
                {isAuthenticated ? "Ver mis citas" : "Ya tengo una cuenta"}{" "}
                <ArrowRight size={14} />
              </Link>
              <a
                className="text-link"
                href={buildWhatsAppUrl(
                  "Hola, Dra. Tania. Tengo una duda sobre la agenda en línea."
                )}
                target="_blank"
                rel="noreferrer"
              >
                ¿Dudas? WhatsApp <MessageCircle size={14} />
              </a>
            </div>

            <a
              className="whatsapp-help"
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={16} aria-hidden="true" /> ¿Prefieres agendar
              por WhatsApp?
            </a>
          </aside>
        </div>
      </section>
    </main>
  );
}
