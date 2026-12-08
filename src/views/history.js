import { formatDate, isDateKey, todayDate } from '../domain/calendar.js';
import { expensesForPeriod } from '../domain/expenses.js';
import { envelopeIcons, icon } from '../components/icons.js';

const filters = { all: 'Todos', salary: 'Pagos', extra: 'Extras', goal: 'Aportes', expense: 'Gastos' };
const monthHeading = new Intl.DateTimeFormat('es-CR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateHeading = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const typeIcon = { salary: 'calendar', extra: 'clock', goal: 'savings' };

export const markup = `
<main id="view-history" class="tab-view">
  <label class="design-history-date">Período<select id="historyMonth" class="input-box"><option value="">Todos los meses</option></select></label>
  <div class="moni-movement-filters">
    <label>Buscar por nombre o monto<input id="historySearch" class="input-box" type="search" placeholder="Ej. Alimentación o 12000"></label>
    <label>Categoría<select id="historyCategory" class="input-box"><option value="">Todas las categorías</option></select></label>
  </div>
  <div class="history-filters" role="group" aria-label="Filtrar movimientos">
    ${Object.entries(filters).map(([value, label]) => `<button type="button" data-filter="${value}" aria-pressed="${value === 'all'}">${label}</button>`).join('')}
  </div>
  <section class="balance-hero design-history-hero">
    <span id="historyTotalLabel">Ingresos registrados</span><strong id="totalIncomeHero">₡0</strong>
    <span id="historyCountText">0 movimientos</span>
  </section>
  <div id="historyList" class="history-list"></div>
  <details class="glass-card p-16 compact-section">
    <summary>Resumen del historial</summary>
    <p>Ahorro e inversión confirmados <strong id="totalSavedHero">₡0</strong></p>
  </details>
</main>
`;

export function createView({ esc, fmtMoney, getTotalSavedInHistory, openConfirm, openExpenseFromHistory, openIncomeFromHistory, addExpense, saveState, showToast, state }) {
  const view = document.getElementById('view-history');
  const list = document.getElementById('historyList');
  let filter = 'all';
  const search = document.getElementById('historySearch');
  const category = document.getElementById('historyCategory');
  const fold = value => String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  function matches(text, amount) {
    const q = fold(search.value.trim());
    const numeric = q.replace(/[^\d.]/g, '');
    return !q || fold(text).includes(q) ||
      (/[0-9]/.test(q) && /^[\d\s.,₡$]+$/.test(q) && String(amount).includes(numeric));
  }
  search.addEventListener('input', () => renderHistoryView());
  category.addEventListener('change', () => renderHistoryView());
  const monthPicker = document.getElementById('historyMonth');
  monthPicker.addEventListener('change', () => renderHistoryView());

  view.querySelector('.history-filters').addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    filter = button.dataset.filter;
    view.querySelectorAll('[data-filter]').forEach(item => {
      item.setAttribute('aria-pressed', String(item === button));
    });
    renderHistoryView();
  });

  list.addEventListener('click', event => {
    if (event.target.closest('[data-history-add]')) { addExpense(); return; }
    const incomeButton = event.target.closest('[data-edit-income]');
    if (incomeButton) {
      const entry = state.history.find(item => item.id === incomeButton.dataset.editIncome);
      if (entry) openIncomeFromHistory(entry);
      return;
    }
    const expenseButton = event.target.closest('[data-open-expense]');
    if (expenseButton) {
      const expense = state.expenses.find(item => item.id === expenseButton.dataset.openExpense);
      if (expense) openExpenseFromHistory(expense);
      return;
    }
    const button = event.target.closest('[data-del]');
    if (!button) return;
    openConfirm('¿Eliminar registro?', 'Se actualizará tu acumulado en el historial.', 'Eliminar', () => {
      const previous = state.history;
      const entry = previous.find(item => item.id === button.dataset.del);
      const legacy = state.goals.filter(goal => entry?.buckets?.[0]?.name === `Aporte a ${goal.name}`);
      const goal = entry?.kind === 'goal'
        ? (entry.goalId ? state.goals.find(item => item.id === entry.goalId) : legacy.length === 1 ? legacy[0] : null)
        : null;
      const oldSaved = goal?.saved;
      if (goal) goal.saved = Math.max(0, Math.round((goal.saved - entry.income) * 100) / 100);
      state.history = previous.filter(item => item.id !== button.dataset.del);
      if (!saveState()) {
        state.history = previous;
        if (goal) goal.saved = oldSaved;
        return;
      }
      renderHistoryView();
      showToast('Registro eliminado');
    });
  });

  function historyEntry(entry, kind) {
    const isPayment = entry.kind === 'envelopePayment';
    const isSalary = kind === 'salary' && !isPayment;
    const isGoal = kind === 'goal';
    const frequency = { weekly: 'semanal', biweekly: 'quincenal', monthly: 'mensual' }[entry.period];
    const title = isPayment ? `Pago · ${entry.concept}` : isSalary ? ['Cobro', frequency].filter(Boolean).join(' ')
      : isGoal ? (entry.buckets?.[0]?.name || entry.concept || 'Aporte a meta')
      : (entry.concept || 'Ingreso extra');
    const saved = isSalary ? ((entry.amounts?.savings || 0) + Object.entries(entry.amounts || {}).filter(([key]) => key.startsWith('goal:')).reduce((sum, [, amount]) => sum + amount, 0)) : isGoal ? entry.income : entry.savingsAmount;
    const spending = entry.periodStart && entry.periodEnd
      ? expensesForPeriod(state.expenses, { start: entry.periodStart, end: entry.periodEnd }).total : null;
    const rows = Array.isArray(entry.buckets) && !isSalary
      ? entry.buckets
      : Object.entries(entry.amounts || {}).filter(([, amount]) => amount)
        .map(([key, amount]) => ({ name: entry.labels?.[key] || key, amount }));

    return `
      <details>
        <summary class="ledger-row">
          ${icon(typeIcon[kind])}<span>${esc(title)}${isSalary ? '<small>Cobro registrado</small>' : ''}</span>
          <strong class="${isGoal || isPayment ? '' : 'txt-green'}">${isPayment ? '−' : isGoal ? '' : '+'}${fmtMoney(entry.income)}</strong>
          ${icon('chevron')}
        </summary>
        <div class="row-detail">
          ${isSalary && entry.id && entry.periodKey ? `<button type="button" class="btn-secondary" data-edit-income="${esc(entry.id)}">Corregir cobro</button>` : ''}
          ${entry.sourceName ? `<p class="txt-sec">Desde ${esc(entry.sourceName)}</p>` : ''}
          ${spending !== null ? `<p class="txt-sec">${formatDate(entry.periodStart)} – ${formatDate(entry.periodEnd)}</p>` : ''}
          ${rows.map(row => `<div class="history-detail-row"><span>${esc(row.name?.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, ''))}</span><strong>${fmtMoney(row.amount)}</strong></div>`).join('')}
          ${entry.emergencyCredit > 0 ? `<p>Fondo de emergencia <strong>${fmtMoney(entry.emergencyCredit)}</strong></p>` : ''}
          ${entry.savingsRemainder > 0 ? `<p>Sobrante a ${esc(entry.savingsDestinationName)} <strong>${fmtMoney(entry.savingsRemainder)}</strong></p>` : ''}
          ${entry.riskCredit > 0 ? `<p>Inversión de riesgo <strong>${fmtMoney(entry.riskCredit)}</strong></p>` : ''}
          ${isPayment ? '<p>Sobre marcado como listo</p>' : entry.allocations ? '<p>Aplicado al presupuesto del período</p>' : entry.connected ? '<p>Reparto propuesto como referencia</p>' : `<p>${isSalary ? 'Ahorro previsto en este cobro' : isGoal ? 'Aporte confirmado' : 'Ahorro previsto'} <strong>${fmtMoney(saved || 0)}</strong></p>`}
          ${spending !== null ? `<p>Gastos actuales del período <strong>${fmtMoney(spending)}</strong></p><p class="txt-sec">Se recalculan al registrar, corregir o eliminar gastos.</p>` : ''}
          ${isPayment ? '<p>Desmarca el sobre para retirar este pago.</p>' : entry.connected ? '<p>Para retirar este extra, desconéctalo desde Presupuesto.</p>' : `<button type="button" class="btn-secondary txt-red" data-del="${esc(entry.id)}">Eliminar</button>`}
        </div>
      </details>`;
  }

  function renderHistoryView() {
    document.getElementById('totalSavedHero').textContent = fmtMoney(getTotalSavedInHistory());
    const visibleHistory = state.history.filter(entry => !['surplusAllocation', 'savingsHold', 'periodClose'].includes(entry.kind));
    const entryDate = entry => entry.budgetDate || entry.date?.slice(0, 10) || '';
    const months = [...new Set([...visibleHistory.map(entryDate), ...state.expenses.map(item => item.date)]
      .filter(isDateKey).map(date => date.slice(0, 7)))].sort().reverse();
    const month = months.includes(monthPicker.value) ? monthPicker.value : '';
    monthPicker.innerHTML = '<option value="">Todos los meses</option>' + months.map(key =>
      `<option value="${key}">${monthHeading.format(new Date(key + '-01'))}</option>`).join('');
    monthPicker.value = month;
    const selectedCategory = category.value;
    const choices = new Map();
    for (const expense of state.expenses) choices.set(expense.category, expense.categoryName);
    for (const entry of visibleHistory) {
      if (entry.envelopeId) choices.set(entry.envelopeId, entry.concept || entry.envelopeId);
      for (const [id, name] of Object.entries(entry.labels || {})) if (!choices.has(id)) choices.set(id, name);
      for (const row of entry.allocations || []) if (row.key && !choices.has(row.key)) choices.set(row.key, row.name);
    }
    category.innerHTML = '<option value="">Todas las categorías</option>' + [...choices].map(([id, name]) =>
      `<option value="${esc(id)}">${esc(name)}</option>`).join('');
    category.value = choices.has(selectedCategory) ? selectedCategory : '';
    const key = category.value;
    const inMonth = date => !month || date.startsWith(month);
    const history = visibleHistory.filter(entry => inMonth(entryDate(entry)) &&
      (!key || entry.envelopeId === key || entry.amounts?.[key] > 0 || entry.allocations?.some(row => row.key === key)) &&
      matches([entry.concept, entry.kind === 'salary' ? 'Cobro Pago' : '', ...Object.values(entry.labels || {})].join(' '), entry.income));
    const expenses = state.expenses.filter(item => inMonth(item.date) && (!key || item.category === key) &&
      matches(`${item.note} ${item.categoryName}`, item.amount));
    const activeExpenses = filter === 'expense';
    document.getElementById('historyTotalLabel').textContent = activeExpenses ? 'Gastos del período' : 'Ingresos registrados · todo el período';
    const total = activeExpenses ? expenses.reduce((sum, expense) => sum + expense.amount, 0) : history.reduce((sum, entry) => sum + (['envelopePayment', 'goal'].includes(entry.kind) ? 0 : (entry.income || 0)), 0);
    const count = activeExpenses ? expenses.length : history.length + expenses.length;
    document.getElementById('totalIncomeHero').textContent = fmtMoney(total);
    document.getElementById('historyCountText').textContent = `${count} ${activeExpenses ? (count === 1 ? 'gasto' : 'gastos') : (count === 1 ? 'movimiento en el período' : 'movimientos en el período')}`;

    const movements = [];
    for (const entry of history) {
      if (entry.kind === 'surplusAllocation' || entry.kind === 'savingsHold') continue;
      const kind = entry.kind === 'extra' || entry.kind === 'goal' ? entry.kind : 'salary';
      if (filter !== 'all' && filter !== kind) continue;
      const date = entryDate(entry);
      movements.push({
        date: isDateKey(date) ? date : '',
        html: historyEntry(entry, kind)
      });
    }

    if (filter === 'all' || filter === 'expense') {
      for (const expense of expenses) {
        movements.push({
          date: expense.date,
          html: `<button type="button" class="ledger-row" data-open-expense="${esc(expense.id)}">
            ${icon(envelopeIcons[expense.category])}<span>${esc(expense.note || expense.categoryName)}${expense.note ? `<small>${esc(expense.categoryName)}</small>` : ''}</span>
            <strong>−${fmtMoney(expense.amount)}</strong>
          </button>`
        });
      }
    }

    const groups = new Map();
    for (const movement of movements.sort((a, b) => b.date.localeCompare(a.date))) {
      if (!groups.has(movement.date)) groups.set(movement.date, []);
      groups.get(movement.date).push(movement.html);
    }

    list.innerHTML = [...groups].map(([date, rows]) => {
      const heading = !date ? 'Sin fecha' : date.slice(0, 4) === todayDate().slice(0, 4)
        ? dateHeading.format(new Date(date)) : formatDate(date);
      return `<section><h2>${heading}</h2><div class="glass-card row-list">${rows.join('')}</div></section>`;
    }).join('') || `
      <section class="glass-card empty-state">
        ${icon('clock')}<h2>${filter === 'all' ? 'No hay movimientos con estos filtros' : 'No hay movimientos de este tipo'}</h2>
        ${filter === 'all' ? '<p class="txt-sec">Aquí verás los pagos, extras, aportes y gastos que registres.</p>' : ''}
        ${filter === 'all' || filter === 'expense' ? '<button type="button" class="btn-primary" data-history-add>Registrar gasto</button>' : ''}
      </section>`;
  }

  return renderHistoryView;
}
