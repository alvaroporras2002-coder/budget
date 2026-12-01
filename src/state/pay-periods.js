import { getPayPeriod, isDateKey, todayDate } from '../domain/calendar.js';

const frequencies = ['monthly', 'biweekly', 'weekly'];
const amount = value => Number.isFinite(value) ? Math.max(0, value) : 0;

export function normalizePeriodData(raw) {
  const periodDrafts = Object.create(null);
  for (const [key, draft] of Object.entries(raw.periodDrafts || {})) {
    const [frequency, date] = key.split(':');
    if (!frequencies.includes(frequency) || !isDateKey(date) || !draft) continue;
    periodDrafts[key] = {
      salary: amount(draft.salary),
      checkedKeys: draft.checkedKeys && typeof draft.checkedKeys === 'object' ? draft.checkedKeys : {},
      connectedExtra: draft.connectedExtra?.amount > 0 ? {
        amount: amount(draft.connectedExtra.amount),
        concept: String(draft.connectedExtra.concept || 'Ingreso extra')
      } : null
    };
  }
  return {
    periodDrafts,
    incomeByFrequency: Object.fromEntries(frequencies
      .filter(frequency => Number.isFinite(raw.incomeByFrequency?.[frequency]))
      .map(frequency => [frequency, amount(raw.incomeByFrequency[frequency])])),
    activePeriodKey: Object.prototype.hasOwnProperty.call(periodDrafts, raw.activePeriodKey) ? raw.activePeriodKey : '',
    selectedPeriodDate: isDateKey(raw.selectedPeriodDate) ? raw.selectedPeriodDate : ''
  };
}

export function rememberPeriod(state) {
  if (!state.activePeriodKey) return;
  state.periodDrafts[state.activePeriodKey] = {
    salary: state.salary,
    checkedKeys: { ...state.checkedKeys },
    connectedExtra: state.connectedExtra ? { ...state.connectedExtra } : null
  };
}

export function activatePeriod(state, date = state.selectedPeriodDate || todayDate()) {
  const period = getPayPeriod(state.period, state.paySchedule, date);
  const draft = state.periodDrafts[period.key];
  if (state.activePeriodKey && state.activePeriodKey !== period.key) {
    state.salary = draft?.salary ?? state.incomeByFrequency[state.period] ?? 0;
    state.checkedKeys = draft ? { ...draft.checkedKeys } : {};
    state.connectedExtra = draft?.connectedExtra ? { ...draft.connectedExtra } : null;
  }
  if (state.incomeByFrequency[state.period] == null) state.incomeByFrequency[state.period] = state.salary;
  state.activePeriodKey = period.key;
  return period;
}
