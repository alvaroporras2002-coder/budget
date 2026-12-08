import { belongsToPeriod, envelopePayments } from './movements.js';
import { monthlyShare } from './calendar.js';
import { CORE_CATEGORIES } from '../state/defaults.js';
import { analyzeDebt } from './debts.js';

export function goalTransfersForPeriod(history, period) {
  const amounts = Object.create(null);
  for (const entry of history) {
    if (entry.kind !== 'goal' || !entry.sourceEnvelope || !entry.budgetDate ||
        entry.budgetDate < period.start || entry.budgetDate > period.end) continue;
    amounts[entry.sourceEnvelope] = (amounts[entry.sourceEnvelope] || 0) + entry.income;
  }
  return amounts;
}

export function proposeGoalAllocation(goals, amounts, surplus, scale) {
  let available = Math.round(surplus * scale);
  const rows = goals.map(goal => ({
    id: goal.id,
    weight: Math.max(1, goal.recommendedMonthly),
    capacity: Math.max(0, Math.round((goal.goalRemaining - (amounts[goal.id] || 0)) * scale)),
    assigned: 0
  }));
  while (available > 0) {
    const active = rows.filter(row => row.capacity > row.assigned);
    if (!active.length) break;
    const totalWeight = active.reduce((sum, row) => sum + row.weight, 0);
    const budget = available;
    let cumulativeWeight = 0;
    let previous = 0;
    for (const row of active) {
      cumulativeWeight += row.weight;
      const position = Math.round(budget * cumulativeWeight / totalWeight);
      const share = Math.min(row.capacity - row.assigned, position - previous, available);
      row.assigned += share;
      available -= share;
      previous = position;
    }
    if (available === budget) break;
  }
  return Object.fromEntries(rows.map(row => [row.id, row.assigned / scale]));
}

export function savingsRemainderTargets(state, distribution) {
  const envelopes = distribution.activeItems.filter(item => item.id !== 'savings' && item.type !== 'goal');
  return [
    ...envelopes.sort((a, b) => Number(b.id === 'couple') - Number(a.id === 'couple')),
    ...(distribution.activeDebts.length ? [{ id: 'debts', name: 'Deudas' }] : []),
    ...state.goals.map(goal => ({ id: 'goal:' + goal.id, goalId: goal.id, name: goal.name }))
  ];
}

export function computeDistribution(state, period) {
  const div = period.paymentsInMonth;
  const baseSalary = Math.max(0, state.salary);
  const connectedAmt = state.connectedExtra ? Math.max(0, state.connectedExtra.amount) : 0;
  const baseIncome = baseSalary + connectedAmt;
  const periodExtras = state.history.filter(entry =>
    entry.kind === 'extra' && belongsToPeriod(entry, period, 'extraPeriodKey') && Array.isArray(entry.allocations));
  const incomeBeforeCarry = baseIncome + periodExtras.reduce((sum, entry) => sum + entry.income, 0);

  const carries = state.history.filter(entry => entry.kind === 'periodClose' && entry.toKey === period.key && Number.isFinite(entry.carryTotal));
  const carryTotal = carries.reduce((sum, entry) => sum + entry.carryTotal, 0);
  const totalIncome = incomeBeforeCarry + carryTotal;

  const monthlyLowRef = state.currency === 'USD' ? 800 : 400000;
  const monthlyHighRef = state.currency === 'USD' ? 1200 : 600000;
  const isLowPeriod = totalIncome > 0 && totalIncome < (monthlyLowRef / div);
  const isHighPeriod = totalIncome > (monthlyHighRef / div);
  const effectiveLowMode = isLowPeriod && state.lowMonthMode;

  const activeDebts = state.debts.filter(d => d.active);
  let totalDebtsMonthly = 0;
  let totalDebtsPeriod = 0;
  let totalDebtBalance = 0;
  let totalDebtInterestMonth = 0;

  activeDebts.forEach(d => {
    const info = analyzeDebt(d);
    totalDebtsMonthly += d.amount;
    totalDebtsPeriod += monthlyShare(d.amount, period, state.currency);
    totalDebtBalance += info.bal;
    totalDebtInterestMonth += info.estInterestMonth;
  });

  const allItems = [];
  CORE_CATEGORIES.forEach(c => {
    const cfg = state.core[c.key];
    allItems.push({
      id: c.key, type: 'core', name: c.name, desc: c.desc,
      color: c.color, bgSoft: c.bgSoft, emoji: c.emoji,
      hasSplitDetail: Boolean(c.hasSplitDetail), isEssential: c.isEssential,
      mode: cfg.mode, fixedAmount: cfg.fixedAmount, dueDay: cfg.dueDay, paymentDate: cfg.paymentDate, paymentCadence: cfg.paymentCadence, weight: cfg.weight, lockedPercent: cfg.lockedPercent
    });
  });

  state.services.forEach(s => {
    allItems.push({
      id: s.id, type: 'service', name: s.name,
      desc: s.custom ? 'Gasto personalizado' : 'Servicio / suscripción',
      color: s.color || '#5856D6', bgSoft: 'rgba(88,86,214,0.14)', emoji: s.emoji || '🎯',
      hasSplitDetail: false, isEssential: Boolean(s.isEssential),
      mode: s.mode, fixedAmount: s.fixedAmount, dueDay: s.dueDay, paymentDate: s.paymentDate, paymentCadence: s.paymentCadence, weight: s.weight, lockedPercent: s.lockedPercent
    });
  });

  const monthlyIncome = state.period === 'monthly' ? baseSalary
    : (state.incomeByFrequency?.monthly || baseSalary * div);
  const scale = state.currency === 'USD' ? 100 : 1;
  const payments = envelopePayments(state, period);
  state.goals.forEach(goal => {
    if (goal.saved >= goal.target && !payments.some(payment => payment.envelopeId === 'goal:' + goal.id)) return;
    const recommendedMonthly = Math.ceil(Math.max(0, goal.target - goal.saved) * scale / Math.max(1, goal.months || 1)) / scale;
    allItems.push({
      recommendedMonthly,
      goalRemaining: goal.target - goal.saved,
      id: 'goal:' + goal.id, goalId: goal.id, type: 'goal', name: goal.name,
      desc: 'Meta de ahorro', emoji: goal.emoji, color: goal.color || '#0EA5E9',
      mode: 'variable', freePercent: goal.freePercent
    });
  });

  const fixedItems = allItems.filter(it => it.mode === 'fixed');
  const variableItems = allItems.filter(it => it.mode === 'variable');
  const otherVariableItems = variableItems.filter(it => it.type !== 'goal');
  const goalItems = variableItems.filter(it => it.type === 'goal');
  const unusedItems = allItems.filter(it => it.mode === 'unused');

  const amounts = { debts: totalDebtsPeriod };
  const normalizedShare = {};
  let fixedNonDebtPeriod = 0;
  let fixedNonDebtMonthly = 0;

  fixedItems.forEach(it => {
    const pAmt = monthlyShare(it.fixedAmount, period, state.currency);
    amounts[it.id] = pAmt;
    normalizedShare[it.id] = 0;
    fixedNonDebtPeriod += pAmt;
    fixedNonDebtMonthly += it.fixedAmount;
  });

  unusedItems.forEach(it => {
    amounts[it.id] = 0;
    normalizedShare[it.id] = 0;
  });

  const totalFixedRequired = totalDebtsPeriod + fixedNonDebtPeriod;
  const totalFixedMonthly = totalDebtsMonthly + fixedNonDebtMonthly;


  const savedSurplus = state.history.filter(entry => entry.kind === 'surplusAllocation' && entry.allocationPeriodKey === period.key && Array.isArray(entry.allocations));
  const heldSavings = state.core.savings.mode === 'unused'
    ? Math.min(Math.max(0, baseIncome - totalFixedRequired),
      state.history.find(entry => entry.kind === 'savingsHold' && entry.allocationPeriodKey === period.key)?.income || 0) : 0;
  const paidInactiveSavings = state.core.savings.mode === 'unused' ? payments
    .filter(entry => entry.envelopeId === 'savings').reduce((sum, entry) => sum + entry.income, 0) : 0;
  const availableVariable = Math.max(0, baseIncome - totalFixedRequired - heldSavings - paidInactiveSavings);

  const goalTargets = goalItems.map(item => item.freePercent == null ? monthlyShare(item.recommendedMonthly, period, state.currency) : 0);
  const totalGoalTargets = goalTargets.reduce((sum, value) => sum + value, 0);
  const discretionaryGoalLimit = Math.floor(availableVariable * 0.15 * scale) / scale;
  const goalBudget = Math.min(totalGoalTargets,
    otherVariableItems.length ? discretionaryGoalLimit : availableVariable);
  let cumulativeTarget = 0;
  let allocatedGoals = 0;
  goalItems.forEach((item, idx) => {
    cumulativeTarget += goalTargets[idx];
    const cumulativeAmount = totalGoalTargets > 0
      ? Math.round(goalBudget * cumulativeTarget / totalGoalTargets * scale) / scale : 0;
    amounts[item.id] = Math.round((cumulativeAmount - allocatedGoals) * scale) / scale;
    allocatedGoals = cumulativeAmount;
    item.projectedMonthly = Math.min(item.recommendedMonthly, amounts[item.id] * div);
    item.projectedMonths = item.projectedMonthly > 0
      ? Math.ceil(item.goalRemaining / item.projectedMonthly) : null;
    item.recommendedPercent = monthlyIncome > 0 ? 100 * item.projectedMonthly / monthlyIncome : null;
  });
  const ordinaryBudget = Math.max(0, Math.round((availableVariable - allocatedGoals) * scale) / scale);

  const autoWeights = Object.fromEntries(otherVariableItems.map(it => {
    const lowFactor = effectiveLowMode && it.id === 'couple' ? 0.3 : 1;
    const profileFactor = it.id === 'savings' && ['emergency', 'invest'].includes(state.profile.goal) ? 1.15
      : it.id === 'couple' && state.profile.goal === 'debt' ? 0.8 : 1;
    return [it.id, {
      lowFactor, profileFactor,
      effective: Math.max(1, Math.max(1, Number(it.weight) || 1) * lowFactor) * profileFactor
    }];
  }));
  const fixedShare = item => Math.max(0, Math.min(100, Number(item.lockedPercent) || 0));
  const lockedTotal = otherVariableItems.reduce((sum, item) => sum + fixedShare(item), 0);
  const freePercent = Math.max(0, 100 - lockedTotal);
  const freeItems = otherVariableItems.filter(item => !fixedShare(item));
  const wSum = freeItems.reduce((sum, item) => sum + autoWeights[item.id].effective, 0);
  let cumulative = 0;
  let allocated = 0;
  for (const item of otherVariableItems) {
    const share = fixedShare(item);
    const percent = share ? share * 100 / Math.max(100, lockedTotal)
      : wSum > 0 ? freePercent * autoWeights[item.id].effective / wSum : 0;
    normalizedShare[item.id] = percent;
    cumulative += percent;
    const position = Math.round(ordinaryBudget * Math.min(100, cumulative) / 100 * scale) / scale;
    amounts[item.id] = Math.round((position - allocated) * scale) / scale;
    allocated = position;
  }

  const customGoals = goalItems.filter(item => item.freePercent != null);
  const requestedPercent = customGoals.reduce((sum, item) => sum + item.freePercent, 0);
  const paidByEnvelope = Object.create(null);
  for (const payment of payments) {
    paidByEnvelope[payment.envelopeId] = Math.round(((paidByEnvelope[payment.envelopeId] || 0) + payment.income) * scale) / scale;
  }
  let remainingFreePercent = freePercent;
  if (requestedPercent > 0) {
    const autoUnits = freeItems.reduce((sum, item) => sum + Math.round(amounts[item.id] * scale), 0);
    const unassignedUnits = Math.max(0, Math.round((ordinaryBudget - allocated) * scale));
    const freeUnits = autoUnits + unassignedUnits;
    let assigned = 0;
    let previous = 0;
    let percent = 0;
    for (const item of customGoals) {
      percent += item.freePercent;
      const position = Math.round(freeUnits * percent / Math.max(100, requestedPercent));
      const capacity = Math.round((Math.max(0, item.goalRemaining) + (paidByEnvelope[item.id] || 0)) * scale);
      const units = Math.min(position - previous, capacity);
      amounts[item.id] = units / scale;
      assigned += units;
      previous = position;
    }
    // Assign from the unclaimed part first and reduce only the unlocked shares.
    const takenFromAuto = Math.max(0, assigned - unassignedUnits);
    let running = 0;
    let previousReduction = 0;
    for (const item of freeItems) {
      running += Math.round(amounts[item.id] * scale);
      const reduction = autoUnits > 0 ? Math.round(takenFromAuto * running / autoUnits) : 0;
      amounts[item.id] = (Math.round(amounts[item.id] * scale) - (reduction - previousReduction)) / scale;
      previousReduction = reduction;
      normalizedShare[item.id] *= autoUnits > 0 ? (autoUnits - takenFromAuto) / autoUnits : 1;
    }
    if (freeUnits > 0) remainingFreePercent = autoUnits > 0
      ? freePercent * (autoUnits - takenFromAuto) / autoUnits : freePercent * (freeUnits - assigned) / freeUnits;
    allocated += (assigned - takenFromAuto) / scale;
  }
  const reservedSavings = amounts.savings || 0;
  let fixedFunding = 0;
  let unassignedExtras = 0;
  const activeIds = new Set(allItems.filter(item => item.mode !== 'unused').map(item => item.id));
  if (activeDebts.length) activeIds.add('debts');
  for (const entry of periodExtras) {
    for (const allocation of entry.allocations) {
      const id = allocation.key;
      if (!activeIds.has(id)) {
        unassignedExtras += allocation.amount;
        continue;
      }
      if (allocation.coversFixed && (id === 'debts' || fixedItems.some(item => item.id === id))) {
        fixedFunding += allocation.amount;
      } else {
        amounts[id] = (amounts[id] || 0) + allocation.amount;
      }
    }
  }
  let manuallyAllocated = 0;
  const manualByEnvelope = Object.create(null);
  for (const entry of savedSurplus) {
    for (const row of entry.allocations) {
      if (!activeIds.has(row.key) || !Number.isFinite(row.amount) || row.amount <= 0) continue;
      manualByEnvelope[row.key] = (manualByEnvelope[row.key] || 0) + row.amount;
      amounts[row.key] = (amounts[row.key] || 0) + row.amount;
      manuallyAllocated += row.amount;
    }
  }
  const carryAmounts = Object.create(null);
  for (const entry of carries) {
    for (const row of entry.allocations || []) {
      if (!activeIds.has(row.key) || !(row.amount > 0)) continue;
      carryAmounts[row.key] = (carryAmounts[row.key] || 0) + row.amount;
      manualByEnvelope[row.key] = (manualByEnvelope[row.key] || 0) + row.amount;
      amounts[row.key] = (amounts[row.key] || 0) + row.amount;
    }
  }
  const savingsPayments = payments.filter(entry => entry.envelopeId === 'savings');
  const routedSavings = Object.create(null);
  let savingsOutflow = 0;
  for (const entry of savingsPayments) {
    const remainder = entry.savingsRemainder;
    if (!Number.isFinite(remainder) || remainder <= 0 ||
        (entry.creditedGoalId && state.goals.some(goal => goal.id === entry.creditedGoalId))) continue;
    const target = entry.savingsDestination;
    savingsOutflow += remainder;
    if (target !== 'savings' && !entry.creditedGoalId && activeIds.has(target)) {
      routedSavings[target] = (routedSavings[target] || 0) + remainder;
      amounts[target] = (amounts[target] || 0) + remainder;
    } else {
      unassignedExtras += remainder;
    }
  }
  let preserved = 0;
  for (const item of allItems.filter(item => item.mode !== 'unused')) {
    const paid = paidByEnvelope[item.id] || 0;
    if (!paid) continue;
    const current = amounts[item.id] || 0;
    const manual = manualByEnvelope[item.id] || 0;
    const protectedAmount = Math.max(paid, routedSavings[item.id] ? current : manual);
    amounts[item.id] = protectedAmount;
    preserved += protectedAmount - current;
  }
  const freeCarry = Math.max(0, carryTotal - Object.values(carryAmounts).reduce((sum, amount) => sum + amount, 0));
  let balance = freeCarry + unassignedExtras + heldSavings + Math.max(0, ordinaryBudget - allocated) - manuallyAllocated - preserved
    - Math.max(0, totalFixedRequired + heldSavings + paidInactiveSavings - baseIncome - Math.max(0, totalFixedRequired - baseIncome));
  if (balance < 0) {
    const adjustable = freeItems.filter(item => !paidByEnvelope[item.id]);
    const capacity = adjustable.reduce((sum, item) => sum + Math.max(0, amounts[item.id] - (manualByEnvelope[item.id] || 0) - (routedSavings[item.id] || 0)), 0);
    const reduction = Math.min(Math.round(-balance * scale), Math.round(capacity * scale));
    let running = 0;
    let previous = 0;
    for (const item of adjustable) {
      running += Math.max(0, amounts[item.id] - (manualByEnvelope[item.id] || 0) - (routedSavings[item.id] || 0));
      const cumulative = capacity > 0 ? Math.round(reduction * running / capacity) : 0;
      amounts[item.id] -= (cumulative - previous) / scale;
      previous = cumulative;
    }
    balance += reduction / scale;
  }
  if (state.core.savings.mode !== 'unused' && savingsOutflow > 0) {
    amounts.savings = Math.max(0, (amounts.savings || 0) - savingsOutflow);
    paidByEnvelope.savings = Math.max(0, (paidByEnvelope.savings || 0) - savingsOutflow);
  }
  for (const goal of goalItems) {
    const pending = Math.max(0, (amounts[goal.id] || 0) - (paidByEnvelope[goal.id] || 0));
    goal.projectedMonthly = pending * div;
    goal.projectedMonths = goal.projectedMonthly > 0 ? Math.ceil(goal.goalRemaining / goal.projectedMonthly) : null;
  }
  const fixedShortfall = Math.max(0, totalFixedRequired - baseIncome - fixedFunding) + Math.max(0, -balance);
  const hasShortfall = totalIncome > 0 && fixedShortfall > 0;
  const savings = (amounts.savings || 0) + allItems.filter(item => item.type === 'goal')
    .reduce((sum, item) => sum + (amounts[item.id] || 0), 0);
  const savingsIsFixed = state.core.savings.mode === 'fixed';
  const fixedSpending = totalFixedRequired - (savingsIsFixed ? reservedSavings : 0);
  const variableSpending = variableItems.reduce((sum, item) =>
    sum + (item.id === 'savings' || item.type === 'goal' ? 0 : amounts[item.id] || 0), 0);
  const unassignedSurplus = Math.max(0, Math.round(balance * scale) / scale);

  const denom = Math.max(totalIncome, totalFixedRequired, 1);
  const segments = [];
  if (totalDebtsPeriod > 0) segments.push({ color: '#FF3B30', pct: (totalDebtsPeriod / denom) * 100 });
  allItems.forEach(it => {
    if (it.mode !== 'unused' && (amounts[it.id] || 0) > 0) {
      segments.push({ color: it.color, pct: (amounts[it.id] / denom) * 100 });
    }
  });

  let monthlyBasics = totalDebtsMonthly;
  allItems.forEach(it => {
    if (it.mode !== 'unused' && it.isEssential) {
      monthlyBasics += it.mode === 'fixed' ? it.fixedAmount : (amounts[it.id] || 0) * div;
    }
  });

  const isEnvelopeDone = key => (key === 'savings' && savingsPayments.some(payment => payment.savingsRemainder != null)) ||
    (amounts[key] > 0 ? (paidByEnvelope[key] || 0) >= amounts[key] : Boolean(state.checkedKeys[key] || paidByEnvelope[key]));
  const savingsConfig = state.core.savings;
  const emergencyTarget = savingsConfig.emergencyTarget || monthlyBasics * 3;
  const transfersFromSavings = goalTransfersForPeriod(state.history, period).savings || 0;
  let emergencyBalance = savingsConfig.emergencyBalance || 0;
  let riskBalance = savingsConfig.riskBalance || 0;
  for (const entry of state.history) {
    if (entry.kind !== 'envelopePayment' || entry.envelopeId !== 'savings') continue;
    if (Number.isFinite(entry.emergencyCredit)) emergencyBalance += Math.max(0, entry.emergencyCredit);
    if (Number.isFinite(entry.riskCredit)) riskBalance += Math.max(0, entry.riskCredit);
  }
  emergencyBalance = Math.round(emergencyBalance * scale) / scale;
  riskBalance = Math.round(riskBalance * scale) / scale;
  const currentSavings = Math.max(0, Math.round(((amounts.savings || 0) - (paidByEnvelope.savings || 0) - transfersFromSavings) * scale));
  const savingsPayment = savingsPayments.length === 1 ? savingsPayments[0] : null;
  const savingsManualLimit = savingsPayment
    ? (savingsPayment.savingsRemainder != null ? savingsPayment.income
      : Math.round(((savingsPayment.emergencyCredit || 0) + (savingsPayment.riskCredit || 0)) * scale) / scale)
    : savingsPayments.length ? 0 : currentSavings / scale;
  const emergencyGap = emergencyTarget > 0
    ? Math.max(0, Math.round((emergencyTarget - emergencyBalance) * scale))
    : currentSavings;
  const preferredEmergency = savingsConfig.savingsStrategy === 'emergency' ? currentSavings : Math.round(currentSavings * 0.8);
  const emergencyUnits = Math.min(emergencyGap, preferredEmergency);
  const emergencySuggestion = emergencyUnits / scale;
  const riskSuggestion = (currentSavings - emergencyUnits) / scale;
  return {
    carryTotal, carryAmounts, savingsPayment, savingsManualLimit, emergencyTarget, emergencyBalance, riskBalance, remainingFreePercent, emergencySuggestion, riskSuggestion, period, div, payments, paidByEnvelope, isEnvelopeDone, periodExtras, fixedSpending, variableSpending, savings, baseSalary, totalIncome,
    activeDebts, totalDebtsPeriod, totalDebtsMonthly, totalDebtBalance, totalDebtInterestMonth,
    allItems, activeItems: allItems.filter(it => it.mode !== 'unused'),
    fixedItems, variableItems, unusedItems,
    totalFixedRequired, totalFixedMonthly, availableVariable,
    hasShortfall, fixedShortfall, unassignedSurplus,
    isLowPeriod, isHighPeriod, effectiveLowMode,
    amounts, normalizedShare, autoWeights, segments,
    monthlyBasics
  };
}
