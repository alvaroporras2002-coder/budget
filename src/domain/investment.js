export function projectInterest({ principal, contribution, rate, years, deposits, compounding }) {
  const periods = Math.round(years * deposits);
  const effective = (1 + rate / 100 / compounding) ** (compounding / deposits) - 1;
  let balance = principal;
  const points = [{ year: 0, total: principal, contributed: principal }];
  for (let period = 1; period <= periods; period++) {
    balance = balance * (1 + effective) + contribution;
    if (period % deposits === 0 || period === periods) {
      points.push({ year: period / deposits, total: balance, contributed: principal + contribution * period });
    }
  }
  const contributed = principal + contribution * periods;
  return { total: balance, contributed, interest: balance - contributed, points };
}

export function calculatePosition({ balance, riskInput, riskMode, stopPips, pipSize, unitsPerLot, conversion = 1 }) {
  if (![balance, riskInput, stopPips, pipSize, unitsPerLot, conversion]
    .every(value => Number.isFinite(value) && value > 0)) return null;
  const risk = riskMode === 'amount' ? riskInput : balance * riskInput / 100;
  if (risk > balance) return null;
  const units = risk / (stopPips * pipSize * conversion);
  const lots = units / unitsPerLot;
  if (!Number.isFinite(lots) || !Number.isFinite(units) || lots <= 0) return null;
  return { lots, units, risk };
}
