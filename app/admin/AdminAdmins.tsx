"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, ShieldCheck, UserCheck, UserMinus } from "lucide-react";
import type { UserRole } from "../lib/types";

type AdminProfile = {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  created_at: string | null;
};

const ROLE_LABELS: Record<UserRole, string> = {
  patient: "Paciente",
  admin: "Admin",
  superadmin: "Superadmin"
};

function formatCreated(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "America/Bogota"
  });
}

export default function AdminAdmins() {
  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "admins" | "patients">(
    "all"
  );
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/admins", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || "No se pudieron cargar las cuentas.");
      }
      setProfiles(data.profiles ?? []);
      setError("");
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar las cuentas."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    let admins = 0;
    let patients = 0;
    for (const profile of profiles) {
      if (profile.role === "admin" || profile.role === "superadmin") admins += 1;
      if (profile.role === "patient") patients += 1;
    }
    return { all: profiles.length, admins, patients };
  }, [profiles]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const priority: Record<UserRole, number> = {
      superadmin: 0,
      admin: 1,
      patient: 2
    };

    return profiles
      .filter((profile) => {
        if (roleFilter === "admins") {
          if (profile.role !== "admin" && profile.role !== "superadmin") {
            return false;
          }
        }
        if (roleFilter === "patients" && profile.role !== "patient") {
          return false;
        }
        if (!needle) return true;
        return [profile.full_name, profile.email, profile.phone]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(needle));
      })
      .sort((a, b) => priority[a.role] - priority[b.role]);
  }, [profiles, query, roleFilter]);

  const changeRole = async (profile: AdminProfile, role: "admin" | "patient") => {
    if (role === "patient") {
      const name = profile.full_name || profile.email || "esta cuenta";
      if (
        !window.confirm(
          `¿Quitar el acceso al panel a ${name}? La cuenta seguirá existiendo como paciente.`
        )
      ) {
        return;
      }
    }

    setBusyId(profile.id);
    setError("");
    setInfo("");
    try {
      const response = await fetch(`/api/admin/admins/${profile.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "No se pudo actualizar la cuenta.");
        return;
      }
      const updated = data.profile as AdminProfile;
      setProfiles((current) =>
        current.map((item) => (item.id === updated.id ? updated : item))
      );
      const label = updated.full_name || updated.email || "La cuenta";
      setInfo(
        role === "admin"
          ? `${label} ahora tiene acceso al panel de administración.`
          : `${label} ya no tiene acceso al panel.`
      );
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setBusyId("");
    }
  };

  if (loading) {
    return (
      <div className="loading-row">
        <span className="spinner" aria-hidden="true" /> Cargando cuentas…
      </div>
    );
  }

  return (
    <div className="admin-stack">
      <p className="admin-callout">
        <ShieldCheck size={15} aria-hidden="true" /> Solo el superadmin ve esta
        sección. Desde aquí puedes dar acceso al panel a otra persona o
        quitárselo; su cuenta de paciente se conserva. El rol superadmin solo se
        cambia en Supabase.
      </p>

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

      <div className="admin-toolbar">
        <div className="admin-filter-row">
          {(
            [
              ["all", "Todas", counts.all],
              ["admins", "Administración", counts.admins],
              ["patients", "Pacientes", counts.patients]
            ] as const
          ).map(([id, label, count]) => (
            <button
              key={id}
              type="button"
              className={`admin-filter ${roleFilter === id ? "is-active" : ""}`}
              onClick={() => setRoleFilter(id)}
            >
              {label} <span>{count}</span>
            </button>
          ))}
        </div>
        <div className="admin-toolbar-right">
          <label className="admin-search admin-search-with-icon">
            <Search size={14} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar nombre, correo o teléfono"
              aria-label="Buscar cuentas"
            />
          </label>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="admin-empty">
          No hay cuentas que coincidan con la búsqueda.
        </div>
      ) : (
        <div className="admin-user-list">
          {filtered.map((profile) => {
            const busy = busyId === profile.id;
            return (
              <article
                key={profile.id}
                className={`admin-user-card role-${profile.role}`}
              >
                <div className="admin-user-main">
                  <div className="admin-user-title">
                    <h3>{profile.full_name || "Sin nombre"}</h3>
                    <span className={`admin-role-pill is-${profile.role}`}>
                      {ROLE_LABELS[profile.role]}
                    </span>
                  </div>
                  <p>{profile.email || "Sin correo"}</p>
                  <small>
                    {profile.phone ? `WhatsApp: ${profile.phone}` : "Sin teléfono"}
                    {formatCreated(profile.created_at)
                      ? ` · Registro: ${formatCreated(profile.created_at)}`
                      : ""}
                  </small>
                </div>

                <div className="admin-user-actions">
                  {profile.role === "patient" && (
                    <button
                      type="button"
                      className="button button-primary button-sm"
                      onClick={() => changeRole(profile, "admin")}
                      disabled={busy}
                    >
                      <UserCheck size={15} />
                      {busy ? "Actualizando…" : "Dar acceso admin"}
                    </button>
                  )}
                  {profile.role === "admin" && (
                    <button
                      type="button"
                      className="button button-outline button-sm"
                      onClick={() => changeRole(profile, "patient")}
                      disabled={busy}
                    >
                      <UserMinus size={15} />
                      {busy ? "Actualizando…" : "Quitar admin"}
                    </button>
                  )}
                  {profile.role === "superadmin" && (
                    <span className="admin-user-locked">
                      Acceso total · solo se cambia en Supabase
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
