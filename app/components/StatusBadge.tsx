import { STATUS_LABELS, type AppointmentStatus } from "../lib/types";

export default function StatusBadge({ status }: { status: AppointmentStatus }) {
  return (
    <span className={`status-badge status-${status}`}>
      <span className="status-dot" aria-hidden="true" />
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
