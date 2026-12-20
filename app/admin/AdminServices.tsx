"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Save } from "lucide-react";
import type { Service } from "../lib/types";

type Draft = {
  name: string;
  category: string;
  description: string;
  duration_minutes: string;
  price_cop: string;
  deposit_cop: string;
  sort_order: string;
  active: boolean;
};

function draftFromService(service: Service): Draft {
  return {
    name: service.name ?? "",
    category: service.category ?? "",
    description: service.description ?? "",
    duration_minutes: String(service.duration_minutes ?? 45),
    price_cop:
      service.price_cop === null || service.price_cop === undefined
        ? ""
        : String(service.price_cop),
    deposit_cop:
      service.deposit_cop === null || service.deposit_cop === undefined
        ? ""
        : String(service.deposit_cop),
    sort_order: String(service.sort_order ?? 0),
    active: service.active
  };
}

const emptyDraft: Draft = {
  name: "",
  category: "",
  description: "",
  duration_minutes: "45",
  price_cop: "",
  deposit_cop: "",
  sort_order: "",
  active: true
};

function ServiceEditor({
  service,
  onUpdated
}: {
  service: Service;
  onUpdated: (service: Service) => void;
}) {
  const [draft, setDraft] = useState<Draft>(() => draftFromService(service));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const setField = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setSaved(false);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSaved(false);

    if (draft.name.trim().length < 3) {
      setError("El nombre debe tener al menos 3 caracteres.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: service.id,
          name: draft.name,
          category: draft.category,
          description: draft.description,
          duration_minutes: Number(draft.duration_minutes),
          price_cop: draft.price_cop.trim() === "" ? null : Number(draft.price_cop),
          deposit_cop:
            draft.deposit_cop.trim() === "" ? null : Number(draft.deposit_cop),
          sort_order: Number(draft.sort_order || 0),
          active: draft.active
        })
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "No se pudo guardar el servicio.");
        return;
      }
      const updated = data.service as Service;
      onUpdated(updated);
      setDraft(draftFromService(updated));
      setSaved(true);
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      className={`admin-service ${draft.active ? "" : "is-inactive"}`}
      onSubmit={handleSubmit}
    >
      <div className="admin-service-head">
        <div>
          <h3>{draft.name || "Servicio sin nombre"}</h3>
          <span>{draft.category || "Sin categoría"}</span>
        </div>
        <label className="admin-toggle">
          <input
            type="checkbox"
            checked={draft.active}
            onChange={(event) => setField("active", event.target.checked)}
          />
          <span>{draft.active ? "Visible para pacientes" : "Oculto"}</span>
        </label>
      </div>

      <div className="form-grid two">
        <label className="field">
          <span>Nombre del servicio</span>
          <input
            type="text"
            value={draft.name}
            onChange={(event) => setField("name", event.target.value)}
            maxLength={120}
            required
          />
        </label>
        <label className="field">
          <span>Categoría</span>
          <input
            type="text"
            value={draft.category}
            onChange={(event) => setField("category", event.target.value)}
            placeholder="Ej. Armonización facial"
            maxLength={80}
          />
        </label>
      </div>

      <label className="field">
        <span>Descripción para la paciente</span>
        <textarea
          value={draft.description}
          onChange={(event) => setField("description", event.target.value)}
          rows={2}
          maxLength={700}
        />
      </label>

      <div className="form-grid four">
        <label className="field">
          <span>Duración (min)</span>
          <input
            type="number"
            min={10}
            max={240}
            step={5}
            value={draft.duration_minutes}
            onChange={(event) =>
              setField("duration_minutes", event.target.value)
            }
            required
          />
        </label>
        <label className="field">
          <span>Precio (COP)</span>
          <input
            type="number"
            min={0}
            step={1000}
            value={draft.price_cop}
            onChange={(event) => setField("price_cop", event.target.value)}
            placeholder="Opcional"
          />
        </label>
        <label className="field">
          <span>Seña (COP)</span>
          <input
            type="number"
            min={0}
            step={1000}
            value={draft.deposit_cop}
            onChange={(event) => setField("deposit_cop", event.target.value)}
            placeholder="Por defecto"
          />
        </label>
        <label className="field">
          <span>Orden</span>
          <input
            type="number"
            min={0}
            step={1}
            value={draft.sort_order}
            onChange={(event) => setField("sort_order", event.target.value)}
          />
        </label>
      </div>

      <p className="field-hint">
        Si dejas la seña vacía, se usa la seña por defecto configurada en
        «Pagos». Escribe 0 para que este servicio no requiera seña en línea: la
        cita quedará pendiente de tu confirmación.
      </p>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="admin-service-actions">
        <button
          type="submit"
          className="button button-primary button-sm"
          disabled={saving}
        >
          <Save size={15} /> {saving ? "Guardando…" : "Guardar cambios"}
        </button>
        {saved && <span className="form-saved">Cambios guardados</span>}
      </div>
    </form>
  );
}

export default function AdminServices() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [creating, setCreating] = useState(false);
  const [newDraft, setNewDraft] = useState<Draft>(emptyDraft);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/services", {
        cache: "no-store"
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "No se pudieron cargar los servicios.");
      }
      setServices((data.services ?? []) as Service[]);
      setError("");
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudieron cargar los servicios."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const nextSortOrder =
    services.reduce((max, service) => Math.max(max, service.sort_order ?? 0), 0) + 1;

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setInfo("");
    if (newDraft.name.trim().length < 3) {
      setError("Escribe el nombre del nuevo servicio.");
      return;
    }
    setCreating(true);
    try {
      const response = await fetch("/api/admin/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newDraft.name,
          category: newDraft.category,
          description: newDraft.description,
          duration_minutes: Number(newDraft.duration_minutes),
          price_cop:
            newDraft.price_cop.trim() === "" ? null : Number(newDraft.price_cop),
          deposit_cop:
            newDraft.deposit_cop.trim() === ""
              ? null
              : Number(newDraft.deposit_cop),
          sort_order:
            newDraft.sort_order.trim() === ""
              ? nextSortOrder
              : Number(newDraft.sort_order),
          active: newDraft.active
        })
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "No se pudo crear el servicio.");
        return;
      }
      setServices((current) => [...current, data.service as Service]);
      setNewDraft(emptyDraft);
      setInfo("Servicio creado.");
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setCreating(false);
    }
  };

  const handleUpdated = (updated: Service) => {
    setServices((current) =>
      current.map((service) =>
        service.id === updated.id ? updated : service
      )
    );
  };

  if (loading) {
    return (
      <div className="loading-row">
        <span className="spinner" aria-hidden="true" /> Cargando servicios…
      </div>
    );
  }

  return (
    <div className="admin-stack">
      <p className="admin-callout">
        Estos son los motivos de cita que aparecen en la agenda en línea. Los
        tratamientos del catálogo público se editan en el código del sitio; aquí
        controlas lo que una paciente puede reservar, su duración y la seña.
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

      <div className="admin-service-list">
        {services.map((service) => (
          <ServiceEditor
            key={service.id}
            service={service}
            onUpdated={handleUpdated}
          />
        ))}
      </div>

      <form className="admin-card admin-new-service" onSubmit={handleCreate}>
        <div className="admin-card-head">
          <div>
            <h2>Agregar servicio</h2>
            <p>Crea un nuevo motivo de cita para la agenda en línea.</p>
          </div>
        </div>

        <div className="form-grid two">
          <label className="field">
            <span>Nombre del servicio *</span>
            <input
              type="text"
              value={newDraft.name}
              onChange={(event) =>
                setNewDraft((current) => ({
                  ...current,
                  name: event.target.value
                }))
              }
              placeholder="Ej. Valoración de seguimiento"
              maxLength={120}
              required
            />
          </label>
          <label className="field">
            <span>Categoría</span>
            <input
              type="text"
              value={newDraft.category}
              onChange={(event) =>
                setNewDraft((current) => ({
                  ...current,
                  category: event.target.value
                }))
              }
              placeholder="Ej. Seguimiento"
              maxLength={80}
            />
          </label>
        </div>

        <label className="field">
          <span>Descripción para la paciente</span>
          <textarea
            value={newDraft.description}
            onChange={(event) =>
              setNewDraft((current) => ({
                ...current,
                description: event.target.value
              }))
            }
            rows={2}
            maxLength={700}
            placeholder="Explica brevemente en qué consiste esta cita."
          />
        </label>

        <div className="form-grid four">
          <label className="field">
            <span>Duración (min) *</span>
            <input
              type="number"
              min={10}
              max={240}
              step={5}
              value={newDraft.duration_minutes}
              onChange={(event) =>
                setNewDraft((current) => ({
                  ...current,
                  duration_minutes: event.target.value
                }))
              }
              required
            />
          </label>
          <label className="field">
            <span>Precio (COP)</span>
            <input
              type="number"
              min={0}
              step={1000}
              value={newDraft.price_cop}
              onChange={(event) =>
                setNewDraft((current) => ({
                  ...current,
                  price_cop: event.target.value
                }))
              }
              placeholder="Opcional"
            />
          </label>
          <label className="field">
            <span>Seña (COP)</span>
            <input
              type="number"
              min={0}
              step={1000}
              value={newDraft.deposit_cop}
              onChange={(event) =>
                setNewDraft((current) => ({
                  ...current,
                  deposit_cop: event.target.value
                }))
              }
              placeholder="Por defecto"
            />
          </label>
          <label className="field">
            <span>Orden</span>
            <input
              type="number"
              min={0}
              step={1}
              value={newDraft.sort_order}
              onChange={(event) =>
                setNewDraft((current) => ({
                  ...current,
                  sort_order: event.target.value
                }))
              }
              placeholder={String(nextSortOrder)}
            />
          </label>
        </div>

        <div className="admin-service-actions">
          <button
            type="submit"
            className="button button-primary button-sm"
            disabled={creating}
          >
            <Plus size={15} />{" "}
            {creating ? "Creando…" : "Crear servicio"}
          </button>
        </div>
      </form>
    </div>
  );
}
