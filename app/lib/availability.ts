import type { AppointmentStatus, AvailabilityRule } from "./types";
import {
  MIN_LEAD_MINUTES,
  formatTime,
  getWeekday,
  minutesToTime,
  normalizeTime,
  timeToMinutes
} from "./datetime";

export type AppointmentBlock = {
  start_time: string;
  end_time: string;
  status: AppointmentStatus;
};

export type SlotOption = {
  time: string;
  endTime: string;
  label: string;
};

export function isBlockingAppointment(appointment: AppointmentBlock) {
  return (
    appointment.status === "pending_confirmation" ||
    appointment.status === "confirmed"
  );
}

export function buildSlotsForDay(input: {
  date: string;
  rules: AvailabilityRule[];
  serviceDuration: number;
  appointments: AppointmentBlock[];
  now: { date: string; minutes: number };
}): SlotOption[] {
  const { date, rules, serviceDuration, appointments, now } = input;

  if (date < now.date) return [];

  const weekday = getWeekday(date);
  const minStart =
    date === now.date ? now.minutes + MIN_LEAD_MINUTES : -1;
  const blocking = appointments.filter(isBlockingAppointment);

  const slots = new Map<string, SlotOption>();

  for (const rule of rules) {
    if (!rule.active || rule.weekday !== weekday) continue;

    const windowStart = timeToMinutes(rule.start_time);
    const windowEnd = timeToMinutes(rule.end_time);
    const step = rule.slot_minutes;

    for (let start = windowStart; start + serviceDuration <= windowEnd; start += step) {
      if (start < minStart) continue;

      const time = minutesToTime(start);
      const endTime = minutesToTime(start + serviceDuration);

      if (slots.has(time)) continue;

      const overlaps = blocking.some((appointment) => {
        const appointmentStart = normalizeTime(appointment.start_time);
        const appointmentEnd = normalizeTime(appointment.end_time);
        return appointmentStart < endTime && appointmentEnd > time;
      });

      if (overlaps) continue;

      slots.set(time, { time, endTime, label: formatTime(time) });
    }
  }

  return Array.from(slots.values()).sort((a, b) => a.time.localeCompare(b.time));
}
