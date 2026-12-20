"use client";

import { useCallback, useEffect, useState } from "react";
import { Save } from "lucide-react";
import { formatCOP } from "../lib/datetime";

type SettingsForm = {
  nequi_number: string;
  nequi_holder: string;
  bancolombia_account_type: string;
  bancolombia_account_number: string;
  bancolombia_holder: string;
  bancolombia_key: string;
  default_deposit_cop: string;
  payment_instructions: string;
};

const emptyForm: SettingsForm = {
  nequi_number: "",
  nequi_holder: "",
  bancolombia_account_type: "Ahorros",
  bancolombia_account_number: "",
  bancolombia_holder: "",
  bancolombia_key: "",
  default_deposit_cop: "50000",
  payment_instructions: ""
};

export default function AdminSettings() {
  const [form, setForm] = useState<SettingsForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/settings", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "No se pudo cargar la configuración.");
      }
      const settings = data.settings ?? {};
      setForm({
        nequi_number: settings.nequi_number ?? "",
        nequi_holder: settings.nequi_holder ?? "",
        bancolombia_account_type: settings.bancolombia_account_type ?? "Ahorros",
        bancolombia_account_number: settings.bancolombia_account_number ?? "",
        bancolombia_holder: settings.bancolombia_holder ?? "",
        bancolombia_key: settings.bancolombia_key ?? "",
        default_deposit_cop: String(settings.default_deposit_cop ?? 50000),
        payment_instructions: settings.payment_instructions ?? ""
      });
      setError("");
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudo cargar la configuración."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setField = (key: keyof SettingsForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setInfo("");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setInfo("");
    setSaving(true);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          default_deposit_cop: Number(form.default_deposit_cop || 0)
        })
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "No se pudo guardar la configuración.");
        return;
      }
      setInfo("Datos de pago guardados.");
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-row">
        <span className="spinner" aria-hidden="true" /> Cargando configuración…
      </div>
    );
  }

  const depositNumber = Number(form.default_deposit_cop || 0);

  return (
    <form className="admin-stack" onSubmit={handleSubmit}>
      <p className="admin-callout">
        Estos datos solo se muestran a las pacientes que ya reservaron una cita,
        en la pantalla de pago. Verifica muy bien los números antes de guardar.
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

      <div className="admin-grid-two">
        <section className="admin-card">
          <div className="admin-card-head">
            <div>
              <h2>Nequi</h2>
              <p>Datos que verá la paciente al elegir Nequi.</p>
            </div>
          </div>
          <div className="form-stack">
            <label className="field">
              <span>Número de Nequi</span>
              <input
                type="text"
                inputMode="tel"
                value={form.nequi_number}
                onChange={(event) => setField("nequi_number", event.target.value)}
                placeholder="Ej. 310 557 8968"
                maxLength={60}
              />
            </label>
            <label className="field">
              <span>Titular de la cuenta</span>
              <input
                type="text"
                value={form.nequi_holder}
                onChange={(event) => setField("nequi_holder", event.target.value)}
                placeholder="Nombre completo del titular"
                maxLength={120}
              />
            </label>
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <div>
              <h2>Bancolombia</h2>
              <p>Datos que verá la paciente al elegir transferencia.</p>
            </div>
          </div>
          <div className="form-stack">
            <div className="form-grid two">
              <label className="field">
                <span>Tipo de cuenta</span>
                <select
                  value={form.bancolombia_account_type}
                  onChange={(event) =>
                    setField("bancolombia_account_type", event.target.value)
                  }
                >
                  <option value="Ahorros">Ahorros</option>
                  <option value="Corriente">Corriente</option>
                </select>
              </label>
              <label className="field">
                <span>Número de cuenta</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.bancolombia_account_number}
                  onChange={(event) =>
                    setField("bancolombia_account_number", event.target.value)
                  }
                  placeholder="Ej. 12345678901"
                  maxLength={60}
                />
              </label>
            </div>
            <label className="field">
              <span>Titular de la cuenta</span>
              <input
                type="text"
                value={form.bancolombia_holder}
                onChange={(event) =>
                  setField("bancolombia_holder", event.target.value)
                }
                placeholder="Nombre completo del titular"
                maxLength={120}
              />
            </label>
            <label className="field">
              <span>Llave / Bre-B (opcional)</span>
              <input
                type="text"
                value={form.bancolombia_key}
                onChange={(event) => setField("bancolombia_key", event.target.value)}
                placeholder="Ej. 3105578968 o llave alfanumérica"
                maxLength={120}
              />
            </label>
          </div>
        </section>
      </div>

      <section className="admin-card">
        <div className="admin-card-head">
          <div>
            <h2>Seña e indicaciones</h2>
            <p>
              La seña por defecto aplica a los servicios que no tengan una seña
              propia.
            </p>
          </div>
        </div>
        <div className="form-stack">
          <label className="field admin-deposit-field">
            <span>Seña por defecto (COP)</span>
            <input
              type="number"
              min={0}
              step={1000}
              value={form.default_deposit_cop}
              onChange={(event) =>
                setField("default_deposit_cop", event.target.value)
              }
              required
            />
            <small className="field-hint">
              Equivale a {Number.isFinite(depositNumber) ? formatCOP(depositNumber) : "$0"}.
              Escribe 0 si no quieres pedir seña por defecto.
            </small>
          </label>

          <label className="field">
            <span>Indicaciones adicionales de pago (opcional)</span>
            <textarea
              value={form.payment_instructions}
              onChange={(event) =>
                setField("payment_instructions", event.target.value)
              }
              rows={4}
              maxLength={1000}
              placeholder="Ej. Si transfieres desde otro banco, usa la llave Bre-B. Envía el comprobante por WhatsApp después de subirlo."
            />
          </label>
        </div>
      </section>

      <div className="admin-save-row">
        <button
          type="submit"
          className="button button-primary"
          disabled={saving}
        >
          <Save size={16} /> {saving ? "Guardando…" : "Guardar datos de pago"}
        </button>
      </div>
    </form>
  );
}
