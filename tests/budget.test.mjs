import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, getPayPeriod, monthlyShare, normalizeSchedule } from '../src/domain/calendar.js';
import { computeDistribution } from '../src/domain/budget.js';
import { simulateDebtPayoffPlan } from '../src/domain/debts.js';
import { expensesForPeriod, normalizeExpense } from '../src/domain/expenses.js';
import { createFreshZeroState } from '../src/state/defaults.js';
import { activatePeriod, rememberPeriod } from '../src/state/pay-periods.js';
import { loadState, persistState } from '../src/state/storage.js';

const reference = '2026-12-01';
const schedule = normalizeSchedule({}, '2026-12-03');

test('quincena days use both civil end of month and leap day', () => {
  const current = getPayPeriod('biweekly', schedule, reference);
  assert.deepEqual([current.start, current.end, current.next],
    ['2026-11-30', '2026-12-14', '2026-12-15']);
  const leapDay = getPayPeriod('biweekly', schedule, '2028-02-29');
  assert.deepEqual([leapDay.start, leapDay.end], ['2028-02-29', '2028-03-14']);
});

test('weekly reserves add up in a month with five payments', () => {
  const period = getPayPeriod('weekly', schedule, '2026-12-03');
  assert.equal(period.paymentsInMonth, 5);
  const reserves = Array.from({ length: 5 }, (_, index) =>
    monthlyShare(123003, getPayPeriod('weekly', schedule, addDays(period.start, index * 7))));
  assert.equal(reserves.reduce((total, reserve) => total + reserve, 0), 123003);
  assert.equal(getPayPeriod('weekly', schedule, period.previous).paymentsInMonth, 4);
});

test('the anchor distinguishes every 15 days, every 14 days and a short monthly due day', () => {
  const anchored = { ...schedule, fortnightAnchor: '2026-12-01' };
  const fifteen = getPayPeriod('biweekly', { ...anchored, fortnightMode: 'every15' }, '2026-12-31');
  const fourteen = getPayPeriod('biweekly', { ...anchored, fortnightMode: 'every14' }, '2026-12-31');
  assert.equal(fifteen.start, '2026-12-31');
  assert.equal(fourteen.start, '2026-12-29');
  assert.equal(fifteen.paymentsInMonth, 3);
  assert.equal(getPayPeriod('monthly', { ...schedule, monthlyDay: 30 }, '2028-02-29').start, '2028-02-29');
});

test('the summary counts savings once even when saving is fixed', () => {
  const state = createFreshZeroState();
  state.salary = 480000;
  state.profile.goal = 'debt';
  state.debts = [{ amount: 32, balance: 0, apr: null, active: true }];
  state.core.housing = { ...state.core.housing, fixedAmount: 180000, mode: 'fixed' };
  const period = getPayPeriod('monthly', schedule, reference);
  const result = computeDistribution(state, period);
  assert.deepEqual([result.fixedSpending, result.variableSpending, result.savings], [180032, 237475, 62493]);
  state.core.savings = { ...state.core.savings, fixedAmount: 50000, mode: 'fixed' };
  const fixed = computeDistribution(state, period);
  assert.deepEqual([fixed.fixedSpending, fixed.variableSpending, fixed.savings], [180032, 249968, 50000]);
});

test('tiny paychecks never overshoot after allocating percentages', () => {
  const state = createFreshZeroState();
  const period = getPayPeriod('biweekly', schedule, reference);
  for (let salary = 0; salary < 150; salary++) {
    state.salary = salary;
    const result = computeDistribution(state, period);
    assert.equal(Object.values(result.amounts).reduce((total, amount) => total + amount, 0), salary);
  }
});

test('expenses keep cent precision and count only in the selected date range', () => {
  const period = getPayPeriod('biweekly', schedule, reference);
  const items = [
    { id: '1', category: 'food', amount: 1.01, date: '2026-11-30' },
    { id: '2', category: 'food', amount: 2.02, date: '2026-12-14' },
    { id: '3', category: 'transport', amount: 7, date: '2026-12-15' }
  ].map(normalizeExpense);
  const result = expensesForPeriod(items, period);
  assert.deepEqual(result.items.map(item => item.id), ['2', '1']);
  assert.equal(result.total, 3.03);
  assert.equal(result.byCategory.food, 3.03);
  assert.equal(normalizeExpense({ ...items[0], date: '2026-02-31' }), null);
});

test('debt estimates need real terms and show zero months saved without an advance', () => {
  const debt = { active: true, amount: 100, balance: 0, apr: null };
  assert.equal(simulateDebtPayoffPlan({ debts: [debt] }, 0, 'avalanche'), null);
  debt.balance = 1000;
  debt.apr = 0;
  const baseline = simulateDebtPayoffPlan({ debts: [debt] }, 0, 'avalanche');
  assert.deepEqual([baseline.baseMonths, baseline.newMonths, baseline.monthsSaved], [10, 10, 0]);
  const advance = simulateDebtPayoffPlan({ debts: [debt] }, 100, 'avalanche');
  assert.deepEqual([advance.baseMonths, advance.newMonths, advance.monthsSaved], [10, 5, 5]);
  debt.apr = 120;
  assert.equal(simulateDebtPayoffPlan({ debts: [debt] }, 0, 'avalanche').baseMonths, null);
});

test('old local data opens in the same storage key and keeps checked items for that pay period', () => {
  const key = 'mi_salario_zero_v1';
  const old = {
    currency: 'USD', period: 'biweekly', salary: 650, checkedKeys: { food: true },
    profile: { name: 'Prueba' }, history: [{ kind: 'salary', id: 'historical' }]
  };
  const data = new Map([[key, JSON.stringify(old)]]);
  globalThis.localStorage = { getItem: name => data.get(name), setItem: (name, value) => data.set(name, value) };
  try {
    const state = createFreshZeroState();
    loadState(state);
    state.paySchedule = schedule;
    assert.equal(activatePeriod(state, reference).start, '2026-11-30');
    assert.equal(state.salary, 650);
    assert.equal(state.checkedKeys.food, true);
    rememberPeriod(state);
    activatePeriod(state, '2026-12-15');
    assert.equal(state.salary, 650);
    assert.equal(state.checkedKeys.food, undefined);
    activatePeriod(state, reference);
    assert.equal(state.checkedKeys.food, true);
    state.expenses.push(normalizeExpense({ id: 'w', category: 'food', amount: 15.12, date: reference }));
    rememberPeriod(state);
    persistState(state);
    const reloaded = createFreshZeroState();
    loadState(reloaded);
    assert.equal(reloaded.history[0].id, 'historical');
    assert.equal(reloaded.expenses[0].amount, 15.12);
    assert.equal(reloaded.profile.name, 'Prueba');
    assert.equal(reloaded.activePeriodKey, state.activePeriodKey);
  } finally {
    delete globalThis.localStorage;
  }
});
