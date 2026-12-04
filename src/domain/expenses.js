import { isDateKey } from './calendar.js';

const roundMoney = amount => Math.round(amount * 100) / 100;

export function normalizeExpense(value) {
  if (!value || typeof value.id !== 'string' || typeof value.category !== 'string'
    || !isDateKey(value.date) || !Number.isFinite(value.amount) || value.amount < 0.01) return null;
  return {
    id: value.id,
    date: value.date,
    category: value.category,
    categoryName: String(value.categoryName || 'Otro gasto'),
    amount: roundMoney(value.amount),
    note: String(value.note || '').slice(0, 90),
    debtId: typeof value.debtId === 'string' ? value.debtId : '',
    principal: Number.isFinite(value.principal) ? Math.max(0, Math.min(roundMoney(value.principal), value.amount)) : 0
  };
}

export function expensesForPeriod(expenses, { start, end }) {
  const items = expenses.filter(expense => expense.date >= start && expense.date <= end)
    .sort((first, second) => second.date.localeCompare(first.date));
  const byCategory = Object.create(null);
  let total = 0;
  for (const expense of items) {
    byCategory[expense.category] = roundMoney((byCategory[expense.category] || 0) + expense.amount);
    total += expense.amount;
  }
  return { items, byCategory, total: roundMoney(total) };
}

export function expenseCategories(distribution) {
  return [
    ...distribution.activeItems.filter(item => item.id !== 'savings')
      .map(item => ({ id: item.id, name: item.name })),
    ...(distribution.activeDebts.length ? [{ id: 'debts', name: 'Deudas' }] : []),
    { id: 'other', name: 'Otro gasto' }
  ];
}
