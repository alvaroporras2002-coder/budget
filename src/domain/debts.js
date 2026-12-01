const MAX_MONTHS = 480;

export function analyzeDebt(debt) {
  const bal = Math.max(0, Number(debt.balance) || 0);
  const pmt = Math.max(0, Number(debt.amount) || 0);
  const apr = debt.apr == null ? null : Math.max(0, Number(debt.apr) || 0);
  const monthlyRate = (apr || 0) / 1200;
  const hasTerms = bal > 0 && pmt > 0 && apr !== null;
  const interest = bal * monthlyRate;
  const estInterestMonth = hasTerms ? Math.round(interest) : 0;
  const estPrincipalMonth = hasTerms ? Math.max(0, Math.round(pmt - interest)) : 0;
  const negativeAmort = hasTerms && pmt <= interest;
  const result = hasTerms && !negativeAmort
    ? project([{ balance: bal, payment: pmt, rate: monthlyRate }], 0)
    : null;
  let payoffLabel = '';
  if (result?.months) {
    const payoffDate = new Date();
    payoffDate.setDate(1);
    payoffDate.setMonth(payoffDate.getMonth() + result.months);
    payoffLabel = payoffDate.toLocaleDateString('es', { month: 'short', year: 'numeric' });
  }
  return {
    bal, pmt, apr, hasTerms, months: result?.months, estInterestMonth, estPrincipalMonth,
    totalInterest: result?.interest, negativeAmort, payoffLabel
  };
}

function project(debts, extra) {
  const accounts = debts.map(debt => ({ ...debt }));
  const monthlyBudget = accounts.reduce((sum, debt) => sum + debt.payment, extra);
  let interest = 0;
  for (let month = 1; month <= MAX_MONTHS; month++) {
    let unallocated = monthlyBudget;
    for (const account of accounts) {
      const accrued = account.balance * account.rate;
      interest += accrued;
      account.balance += accrued;
      const payment = Math.min(account.balance, account.payment);
      account.balance -= payment;
      unallocated -= payment;
    }
    for (const account of accounts) {
      const payment = Math.min(account.balance, Math.max(0, unallocated));
      account.balance -= payment;
      unallocated -= payment;
    }
    if (accounts.every(account => account.balance < 0.005)) {
      return { months: month, interest: Math.round(interest) };
    }
  }
  return { months: null, interest: null };
}

export function simulateDebtPayoffPlan(state, extraMonthly, strategy) {
  const active = state.debts.filter(debt => debt.active);
  if (!active.length || active.some(debt => !(debt.amount > 0 && debt.balance > 0 && debt.apr != null))) return null;
  const accounts = active.map(debt => ({
    balance: debt.balance, payment: debt.amount, rate: debt.apr / 1200
  }));
  accounts.sort(strategy === 'snowball'
    ? (a, b) => a.balance - b.balance || b.rate - a.rate
    : (a, b) => b.rate - a.rate || a.balance - b.balance);
  const base = project(accounts, 0);
  const boosted = project(accounts, Math.max(0, Number(extraMonthly) || 0));
  const comparable = base.months !== null && boosted.months !== null;
  return {
    baseMonths: base.months,
    newMonths: boosted.months,
    monthsSaved: comparable ? Math.max(0, base.months - boosted.months) : null,
    interestSaved: comparable ? Math.max(0, base.interest - boosted.interest) : null
  };
}
