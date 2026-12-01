export const markup = `
<main id="view-goals" class="tab-view">
  <div id="goalsContainer" class="flex flex-col gap-12"></div>
</main>
`;

export function createView({ esc, fmtInput, fmtMoney, openGoalSheet, parseNum, saveState, showToast, state }) {
  function renderGoalsView() {
    const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);
    const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
    const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

    const cardsHtml = state.goals.map(g => {
      const pct = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
      const remaining = Math.max(0, g.target - g.saved);
      const suggestedMonthly = g.months > 0 ? Math.ceil(remaining / g.months) : remaining;

      return `
        <article class="glass-card p-16">
          <div class="flex items-start justify-between gap-10">
            <div class="flex items-center gap-10 min-w-0">
              <div class="icon-box" style="background:var(--fill-soft);">${g.emoji}</div>
              <div class="min-w-0">
                <h3 class="truncate" style="font-size:0.96875rem;font-weight:800;margin:0;">${esc(g.name)}</h3>
                <p class="txt-sec" style="font-size:0.71875rem;margin:0.125rem 0 0;">
                  Plazo: <strong>${g.months} meses</strong> · Aporte sugerido: <strong class="txt-blue">${fmtMoney(suggestedMonthly)}/mes</strong>
                </p>
              </div>
            </div>
            <button type="button" class="mini-pill-btn edit-goal-btn shrink-0" data-gid="${g.id}">Editar</button>
          </div>

          <div class="flex items-baseline justify-between gap-8 mt-12 mb-6">
            <span style="font-size:1.125rem;font-weight:900;color:${g.color};">${fmtMoney(g.saved)}</span>
            <span class="txt-sec" style="font-size:0.75rem;font-weight:700;">de ${fmtMoney(g.target)} (${pct}%)</span>
          </div>

          <div style="width:100%;height:0.65rem;border-radius:999px;background:var(--fill-soft);overflow:hidden;">
            <div style="width:${pct}%;height:100%;border-radius:999px;background:${g.color};transition:width 0.45s var(--spring);"></div>
          </div>

          <div class="flex items-center justify-between flex-wrap gap-6 mt-10">
            <span class="txt-ter" style="font-size:0.71875rem;">Faltan: <strong>${fmtMoney(remaining)}</strong></span>
            <div class="flex items-center gap-6">
              <input type="text" inputmode="numeric" placeholder="Monto a sumar" class="input-box goal-custom-add-input" data-gid="${g.id}" style="width:7.5rem;padding:0.35rem 0.55rem;font-size:0.75rem;min-height:1.95rem;" />
              <button type="button" class="mini-pill-btn goal-add-submit-btn" data-gid="${g.id}" style="background:rgba(24,169,87,0.16);color:var(--ios-green);">+ Sumar</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    document.getElementById('goalsContainer').innerHTML = `
      <section class="glass-card p-18">
        <div class="flex items-center justify-between gap-10">
          <div>
            <p class="section-heading">Metas Específicas</p>
            <h2 style="font-size:1.35rem;font-weight:900;margin:0.2rem 0 0;">${fmtMoney(totalSaved)} <span class="txt-sec" style="font-size:0.875rem;font-weight:700;">/ ${fmtMoney(totalTarget)}</span></h2>
          </div>
          <button id="openNewGoalBtn" type="button" class="mini-pill-btn shrink-0" style="background:var(--ios-blue);color:#FFFFFF;padding:0.45rem 0.85rem;font-size:0.78125rem;">
            + Nueva meta
          </button>
        </div>

        <div style="width:100%;height:0.625rem;border-radius:999px;background:var(--fill-soft);overflow:hidden;margin-top:0.75rem;">
          <div style="width:${overallPct}%;height:100%;border-radius:999px;background:linear-gradient(90deg,var(--ios-blue),var(--ios-green));transition:width 0.5s var(--spring);"></div>
        </div>

        <p class="txt-sec mt-8" style="font-size:0.75rem;margin:0.5rem 0 0;line-height:1.4;">
          Avance global: <strong>${overallPct}%</strong>. Agrega tus propias metas (carro, viaje, fondo de emergencia o estudios) con los montos que decidas.
        </p>
      </section>

      <div class="flex flex-col gap-10">${cardsHtml || `
        <div class="glass-card p-20 text-center">
          <div style="font-size:1.875rem;margin-bottom:0.375rem;">🎯</div>
          <p style="font-size:0.9375rem;font-weight:800;margin:0;">Sin metas creadas todavía (0)</p>
          <p class="txt-sec" style="font-size:0.8125rem;margin:0.25rem 0 0.875rem;">Crea tu primera meta con su objetivo, meses y ahorro inicial propio.</p>
          <button id="emptyCreateGoalBtn" type="button" class="btn-primary">+ Crear mi primera meta</button>
        </div>
      `}</div>
    `;

    document.getElementById('openNewGoalBtn').addEventListener('click', () => openGoalSheet(null));
    const emptyBtn = document.getElementById('emptyCreateGoalBtn');
    if (emptyBtn) emptyBtn.addEventListener('click', () => openGoalSheet(null));

    document.getElementById('goalsContainer').querySelectorAll('.edit-goal-btn').forEach(b => {
      b.addEventListener('click', () => openGoalSheet(b.dataset.gid));
    });

    document.getElementById('goalsContainer').querySelectorAll('.goal-custom-add-input').forEach(inp => {
      inp.addEventListener('input', e => {
        const v = parseNum(e.target.value);
        e.target.value = v > 0 ? fmtInput(v) : '';
      });
    });

    document.getElementById('goalsContainer').querySelectorAll('.goal-add-submit-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const gid = btn.dataset.gid;
        const inp = document.querySelector(`.goal-custom-add-input[data-gid="${gid}"]`);
        const addAmt = inp ? parseNum(inp.value) : 0;
        if (addAmt <= 0) { showToast('Escribe un monto mayor a 0 para sumar'); return; }
        const g = state.goals.find(x => x.id === gid);
        if (!g) return;
        g.saved = g.saved + addAmt;
        state.history.unshift({
          id: 'goal_' + Date.now(),
          kind: 'goal',
          date: new Date().toISOString(),
          income: addAmt,
          concept: `${g.emoji} Meta: ${g.name}`,
          savingsAmount: addAmt,
          buckets: [{ emoji: g.emoji, name: `Aporte a ${g.name}`, amount: addAmt }]
        });
        saveState();
        renderGoalsView();
        showToast(`+${fmtMoney(addAmt)} sumados a "${g.name}" ✓`);
      });
    });
  }

  return renderGoalsView;
}
