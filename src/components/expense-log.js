import { formatDate, todayDate } from '../domain/calendar.js';
import { expenseCategories, expensesForPeriod, normalizeExpense } from '../domain/expenses.js';
import { esc } from '../domain/format.js';

export const expenseMarkup = `
  <button type="button" class="btn-primary" id="addExpenseBtn">Registrar gasto</button>
  <details class="glass-card p-16 expense-panel compact-section">
    <summary>Gastos del período</summary>
    <div class="expense-heading">
      <div>
        <p class="txt-sec" id="expenseSummary"></p>
      </div>
    </div>
    <p class="expense-balance" id="expenseBalance" hidden></p>
    <div id="expenseList"></div>
  </details>

  <dialog class="product-dialog" id="expenseDialog" aria-labelledby="expenseDialogTitle">
    <form id="expenseForm" class="product-form">
      <header class="dialog-heading">
        <h2 id="expenseDialogTitle">Registrar gasto</h2>
        <button class="icon-control" type="button" id="closeExpenseDialog" aria-label="Cerrar">×</button>
      </header>
      <label>Monto <span id="expenseCurrency"></span>
        <input class="input-box" id="expenseAmount" type="number" inputmode="decimal" min="0.01"
          max="999999999999" step="0.01" placeholder="0" required />
      </label>
      <label>Categoría <select class="input-box" id="expenseCategory" required></select></label>
      <div id="expenseDebtFields" hidden>
        <label>Deuda <select class="input-box" id="expenseDebt"></select></label>
        <label>Abono al capital <input class="input-box" id="expensePrincipal" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0" /></label>
      </div>
      <details class="expense-options" id="expenseOptions">
        <summary>Fecha y nota</summary>
      <label>Fecha <input class="input-box" id="expenseDate" type="date" required /></label>
      <label>Nota (opcional)
        <input class="input-box" id="expenseNote" type="text" maxlength="90" placeholder="Ej. Supermercado" />
      </label>
      </details>
      <div class="expense-actions">
        <button type="button" class="btn-secondary txt-red" id="deleteExpenseBtn" hidden>Eliminar</button>
        <button type="submit" class="btn-primary">Guardar gasto</button>
      </div>
    </form>
  </dialog>
`;

export function createExpenseLog({ state, computeDistribution, fmtMoney, saveState, showToast, renderSplitView }) {
  const get = id => document.getElementById(id);
  const dialog = get('expenseDialog');
  const form = get('expenseForm');
  const amount = get('expenseAmount');
  const categoryField = get('expenseCategory');
  const date = get('expenseDate');
  const note = get('expenseNote');
  const list = get('expenseList');
  const remove = get('deleteExpenseBtn');
  let editingId = null;
  let opener = null;
  let categories = [];
  const debtField = get('expenseDebt');
  const principalField = get('expensePrincipal');
  const syncDebtFields = () => { get('expenseDebtFields').hidden = categoryField.value !== 'debts'; };
  categoryField.addEventListener('change', syncDebtFields);

  function applyPrincipal(expense, direction) {
    const debt = state.debts.find(item => item.id === expense?.debtId);
    if (debt) debt.balance = Math.round((debt.balance + direction * expense.principal) * 100) / 100;
  }

  function openExpense(category, expense, source) {
    const dist = computeDistribution();
    const { start, end } = dist.period;
    const today = todayDate();
    editingId = expense?.id ?? null;
    opener = source;
    categories = expenseCategories(dist);
    if (expense && !categories.some(item => item.id === expense.category)) {
      categories.push({ id: expense.category, name: expense.categoryName });
    }
    categoryField.textContent = '';
    categories.forEach(item => categoryField.appendChild(new Option(item.name, item.id)));
    categoryField.value = category ?? expense?.category ?? categories[0].id;
    debtField.replaceChildren(new Option('Solo registrar el gasto', ''));
    state.debts.forEach(item => debtField.appendChild(new Option(item.name, item.id)));
    debtField.value = expense?.debtId || '';
    principalField.value = expense?.principal || '';
    syncDebtFields();
    date.min = start;
    date.max = end;
    date.value = expense?.date ?? (today >= start && today <= end ? today : start);
    amount.value = expense?.amount ?? '';
    amount.step = state.currency === 'CRC' ? '1' : '0.01';
    amount.min = amount.step;
    note.value = expense?.note ?? '';
    get('expenseOptions').open = Boolean(expense);
    get('expenseCurrency').textContent = state.currency === 'USD' ? '($)' : '(₡)';
    get('expenseDialogTitle').textContent = expense ? 'Editar gasto' : 'Registrar gasto';
    remove.hidden = !expense;
    remove.textContent = 'Eliminar';
    dialog.showModal();
  }

  get('addExpenseBtn').addEventListener('click', event => openExpense(null, null, event.currentTarget));
  get('closeExpenseDialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => (opener?.isConnected ? opener : get('addExpenseBtn')).focus());
  get('envelopesList').addEventListener('click', event => {
    const button = event.target.closest('[data-expense-category]');
    if (button) openExpense(button.dataset.expenseCategory, null, button);
  });
  get('debtsCardContainer').addEventListener('click', event => {
    const button = event.target.closest('[data-expense-category]');
    if (button) openExpense('debts', null, button);
  });
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-expense-id]');
    const expense = state.expenses.find(entry => entry.id === button?.dataset.expenseId);
    if (expense) openExpense(null, expense, button);
  });

  date.addEventListener('invalid', () => { get('expenseOptions').open = true; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const category = categories.find(item => item.id === categoryField.value);
    const prior = state.expenses.find(entry => entry.id === editingId);
    const debt = category?.id === 'debts' ? state.debts.find(item => item.id === debtField.value) : null;
    const principal = debt ? (principalField.valueAsNumber || 0) : 0;
    const availablePrincipal = (debt?.balance || 0) + (debt && prior?.debtId === debt.id ? prior.principal : 0);
    if (principal < 0 || principal > amount.valueAsNumber || principal > availablePrincipal) {
      showToast('El abono al capital no puede superar el pago ni el saldo de la deuda.');
      return;
    }
    const expense = normalizeExpense({
      id: editingId ?? (globalThis.crypto?.randomUUID?.() || `expense_${Date.now()}_${Math.random()}`),
      amount: amount.valueAsNumber,
      category: category?.id,
      categoryName: category?.name,
      date: date.value,
      note: note.value.trim(),
      debtId: debt?.id, principal
    });
    if (!expense || date.value < date.min || date.value > date.max) return;
    const previous = [...state.expenses];
    applyPrincipal(prior, 1);
    applyPrincipal(expense, -1);
    const existing = state.expenses.findIndex(entry => entry.id === editingId);
    if (existing < 0) state.expenses.unshift(expense);
    else state.expenses[existing] = expense;
    if (!saveState()) { state.expenses = previous; applyPrincipal(expense, 1); applyPrincipal(prior, -1); return; }
    dialog.close();
    renderSplitView();
    showToast(existing < 0 ? 'Gasto registrado' : 'Gasto actualizado');
  });

  remove.addEventListener('click', () => {
    if (!editingId) return;
    if (remove.textContent === 'Eliminar') {
      remove.textContent = 'Confirmar eliminación';
      return;
    }
    const previous = state.expenses;
    const expense = previous.find(entry => entry.id === editingId);
    applyPrincipal(expense, 1);
    state.expenses = previous.filter(entry => entry.id !== editingId);
    if (!saveState()) { state.expenses = previous; applyPrincipal(expense, -1); return; }
    dialog.close();
    renderSplitView();
    showToast('Gasto eliminado');
  });

  function renderExpenseLog(dist) {
    const { items, total, byCategory } = expensesForPeriod(state.expenses, dist.period);
    get('expenseSummary').textContent = total > 0 ? `${fmtMoney(total)} registrados` : 'Aún no has registrado gastos';
    const balance = get('expenseBalance');
    balance.hidden = dist.totalIncome <= 0;
    const rows = items.map(expense => `
      <button class="expense-entry" type="button" data-expense-id="${esc(expense.id)}">
        <span><strong>${esc(expense.note || expense.categoryName)}</strong>
          <small>${expense.note ? esc(expense.categoryName) + ' · ' : ''}${formatDate(expense.date)}</small></span>
        <strong>${fmtMoney(expense.amount)}</strong>
      </button>`).join('');
    list.innerHTML = items.length > 3
      ? `<details class="expense-entries"><summary>Ver ${items.length} gastos registrados</summary>${rows}</details>`
      : rows;
    return { total, byCategory };
  };

  return { renderExpenseLog, openExpense };
}
