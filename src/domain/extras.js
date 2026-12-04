export function computeExtraPlan(state, dist) {
  const amt = Math.max(0, state.extraDraft.amount);
  const round = value => state.currency === 'USD' ? Math.round(value * 100) / 100 : Math.round(value);
  const strat = state.extraDraft.strategy;
  const hasDebts = dist.activeDebts.length > 0;
  const shortfall = dist.fixedShortfall;
  const buckets = [];
  let rem = amt;

  if (amt <= 0) return { buckets: [], title: 'Ingresa un monto extra', subtitle: 'Empieza en 0 · Escribe un monto para ver el desglose', savingsPortion: 0 };

  if (strat === 'smart') {
    if (shortfall > 0 && rem > 0) {
      const c = Math.min(rem, shortfall);
      buckets.push({ key: 'deficit', name: 'Cubrir déficit de fijos', desc: 'Protege tus compromisos', emoji: '🛡️', color: '#FF3B30', amount: c, isSavings: false });
      rem -= c;
    }
    if (rem > 0) {
      if (hasDebts) {
        const s = round(rem * 0.40);
        const d = round(rem * 0.30);
        const f = rem - s - d;
        buckets.push({ key: 'save', name: 'Ahorro / Inversión', desc: '40% para crecer tu patrimonio', emoji: '📈', color: '#0EA5E9', amount: s, isSavings: true });
        buckets.push({ key: 'debt', name: 'Abono a deudas', desc: '30% para salir más rápido', emoji: '💳', color: '#FF9500', amount: d, isSavings: false });
        buckets.push({ key: 'fun',  name: 'Disfrute y metas', desc: '30% para celebrar sin culpa', emoji: '🎉', color: '#AF52DE', amount: f, isSavings: false });
      } else {
        const s = round(rem * 0.60);
        const f = rem - s;
        buckets.push({ key: 'save', name: 'Ahorro e Inversión', desc: '60% a rendimientos y colchón', emoji: '📈', color: '#0EA5E9', amount: s, isSavings: true });
        buckets.push({ key: 'fun',  name: 'Disfrute y metas', desc: '40% para disfrutar tu logro', emoji: '🎉', color: '#AF52DE', amount: f, isSavings: false });
      }
    }
    return {
      buckets,
      title: 'Estrategia Inteligente',
      subtitle: hasDebts ? '40% Ahorro · 30% Deudas · 30% Disfrute' : '60% Ahorro · 40% Disfrute',
      savingsPortion: buckets.filter(b => b.isSavings).reduce((a, b) => a + b.amount, 0)
    };
  }

  if (strat === 'wealth') {
    const s = round(amt * 0.70);
    const f = amt - s;
    buckets.push({ key: 'save', name: 'Ahorro e Inversión (70%)', desc: 'Acelera tus rendimientos', emoji: '🚀', color: '#28C76F', amount: s, isSavings: true });
    buckets.push({ key: 'fun',  name: 'Disfrute controlado (30%)', desc: 'Recompensa por tu ingreso', emoji: '❤️', color: '#AF52DE', amount: f, isSavings: false });
    return { buckets, title: 'Patrimonio (70/30)', subtitle: 'Enfoque fuerte en crecimiento', savingsPortion: s };
  }

  if (hasDebts) {
    const d = round(amt * 0.75);
    const s = amt - d;
    buckets.push({ key: 'debt', name: 'Abono directo a deuda (75%)', desc: `Prioriza "${dist.activeDebts[0].name}"`, emoji: '🔥', color: '#FF3B30', amount: d, isSavings: false });
    buckets.push({ key: 'save', name: 'Respaldo de emergencia (25%)', desc: 'Evita volver a endeudarte', emoji: '🛡️', color: '#0EA5E9', amount: s, isSavings: true });
    return { buckets, title: 'Matar Deudas (75/25)', subtitle: 'Libera flujo mensual rápido', savingsPortion: s };
  }
  buckets.push({ key: 'save', name: '100% Ahorro e Inversión', desc: 'Sin deudas activas, todo crece para ti', emoji: '🏆', color: '#28C76F', amount: amt, isSavings: true });
  return { buckets, title: 'Libre de Deudas', subtitle: '100% hacia tu patrimonio', savingsPortion: amt };
}

export function extraTargets(dist) {
  return [
    ...dist.activeItems.map(item => ({
      key: item.id, name: item.name, mode: item.mode,
      weight: item.weight || 1, isSavings: item.id === 'savings' || item.type === 'goal'
    })),
    ...(dist.activeDebts.length ? [{ key: 'debts', name: 'Deudas', mode: 'fixed', weight: 1 }] : [])
  ];
}

export function allocateExtra(state, dist) {
  const plan = computeExtraPlan(state, dist);
  const targets = extraTargets(dist);
  const scale = state.currency === 'USD' ? 100 : 1;
  const units = value => Math.round(value * scale);
  const total = units(state.extraDraft.amount);
  const allocations = [];
  const add = (target, value, coversFixed = false) => {
    if (value > 0) allocations.push({ ...target, amount: value / scale, coversFixed });
  };
  if (state.extraDraft.strategy === 'manual') {
    let shortfall = units(dist.fixedShortfall);
    for (const target of targets) {
      const requested = units(state.extraDraft.manual?.[target.key] || 0);
      const alreadyCovered = dist.periodExtras.flatMap(entry => entry.allocations)
        .filter(row => row.key === target.key && row.coversFixed)
        .reduce((sum, row) => sum + units(row.amount), 0);
      const funding = target.mode === 'fixed'
        ? Math.min(requested, shortfall, Math.max(0, units(dist.amounts[target.key] || 0) - alreadyCovered)) : 0;
      add(target, funding, true);
      add(target, requested - funding);
      shortfall -= funding;
    }
    return { allocations, remaining: (total - allocations.reduce((sum, row) => sum + units(row.amount), 0)) / scale };
  }
  const unassigned = { key: 'unassigned', name: 'Sin asignar', weight: 1 };
  for (const bucket of plan.buckets) {
    const choices = bucket.key === 'save' ? targets.filter(target => target.isSavings)
      : bucket.key === 'debt' ? targets.filter(target => target.key === 'debts')
      : bucket.key === 'deficit' ? targets.filter(target => target.mode === 'fixed').map(target => ({
        ...target, weight: dist.amounts[target.key] || 0
      })).filter(target => target.weight > 0)
      : targets.filter(target => target.mode === 'variable' && !target.isSavings);
    const destinations = choices.length ? choices : [unassigned];
    const totalWeight = destinations.reduce((sum, target) => sum + target.weight, 0);
    let weight = 0;
    let distributed = 0;
    for (const target of destinations) {
      weight += target.weight;
      const next = Math.round(units(bucket.amount) * weight / totalWeight);
      add(target, next - distributed, bucket.key === 'deficit');
      distributed = next;
    }
  }
  return { allocations, remaining: 0 };
}
