import { formatDate } from '../domain/calendar.js';
import { expensesForPeriod } from '../domain/expenses.js';

export const markup = `
<main id="view-history" class="tab-view">
  <section class="glass-card p-20 text-center" style="background:linear-gradient(135deg, rgba(0,122,255,0.90), rgba(14,165,233,0.86));color:#FFFFFF;border-color:rgba(255,255,255,0.35);">
    <p style="font-size:0.71875rem;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;opacity:0.88;margin:0;">
      Total ahorrado e invertido
    </p>
    <p id="totalSavedHero" style="font-size:2.125rem;font-weight:900;letter-spacing:-0.03em;margin:0.375rem 0 0;">₡0</p>
    <div class="flex items-center justify-between gap-8 mt-16" style="padding-top:0.75rem;border-top:1px solid rgba(255,255,255,0.24);font-size:0.8125rem;">
      <span id="historyCountText" style="opacity:0.92;">0 registros</span>
      <span id="totalIncomeHero" style="font-weight:800;">Total de registros: ₡0</span>
    </div>
  </section>

  <h2 class="section-heading text-center mt-4">Salarios, extras y aportes guardados</h2>
  <div id="historyList" class="flex flex-col gap-10"></div>
</main>
`;

export function createView({ esc, fmtMoney, getTotalSavedInHistory, openConfirm, saveState, showToast, state }) {
  function renderHistoryView() {
    const totalSaved = getTotalSavedInHistory();
    const totalInc = state.history.reduce((s, x) => s + (x.income || 0), 0);

    document.getElementById('totalSavedHero').textContent = fmtMoney(totalSaved);
    document.getElementById('totalIncomeHero').textContent = `Total de registros: ${fmtMoney(totalInc)}`;
    document.getElementById('historyCountText').textContent =
      `${state.history.length} ${state.history.length === 1 ? 'registro' : 'registros'}`;

    const listEl = document.getElementById('historyList');
    if (state.history.length === 0) {
      listEl.innerHTML = `
        <div class="glass-card p-20 text-center">
          <div style="font-size:1.875rem;margin-bottom:0.375rem;">🗂️</div>
          <p style="font-size:0.9375rem;font-weight:800;margin:0;">Historial en cero (0 registros)</p>
          <p class="txt-sec" style="font-size:0.8125rem;margin:0.25rem 0 0;">Guarda tus pagos desde "Dividir", tus extras desde "Extras" o aportes a tus "Metas".</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = state.history.map(e => {
      const dStr = new Date(e.date).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' });
      const isExtra = e.kind === 'extra';
      const isGoal = e.kind === 'goal';
      const saved = isExtra ? (e.savingsAmount || 0) : (isGoal ? (e.income || 0) : ((e.amounts && e.amounts.savings) || 0));
      const datedPeriod = e.periodStart && e.periodEnd
        ? `${formatDate(e.periodStart)} – ${formatDate(e.periodEnd)}` : dStr;
      const spending = e.periodStart && e.periodEnd ? expensesForPeriod(state.expenses, {
        start: e.periodStart, end: e.periodEnd
      }) : null;
      const pTag = e.period === 'weekly' ? 'Semanal' : (e.period === 'biweekly' ? 'Quincenal' : 'Mensual');

      let rows = '';
      if ((isExtra || isGoal) && Array.isArray(e.buckets)) {
        rows = e.buckets.map(b => `<div class="flex justify-between" style="font-size:0.78125rem;padding:0.1875rem 0;"><span class="txt-sec">${b.emoji || '•'} ${esc(b.name)}</span><strong>${fmtMoney(b.amount)}</strong></div>`).join('');
      } else {
        rows = Object.keys(e.amounts || {}).map(k => {
          const v = e.amounts[k];
          if (!v) return '';
          const lbl = (e.labels && e.labels[k]) || k;
          return `<div class="flex justify-between" style="font-size:0.78125rem;padding:0.1875rem 0;"><span class="txt-sec">${esc(lbl)}</span><strong>${fmtMoney(v)}</strong></div>`;
        }).join('');
      }

      return `
        <article class="glass-card" style="overflow:hidden;">
          <button type="button" class="p-16 flex items-center justify-between gap-8 hist-toggle" data-id="${esc(e.id)}" aria-expanded="false">
            <div class="min-w-0">
              <div class="flex items-center gap-6 flex-wrap">
                <span style="font-size:1rem;font-weight:900;">${fmtMoney(e.income)}</span>
                ${isExtra
                  ? `<span class="badge-pill" style="background:rgba(24,169,87,0.15);color:var(--ios-green);">Extra: ${esc(e.concept || 'Ingreso')}</span>`
                  : (isGoal
                    ? `<span class="badge-pill" style="background:rgba(14,165,233,0.15);color:var(--ios-teal);">${esc(e.concept || 'Meta')}</span>`
                    : `<span class="badge-pill" style="background:var(--fill-soft);color:var(--text-secondary);">${pTag}</span>`)}
              </div>
              <p class="txt-ter" style="font-size:0.71875rem;margin:0.1875rem 0 0;">${datedPeriod}</p>
            </div>
            <div class="text-right shrink-0">
              <span class="txt-ter" style="font-size:0.65625rem;display:block;">Ahorro/Meta</span>
              <span class="txt-teal" style="font-size:0.9375rem;font-weight:900;">${fmtMoney(saved)}</span>
            </div>
          </button>
          <div id="hdet-${esc(e.id)}" class="hidden p-16" style="padding-top:0.625rem;border-top:1px solid var(--separator);">
            ${rows}
        ${spending ? `<p class="history-spending">Gastos registrados: <strong>${fmtMoney(spending.total)}</strong></p>` : ''}
            <div class="text-right mt-10">
              <button type="button" class="mini-pill-btn txt-red del-hist-btn" data-del="${e.id}" style="background:rgba(220,38,38,0.12);">Eliminar</button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    listEl.querySelectorAll('.hist-toggle').forEach(el => {
      el.addEventListener('click', () => {
        const det = document.getElementById('hdet-' + el.dataset.id);
        if (det) el.setAttribute('aria-expanded', String(!det.classList.toggle('hidden')));
      });
    });
    listEl.querySelectorAll('.del-hist-btn').forEach(b => {
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const id = b.dataset.del;
        openConfirm('¿Eliminar registro?', 'Se actualizará tu acumulado en el historial.', 'Eliminar', () => {
          state.history = state.history.filter(x => x.id !== id);
          saveState();
          renderHistoryView();
          showToast('Registro eliminado');
        });
      });
    });
  }

  return renderHistoryView;
}
