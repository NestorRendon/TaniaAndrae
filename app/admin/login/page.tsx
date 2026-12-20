"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, LockKeyhole } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/me", { cache: "no-store" })
      .then((response) => {
        if (active && response.ok) router.replace("/admin");
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Escribe tu correo y contraseña.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          admin: true
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "No se pudo iniciar sesión.");
        return;
      }
      window.dispatchEvent(new Event("auth-changed"));
      router.replace("/admin");
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="admin-auth-page">
      <div className="admin-auth-glow" aria-hidden="true" />
      <div className="admin-auth-card">
        <Link className="brand admin-auth-brand" href="/">
          <Image
            src="/images/isotipo.jpeg"
            alt="Dra. Tania Andrade"
            width={56}
            height={42}
            className="brand-isotipo"
          />
          <span className="brand-copy">
            <strong>Dra. Tania Andrade</strong>
            <small>Panel de administración</small>
          </span>
        </Link>

        <div className="admin-auth-copy">
          <span className="admin-lock" aria-hidden="true">
            <LockKeyhole size={20} />
          </span>
          <h1>Acceso privado</h1>
          <p>
            Ingresa con tu cuenta de administradora para ver citas, comprobantes
            y disponibilidad.
          </p>
        </div>

        {checking ? (
          <div className="loading-row">
            <span className="spinner" aria-hidden="true" /> Verificando sesión…
          </div>
        ) : (
          <form className="form-stack" onSubmit={handleSubmit}>
            <label className="field">
              <span>Correo electrónico</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="doctorataniaandrade@gmail.com"
                autoComplete="email"
                required
              />
            </label>
            <label className="field">
              <span>Contraseña</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Tu contraseña"
                autoComplete="current-password"
                required
              />
            </label>

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="button button-primary"
              disabled={busy}
            >
              {busy ? "Ingresando…" : "Entrar al panel"} <ArrowRight size={16} />
            </button>
          </form>
        )}

        <Link className="admin-back-link" href="/">
          <ArrowLeft size={14} /> Volver al sitio
        </Link>
      </div>
    </main>
  );
}
