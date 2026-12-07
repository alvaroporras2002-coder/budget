export const savingsProducts = {
  emergency: {
    cash: 'Efectivo',
    account: 'Cuenta corriente o de ahorro',
    highYield: 'Cuenta de ahorro remunerada',
    deposit: 'Certificado de depósito (CDP)',
    fund: 'Fondo de inversión',
    other: 'Otro'
  },
  risk: {
    stocks: 'Acciones',
    etf: 'ETF',
    fund: 'Fondo de inversión',
    bonds: 'Bonos',
    crypto: 'Criptoactivos',
    other: 'Otro'
  }
};

export function normalizeSavingsProduct(value, kind) {
  const type = Object.hasOwn(savingsProducts[kind], value?.type) ? value.type : '';
  const rate = value?.annualRate;
  return {
    type,
    annualRate: type && type !== 'cash' && Number.isFinite(rate) && rate >= -100 && rate <= 1000 ? rate : null
  };
}

export function annualSavingsProjection(balance, { annualRate }) {
  if (annualRate == null) return null;
  const value = Math.round(balance * annualRate / 100 * 100) / 100;
  return { earnings: value, total: Math.round((balance + value) * 100) / 100 };
}
