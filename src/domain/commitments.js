import { addDays, formatDate, isDateKey, todayDate } from './calendar.js';

export const paymentCadences = { monthly: 'Mensual', biweekly: 'Quincenal (dos veces al mes)', weekly: 'Semanal' };

export function normalizeDueDay(value) {
  const day = Number(value);
  return Number.isInteger(day) && day >= 1 && day <= 31 ? day : null;
}

export function paymentDetails(value, cadence, dueDay, currency) {
  const amount = Math.max(0, Number(value) || 0);
  const paymentCadence = Object.hasOwn(paymentCadences, cadence) ? cadence : 'monthly';
  const factor = { monthly: 1, biweekly: 2, weekly: 52 / 12 }[paymentCadence];
  const scale = currency === 'USD' ? 100 : 1;
  return {
    paymentAmount: amount, paymentCadence, dueDay: isDateKey(dueDay) ? Number(dueDay.slice(-2)) : normalizeDueDay(dueDay),
    paymentDate: isDateKey(dueDay) ? dueDay : null,
    fixedAmount: Math.round(amount * factor * scale) / scale
  };
}

export function commitmentDate(item, reference = todayDate()) {
  if (isDateKey(item.paymentDate)) return item.paymentDate;
  const day = normalizeDueDay(item.dueDay);
  if (!day) return '';
  const [year, month] = reference.split('-').map(Number);
  return dateInMonth(year, month - 1, day);
}

function dateInMonth(year, month, day) {
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, last))).toISOString().slice(0, 10);
}

export function nextPaymentDate(item, start = todayDate()) {
  const anchor = commitmentDate(item, start);
  if (!anchor) return '';
  if (item.paymentDate && item.paymentCadence === 'weekly') {
    const days = (Date.parse(start) - Date.parse(anchor)) / 86400000;
    return addDays(anchor, Math.max(0, Math.ceil(days / 7)) * 7);
  }
  const day = item.dueDay || Number(anchor.slice(-2));
  const [year, month] = start.split('-').map(Number);
  const monthDates = offset => {
    const index = month - 1 + offset;
    const last = new Date(Date.UTC(year, index + 1, 0)).getUTCDate();
    const days = item.paymentDate && item.paymentCadence === 'biweekly'
      ? (day === 15 || day >= 30 ? [15, last] : [day, ((day + 14) % 30) + 1])
      : [day];
    return days.map(value => dateInMonth(year, index, value)).sort();
  };
  return [...monthDates(0), ...monthDates(1)].find(date => date >= start && (!item.paymentDate || date >= anchor)) || anchor;
}

export function paymentReminder(item, period) {
  const date = nextPaymentDate(item, period?.start || todayDate());
  if (!date) return '';
  const label = period && date <= period.end ? (date < todayDate() ? 'Venció el' : 'Pagar el') : 'Próximo vencimiento:';
  return `${label} ${formatDate(date)}`;
}

export function weightForShare(weights, id, value) {
  const current = weights[id];
  const other = Object.entries(weights).reduce((sum, [key, entry]) => sum + (key === id ? 0 : entry.effective), 0);
  if (!current || other <= 0) return null;
  const percent = Math.max(0, Math.min(99.99, Number(value) || 0));
  return Math.max(1, other * percent / (100 - percent) / current.profileFactor / current.lowFactor);
}

export function paymentCalendar(items, start = todayDate()) {
  const end = addDays(start, 365);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const escape = value => String(value).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[;,]/g, '\\$&');
  const events = [];
  for (const item of items) {
    let date = nextPaymentDate(item, start);
    while (date && date <= end) {
      events.push(
        'BEGIN:VEVENT', `UID:${encodeURIComponent(item.id)}-${date}@mi-salario`, `DTSTAMP:${stamp}`,
        `DTSTART:${date.replaceAll('-', '')}T090000`, `SUMMARY:${escape('Pago: ' + item.name)}`,
        'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${escape(item.name)}`,
        'END:VALARM', 'END:VEVENT'
      );
      date = nextPaymentDate(item, addDays(date, 1));
    }
  }
  if (!events.length) return '';
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mi Salario//Pagos//ES', ...events, 'END:VCALENDAR', ''].join('\r\n');
}
