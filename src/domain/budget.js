import { monthlyShare } from './calendar.js';
import { CORE_CATEGORIES } from '../state/defaults.js';
import { analyzeDebt } from './debts.js';

export function computeDistribution(state, period) {
  const div = period.paymentsInMonth;
  const baseSalary = Math.max(0, state.salary);
  const connectedAmt = state.connectedExtra ? Math.max(0, state.connectedExtra.amount) : 0;
  const totalIncome = baseSalary + connectedAmt;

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
      mode: cfg.mode, fixedAmount: cfg.fixedAmount, weight: cfg.weight
    });
  });

  state.services.forEach(s => {
    allItems.push({
      id: s.id, type: 'service', name: s.name,
      desc: s.custom ? 'Gasto personalizado' : 'Servicio / suscripción',
      color: s.color || '#5856D6', bgSoft: 'rgba(88,86,214,0.14)', emoji: s.emoji || '🎯',
      hasSplitDetail: false, isEssential: Boolean(s.isEssential),
      mode: s.mode, fixedAmount: s.fixedAmount, weight: s.weight
    });
  });

  const fixedItems = allItems.filter(it => it.mode === 'fixed');
  const variableItems = allItems.filter(it => it.mode === 'variable');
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
  const fixedShortfall = Math.max(0, totalFixedRequired - totalIncome);
  const hasShortfall = totalIncome > 0 && totalFixedRequired > totalIncome;
  const availableVariable = Math.max(0, totalIncome - totalFixedRequired);

  if (variableItems.length > 0 && availableVariable > 0) {
    const effW = {};
    let wSum = 0;
    variableItems.forEach(it => {
      let w = Math.max(1, Number(it.weight) || 1);
      if (effectiveLowMode && it.id === 'couple') w = Math.max(1, w * 0.3);
      if (state.profile.goal === 'emergency' || state.profile.goal === 'invest') {
        if (it.id === 'savings') w *= 1.15;
      } else if (state.profile.goal === 'debt') {
        if (it.id === 'couple') w *= 0.8;
      }
      effW[it.id] = w;
      wSum += w;
    });

    let alloc = 0;
    variableItems.forEach((it, idx) => {
      const ratio = wSum > 0 ? effW[it.id] / wSum : (1 / variableItems.length);
      normalizedShare[it.id] = ratio * 100;
      if (idx === variableItems.length - 1) {
        amounts[it.id] = Math.max(0, availableVariable - alloc);
      } else {
        const v = Math.min(availableVariable - alloc, (state.currency === 'USD' ? Math.round(availableVariable * ratio * 100) / 100 : Math.round(availableVariable * ratio)));
        amounts[it.id] = v;
        alloc += v;
      }
    });
  } else {
    const rawSum = variableItems.reduce((s, it) => s + Math.max(1, Number(it.weight) || 1), 0);
    variableItems.forEach(it => {
      amounts[it.id] = 0;
      normalizedShare[it.id] = rawSum > 0 ? (Math.max(1, Number(it.weight) || 1) / rawSum) * 100 : 0;
    });
  }

  const savings = amounts.savings || 0;
  const savingsIsFixed = state.core.savings.mode === 'fixed';
  const fixedSpending = totalFixedRequired - (savingsIsFixed ? savings : 0);
  const variableSpending = variableItems.reduce((sum, item) =>
    sum + (item.id === 'savings' ? 0 : amounts[item.id] || 0), 0);
  const unassignedSurplus = variableItems.length === 0 ? availableVariable : 0;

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

  let monthlyActiveServices = 0;
  let activeServicesCount = 0;
  state.services.forEach(s => {
    if (s.mode !== 'unused') {
      activeServicesCount++;
      monthlyActiveServices += s.mode === 'fixed' ? s.fixedAmount : (amounts[s.id] || 0) * div;
    }
  });

  return {
    period, div, fixedSpending, variableSpending, savings, baseSalary, connectedAmt, totalIncome,
    activeDebts, totalDebtsPeriod, totalDebtsMonthly, totalDebtBalance, totalDebtInterestMonth,
    allItems, activeItems: allItems.filter(it => it.mode !== 'unused'),
    fixedItems, variableItems, unusedItems,
    totalFixedRequired, totalFixedMonthly, availableVariable,
    hasShortfall, fixedShortfall, unassignedSurplus,
    isLowPeriod, isHighPeriod, effectiveLowMode,
    amounts, normalizedShare, segments,
    monthlyBasics, monthlyActiveServices, activeServicesCount
  };
}
