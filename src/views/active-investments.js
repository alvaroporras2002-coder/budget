import { formatDate } from '../domain/calendar.js';
import { editAmount, esc, fmtInput, fmtMoney } from '../domain/format.js?v=fondo-emergencia';
import { savingsProducts } from '../domain/savings.js';
import { cachedExchangeRate, refreshExchangeRate } from '../domain/exchange-rate.js';

const types = savingsProducts.risk;

export const activeInvestmentsMarkup = `
  <section class="investment-tool" data-invest-panel="active" hidden>
    <div class="balance-hero investment-total">
      <span>Capital aportado por moneda</span>
      <div id="investmentTotals"></div>
      <p id="investmentFx" class="txt-sec" aria-live="polite"></p>
      <small id="investmentFxAge" class="txt-sec" hidden></small>
      <p id="investmentSettlement" class="txt-sec"></p>
    </div>
    <div class="section-row"><h2>Mis inversiones</h2><button type="button" id="addInvestmentBtn" class="text-control">+ Añadir inversión</button></div>
    <div id="activeInvestmentList" class="flex flex-col gap-12"></div>
    <dialog id="activeInvestmentDialog" class="product-dialog" aria-labelledby="activeInvestmentTitle">
      <form class="product-form">
        <header class="dialog-heading"><h2 id="activeInvestmentTitle">Añadir inversión</h2>
          <button type="button" class="icon-control" data-close-investment aria-label="Cerrar">×</button></header>
        <label>Nombre o instrumento<input class="input-box" name="title" maxlength="80" required placeholder="Ej. ETF S&P 500"></label>
        <label>Tipo<select class="input-box" name="type">
          ${Object.entries(types).map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}
        </select></label>
        <label>Moneda<select class="input-box" name="currency">
          <option value="CRC">Colones (CRC)</option><option value="USD">Dólares (USD)</option>
        </select></label>
        <label>Capital aportado<input class="input-box" name="amount" inputmode="decimal" required></label>
        <label>Valor actual (opcional)<input class="input-box" name="currentValue" inputmode="decimal" placeholder="Sin registrar"></label>
        <div class="expense-actions">
          <button type="button" class="btn-secondary txt-red" data-remove-investment hidden>Eliminar</button>
          <button type="submit" class="btn-primary">Guardar inversión</button>
        </div>
      </form>
    </dialog>
  </section>`;

export function createActiveInvestments({ state, saveState, computeDistribution }) {
  const get = id => document.getElementById(id);
  const dialog = get('activeInvestmentDialog');
  const form = dialog.querySelector('form');
  const { title, type, currency, amount, currentValue } = form.elements;
  const list = get('activeInvestmentList');
  const remove = form.querySelector('[data-remove-investment]');
  let editingId = null;
  let quote = cachedExchangeRate();

  function renderList() {
    const rows = state.investments;
    const totals = { CRC: 0, USD: 0 };
    for (const row of rows) totals[row.currency] += row.amount;
    get('investmentTotals').innerHTML = rows.length ? `
      <strong>${Object.entries(totals).filter(([, value]) => value > 0)
        .map(([unit, value]) => `${fmtMoney(value, unit)} ${unit}`).join(' · ')}</strong>
      ${quote && totals.USD ? `<small>≈ ${fmtMoney(totals.CRC + totals.USD * quote.rate, 'CRC')}</small>` : totals.USD ? '<small>Equivalente en colones pendiente.</small>' : ''}
    ` : '';
    list.innerHTML = rows.length ? rows.map(row => `
      <button type="button" class="investment-row" data-edit-investment="${esc(row.id)}">
        <span><strong>${esc(row.title)}</strong><small>${types[row.type]} · ${row.currency}</small>${row.currentValue != null ? `<small>Valor actual registrado: ${fmtMoney(row.currentValue, row.currency)}</small>` : ''}</span>
        <strong>Capital ${fmtMoney(row.amount, row.currency)} <span aria-hidden="true">›</span></strong>
      </button>`).join('') : '<p class="txt-sec">Agrega una inversión para llevar el registro de tu capital invertido.</p>';
  }

  function renderQuote() {
    get('investmentFx').textContent = quote
      ? `US$1 = ${fmtMoney(quote.rate, 'CRC')}`
      : 'Tipo de cambio no disponible. Se consultará de nuevo automáticamente.';
    const age = get('investmentFxAge');
    age.hidden = !quote;
    age.textContent = quote ? `Tipo de cambio del ${formatDate(quote.date)}` : '';
    renderList();
  }

  async function refresh() {
    quote = await refreshExchangeRate() || quote;
    renderQuote();
  }

  function open(row) {
    editingId = row?.id ?? null;
    get('activeInvestmentTitle').textContent = row ? 'Editar inversión' : 'Añadir inversión';
    title.value = row?.title ?? '';
    title.setCustomValidity('');
    type.value = row?.type ?? 'other';
    currency.value = row?.currency ?? state.currency;
    amount.value = row ? fmtInput(row.amount, row.currency) : '';
    amount.setCustomValidity('');
    currentValue.value = row?.currentValue != null ? fmtInput(row.currentValue, row.currency) : '';
    currentValue.setCustomValidity('');
    remove.hidden = !row;
    remove.textContent = 'Eliminar';
    dialog.showModal();
  }

  get('addInvestmentBtn').addEventListener('click', () => open());
  form.querySelector('[data-close-investment]').addEventListener('click', () => dialog.close());
  const validateAmount = () => {
    const value = editAmount(amount, currency.value);
    amount.setCustomValidity(value > 0 ? '' : 'Ingresa un monto mayor a cero.');
    return value;
  };
  amount.addEventListener('input', validateAmount);
  const validateCurrentValue = () => {
    const value = currentValue.value.trim() === '' ? undefined : editAmount(currentValue, currency.value);
    currentValue.setCustomValidity(value === null ? 'Ingresa un valor válido o deja el campo vacío.' : '');
    return value;
  };
  currentValue.addEventListener('input', validateCurrentValue);
  title.addEventListener('input', () => title.setCustomValidity(''));
  currency.addEventListener('change', () => {
    // Changing the currency changes the label. It leaves the typed number available for correction.
    const match = amount.value.match(/^([\d,]+)(?:\.\d*)?$/);
    if (currency.value === 'CRC' && match) amount.value = match[1];
    validateAmount();
    validateCurrentValue();
  });
  list.addEventListener('click', event => {
    const id = event.target.closest('[data-edit-investment]')?.dataset.editInvestment;
    const row = state.investments.find(item => item.id === id);
    if (row) open(row);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const value = validateAmount();
    const marketValue = validateCurrentValue();
    const name = title.value.trim();
    title.setCustomValidity(name ? '' : 'Ingresa un nombre.');
    if (!form.reportValidity()) return;
    const before = state.investments;
    const record = { id: editingId ?? globalThis.crypto.randomUUID(), title: name, type: type.value,
      currency: currency.value, amount: value, currentValue: marketValue };
    state.investments = editingId ? before.map(row => row.id === editingId ? record : row) : [...before, record];
    if (!saveState()) { state.investments = before; return; }
    dialog.close();
    renderList();
  });
  remove.addEventListener('click', () => {
    if (remove.textContent === 'Eliminar') { remove.textContent = 'Confirmar eliminación'; return; }
    const before = state.investments;
    state.investments = before.filter(row => row.id !== editingId);
    if (!saveState()) { state.investments = before; return; }
    dialog.close();
    renderList();
  });

  const refreshIfVisible = () => {
    if (!document.hidden && state.activeTab === 'advice' && !list.closest('section[data-invest-panel]').hidden) refresh();
  };
  document.addEventListener('visibilitychange', refreshIfVisible);
  setInterval(refreshIfVisible, 15 * 60 * 1000);
  return () => {
    const dist = computeDistribution();
    const budgetContributions = Math.max(0, dist.riskBalance - (state.core.savings.riskBalance || 0));
    get('investmentSettlement').textContent = budgetContributions > 0
      ? `Aportes registrados desde Presupuesto: ${fmtMoney(budgetContributions, state.currency)}. El total invertido usa únicamente tus posiciones registradas.` : '';
    renderQuote();
    refreshIfVisible();
  };
}
