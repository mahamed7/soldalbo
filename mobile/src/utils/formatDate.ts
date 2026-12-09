// Restaurant time zone (SYSTEM_ARCHITECTURE §4).
export const TIME_ZONE = 'Africa/Mogadishu';

const time = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
});

const dayMonth = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'short',
});

export const formatTime = (iso: string) => time.format(new Date(iso));

// "12 Dec, 14:05"
export const formatDateTime = (iso: string) =>
  `${dayMonth.format(new Date(iso))}, ${formatTime(iso)}`;

// "Just now", "4 min ago", "2 h ago", else the date.
export function timeAgo(iso: string, now = Date.now()): string {
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return formatDateTime(iso);
}
