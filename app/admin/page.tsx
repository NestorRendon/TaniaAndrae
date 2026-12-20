"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Clock,
  ExternalLink,
  LogOut,
  UsersRound,
  Wallet
} from "lucide-react";
import AdminAdmins from "./AdminAdmins";
import AdminAppointments from "./AdminAppointments";
import AdminAvailability from "./AdminAvailability";
import AdminServices from "./AdminServices";
import AdminSettings from "./AdminSettings";
import type { UserRole } from "../lib/types";

type Tab = "citas" | "disponibilidad" | "servicios" | "pagos" | "admins";

const tabs: Array<{
  id: Tab;
  label: string;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}> = [
  {
    id: "citas",
    label: "Citas",
    icon: <CalendarDays size={17} />,
    title: "Citas y comprobantes",
    subtitle: "Revisa pagos, confirma citas y consulta los datos de tus pacientes."
  },
  {
    id: "disponibilidad",
    label: "Disponibilidad",
    icon: <Clock size={17} />,
    title: "Disponibilidad",
    subtitle: "Define tus jornadas por ciudad, horarios y fechas bloqueadas."
  },
  {
    id: "servicios",
    label: "Servicios",
    icon: <CalendarDays size={17} />,
    title: "Servicios agendables",
    subtitle: "Edita los motivos de cita, duración, valores y seña."
  },
  {
    id: "pagos",
    label: "Pagos",
    icon: <Wallet size={17} />,
    title: "Datos de pago",
    subtitle: "Configura Nequi, Bancolombia y la seña por defecto."
  }
];

const superadminTab: (typeof tabs)[number] = {
  id: "admins",
  label: "Administradores",
  icon: <UsersRound size={17} />,
  title: "Cuentas de administración",
  subtitle: "Gestiona quién puede entrar al panel además de ti."
};

export default function AdminPage() {
  const router = useRouter();
  const [auth, setAuth] = useState<"loading" | "ok" | "denied">("loading");
  const [profileName, setProfileName] = useState("");
  const [profileRole, setProfileRole] = useState<UserRole>("admin");
  const [tab, setTab] = useState<Tab>("citas");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/me", { cache: "no-store" })
      .then(async (response) => {
        if (!active) return;
        if (!response.ok) {
          setAuth("denied");
          router.replace("/admin/login");
          return;
        }
        const data = await response.json();
        setProfileName(data.profile?.full_name || data.profile?.email || "Dra. Tania");
        setProfileRole(
          data.profile?.role === "superadmin" ? "superadmin" : "admin"
        );
        setAuth("ok");
      })
      .catch(() => {
        if (!active) return;
        setAuth("denied");
        router.replace("/admin/login");
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.dispatchEvent(new Event("auth-changed"));
    router.replace("/admin/login");
  };

  if (auth !== "ok") {
    return (
      <main className="admin-loading-page">
        <div className="loading-row">
          <span className="spinner" aria-hidden="true" />
          {auth === "loading" ? "Verificando acceso…" : "Redirigiendo…"}
        </div>
      </main>
    );
  }

  const visibleTabs =
    profileRole === "superadmin" ? [...tabs, superadminTab] : tabs;
  const activeTab = visibleTabs.find((item) => item.id === tab) ?? visibleTabs[0];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="admin-brand" href="/">
          <Image
            src="/images/isotipo.jpeg"
            alt="Dra. Tania Andrade"
            width={52}
            height={38}
            className="brand-isotipo"
          />
          <span>
            <strong>Dra. Tania Andrade</strong>
            <small>Panel de administración</small>
          </span>
        </Link>

        <nav className="admin-nav" aria-label="Panel de administración">
          {visibleTabs.map((item) => (
            <button
              key={item.id}
              type="button"
              className={tab === item.id ? "is-active" : ""}
              onClick={() => setTab(item.id)}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-footer">
          <span className="admin-user">
            <small>
              {profileRole === "superadmin" ? "Superadmin" : "Sesión iniciada"}
            </small>
            <strong>{profileName}</strong>
          </span>
          <Link className="admin-side-link" href="/" target="_blank">
            <ExternalLink size={15} /> Ver sitio
          </Link>
          <button type="button" className="admin-side-link" onClick={handleLogout}>
            <LogOut size={15} /> Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <h1>{activeTab.title}</h1>
            <p>{activeTab.subtitle}</p>
          </div>
        </header>

        <div className="admin-mobile-nav" role="tablist" aria-label="Secciones">
          {visibleTabs.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={tab === item.id ? "is-active" : ""}
              onClick={() => setTab(item.id)}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>

        <div className="admin-content">
          {tab === "citas" && <AdminAppointments />}
          {tab === "disponibilidad" && <AdminAvailability />}
          {tab === "servicios" && <AdminServices />}
          {tab === "pagos" && <AdminSettings />}
          {tab === "admins" && profileRole === "superadmin" && <AdminAdmins />}
        </div>
      </main>
    </div>
  );
}
