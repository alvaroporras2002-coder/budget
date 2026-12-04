import { icon, savedIconName } from '../components/icons.js';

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
      const selectedIcon = savedIconName(g.emoji);
      const goalIcon = icon(selectedIcon === 'target' && /emergencia/i.test(g.name) ? 'shield'
        : selectedIcon === 'target' && /viaje|vacaciones/i.test(g.name) ? 'travel' : selectedIcon);

      return `
        <article class="glass-card goal-card">
          <div class="goal-heading">
            <span class="goal-icon">${goalIcon}</span>
            <div>
              <h2>${esc(g.name)}</h2>
              <p>${fmtMoney(g.saved)} de ${fmtMoney(g.target)}</p>
            </div>
          </div>
          <progress class="money-progress" max="100" value="${pct}" aria-label="Avance de ${esc(g.name)}"></progress>
          <details class="goal-contribution">
            <summary>
              <span>${pct} %</span><span class="btn-primary">Aportar</span>
            </summary>
            <div class="goal-contribution-controls">
              <label>Monto del aporte
                <input type="text" inputmode="numeric" placeholder="0" class="input-box goal-custom-add-input" data-gid="${esc(g.id)}" />
              </label>
              <button type="button" class="btn-primary goal-add-submit-btn" data-gid="${esc(g.id)}">Guardar aporte</button>
            </div>
          </details>
          <details class="secondary-details">
            <summary>Detalles de la meta</summary>
            <p class="txt-sec">Faltan <strong>${fmtMoney(remaining)}</strong> · Plazo: ${g.months} meses</p>
            <p class="txt-sec">Aporte sugerido: <strong>${fmtMoney(suggestedMonthly)}/mes</strong></p>
            <button type="button" class="btn-secondary edit-goal-btn" data-gid="${esc(g.id)}">Editar meta</button>
          </details>
        </article>
      `;
    }).join('');

    document.getElementById('goalsContainer').innerHTML = `
      <section class="balance-hero goals-hero">
        <strong>${fmtMoney(totalSaved)}</strong>
        <p>ahorrados</p>
      </section>
      ${cardsHtml || `
        <section class="glass-card empty-state">
          ${icon('flag')}
          <h2>Todavía no tienes metas</h2>
          <p class="txt-sec">Crea una meta con el monto que quieres alcanzar y el plazo que tienes.</p>
        </section>
      `}
      ${state.goals.length ? `
        <details class="glass-card p-16 compact-section">
          <summary>Avance global</summary>
          <p>${fmtMoney(totalSaved)} de ${fmtMoney(totalTarget)} · ${overallPct} %</p>
          <progress class="money-progress" value="${overallPct}" max="100" aria-label="Avance total"></progress>
        </details>
      ` : ''}
    `;

    document.getElementById('goalsContainer').querySelectorAll('.edit-goal-btn').forEach(b => {
      b.addEventListener('click', () => openGoalSheet(b.dataset.gid));
    });

    document.getElementById('goalsContainer').querySelectorAll('.goal-custom-add-input').forEach(inp => {
      inp.addEventListener('input', e => {
        const v = parseNum(e.target.value);
        if (state.currency !== 'USD') e.target.value = v > 0 ? fmtInput(v) : '';
      });
    });

    document.getElementById('goalsContainer').querySelectorAll('.goal-add-submit-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const gid = btn.dataset.gid;
        const inp = btn.closest('.goal-contribution').querySelector('.goal-custom-add-input');
        const addAmt = inp ? parseNum(inp.value) : 0;
        if (addAmt <= 0) { showToast('Escribe un monto mayor a 0 para sumar'); return; }
        const g = state.goals.find(x => x.id === gid);
        if (!g) return;
        g.saved = g.saved + addAmt;
        state.history.unshift({
          id: 'goal_' + Date.now(),
          kind: 'goal',
          goalId: g.id,
          date: new Date().toISOString(),
          income: addAmt,
          concept: `Meta: ${g.name}`,
          savingsAmount: addAmt,
          buckets: [{ emoji: g.emoji, name: `Aporte a ${g.name}`, amount: addAmt }]
        });
        if (!saveState()) { state.history.shift(); g.saved -= addAmt; return; }
        renderGoalsView();
        showToast(`+${fmtMoney(addAmt)} sumados a "${g.name}" ✓`);
      });
    });
  }

  return renderGoalsView;
}
