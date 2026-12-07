import { goalTransfersForPeriod } from '../domain/budget.js';
import { expensesForPeriod } from '../domain/expenses.js';
import { movementDate } from '../domain/movements.js';
import { editColones } from '../domain/format.js';
import { icon, goalIconName } from '../components/icons.js';

export const markup = `
<main id="view-goals" class="tab-view">
  <div id="goalsContainer" class="flex flex-col gap-12"></div>
</main>
`;

export function createView({ computeDistribution, esc, fmtMoney, openGoalSheet, parseNum, saveState, showToast, state }) {
  function fundingSources(dist) {
    const transfers = goalTransfersForPeriod(state.history, dist.period);
    const { byCategory } = expensesForPeriod(state.expenses, dist.period);
    return dist.activeItems.filter(item => item.type !== 'goal' && (item.mode === 'variable' || item.id === 'savings'))
      .map(item => ({
        id: item.id,
        name: item.name,
        available: (dist.amounts[item.id] || 0) - Math.max(byCategory[item.id] || 0, dist.paidByEnvelope[item.id] || 0) - (transfers[item.id] || 0)
      })).filter(item => item.available > 0);
  }

  function renderGoalsView() {
    document.getElementById('openNewGoalBtn').hidden = state.activeTab !== 'goals' || !state.goals.length;
    const dist = computeDistribution();
    const sources = fundingSources(dist);
    const distributionGoals = new Map(dist.activeItems.filter(item => item.type === 'goal').map(item => [item.goalId, item]));
    const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);
    const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
    const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

    const cardsHtml = state.goals.map(g => {
      const pct = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
      const remaining = Math.max(0, g.target - g.saved);
      const scale = state.currency === 'USD' ? 100 : 1;
      const suggestedMonthly = Math.ceil(remaining * scale / Math.max(1, g.months || 1)) / scale;
      const projectedMonths = distributionGoals.get(g.id)?.projectedMonths;
      const goalIcon = icon(goalIconName(g.name, g.emoji));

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
          <p class="txt-sec">Faltan <strong>${fmtMoney(remaining)}</strong>${remaining ? ` · Aporte sugerido: ${fmtMoney(suggestedMonthly)}/mes` : ''}</p>
          <details class="goal-contribution">
            <summary>
              <span>${pct} %</span><span class="btn-primary">Aportar</span>
            </summary>
            <div class="goal-contribution-controls">
              <label>Monto del aporte
                <input type="text" inputmode="${state.currency === 'USD' ? 'decimal' : 'numeric'}" placeholder="0" class="input-box goal-custom-add-input" data-gid="${esc(g.id)}" />
              </label>
              <label>Origen del aporte
                <select class="input-box goal-funding-source">
                  <option value="">Dinero fuera del presupuesto</option>
                  ${sources.map(item => `<option value="${esc(item.id)}">${esc(item.name)} · ${fmtMoney(item.available)} disponible</option>`).join('')}
                </select>
              </label>
              <button type="button" class="btn-primary goal-add-submit-btn" data-gid="${esc(g.id)}">Guardar aporte</button>
            </div>
          </details>
          <details class="secondary-details">
            <summary>Detalles de la meta</summary>
            <p class="txt-sec">Plazo previsto: ${g.months} meses</p>
            ${remaining && projectedMonths ? `<p class="txt-sec">Al ritmo del presupuesto: aprox. ${projectedMonths} meses</p>` : ''}
            <button type="button" class="btn-secondary edit-goal-btn" data-gid="${esc(g.id)}">Editar meta</button>
          </details>
        </article>
      `;
    }).join('');

    document.getElementById('goalsContainer').innerHTML = `
      ${state.goals.length ? `<section class="balance-hero goals-hero">
        <strong>${fmtMoney(totalSaved)}</strong>
        <p>ahorrados</p>
      </section>` : ''}
      ${cardsHtml || `
        <section class="empty-state design-goal-empty">
          <span class="design-empty-icon">${icon('target')}</span>
          <h2>Aún no tienes metas</h2>
          <p class="txt-sec">Elige un monto objetivo y empieza a ahorrar.</p>
          <button class="btn-primary create-first-goal" type="button">Crear primera meta</button>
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

    document.querySelector('.create-first-goal')?.addEventListener('click', () => openGoalSheet());
    document.getElementById('goalsContainer').querySelectorAll('.edit-goal-btn').forEach(b => {
      b.addEventListener('click', () => openGoalSheet(b.dataset.gid));
    });

    document.getElementById('goalsContainer').querySelectorAll('.goal-custom-add-input').forEach(inp => {
      if (state.currency !== 'USD') inp.addEventListener('input', () => editColones(inp));
    });

    document.getElementById('goalsContainer').querySelectorAll('.goal-add-submit-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const gid = btn.dataset.gid;
        const inp = btn.closest('.goal-contribution').querySelector('.goal-custom-add-input');
        const addAmt = state.currency === 'USD' ? parseNum(inp.value) : editColones(inp);
        if (addAmt === null) { showToast('Formato de monto no válido'); return; }
        if (addAmt <= 0) { showToast('Escribe un monto mayor a 0 para sumar'); return; }
        const g = state.goals.find(x => x.id === gid);
        if (!g) return;
        const current = computeDistribution();
        const sourceId = inp.closest('.goal-contribution').querySelector('.goal-funding-source').value;
        const source = sourceId ? fundingSources(current).find(item => item.id === sourceId) : null;
        if (sourceId && (!source || Math.round(addAmt * 100) > Math.round(source.available * 100))) {
          showToast('El sobre no tiene suficiente saldo para este aporte');
          return;
        }
        const previousSaved = g.saved;
        g.saved = Math.round((g.saved + addAmt) * 100) / 100;
        state.history.unshift({
          id: 'goal_' + (globalThis.crypto?.randomUUID?.() || Date.now()),
          kind: 'goal',
          goalId: g.id,
          ...(source && { sourceEnvelope: source.id, sourceName: source.name, budgetDate: movementDate(current.period) }),
          date: new Date().toISOString(),
          income: addAmt,
          concept: `Meta: ${g.name}`,
          savingsAmount: addAmt,
          buckets: [{ emoji: g.emoji, name: `Aporte a ${g.name}`, amount: addAmt }]
        });
        if (!saveState()) { state.history.shift(); g.saved = previousSaved; return; }
        renderGoalsView();
        showToast(`+${fmtMoney(addAmt)} sumados a "${g.name}" ✓`);
      });
    });
  }

  return renderGoalsView;
}
