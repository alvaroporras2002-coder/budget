import { addDays, getPayPeriod, todayDate } from './calendar.js';
import { nextPaymentDate } from './commitments.js';
import { expensesForPeriod } from './expenses.js';
import { goalTransfersForPeriod } from './budget.js';
import { reportedIncomeForPeriod } from '../state/pay-periods.js';

export const rounded = amount => Math.round(amount * 100) / 100;
export const periodClosing = (state, key) => state.history.find(entry => entry.kind === 'periodClose' && entry.fromKey === key);

export function reviewPeriod(state, dist) {
  const { period } = dist;
  const reported = reportedIncomeForPeriod(state, period);
  const expenses = expensesForPeriod(state.expenses, period);
  const transfers = goalTransfersForPeriod(state.history, period);
  const transferred = rounded(Object.values(transfers).reduce((sum, amount) => sum + amount, 0));
  const paid = key => Math.max(expenses.byCategory[key] || 0, dist.paidByEnvelope[key] || 0);
  const savings = dist.payments.filter(entry => entry.envelopeId === 'savings' || entry.envelopeId?.startsWith('goal:'));
  const saved = rounded(savings.reduce((sum, entry) => sum + (entry.envelopeId === 'savings' && entry.savingsDestination && !entry.creditedGoalId
    ? entry.income - (entry.savingsRemainder || 0) : entry.income), 0) + transferred);
  const spent = rounded(expenses.total + Object.entries(dist.paidByEnvelope)
    .filter(([key]) => key !== 'savings' && !key.startsWith('goal:'))
    .reduce((sum, [key, amount]) => sum + Math.max(0, amount - (expenses.byCategory[key] || 0)), 0));
  const incoming = dist.carryTotal || 0;
  const extra = rounded(dist.totalIncome - dist.baseSalary - incoming);
  const actualCash = rounded((reported?.exact ? reported.original : 0) + extra + incoming - spent - saved);
  const forecastCash = rounded((reported?.amount || 0) + extra + incoming - spent - saved);
  const pendingKeys = [...new Set([...dist.fixedItems.filter(it => it.id !== 'savings').map(it => it.id),
    ...(dist.activeDebts.length ? ['debts'] : [])])];
  const committed = [...new Set([...pendingKeys, ...dist.activeItems.filter(item => item.id === 'savings' || item.type === 'goal').map(item => item.id)])]
    .reduce((sum, key) => sum + Math.max(0, (dist.amounts[key] || 0) - paid(key) - (transfers[key] || 0)), 0);
  return { reported, committed, incoming, extra, spent, saved, transferred, actualCash, forecastCash, paid, transfers, pendingKeys };
}

export function dueCommitments(state, dist, review, start = todayDate(), from = dist.period.start, until = '') {
  const { period } = dist;
  const spendable = Math.max(0, review.actualCash);
  const amounts = [];
  const debtBudget = Math.max(0, (dist.amounts.debts || 0) - review.paid('debts'));
  const debtMonthly = dist.activeDebts.reduce((sum, item) => sum + item.amount, 0);
  const items = [
    ...dist.fixedItems.filter(item => item.id !== 'savings').map(item => {
      const config = state.core[item.id] || state.services.find(row => row.id === item.id);
      return { ...item, paymentAmount: config?.paymentAmount, key: item.id, quota: config?.paymentAmount || item.fixedAmount,
        reserve: Math.max(0, (dist.amounts[item.id] || 0) - review.paid(item.id)) };
    }),
    ...dist.activeDebts.map(item => ({ ...item, key: 'debts', quota: item.paymentAmount || item.amount,
      reserve: debtMonthly ? debtBudget * item.amount / debtMonthly : 0 }))
  ];
  const totalReserve = items.reduce((sum, item) => sum + item.reserve, 0);
  const coverage = totalReserve ? Math.min(1, spendable / totalReserve) : 0;
  for (const item of items) {
    let due = nextPaymentDate(item, from);
    let assigned = item.reserve * coverage;
    do {
      if (until && (!due || due > until)) break;
      const paymentStart = item.paymentCadence === 'weekly' ? addDays(due || period.start, -6)
        : item.paymentCadence === 'biweekly' ? addDays(due || period.start, -14)
        : due ? due.slice(0, 8) + '01' : period.start;
      const lastDate = until && due ? due : (due && due > start) ? due : start;
      const recorded = state.expenses.reduce((sum, expense) => {
        if (expense.date < paymentStart || expense.date > lastDate) return sum;
        return sum + ((item.key === 'debts' ? expense.debtId === item.id : expense.category === item.key) ? expense.amount : 0);
      }, 0);
      const marked = item.key !== 'debts' && dist.isEnvelopeDone(item.key) && due === nextPaymentDate(item, from)
        ? (dist.paidByEnvelope[item.key] || 0) : 0;
      const paid = Math.min(item.quota, Math.max(recorded, marked));
      const reserved = rounded(Math.min(Math.max(0, item.quota - paid), assigned));
      assigned = Math.max(0, assigned - reserved);
      amounts.push({ ...item, due, paid, reserved, missing: rounded(Math.max(0, item.quota - paid - reserved)) });
      if (!until || !due) break;
      const following = nextPaymentDate(item, addDays(due, 1));
      if (!following || following <= due) break;
      due = following;
    } while (due <= until);
  }
  return amounts.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
}

export function followingPeriod(state, period) {
  return getPayPeriod(period.key.split(':')[0], state.paySchedule, addDays(period.end, 1));
}

export function distributeCarry(amount, targets, scale) {
  let assigned = 0;
  const total = targets.reduce((sum, target) => sum + target.weight, 0);
  let cumulative = 0;
  return targets.map(target => {
    cumulative += target.weight;
    const through = Math.round(amount * scale * cumulative / total);
    const row = { key: target.id, name: target.name, amount: (through - assigned) / scale };
    assigned = through;
    return row;
  }).filter(row => row.amount > 0);
}
