// Same rules as the backend (deadline.util.ts).
// open   : no deadline, or now <= deadline
// late   : deadline passed, still inside the extra minutes
// closed : deadline + extra minutes passed
export function deadlineState(deadline, graceMinutes = 0, now = Date.now()) {
  if (!deadline) return { state: 'open', lateMinutes: 0, msLeft: Infinity };
  const d = new Date(deadline).getTime();
  const closesAt = d + (graceMinutes || 0) * 60000;
  if (now <= d) return { state: 'open', lateMinutes: 0, msLeft: d - now };
  if (now <= closesAt) {
    return { state: 'late', lateMinutes: Math.ceil((now - d) / 60000), msLeft: closesAt - now };
  }
  return { state: 'closed', lateMinutes: 0, msLeft: 0 };
}

export const fmtDateTime = (v) =>
  new Date(v).toLocaleString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });

export function fmtCountdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const p = (n) => String(n).padStart(2, '0');
  if (d > 0) return `${d}d ${h}h ${p(m)}m`;
  if (h > 0) return `${h}h ${p(m)}m ${p(s)}s`;
  return `${p(m)}:${p(s)}`;
}

// 85 -> "1 min 25 sec", 45 -> "45 sec", 120 -> "2 min"
export function fmtLate(totalSec) {
  const s = Math.max(0, Math.round(totalSec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m > 0 && r > 0) return `${m} min ${r} sec`;
  if (m > 0) return `${m} min`;
  return `${r} sec`;
}