export const BOGOTA_TZ = "America/Bogota";
export const MIN_LEAD_MINUTES = 120;

export const WEEKDAYS = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado"
];

export const WEEKDAYS_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

export function timeToMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

export function minutesToTime(totalMinutes: number) {
  const minutesInDay = 24 * 60;
  const normalized = ((totalMinutes % minutesInDay) + minutesInDay) % minutesInDay;
  const hours = Math.floor(normalized / 60);
  const minutes = normalized % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function normalizeTime(value: string) {
  return value.slice(0, 5);
}

export function addDays(dateStr: string, days: number) {
  const date = new Date(`${dateStr}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function getWeekday(dateStr: string) {
  return new Date(`${dateStr}T12:00:00Z`).getUTCDay();
}

export function getBogotaNow() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BOGOTA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  }).formatToParts(new Date());

  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "00";

  const date = `${read("year")}-${read("month")}-${read("day")}`;
  const time = `${read("hour")}:${read("minute")}`;

  return {
    date,
    time,
    minutes: timeToMinutes(time),
    iso: new Date().toISOString()
  };
}

export function formatDateLong(dateStr: string) {
  const formatted = new Intl.DateTimeFormat("es-CO", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(`${dateStr}T12:00:00Z`));

  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatDateShort(dateStr: string) {
  return new Intl.DateTimeFormat("es-CO", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short"
  })
    .format(new Date(`${dateStr}T12:00:00Z`))
    .replace(".", "");
}

export function formatDateNumeric(dateStr: string) {
  const [year, month, day] = dateStr.split("-");
  return `${day}/${month}/${year}`;
}

export function formatTime(value: string) {
  const [hours, minutes] = normalizeTime(value).split(":").map(Number);
  const suffix = hours < 12 ? "a. m." : "p. m.";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

export function formatCOP(value: number | null | undefined) {
  if (value === null || value === undefined) return "Por confirmar";
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0
  }).format(value);
}

export function isPastDate(dateStr: string) {
  return dateStr < getBogotaNow().date;
}

export function buildGoogleCalendarUrl(input: {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  details?: string;
  location?: string;
}) {
  const start = new Date(
    `${input.date}T${normalizeTime(input.startTime)}:00-05:00`
  );
  const end = new Date(`${input.date}T${normalizeTime(input.endTime)}:00-05:00`);
  const toParam = (date: Date) =>
    date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: input.title,
    dates: `${toParam(start)}/${toParam(end)}`,
    details: input.details ?? "",
    location: input.location ?? ""
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
