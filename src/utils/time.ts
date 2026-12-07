const DAY = 86_400_000;

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

/** 12-hour clock without Intl, so Hermes and the emulator agree. */
export function formatClock(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${suffix}`;
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** "Today", "Yesterday", or "Nov 30, 2026" for the chat day dividers. */
export function formatDateDivider(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();

  if (sameDay(date, now)) {
    return 'Today';
  }
  if (sameDay(date, new Date(now.getTime() - DAY))) {
    return 'Yesterday';
  }
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/** Stable local-day key used to group messages. */
export function dayKey(timestamp: number): string {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/** Chat-list timestamp: time today, "Yesterday", weekday inside a week, else a date. */
export function formatChatTime(timestamp: number): string {
  const date = new Date(timestamp);
  const now = new Date();

  if (sameDay(date, now)) {
    return formatClock(timestamp);
  }

  const yesterday = new Date(now.getTime() - DAY);
  if (sameDay(date, yesterday)) {
    return 'Yesterday';
  }

  if (now.getTime() - date.getTime() < 7 * DAY) {
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
  }

  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  return `${day}/${month}/${date.getFullYear()}`;
}
