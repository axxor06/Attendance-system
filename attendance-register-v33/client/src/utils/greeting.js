/** Time-of-day greeting in the viewer's local time. */
export function greetingFor(date = new Date()) {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening'; // evening and the small hours
}

export function firstNameOf(name, fallback = 'there') {
  const first = String(name || '').trim().split(/\s+/)[0];
  return first || fallback;
}

/** Colour tone for an attendance percentage against the institution's 75% requirement. */
export function attendanceTone(percentage) {
  const value = Number(percentage);
  if (!Number.isFinite(value)) return 'slate';
  if (value < 75) return 'clay';
  if (value < 85) return 'amber';
  return 'sage';
}

/** "09:00" style times to minutes since midnight, or null. */
export function timeToMinutes(value) {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(value || ''));
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/** done | now | upcoming for a period, from its start/end times and the current time. */
export function periodPhase(startTime, endTime, now = new Date()) {
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);
  if (start === null) return 'upcoming';
  const current = now.getHours() * 60 + now.getMinutes();
  if (end !== null && current >= end) return 'done';
  if (current >= start) return 'now';
  return 'upcoming';
}
