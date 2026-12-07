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
    incomeSource: frequencies.includes(raw.incomeSource?.frequency)
      ? { frequency: raw.incomeSource.frequency, amount: amount(raw.incomeSource.amount) }
      : null,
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

export function convertReportedIncome(state, source, frequency) {
  const annualPayments = {
    monthly: 12,
    biweekly: state.paySchedule.fortnightMode === 'semimonthly' ? 24
      : 365 / (state.paySchedule.fortnightMode === 'every14' ? 14 : 15),
    weekly: 52
  };
  const precision = state.currency === 'USD' ? 100 : 1;
  return frequency === source.frequency ? source.amount
    : Math.round(source.amount * annualPayments[source.frequency] / annualPayments[frequency] * precision) / precision;
}

export function syncIncome(state) {
  if (!state.incomeSource) return;
  for (const frequency of frequencies) {
    state.incomeByFrequency[frequency] = convertReportedIncome(state, state.incomeSource, frequency);
  }
}

export function reportedIncomeForPeriod(state, period, reference = state.selectedPeriodDate || todayDate()) {
  const records = state.history.filter(entry => entry.periodKey && (!entry.kind || entry.kind === 'salary') && Number.isFinite(entry.income));
  const exact = records.find(entry => entry.periodKey === period.key);
  const date = reference >= period.start && reference <= period.end ? reference : period.start;
  const entry = exact || records.find(item => item.periodStart <= date && date <= item.periodEnd &&
    frequencies.includes(item.period || item.periodKey.split(':')[0]));
  if (!entry) return null;
  const frequency = entry.period || entry.periodKey.split(':')[0];
  if (!frequencies.includes(frequency)) return null;
  return { amount: convertReportedIncome(state, { frequency, amount: entry.income }, period.key.split(':')[0]), original: entry.income, frequency, exact: Boolean(exact), record: entry };
}

export function activatePeriod(state, date = state.selectedPeriodDate || todayDate()) {
  const period = getPayPeriod(state.period, state.paySchedule, date);
  const today = todayDate();
  const isCurrent = period.key === getPayPeriod(state.period, state.paySchedule, today).key;
  if (!state.incomeSource) {
    const ordered = [state.period, ...frequencies.filter(frequency => frequency !== state.period)];
    for (const frequency of ordered) {
      const currentKey = getPayPeriod(frequency, state.paySchedule, today).key;
      const currentDraft = state.periodDrafts[currentKey]?.salary;
      const activeSalary = state.activePeriodKey === currentKey
        || (!state.activePeriodKey && frequency === state.period && isCurrent) ? state.salary : 0;
      const known = [activeSalary, state.incomeByFrequency[frequency], currentDraft]
        .find(value => Number.isFinite(value) && value > 0);
      if (known !== undefined) {
        state.incomeSource = { frequency, amount: known };
        break;
      }
    }
  }
  syncIncome(state);
  const draft = state.periodDrafts[period.key];
  if (state.activePeriodKey && state.activePeriodKey !== period.key) {
    const recorded = state.history.find(entry => entry.periodKey === period.key);
    const preserveDraft = !isCurrent || recorded;
    state.salary = (preserveDraft ? draft?.salary ?? recorded?.income : undefined)
      ?? state.incomeByFrequency[state.period] ?? 0;
    state.checkedKeys = draft ? { ...draft.checkedKeys } : {};
    state.connectedExtra = draft?.connectedExtra ? { ...draft.connectedExtra } : null;
  }
  const reported = reportedIncomeForPeriod(state, period, date);
  if (reported) state.salary = reported.amount;
  else if (isCurrent && state.incomeSource) state.salary = state.incomeByFrequency[state.period];
  if (state.incomeByFrequency[state.period] == null) state.incomeByFrequency[state.period] = state.salary;
  state.activePeriodKey = period.key;
  return period;
}
