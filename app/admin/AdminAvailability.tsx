"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarOff, Plus, Trash2 } from "lucide-react";
import {
  WEEKDAYS,
  formatDateLong,
  formatTime,
  timeToMinutes
} from "../lib/datetime";
import { CITIES } from "../lib/links";
import type { AvailabilityRule, BlockedDate } from "../lib/types";

const SLOT_OPTIONS = [30, 45, 60, 90, 120];

export default function AdminAvailability() {
  const [rules, setRules] = useState<AvailabilityRule[]>([]);
  const [blocks, setBlocks] = useState<BlockedDate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState("");

  const [ruleCity, setRuleCity] = useState<string>(CITIES[0]);
  const [weekday, setWeekday] = useState("1");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("12:00");
  const [slotMinutes, setSlotMinutes] = useState("60");

  const [blockDate, setBlockDate] = useState("");
  const [blockCity, setBlockCity] = useState("");
  const [blockReason, setBlockReason] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/availability", {
        cache: "no-store"
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "No se pudo cargar la disponibilidad.");
      }
      setRules((data.rules ?? []) as AvailabilityRule[]);
      setBlocks((data.blocks ?? []) as BlockedDate[]);
      setError("");
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "No se pudo cargar la disponibilidad."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cities = useMemo(() => {
    const set = new Set<string>([...CITIES, ...rules.map((rule) => rule.city)]);
    return Array.from(set);
  }, [rules]);

  const addRule = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setInfo("");
    if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
      setError("La hora de inicio debe ser menor que la hora de fin.");
      return;
    }
    setBusy("rule");
    try {
      const response = await fetch("/api/admin/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "rule",
          city: ruleCity,
          weekday: Number(weekday),
          start_time: startTime,
          end_time: endTime,
          slot_minutes: Number(slotMinutes)
        })
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "No se pudo agregar el horario.");
        return;
      }
      setRules((current) => [...current, data.rule as AvailabilityRule]);
      setInfo("Horario agregado.");
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setBusy("");
    }
  };

  const addBlock = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setInfo("");
    if (!blockDate) {
      setError("Selecciona la fecha a bloquear.");
      return;
    }
    setBusy("block");
    try {
      const response = await fetch("/api/admin/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "block",
          blocked_date: blockDate,
          city: blockCity || null,
          reason: blockReason.trim()
        })
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "No se pudo bloquear la fecha.");
        return;
      }
      setBlocks((current) =>
        [...current, data.block as BlockedDate].sort((a, b) =>
          a.blocked_date.localeCompare(b.blocked_date)
        )
      );
      setBlockDate("");
      setBlockReason("");
      setInfo("Fecha bloqueada.");
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setBusy("");
    }
  };

  const removeItem = async (kind: "rule" | "block", id: string) => {
    const confirmed = window.confirm(
      kind === "rule"
        ? "¿Eliminar este horario semanal?"
        : "¿Desbloquear esta fecha?"
    );
    if (!confirmed) return;
    setError("");
    setInfo("");
    setBusy(`${kind}-${id}`);
    try {
      const response = await fetch(
        `/api/admin/availability?id=${encodeURIComponent(id)}&kind=${kind}`,
        { method: "DELETE" }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "No se pudo eliminar.");
        return;
      }
      if (kind === "rule") {
        setRules((current) => current.filter((rule) => rule.id !== id));
        setInfo("Horario eliminado.");
      } else {
        setBlocks((current) => current.filter((block) => block.id !== id));
        setInfo("Fecha desbloqueada.");
      }
    } catch {
      setError("No se pudo conectar con el servidor.");
    } finally {
      setBusy("");
    }
  };

  if (loading) {
    return (
      <div className="loading-row">
        <span className="spinner" aria-hidden="true" /> Cargando
        disponibilidad…
      </div>
    );
  }

  return (
    <div className="admin-stack">
      <p className="admin-callout">
        La agenda viene con un horario inicial de ejemplo (lunes a viernes, 9:00
        a. m. a 12:00 m. y 2:00 a 5:00 p. m. en las tres ciudades). Ajusta,
        elimina o reemplaza estos horarios según las jornadas reales de la Dra.
        Tania antes de compartir la agenda con pacientes.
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
              <h2>Horario semanal</h2>
              <p>
                Cada horario se repite cada semana en la ciudad elegida. Los
                turnos se generan según el intervalo.
              </p>
            </div>
          </div>

          <form className="admin-form" onSubmit={addRule}>
            <div className="form-grid two">
              <label className="field">
                <span>Ciudad</span>
                <select
                  value={ruleCity}
                  onChange={(event) => setRuleCity(event.target.value)}
                >
                  {CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Día</span>
                <select
                  value={weekday}
                  onChange={(event) => setWeekday(event.target.value)}
                >
                  {WEEKDAYS.map((day, index) => (
                    <option key={day} value={index}>
                      {day}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Hora de inicio</span>
                <input
                  type="time"
                  value={startTime}
                  onChange={(event) => setStartTime(event.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Hora de fin</span>
                <input
                  type="time"
                  value={endTime}
                  onChange={(event) => setEndTime(event.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Turnos cada</span>
                <select
                  value={slotMinutes}
                  onChange={(event) => setSlotMinutes(event.target.value)}
                >
                  {SLOT_OPTIONS.map((minutes) => (
                    <option key={minutes} value={minutes}>
                      {minutes} minutos
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button
              type="submit"
              className="button button-primary button-sm"
              disabled={busy === "rule"}
            >
              <Plus size={15} />{" "}
              {busy === "rule" ? "Agregando…" : "Agregar horario"}
            </button>
          </form>

          <div className="admin-rule-groups">
            {cities.map((city) => {
              const cityRules = rules
                .filter((rule) => rule.city === city)
                .sort(
                  (a, b) =>
                    a.weekday - b.weekday ||
                    a.start_time.localeCompare(b.start_time)
                );
              return (
                <div className="admin-rule-group" key={city}>
                  <h3>{city}</h3>
                  {cityRules.length === 0 ? (
                    <p className="muted-note">
                      Sin horarios configurados en esta ciudad.
                    </p>
                  ) : (
                    <ul className="admin-rule-list">
                      {cityRules.map((rule) => (
                        <li key={rule.id}>
                          <span>
                            <strong>{WEEKDAYS[rule.weekday]}</strong>
                            <small>
                              {formatTime(rule.start_time)} –{" "}
                              {formatTime(rule.end_time)} · turnos de{" "}
                              {rule.slot_minutes} min
                            </small>
                          </span>
                          <button
                            type="button"
                            className="admin-trash"
                            onClick={() => removeItem("rule", rule.id)}
                            disabled={busy === `rule-${rule.id}`}
                            aria-label={`Eliminar horario de ${WEEKDAYS[rule.weekday]} en ${city}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card-head">
            <div>
              <h2>Fechas bloqueadas</h2>
              <p>
                Bloquea días completos o jornadas específicas. Una fecha
                bloqueada no muestra horarios a las pacientes.
              </p>
            </div>
          </div>

          <form className="admin-form" onSubmit={addBlock}>
            <div className="form-grid two">
              <label className="field">
                <span>Fecha</span>
                <input
                  type="date"
                  value={blockDate}
                  onChange={(event) => setBlockDate(event.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Ciudad (opcional)</span>
                <select
                  value={blockCity}
                  onChange={(event) => setBlockCity(event.target.value)}
                >
                  <option value="">Todas las ciudades</option>
                  {CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              <span>Motivo (opcional)</span>
              <input
                type="text"
                value={blockReason}
                onChange={(event) => setBlockReason(event.target.value)}
                placeholder="Ej. Congreso, viaje, día festivo"
                maxLength={200}
              />
            </label>
            <button
              type="submit"
              className="button button-primary button-sm"
              disabled={busy === "block"}
            >
              <CalendarOff size={15} />{" "}
              {busy === "block" ? "Bloqueando…" : "Bloquear fecha"}
            </button>
          </form>

          {blocks.length === 0 ? (
            <p className="muted-note">
              No hay fechas bloqueadas. Toda la disponibilidad semanal está
              activa.
            </p>
          ) : (
            <ul className="admin-block-list">
              {blocks.map((block) => (
                <li key={block.id}>
                  <span>
                    <strong>{formatDateLong(block.blocked_date)}</strong>
                    <small>
                      {block.city || "Todas las ciudades"}
                      {block.reason ? ` · ${block.reason}` : ""}
                    </small>
                  </span>
                  <button
                    type="button"
                    className="admin-trash"
                    onClick={() => removeItem("block", block.id)}
                    disabled={busy === `block-${block.id}`}
                    aria-label={`Desbloquear ${block.blocked_date}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
