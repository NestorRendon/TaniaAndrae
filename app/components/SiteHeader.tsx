"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, UserRound, X } from "lucide-react";
import { isAdminRole } from "../lib/types";

const links = [
  { hash: "#sobre-mi", label: "Sobre mí" },
  { hash: "#tratamientos", label: "Tratamientos" },
  { hash: "#resultados", label: "Resultados" },
  { hash: "#enfoque", label: "Mi enfoque" },
  { hash: "#ubicacion", label: "Ubicación" },
  { hash: "#preguntas", label: "Preguntas" }
];

type AuthState = "loading" | "guest" | "patient" | "admin";

export default function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [open, setOpen] = useState(false);
  const [authState, setAuthState] = useState<AuthState>("loading");

  const loadAuth = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (!response.ok) {
        setAuthState("guest");
        return;
      }
      const data = await response.json();
      if (isAdminRole(data.profile?.role)) setAuthState("admin");
      else if (data.user) setAuthState("patient");
      else setAuthState("guest");
    } catch {
      setAuthState("guest");
    }
  }, []);

  useEffect(() => {
    loadAuth();
    window.addEventListener("auth-changed", loadAuth);
    return () => window.removeEventListener("auth-changed", loadAuth);
  }, [loadAuth]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const accountHref =
    authState === "admin"
      ? "/admin"
      : authState === "patient"
        ? "/cuenta"
        : "/ingresar";
  const accountLabel =
    authState === "admin"
      ? "Panel Tania"
      : authState === "patient"
        ? "Mi cuenta"
        : "Ingresar";

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <a
            className="brand"
            href={isHome ? "#inicio" : "/"}
            aria-label="Dra. Tania Andrade, inicio"
            onClick={() => setOpen(false)}
          >
            <Image
              src="/images/isotipo.jpeg"
              alt=""
              width={56}
              height={42}
              className="brand-isotipo"
              priority
            />
            <span className="brand-copy">
              <strong>Dra. Tania Andrade</strong>
              <small>Medicina estética, nutrición y antienvejecimiento</small>
            </span>
          </a>

          <nav className="desktop-nav" aria-label="Navegación principal">
            {links.map((link) => (
              <a
                key={link.hash}
                href={isHome ? link.hash : `/${link.hash}`}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <Link
              className="header-account"
              href={accountHref}
              aria-label={accountLabel}
            >
              <UserRound size={15} aria-hidden="true" />
              <span>{accountLabel}</span>
            </Link>
            <Link className="header-cta" href="/agendar">
              Agendar cita <ArrowUpRight size={14} />
            </Link>
            <button
              type="button"
              className="menu-toggle"
              aria-label={open ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </header>

      <div
        id="mobile-nav"
        className={`mobile-nav ${open ? "is-open" : ""}`}
        aria-hidden={!open}
      >
        <nav aria-label="Navegación móvil">
          {links.map((link) => (
            <a
              key={link.hash}
              href={isHome ? link.hash : `/${link.hash}`}
              onClick={() => setOpen(false)}
              tabIndex={open ? 0 : -1}
            >
              {link.label}
            </a>
          ))}
          <Link
            href="/agendar"
            className="button button-primary mobile-cta"
            onClick={() => setOpen(false)}
            tabIndex={open ? 0 : -1}
          >
            Agendar cita <ArrowUpRight size={16} />
          </Link>
          <Link
            href={accountHref}
            className="mobile-account"
            onClick={() => setOpen(false)}
            tabIndex={open ? 0 : -1}
          >
            <UserRound size={17} aria-hidden="true" />
            {accountLabel}
          </Link>
        </nav>
      </div>
    </>
  );
}
