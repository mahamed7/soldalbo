const env = require('../config/env');

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Returns { day: 0–6, minutes: minutes since midnight, date: 'YYYY-MM-DD' } in the given zone. */
function zonedParts(date = new Date(), timeZone = env.RESTAURANT_TIMEZONE) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  const days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    day: days[parts.weekday],
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    date: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function withinDay(entry, minutes) {
  if (!entry || entry.closed) return false;
  const open = toMinutes(entry.open);
  const close = toMinutes(entry.close);
  if (open === close) return true; // open 24 hours
  if (close > open) return minutes >= open && minutes < close;
  return minutes >= open; // closes after midnight: the part before midnight
}

/** Open now = manual toggle on AND inside opening hours (handles past-midnight closing). */
function isOpenNow(restaurant, date = new Date(), timeZone = env.RESTAURANT_TIMEZONE) {
  if (!restaurant || !restaurant.isAcceptingOrders) return false;
  const hours = restaurant.openingHours || [];
  const { day, minutes } = zonedParts(date, timeZone);
  const today = hours.find((h) => h.day === day);
  if (withinDay(today, minutes)) return true;
  // Yesterday's hours that run past midnight.
  const yesterday = hours.find((h) => h.day === (day + 6) % 7);
  if (yesterday && !yesterday.closed) {
    const open = toMinutes(yesterday.open);
    const close = toMinutes(yesterday.close);
    if (close < open && minutes < close) return true;
  }
  return false;
}

/** 'YYMMDD' in the restaurant zone, for order numbers. */
function orderDateKey(date = new Date(), timeZone = env.RESTAURANT_TIMEZONE) {
  return zonedParts(date, timeZone).date.slice(2).replace(/-/g, '');
}

module.exports = { HHMM, zonedParts, toMinutes, isOpenNow, orderDateKey };
