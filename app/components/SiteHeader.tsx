"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { WHATSAPP_URL } from "../lib/links";

const links = [
  { href: "#sobre-mi", label: "Sobre mí" },
  { href: "#tratamientos", label: "Tratamientos" },
  { href: "#resultados", label: "Resultados" },
  { href: "#enfoque", label: "Mi enfoque" },
  { href: "#ubicacion", label: "Ubicación" },
  { href: "#preguntas", label: "Preguntas" }
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);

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

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <a
            className="brand"
            href="#inicio"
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
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <a
              className="header-cta"
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
            >
              Agendar valoración <ArrowUpRight size={14} />
            </a>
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
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              tabIndex={open ? 0 : -1}
            >
              {link.label}
            </a>
          ))}
          <a
            className="button button-primary mobile-cta"
            href={WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            onClick={() => setOpen(false)}
            tabIndex={open ? 0 : -1}
          >
            Agendar valoración <ArrowUpRight size={16} />
          </a>
        </nav>
      </div>
    </>
  );
}
