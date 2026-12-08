import { editAmount, fmtInput, parseNum } from '../domain/format.js?v=fondo-emergencia';
import { todayDate } from '../domain/calendar.js';
import { goalTransfersForPeriod } from '../domain/budget.js';
import { expenseCategories, expensesForPeriod, normalizeExpense } from '../domain/expenses.js';

export const expenseMarkup = `
  <p id="addExpenseHint" class="txt-sec" aria-live="polite" hidden></p>

  <dialog class="product-dialog" id="expenseDialog" aria-labelledby="expenseDialogTitle">
    <form id="expenseForm" class="product-form">
      <header class="dialog-heading">
        <h2 id="expenseDialogTitle">Registrar gasto</h2>
        <button class="icon-control" type="button" id="closeExpenseDialog" aria-label="Cerrar">×</button>
      </header>
      <label>Monto <span id="expenseCurrency"></span>
        <input class="input-box" id="expenseAmount" type="text" inputmode="decimal" placeholder="0" required />
      </label>
      <label>Categoría <select class="input-box" id="expenseCategory" required></select></label>
      <div id="expenseDebtFields" hidden>
        <label>Deuda <select class="input-box" id="expenseDebt"></select></label>
        <label>Abono al capital de la deuda <input class="input-box" id="expensePrincipal" type="text" inputmode="decimal" placeholder="0" /></label>
        <p class="txt-sec">El gasto se registra completo. Solo el abono al capital reduce el saldo de la deuda.</p>
      </div>
      <details class="expense-options" id="expenseOptions">
        <summary>Fecha y nota</summary>
      <label>Fecha <input class="input-box" id="expenseDate" type="date" required /></label>
      <label>Nota (opcional)
        <input class="input-box" id="expenseNote" type="text" maxlength="90" placeholder="Ej. Supermercado" />
      </label>
      </details>
      <output id="expenseBalancePreview" class="txt-sec" aria-live="polite"></output>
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
  const remove = get('deleteExpenseBtn');
  let editingId = null;
  let opener = null;
  let categories = [];
  const debtField = get('expenseDebt');
  const principalField = get('expensePrincipal');
  const syncDebtFields = () => {
    const hidden = categoryField.value !== 'debts';
    get('expenseDebtFields').hidden = hidden;
    principalField.disabled = hidden;
  };
  categoryField.addEventListener('change', syncDebtFields);
  for (const field of [amount, principalField]) {
    field.addEventListener('input', () => {
      const value = editAmount(field, state.currency);
      field.setCustomValidity(value === null || value > 999999999999 ? 'Ingresa un monto válido.' : '');
    });
  }

  function previewBalance() {
    const dist = computeDistribution();
    const category = categoryField.value;
    const allocated = dist.amounts[category];
    const preview = get('expenseBalancePreview');
    if (!Number.isFinite(allocated)) { preview.textContent = ''; return; }
    const used = expensesForPeriod(state.expenses, dist.period).byCategory[category] || 0;
    const old = state.expenses.find(entry => entry.id === editingId && entry.category === category);
    const marked = dist.paidByEnvelope[category] || 0;
    const transfers = goalTransfersForPeriod(state.history, dist.period)[category] || 0;
    const before = allocated - Math.max(marked, used) - transfers;
    const after = allocated - Math.max(marked, used - (old?.amount || 0) + parseNum(amount.value, state.currency)) - transfers;
    preview.textContent = `Disponible en el sobre: ${fmtMoney(before)} → ${fmtMoney(after)}`;
  }
  categoryField.addEventListener('change', previewBalance);
  amount.addEventListener('input', previewBalance);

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
    if (!categories.length) { showToast('Activa al menos un sobre para registrar un gasto'); return; }
    categoryField.textContent = '';
    categories.forEach(item => categoryField.appendChild(new Option(item.name, item.id)));
    categoryField.value = category ?? expense?.category ?? categories[0].id;
    debtField.replaceChildren(new Option('Solo registrar el gasto', ''));
    state.debts.forEach(item => debtField.appendChild(new Option(item.name, item.id)));
    debtField.value = expense?.debtId || '';
    principalField.value = fmtInput(expense?.principal || '', state.currency);
    principalField.inputMode = state.currency === 'USD' ? 'decimal' : 'numeric';
    principalField.setCustomValidity('');
    syncDebtFields();
    date.min = start;
    date.max = end;
    date.value = expense?.date ?? (today >= start && today <= end ? today : start);
    amount.value = fmtInput(expense?.amount, state.currency);
    amount.setCustomValidity('');
    amount.inputMode = state.currency === 'USD' ? 'decimal' : 'numeric';
    note.value = expense?.note ?? '';
    get('expenseOptions').open = Boolean(expense);
    get('expenseCurrency').textContent = state.currency === 'USD' ? '($)' : '(₡)';
    get('expenseDialogTitle').textContent = expense ? 'Editar gasto' : 'Registrar gasto';
    remove.hidden = !expense;
    remove.textContent = 'Eliminar';
    previewBalance();
    dialog.showModal();
  }

  get('closeExpenseDialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => (opener?.isConnected ? opener : get('budgetPrimaryAction')).focus());
  date.addEventListener('invalid', () => { get('expenseOptions').open = true; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const category = categories.find(item => item.id === categoryField.value);
    const prior = state.expenses.find(entry => entry.id === editingId);
    const debt = category?.id === 'debts' ? state.debts.find(item => item.id === debtField.value) : null;
    const total = parseNum(amount.value, state.currency);
    if (total <= 0 || total > 999999999999) {
      showToast('Ingresa un monto válido mayor a cero.');
      return;
    }
    const principal = debt ? parseNum(principalField.value, state.currency) : 0;
    const availablePrincipal = (debt?.balance || 0) + (debt && prior?.debtId === debt.id ? prior.principal : 0);
    if (principal < 0 || principal > total || principal > availablePrincipal) {
      showToast('El abono al capital no puede superar el pago ni el saldo de la deuda.');
      return;
    }
    const expense = normalizeExpense({
      id: editingId ?? (globalThis.crypto?.randomUUID?.() || `expense_${Date.now()}_${Math.random()}`),
      amount: total,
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

  return { openExpense };
}
