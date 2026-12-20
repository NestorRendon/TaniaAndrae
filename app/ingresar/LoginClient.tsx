"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  Check,
  LockKeyhole,
  ShieldCheck
} from "lucide-react";
import { isAdminRole } from "../lib/types";

type AuthMode = "login" | "signup";

export default function LoginClient({ next }: { next: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return null;
        return response.json();
      })
      .then((data) => {
        if (!active || !data?.user) return;
        if (isAdminRole(data.profile?.role)) router.replace("/admin");
        else router.replace(next);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [next, router]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setInfo("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError("Escribe tu correo y contraseña.");
      return;
    }
    if (mode === "signup") {
      if (fullName.trim().length < 2) {
        setError("Escribe tu nombre completo.");
        return;
      }
      if (phone.replace(/\D/g, "").length < 7) {
        setError("Escribe un número de WhatsApp válido.");
        return;
      }
      if (password.length < 8) {
        setError("La contraseña debe tener al menos 8 caracteres.");
        return;
      }
    }

    setBusy(true);
    try {
      const endpoint = mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload =
        mode === "signup"
          ? {
              email: cleanEmail,
              password,
              fullName: fullName.trim(),
              phone: phone.trim()
            }
          : { email: cleanEmail, password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "No se pudo continuar.");
        return;
      }

      if (data.requiresEmailConfirmation) {
        setInfo(
          "Te enviamos un correo para confirmar tu cuenta. Confírmalo y luego inicia sesión."
        );
        setMode("login");
        return;
      }

      window.dispatchEvent(new Event("auth-changed"));

      if (mode === "login" && isAdminRole(data.role)) {
        router.replace("/admin");
      } else {
        router.replace(next);
      }
    } catch {
      setError("No se pudo conectar con el servidor. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="subpage auth-page">
      <section className="section auth-section">
        <div className="container login-layout">
          <aside className="login-intro">
            <div className="kicker">Tu cuenta</div>
            <h1>
              Agenda tu cita y <em>síguela paso a paso.</em>
            </h1>
            <p>
              Con tu cuenta puedes reservar tu valoración, subir el comprobante
              de pago y consultar el estado de tu cita en cualquier momento.
            </p>
            <ul className="login-benefits">
              <li>
                <span>
                  <CalendarDays size={17} aria-hidden="true" />
                </span>
                <div>
                  <strong>Reserva en línea</strong>
                  <p>Elige servicio, ciudad, fecha y hora disponibles.</p>
                </div>
              </li>
              <li>
                <span>
                  <ShieldCheck size={17} aria-hidden="true" />
                </span>
                <div>
                  <strong>Pago seguro y verificado</strong>
                  <p>
                    Paga por Nequi o Bancolombia y sube tu comprobante. La Dra.
                    Tania confirma cada pago.
                  </p>
                </div>
              </li>
              <li>
                <span>
                  <Check size={17} aria-hidden="true" />
                </span>
                <div>
                  <strong>Todo en un solo lugar</strong>
                  <p>Consulta tus próximas citas y tu historial.</p>
                </div>
              </li>
            </ul>
            <Link className="text-link" href="/#tratamientos">
              Explorar tratamientos <ArrowRight size={14} />
            </Link>
          </aside>

          <div className="auth-card">
            <div className="auth-switch" role="tablist" aria-label="Acceso">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                className={mode === "login" ? "is-active" : ""}
                onClick={() => {
                  setMode("login");
                  setError("");
                  setInfo("");
                }}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "signup"}
                className={mode === "signup" ? "is-active" : ""}
                onClick={() => {
                  setMode("signup");
                  setError("");
                  setInfo("");
                }}
              >
                Crear cuenta
              </button>
            </div>

            <h2>
              {mode === "login" ? "Bienvenida de nuevo" : "Crea tu cuenta"}
            </h2>
            <p className="auth-card-lead">
              {mode === "login"
                ? "Ingresa con el correo y la contraseña de tu cuenta."
                : "Solo necesitas tu nombre, WhatsApp y un correo."}
            </p>

            {checking ? (
              <div className="loading-row">
                <span className="spinner" aria-hidden="true" /> Verificando
                sesión…
              </div>
            ) : (
              <form className="form-stack" onSubmit={handleSubmit}>
                {mode === "signup" && (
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

                <label className="field">
                  <span>Correo electrónico *</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="tucorreo@email.com"
                    autoComplete="email"
                    required
                  />
                </label>

                <label className="field">
                  <span>Contraseña *</span>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={
                      mode === "signup" ? "Mínimo 8 caracteres" : "Tu contraseña"
                    }
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                    minLength={mode === "signup" ? 8 : undefined}
                    required
                  />
                </label>

                {error && (
                  <p className="form-error" role="alert">
                    {error}
                  </p>
                )}
                {info && (
                  <p className="form-info" role="status">
                    {info}
                  </p>
                )}

                <button
                  type="submit"
                  className="button button-primary"
                  disabled={busy}
                >
                  {busy
                    ? "Procesando…"
                    : mode === "login"
                      ? "Iniciar sesión"
                      : "Crear mi cuenta"}
                  <ArrowRight size={16} />
                </button>

                <p className="secure-note">
                  <LockKeyhole size={14} aria-hidden="true" /> Tu contraseña se
                  guarda cifrada. Nunca compartimos tus datos.
                </p>
              </form>
            )}

            <div className="auth-card-footer">
              <span>¿Eres la Dra. Tania?</span>
              <Link href="/admin/login">Entrar al panel de administración</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
