import { formatDate, todayDate } from './calendar.js';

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
    paymentAmount: amount, paymentCadence, dueDay: normalizeDueDay(dueDay),
    fixedAmount: Math.round(amount * factor * scale) / scale
  };
}

export function paymentReminder(day, period) {
  if (!normalizeDueDay(day)) return '';
  const start = period?.start || todayDate();
  const month = new Date(start + 'T00:00:00Z');
  const dateIn = offset => {
    const year = month.getUTCFullYear();
    const index = month.getUTCMonth() + offset;
    const last = new Date(Date.UTC(year, index + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, index, Math.min(day, last))).toISOString().slice(0, 10);
  };
  const current = dateIn(0);
  const due = current < start ? dateIn(1) : current;
  const label = period && due <= period.end ? (due < todayDate() ? 'Venció el' : 'Pagar el') : 'Próximo vencimiento:';
  return `${label} ${formatDate(due)}`;
}

export function weightForShare(weights, id, value) {
  const current = weights[id];
  const other = Object.entries(weights).reduce((sum, [key, entry]) => sum + (key === id ? 0 : entry.effective), 0);
  if (!current || other <= 0) return null;
  const percent = Math.max(0, Math.min(99.99, Number(value) || 0));
  return Math.max(1, other * percent / (100 - percent) / current.profileFactor / current.lowFactor);
}
