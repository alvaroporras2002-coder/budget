export function getTotalSavedInHistory(state) {
  return state.history.reduce((sum, item) => {
    if (item.kind === 'extra') return sum + (item.savingsAmount || 0);
    if (item.kind === 'goal') return sum + (item.income || 0);
    return sum + ((item.amounts && item.amounts.savings) || 0);
  }, 0);
}

export function computeMarketProjection(state) {
  const rates = {
    conservative: { label: 'Conservador (~5% anual)', apr: 0.05, low: 0.035, high: 0.065, note: 'Perfil de menor volatilidad; busca estabilidad y preservación.' },
    moderate:     { label: 'Bolsa Indexada (~8% anual)', apr: 0.08, low: 0.055, high: 0.105, note: 'Aproximación histórica de índices amplios de mercado a largo plazo.' },
    growth:       { label: 'Crecimiento Bolsa (~11% anual)', apr: 0.11, low: 0.070, high: 0.145, note: 'Mayor potencial de crecimiento a cambio de fluctuaciones más fuertes.' }
  };

  const cfg = rates[state.marketSim.profile] || rates.moderate;
  const pmt = Math.max(0, Number(state.marketSim.monthlyContrib) || 0);
  const init = Math.max(0, Number(state.marketSim.initialSum) || 0);
  const years = Math.max(1, Number(state.marketSim.years) || 5);
  const months = years * 12;

  function fv(annualRate) {
    const r = annualRate / 12;
    if (r === 0) return init + pmt * months;
    const growthInit = init * Math.pow(1 + r, months);
    const growthPmt = pmt * ((Math.pow(1 + r, months) - 1) / r);
    return Math.round(growthInit + growthPmt);
  }

  const totalContrib = Math.round(init + pmt * months);
  const baseVal = fv(cfg.apr);
  const lowVal = fv(cfg.low);
  const highVal = fv(cfg.high);
  const estGain = Math.max(0, baseVal - totalContrib);

  return { cfg, pmt, init, years, totalContrib, baseVal, lowVal, highVal, estGain };
}
