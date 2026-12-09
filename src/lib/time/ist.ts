/**
 * Authoritative IST (Asia/Kolkata, UTC+05:30) Scheduling & Countdown Utilities
 */

const IST_TIMEZONE = 'Asia/Kolkata';

export function parseIstTimeParts(timeInput?: string | null): { hours: number; minutes: number } | null {
  if (!timeInput || typeof timeInput !== 'string') return null;

  const cleaned = timeInput
    .replace(/\bIST\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return null;

  // 12-hour format: e.g. "11:30 AM", "4:30 PM", "12:00 am", "9 PM"
  const amPmMatch = cleaned.match(/^(\d{1,2})(?:[:.](\d{1,2}))?(?::\d{1,2})?\s*(AM|PM)$/i);
  if (amPmMatch) {
    let hours = parseInt(amPmMatch[1], 10);
    const minutes = amPmMatch[2] ? parseInt(amPmMatch[2], 10) : 0;
    const meridiem = amPmMatch[3].toUpperCase();

    if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) return null;

    if (meridiem === 'AM') {
      if (hours === 12) hours = 0;
    } else {
      if (hours !== 12) hours += 12;
    }
    return { hours, minutes };
  }

  // 24-hour format: e.g. "11:30", "16:45", "09:05:00"
  const h24Match = cleaned.match(/^(\d{1,2})[:.](\d{1,2})(?::\d{1,2})?$/);
  if (h24Match) {
    const hours = parseInt(h24Match[1], 10);
    const minutes = parseInt(h24Match[2], 10);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
    return { hours, minutes };
  }

  return null;
}

export function getIstDateString(dateInput: string | Date): string {
  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
  }

  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: IST_TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }

  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export function parseIstScheduleToDate(dateInput: string | Date, timeInput?: string | null): Date {
  const parts = parseIstTimeParts(timeInput);
  if (parts) {
    const yyyyMmDd = getIstDateString(dateInput);
    const hh = String(parts.hours).padStart(2, '0');
    const mm = String(parts.minutes).padStart(2, '0');
    const parsed = new Date(`${yyyyMmDd}T${hh}:${mm}:00+05:30`);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  const fallback = new Date(dateInput);
  return Number.isNaN(fallback.getTime()) ? new Date() : fallback;
}

export function getAuthoritativeMatchStartMs(match: {
  matchDate: string | Date;
  matchTime?: string | null;
}): number {
  return parseIstScheduleToDate(match.matchDate, match.matchTime).getTime();
}

