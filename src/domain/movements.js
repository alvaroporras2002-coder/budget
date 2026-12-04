import { todayDate } from './calendar.js';

export function movementDate(period) {
  const today = todayDate();
  return today >= period.start && today <= period.end ? today : period.start;
}

export function belongsToPeriod(entry, period, keyField) {
  if (entry[keyField] === period.key) return true;
  const date = entry.budgetDate || entry.date?.slice(0, 10);
  return typeof date === 'string' && date >= period.start && date <= period.end;
}

export function envelopePayments(state, period) {
  return state.history.filter(entry => entry.kind === 'envelopePayment'
    && belongsToPeriod(entry, period, 'paymentPeriodKey'));
}
