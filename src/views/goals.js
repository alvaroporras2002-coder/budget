import { annualSavingsProjection, normalizeSavingsProduct, savingsProducts } from '../domain/savings.js';
import { goalTransfersForPeriod } from '../domain/budget.js?v=reparto-manual';
import { expensesForPeriod } from '../domain/expenses.js';
import { movementDate } from '../domain/movements.js';
import { editAmount } from '../domain/format.js?v=fondo-emergencia';
import { icon, goalIconName } from '../components/icons.js';

export const markup = `
<main id="view-goals" class="tab-view">
  <div id="goalsContainer" class="flex flex-col gap-12"></div>
</main>
`;

export function createView({ computeDistribution, esc, fmtInput, fmtMoney, openGoalSheet, saveState, showToast, state }) {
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

  function emergencyCard(balance, target) {
    const config = state.core.savings;
    const kind = 'emergency';
    const title = 'Fondo de emergencia';
    const product = normalizeSavingsProduct(config[kind + 'Product'], kind);
    const projection = annualSavingsProjection(balance, product);
    const customTarget = config[kind + "Target"];
    const pct = target > 0 ? Math.min(100, 100 * balance / target) : 0;

    return `
      <article class="glass-card goal-card" data-savings-card="${kind}">
        <div class="goal-heading">
          <span class="goal-icon">${icon('savings')}</span>
          <div><h2>${title}</h2><p><strong>${fmtMoney(balance)}</strong>${target > 0 ? ` <span>de ${fmtMoney(target)}</span>` : ''}</p></div>
        </div>
        ${target > 0 ? `<div class="goal-progress-line"><progress class="money-progress" max="100" value="${pct}" aria-label="Avance de ${title}"></progress><small>${Math.round(pct)} %</small></div>` : ''}
        <details class="secondary-details goal-fund-details">
          <summary>Detalles del fondo</summary>
          ${product.type ? `<p class="txt-sec goal-product">${savingsProducts[kind][product.type]}</p>` : ''}
        ${projection ? `<details class="secondary-details goal-projection">
          <summary>Proyección a 1 año <strong>${fmtMoney(projection.total)}</strong></summary>
          <div class="savings-allocation">
            <div><span>Rendimiento estimado</span><strong>${fmtMoney(projection.earnings)}</strong></div>
          </div>
          <p class="txt-sec">Estimación al ${product.annualRate.toLocaleString('es-CR')} % anual sobre el saldo actual, sin nuevos aportes. Tasas variables, impuestos y comisiones pueden cambiar el resultado.</p>
        </details>` : ''}

          <form class="goal-contribution-controls" data-savings-form="${kind}">
            <p class="txt-sec">El objetivo sugerido equivale a tres meses de gastos básicos. Puedes definir el tuyo.</p>
            <label>Objetivo (opcional)
              <input class="input-box" name="target" inputmode="${state.currency === 'USD' ? 'decimal' : 'numeric'}"
                value="${fmtInput(customTarget)}" placeholder="Usar objetivo sugerido" />
            </label>
            <label>Saldo inicial
              <input class="input-box" name="initialBalance" inputmode="${state.currency === 'USD' ? 'decimal' : 'numeric'}"
                value="${fmtInput(config[kind + 'Balance'] || 0)}" required />
            </label>
            <p class="txt-sec">Ingresa el saldo que tenías antes de tus aportes en MONI. Los aportes de Ahorro e inversión se suman al confirmar el sobre.</p>
            <label>Dónde lo tienes
              <select class="input-box" name="product">
                <option value="">Sin indicar</option>
                ${Object.entries(savingsProducts[kind]).map(([id, label]) =>
                  `<option value="${id}" ${id === product.type ? 'selected' : ''}>${label}</option>`).join('')}
              </select>
            </label>
            <label ${!product.type || product.type === 'cash' ? 'hidden' : ''}>Tasa anual efectiva (%) · opcional
              <input class="input-box" name="annualRate" type="number" inputmode="decimal" step="any" min="-100" max="1000"
                value="${product.annualRate ?? ''}" ${!product.type || product.type === 'cash' ? 'disabled' : ''} />
            </label>
            <button class="btn-secondary" type="submit">Guardar cambios</button>
          </form>
        </details>
      </article>
    `;
  }

  function renderGoalsView() {
    document.getElementById('openNewGoalBtn').hidden = state.activeTab !== 'goals' || !state.goals.length;
    const dist = computeDistribution();
    const sources = fundingSources(dist);
    const distributionGoals = new Map(dist.activeItems.filter(item => item.type === 'goal').map(item => [item.goalId, item]));
    const totalTarget = state.goals.reduce((s, g) => s + g.target, dist.emergencyTarget);
    const totalSaved = state.goals.reduce((s, g) => s + g.saved, dist.emergencyBalance);
    const progressSaved = state.goals.reduce((s, g) => s + Math.min(g.saved, g.target),
      Math.min(dist.emergencyBalance, dist.emergencyTarget));
    const overallPct = totalTarget > 0 ? Math.min(100, Math.round((progressSaved / totalTarget) * 100)) : 0;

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
          <p class="txt-sec">Faltan <strong>${fmtMoney(remaining)}</strong>${remaining ? ` · Para llegar a tiempo: ${fmtMoney(suggestedMonthly)}/mes` : ''}</p>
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
              <output class="txt-sec goal-contribution-preview" aria-live="polite"></output>
              <button type="button" class="btn-primary goal-add-submit-btn" data-gid="${esc(g.id)}">Guardar aporte</button>
            </div>
          </details>
          <details class="secondary-details">
            <summary>Detalles de la meta</summary>
            <p class="txt-sec">Plazo previsto: ${g.months} meses</p>
            ${remaining && projectedMonths ? `<p class="txt-sec">Con tu reparto actual: ~${projectedMonths} meses</p>` : ''}
            ${remaining && !projectedMonths ? '<p class="txt-sec">Con tu reparto actual: sin aporte periódico.</p>' : ''}
            <button type="button" class="btn-secondary edit-goal-btn" data-gid="${esc(g.id)}">Editar meta</button>
          </details>
        </article>
      `;
    }).join('');

    document.getElementById('goalsContainer').innerHTML = `
      ${emergencyCard(dist.emergencyBalance, dist.emergencyTarget)}
      ${cardsHtml || `
        <section class="empty-state design-goal-empty">
          <span class="design-empty-icon">${icon('target')}</span>
          <h2>Añade una meta personal</h2>
          <p class="txt-sec">Elige un monto objetivo y empieza a ahorrar.</p>
          <button class="btn-primary create-first-goal" type="button">Crear primera meta</button>
        </section>
      `}
      ${totalSaved || state.goals.length ? `<section class="balance-hero goals-hero ux-goals-total">
        <strong>${fmtMoney(totalSaved)}</strong>
        <p>en ahorro y metas</p>
      </section>` : ''}
      ${totalTarget > 0 ? `
        <details class="glass-card p-16 compact-section">
          <summary>Avance global</summary>
          <p>${fmtMoney(progressSaved)} de ${fmtMoney(totalTarget)} · ${overallPct} %</p>
          <progress class="money-progress" value="${overallPct}" max="100" aria-label="Avance total"></progress>
        </details>
      ` : ''}
    `;

    document.querySelectorAll('[data-savings-form]').forEach(form => {
      const kind = form.dataset.savingsForm;
      const { initialBalance, target, product, annualRate } = form.elements;
      for (const field of [initialBalance, target]) {
        field.addEventListener('input', () => {
          field.setCustomValidity(editAmount(field, state.currency) === null ? 'Ingresa un monto válido.' : '');
        });
      }
      product.addEventListener('change', () => {
        annualRate.value = '';
        annualRate.disabled = !product.value || product.value === 'cash';
        annualRate.closest('label').hidden = annualRate.disabled;
      });
      form.addEventListener('submit', event => {
        event.preventDefault();
        const amount = editAmount(initialBalance, state.currency);
        const goal = editAmount(target, state.currency);
        if (amount === null || goal === null) { showToast('Ingresa un monto válido'); return; }
        const previous = state.core.savings;
        state.core.savings = {
          ...previous,
          [kind + 'Balance']: amount,
          [kind + 'Target']: goal || null,
          [kind + 'Product']: normalizeSavingsProduct({
            type: product.value,
            annualRate: annualRate.valueAsNumber
          }, kind)
        };
        if (!saveState()) { state.core.savings = previous; return; }
        renderGoalsView();
        document.querySelector(`[data-savings-card="${kind}"] summary`)?.focus();
        showToast('Cambios guardados');
      });
    });

    document.querySelector('.create-first-goal')?.addEventListener('click', () => openGoalSheet());
    document.getElementById('goalsContainer').querySelectorAll('.edit-goal-btn').forEach(b => {
      b.addEventListener('click', () => openGoalSheet(b.dataset.gid));
    });

    document.getElementById('goalsContainer').querySelectorAll('.goal-custom-add-input').forEach(inp => {
      inp.addEventListener('input', () => editAmount(inp, state.currency));
    });

    document.querySelectorAll('.goal-contribution-controls:has(.goal-custom-add-input)').forEach(form => {
      const amount = form.querySelector('.goal-custom-add-input');
      const source = form.querySelector('.goal-funding-source');
      const preview = form.querySelector('.goal-contribution-preview');
      const render = () => {
        const value = editAmount(amount, state.currency);
        const goal = state.goals.find(item => item.id === amount.dataset.gid);
        const from = sources.find(item => item.id === source.value)?.name;
        preview.textContent = value > 0 && goal
          ? `${goal.name} +${fmtMoney(value)} · ${from ? 'Sale de ' + from : 'Dinero fuera del presupuesto'}` : '';
      };
      amount.addEventListener('input', render);
      source.addEventListener('change', render);
    });
    document.getElementById('goalsContainer').querySelectorAll('.goal-add-submit-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const gid = btn.dataset.gid;
        const inp = btn.closest('.goal-contribution').querySelector('.goal-custom-add-input');
        const addAmt = editAmount(inp, state.currency);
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
