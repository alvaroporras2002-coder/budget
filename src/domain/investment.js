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

export function calculatePosition({ balance, riskPercent, entry, stop, unitsPerLot, step, direction }) {
  const distance = direction === 'sell' ? stop - entry : entry - stop;
  if (![balance, riskPercent, entry, stop, unitsPerLot, step, distance].every(value => Number.isFinite(value) && value > 0) || riskPercent > 100) return null;
  const risk = balance * riskPercent / 100;
  const lots = Math.floor(risk / (distance * unitsPerLot * step)) * step;
  const units = lots * unitsPerLot;
  return { risk, lots, units, estimatedLoss: units * distance };
}
