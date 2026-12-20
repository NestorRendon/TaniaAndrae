"use client";

import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  MessageCircle,
  ShieldCheck,
  Upload,
  Wallet
} from "lucide-react";
import StatusBadge from "../../components/StatusBadge";
import {
  buildGoogleCalendarUrl,
  formatCOP,
  formatDateLong,
  formatTime
} from "../../lib/datetime";
import { buildWhatsAppUrl } from "../../lib/links";
import {
  PAYMENT_METHOD_LABELS,
  type AppointmentStatus,
  type ClinicSettings,
  type PaymentMethod
} from "../../lib/types";

type PaymentAppointment = {
  id: string;
  patient_id: string;
  service_name: string;
  service_duration: number;
  city: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: AppointmentStatus;
  patient_notes: string | null;
  payment_method: PaymentMethod | null;
  payment_reference: string | null;
  payment_receipt_path: string | null;
  payment_verified_at: string | null;
  expires_at: string | null;
  created_at: string;
};

type PaymentData = {
  appointment: PaymentAppointment;
  payment: { deposit_cop: number; price_cop: number | null };
  settings: Partial<ClinicSettings> | null;
};

function formatExpiryFull(iso: string) {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit"
  }).format(new Date(iso));
}

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function PaymentClient({ id }: { id: string }) {
  const router = useRouter();
  const [data, setData] = useState<PaymentData | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("nequi");
  const [copied, setCopied] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [reference, setReference] = useState("");
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadInfo, setUploadInfo] = useState("");
  const [actionBusy, setActionBusy] = useState("");
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async () => {
    const response = await fetch(`/api/appointments/${id}`, { cache: "no-store" });
    const payload = await response.json().catch(() => ({}));

    if (response.status === 401) {
      router.replace(`/ingresar?next=/pago/${id}`);
      return null;
    }
    if (!response.ok) {
      throw new Error(payload.error || "No se pudo cargar la cita.");
    }

    const nextData = payload as PaymentData;
    setData(nextData);
    setMethod(nextData.appointment.payment_method ?? "nequi");
    setReference(nextData.appointment.payment_reference ?? "");
    return nextData;
  }, [id, router]);

  useEffect(() => {
    let active = true;
    loadData()
      .then((result) => {
        if (active && result) setState("ready");
      })
      .catch((loadError: Error) => {
        if (!active) return;
        setError(loadError.message);
        setState("error");
      });
    return () => {
      active = false;
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, [loadData]);

  const appointment = data?.appointment ?? null;
  const settings = data?.settings ?? null;
  const depositCop = data?.payment.deposit_cop ?? 0;

  const methodDetails = useMemo(() => {
    if (!settings) return [];
    if (method === "nequi") {
      return [
        { label: "Número Nequi", value: settings.nequi_number ?? "" },
        { label: "Titular", value: settings.nequi_holder ?? "" }
      ].filter((item) => item.value);
    }
    return [
      { label: "Tipo de cuenta", value: settings.bancolombia_account_type ?? "" },
      { label: "Número de cuenta", value: settings.bancolombia_account_number ?? "" },
      { label: "Titular", value: settings.bancolombia_holder ?? "" },
      { label: "Llave / Bre-B", value: settings.bancolombia_key ?? "" }
    ].filter((item) => item.value);
  }, [method, settings]);

  const methodConfigured =
    method === "nequi"
      ? Boolean(settings?.nequi_number)
      : Boolean(settings?.bancolombia_account_number);

  const handleCopy = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("");
    }
  };

  const handleUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    setUploadError("");
    setUploadInfo("");

    if (!file) {
      setUploadError("Selecciona la imagen o el PDF de tu comprobante.");
      return;
    }

    setUploadBusy(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("paymentMethod", method);
      formData.append("paymentReference", reference.trim());

      const response = await fetch(`/api/appointments/${id}/receipt`, {
        method: "POST",
        body: formData
      });
      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        setUploadError(payload.error || "No se pudo subir el comprobante.");
        return;
      }

      setFile(null);
      setUploadInfo(
        "Comprobante enviado. La Dra. Tania lo revisará y confirmará tu cita."
      );
      await loadData();
    } catch {
      setUploadError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
    } finally {
      setUploadBusy(false);
    }
  };

  const viewReceipt = async () => {
    setUploadError("");
    try {
      const response = await fetch(`/api/appointments/${id}/receipt`, {
        cache: "no-store"
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.url) {
        setUploadError(payload.error || "No se pudo abrir el comprobante.");
        return;
      }
      window.open(payload.url, "_blank", "noopener,noreferrer");
    } catch {
      setUploadError("No se pudo abrir el comprobante.");
    }
  };

  const handleCancel = async () => {
    if (
      !window.confirm(
        "¿Seguro que quieres cancelar esta cita? El horario se liberará para otra paciente."
      )
    ) {
      return;
    }
    setActionBusy("cancel");
    setUploadError("");
    try {
      const response = await fetch(`/api/appointments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setUploadError(payload.error || "No se pudo cancelar la cita.");
        return;
      }
      setMessage("La cita fue cancelada.");
      await loadData();
    } catch {
      setUploadError("No se pudo conectar con el servidor.");
    } finally {
      setActionBusy("");
    }
  };

  if (state === "loading") {
    return (
      <main className="subpage">
        <section className="section payment-loading">
          <div className="container">
            <div className="loading-row">
              <span className="spinner" aria-hidden="true" /> Cargando tu
              cita…
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (state === "error" || !appointment) {
    return (
      <main className="subpage">
        <section className="page-hero">
          <div className="container">
            <div className="kicker">Pago y confirmación</div>
            <h1>
              No pudimos abrir <em>esta cita.</em>
            </h1>
          </div>
        </section>
        <section className="section">
          <div className="container narrow-container">
            <div className="inline-alert" role="alert">
              <strong>Ocurrió un problema.</strong>
              <span>{error || "La cita no existe o no tienes acceso a ella."}</span>
              <Link className="text-link" href="/cuenta">
                Ir a mi cuenta <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  const status = appointment.status;
  const noPaymentRequired = depositCop <= 0;
  const canPay =
    (status === "pending_payment" || status === "payment_review") &&
    !noPaymentRequired;
  const awaitingConfirmation =
    status === "pending_confirmation" ||
    ((status === "pending_payment" || status === "payment_review") &&
      noPaymentRequired);
  const isConfirmed = status === "confirmed" || status === "completed";
  const isClosed = status === "cancelled" || status === "expired";

  const notifyMessage = `Hola, Dra. Tania. Ya subí el comprobante de pago de mi cita de ${appointment.service_name} el ${formatDateLong(appointment.appointment_date)} a las ${formatTime(appointment.start_time)} en ${appointment.city}. Método: ${PAYMENT_METHOD_LABELS[method]}${reference.trim() ? `. Referencia: ${reference.trim()}` : ""}. Gracias.`;

  return (
    <main className="subpage">
      <section className="page-hero payment-hero">
        <div className="container">
          <div className="kicker">
            {noPaymentRequired ? "Reserva y confirmación" : "Pago y confirmación"}
          </div>
          <h1>
            {isConfirmed ? (
              <>
                Tu cita está <em>confirmada.</em>
              </>
            ) : canPay ? (
              <>
                Confirma tu cita con <em>el comprobante.</em>
              </>
            ) : awaitingConfirmation ? (
              <>
                Tu horario quedó <em>reservado.</em>
              </>
            ) : (
              <>
                Detalle de tu <em>cita.</em>
              </>
            )}
          </h1>
          <p className="page-hero-lead">
            {canPay
              ? "Transfiere la seña por Nequi o Bancolombia y sube el comprobante. La Dra. Tania verifica cada pago antes de confirmar la cita."
              : isConfirmed
                ? "La Dra. Tania confirmó tu cita. Guarda la fecha y agrégala a tu calendario."
                : awaitingConfirmation
                  ? "No se requiere seña en línea para este servicio. La Dra. Tania revisará tu horario y te confirmará la cita."
                  : "Esta cita ya no está activa. Puedes reservar un nuevo horario cuando quieras."}
          </p>
        </div>
      </section>

      <section className="section payment-section">
        <div className="container payment-layout">
          <div className="payment-main">
            {message && (
              <p className="form-info" role="status">
                {message}
              </p>
            )}

            {status === "pending_payment" && canPay && (
              <div className="status-panel status-panel-pending">
                <span className="status-panel-icon" aria-hidden="true">
                  <Clock size={22} />
                </span>
                <div>
                  <h2>Tu horario está reservado</h2>
                  <p>
                    {appointment.expires_at
                      ? `Tienes hasta el ${formatExpiryFull(appointment.expires_at)} (hora Colombia) para subir tu comprobante.`
                      : "Sube tu comprobante para que la Dra. Tania confirme la cita."}{" "}
                    Si el tiempo vence, el horario se libera automáticamente.
                  </p>
                </div>
              </div>
            )}

            {awaitingConfirmation && (
              <div className="status-panel status-panel-awaiting">
                <span className="status-panel-icon" aria-hidden="true">
                  <CalendarDays size={22} />
                </span>
                <div>
                  <h2>Pendiente de confirmación</h2>
                  <p>
                    Tu horario quedó reservado sin pago en línea. La Dra. Tania
                    revisará la cita y te confirmará por WhatsApp o correo. Si
                    necesitas adelantar algo, puedes escribirle por WhatsApp.
                  </p>
                  <div className="status-panel-actions">
                    <a
                      className="button button-primary button-sm"
                      href={buildWhatsAppUrl(
                        `Hola, Dra. Tania. Reservé una cita de ${appointment.service_name} el ${formatDateLong(appointment.appointment_date)} a las ${formatTime(appointment.start_time)} en ${appointment.city}. Quedo atenta a la confirmación.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle size={15} /> Escribir a la Dra. Tania
                    </a>
                    <Link className="button button-outline button-sm" href="/cuenta">
                      Ver mis citas <ArrowRight size={15} />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {status === "payment_review" && canPay && (
              <div className="status-panel status-panel-review">
                <span className="status-panel-icon" aria-hidden="true">
                  <ShieldCheck size={22} />
                </span>
                <div>
                  <h2>Comprobante recibido</h2>
                  <p>
                    La Dra. Tania revisará tu pago y confirmará la cita. Te
                    recomendamos enviarle también el comprobante por WhatsApp
                    para agilizar la verificación.
                  </p>
                  <div className="status-panel-actions">
                    <a
                      className="button button-primary button-sm"
                      href={buildWhatsAppUrl(notifyMessage)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle size={15} /> Enviar comprobante por WhatsApp
                    </a>
                    {appointment.payment_receipt_path && (
                      <button
                        type="button"
                        className="button button-outline button-sm"
                        onClick={viewReceipt}
                      >
                        <FileText size={15} /> Ver comprobante
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {isConfirmed && (
              <div className="status-panel status-panel-confirmed">
                <span className="status-panel-icon" aria-hidden="true">
                  <CheckCircle2 size={24} />
                </span>
                <div>
                  <h2>
                    {status === "completed" ? "Cita atendida" : "¡Cita confirmada!"}
                  </h2>
                  <p>
                    Te esperamos el {formatDateLong(appointment.appointment_date)}{" "}
                    a las {formatTime(appointment.start_time)} en{" "}
                    {appointment.city}. La dirección exacta se comparte al
                    confirmar la cita.
                  </p>
                  <div className="status-panel-actions">
                    <a
                      className="button button-primary button-sm"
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
                      <CalendarDays size={15} /> Agregar a Google Calendar
                    </a>
                    <a
                      className="button button-outline button-sm"
                      href={buildWhatsAppUrl(
                        `Hola, Dra. Tania. Tengo una consulta sobre mi cita confirmada de ${appointment.service_name} el ${formatDateLong(appointment.appointment_date)} a las ${formatTime(appointment.start_time)}.`
                      )}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle size={15} /> Escribir a la Dra. Tania
                    </a>
                  </div>
                </div>
              </div>
            )}

            {isClosed && (
              <div className="status-panel status-panel-closed">
                <span className="status-panel-icon" aria-hidden="true">
                  <Clock size={22} />
                </span>
                <div>
                  <h2>
                    {status === "expired"
                      ? "La reserva venció"
                      : "Esta cita fue cancelada"}
                  </h2>
                  <p>
                    {status === "expired"
                      ? "El horario se liberó porque no se recibió el comprobante a tiempo. Puedes reservar otro horario."
                      : "El horario quedó disponible para otra paciente. Puedes agendar una nueva cita cuando quieras."}
                  </p>
                  <div className="status-panel-actions">
                    <Link
                      className="button button-primary button-sm"
                      href={`/agendar?city=${encodeURIComponent(appointment.city)}`}
                    >
                      Agendar de nuevo <ArrowRight size={15} />
                    </Link>
                    <a
                      className="button button-outline button-sm"
                      href={buildWhatsAppUrl(
                        "Hola, Dra. Tania. Quisiera agendar una nueva valoración."
                      )}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle size={15} /> Escribir por WhatsApp
                    </a>
                  </div>
                </div>
              </div>
            )}

            {canPay && (
              <>
                <article className="payment-card">
                  <div className="payment-card-head">
                    <span className="booking-card-number">01</span>
                    <div>
                      <h2>Paga la seña</h2>
                      <p>
                        {depositCop > 0
                          ? "Transfiere el valor de la seña por el medio que prefieras."
                          : "El valor se acuerda directamente con la Dra. Tania. Si ya te indicó un valor, puedes transferirlo y subir el comprobante."}
                      </p>
                    </div>
                    <div className="payment-amount">
                      <span>Seña</span>
                      <strong>
                        {depositCop > 0 ? formatCOP(depositCop) : "A convenir"}
                      </strong>
                    </div>
                  </div>

                  <div className="pay-method-tabs" role="tablist" aria-label="Medio de pago">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={method === "nequi"}
                      className={method === "nequi" ? "is-active" : ""}
                      onClick={() => setMethod("nequi")}
                    >
                      Nequi
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={method === "bancolombia"}
                      className={method === "bancolombia" ? "is-active" : ""}
                      onClick={() => setMethod("bancolombia")}
                    >
                      Bancolombia
                    </button>
                  </div>

                  {!methodConfigured ? (
                    <div className="inline-alert">
                      <strong>
                        Los datos de {method === "nequi" ? "Nequi" : "Bancolombia"}{" "}
                        aún no están configurados.
                      </strong>
                      <span>
                        Escríbele a la Dra. Tania por WhatsApp para recibir los
                        datos de pago.
                      </span>
                      <a
                        className="text-link"
                        href={buildWhatsAppUrl(
                          `Hola, Dra. Tania. Necesito los datos de pago por ${method === "nequi" ? "Nequi" : "Bancolombia"} para mi cita de ${appointment.service_name}.`
                        )}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Escribir por WhatsApp <MessageCircle size={14} />
                      </a>
                    </div>
                  ) : (
                    <div className="bank-card">
                      <div className="bank-card-title">
                        <span className="bank-icon" aria-hidden="true">
                          <Wallet size={18} />
                        </span>
                        <div>
                          <strong>
                            {method === "nequi"
                              ? "Transferencia Nequi"
                              : "Transferencia Bancolombia"}
                          </strong>
                          <small>
                            {method === "nequi"
                              ? "Envía el pago al número registrado."
                              : "Transfiere a la cuenta registrada."}
                          </small>
                        </div>
                      </div>
                      <dl className="bank-details">
                        {methodDetails.map((item) => (
                          <div key={item.label}>
                            <dt>{item.label}</dt>
                            <dd>
                              <span>{item.value}</span>
                              <button
                                type="button"
                                className="copy-button"
                                onClick={() => handleCopy(item.value, item.label)}
                                aria-label={`Copiar ${item.label}`}
                              >
                                {copied === item.label ? (
                                  <>
                                    <Check size={14} /> Copiado
                                  </>
                                ) : (
                                  <>
                                    <Copy size={14} /> Copiar
                                  </>
                                )}
                              </button>
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  )}

                  {settings?.payment_instructions && (
                    <p className="payment-instructions">
                      {settings.payment_instructions}
                    </p>
                  )}
                </article>

                <article className="payment-card">
                  <div className="payment-card-head">
                    <span className="booking-card-number">02</span>
                    <div>
                      <h2>
                        {status === "payment_review"
                          ? "¿Necesitas reemplazar tu comprobante?"
                          : "Sube tu comprobante"}
                      </h2>
                      <p>
                        Adjunta una foto legible o PDF del comprobante. También
                        puedes escribir el número de referencia o aprobación.
                      </p>
                    </div>
                  </div>

                  <form className="form-stack" onSubmit={handleUpload}>
                    <label className="field">
                      <span>Número de referencia o aprobación (opcional)</span>
                      <input
                        type="text"
                        value={reference}
                        onChange={(event) => setReference(event.target.value)}
                        placeholder="Ej. 1234567890"
                        maxLength={80}
                      />
                    </label>

                    <label className={`file-drop ${file ? "has-file" : ""}`}>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf"
                        onChange={(event) => {
                          setFile(event.target.files?.[0] ?? null);
                          setUploadError("");
                        }}
                      />
                      <span className="file-drop-icon" aria-hidden="true">
                        {file ? <Check size={20} /> : <Upload size={20} />}
                      </span>
                      <span className="file-drop-copy">
                        <strong>
                          {file
                            ? file.name
                            : "Toca aquí para seleccionar tu comprobante"}
                        </strong>
                        <small>
                          {file
                            ? `${formatFileSize(file.size)} · listo para enviar`
                            : "JPG, PNG, WEBP o PDF · máximo 8 MB"}
                        </small>
                      </span>
                    </label>

                    {uploadError && (
                      <p className="form-error" role="alert">
                        {uploadError}
                      </p>
                    )}
                    {uploadInfo && (
                      <p className="form-info" role="status">
                        {uploadInfo}
                      </p>
                    )}

                    <div className="payment-form-actions">
                      <button
                        type="submit"
                        className="button button-primary"
                        disabled={uploadBusy}
                      >
                        <Upload size={16} />
                        {uploadBusy
                          ? "Subiendo…"
                          : status === "payment_review"
                            ? "Reemplazar comprobante"
                            : "Enviar comprobante"}
                      </button>
                      {appointment.payment_receipt_path && (
                        <button
                          type="button"
                          className="button button-outline"
                          onClick={viewReceipt}
                        >
                          <FileText size={15} /> Ver comprobante actual
                        </button>
                      )}
                    </div>
                  </form>
                </article>

                <div className="payment-cancel-row">
                  <button
                    type="button"
                    className="link-button"
                    onClick={handleCancel}
                    disabled={actionBusy === "cancel"}
                  >
                    {actionBusy === "cancel"
                      ? "Cancelando…"
                      : "Cancelar esta cita y liberar el horario"}
                  </button>
                </div>
              </>
            )}

            {awaitingConfirmation && (
              <div className="payment-cancel-row">
                <button
                  type="button"
                  className="link-button"
                  onClick={handleCancel}
                  disabled={actionBusy === "cancel"}
                >
                  {actionBusy === "cancel"
                    ? "Cancelando…"
                    : "Cancelar esta cita y liberar el horario"}
                </button>
              </div>
            )}

            {isClosed && (
              <div className="payment-card">
                <p className="muted-note">
                  Si ya realizaste un pago y tu cita aparece cancelada o
                  vencida, escríbele a la Dra. Tania por WhatsApp para revisarlo
                  contigo.
                </p>
              </div>
            )}
          </div>

          <aside className="booking-summary payment-summary" aria-label="Resumen de la cita">
            <div className="summary-head">
              <span className="kicker">Tu cita</span>
              <h3>Resumen</h3>
              <StatusBadge status={status} />
            </div>
            <dl className="summary-list">
              <div>
                <dt>Servicio</dt>
                <dd>{appointment.service_name}</dd>
              </div>
              <div>
                <dt>Ciudad</dt>
                <dd>{appointment.city}</dd>
              </div>
              <div>
                <dt>Fecha</dt>
                <dd>{formatDateLong(appointment.appointment_date)}</dd>
              </div>
              <div>
                <dt>Hora</dt>
                <dd>
                  {formatTime(appointment.start_time)} –{" "}
                  {formatTime(appointment.end_time)}
                </dd>
              </div>
              <div>
                <dt>Duración</dt>
                <dd>{appointment.service_duration} minutos</dd>
              </div>
              <div className="summary-total">
                <dt>Seña</dt>
                <dd>
                  {depositCop > 0 ? formatCOP(depositCop) : "Sin seña en línea"}
                </dd>
              </div>
              {appointment.patient_notes && (
                <div>
                  <dt>Notas para la Dra. Tania</dt>
                  <dd>{appointment.patient_notes}</dd>
                </div>
              )}
            </dl>
            <p className="summary-note">
              <ShieldCheck size={14} aria-hidden="true" />{" "}
              {noPaymentRequired
                ? "La cita queda confirmada cuando la Dra. Tania revisa y confirma tu horario."
                : "La cita queda confirmada únicamente cuando la Dra. Tania verifica el pago."}
            </p>
            <div className="summary-links">
              <Link className="text-link" href="/cuenta">
                Ver mis citas <ArrowRight size={14} />
              </Link>
              <Link className="text-link" href="/#tratamientos">
                Explorar tratamientos
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
