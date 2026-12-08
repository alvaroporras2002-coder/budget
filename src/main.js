import { createPeriodReview } from './components/period-review.js';
import { createTour } from './components/tour.js?v=recorrido-corregido';
import { connectFirebaseAccess } from './state/firebase-access.js?v=recorrido-corregido';
import { movementDate } from './domain/movements.js';
import { commitmentDate, paymentCalendar, paymentDetails, paymentReminder, weightForShare } from './domain/commitments.js';
import { createOnboarding } from './components/onboarding.js?v=recorrido';
import { formatDate, getPayPeriod, monthlyShare } from './domain/calendar.js';
import { activatePeriod, convertReportedIncome, rememberPeriod, reportedIncomeForPeriod, syncIncome } from './state/pay-periods.js?v=moni-design';
import { createCalendarControls } from './components/pay-calendar.js?v=moni-design';
import { createExpenseLog } from './components/expense-log.js?v=fondo-emergencia';
import { themes } from './components/appearance.js';
import { icon, iconChoices, savedIconName, envelopeIcons } from './components/icons.js';
import { createFreshZeroState, CORE_CATEGORIES } from './state/defaults.js?v=inversiones-activas';
import { eraseLocalData, loadState, persistState, selectAccountStorage, STORAGE_KEY, LOCAL_ACCESS_KEY } from './state/storage.js?v=recorrido-corregido';
import { computeDistribution as distribute, proposeGoalAllocation, savingsRemainderTargets } from './domain/budget.js?v=limpieza';
import { analyzeDebt, simulateDebtPayoffPlan as simulateDebts } from './domain/debts.js';
import { computeExtraPlan as planExtra, allocateExtra as allocateExtraIncome } from './domain/extras.js';
import { getTotalSavedInHistory as savedInHistory } from './domain/insights.js?v=reparto-manual';
import { editAmount, esc, fmtInput as inputMoney, fmtMoney as money, getSym as currencySymbol, parseNum as parseMoney } from './domain/format.js?v=fondo-emergencia';
import * as split from './views/split.js?v=recorrido-corregido';
import * as extras from './views/extras.js?v=recorrido-corregido';
import * as goals from './views/goals.js?v=recorrido-corregido';
import * as advice from './views/advice.js?v=recorrido-corregido';
import * as history from './views/history.js?v=recorrido-corregido';
import * as settings from './views/settings.js?v=recorrido-corregido';

const state = createFreshZeroState();
const fmtInput = amount => inputMoney(amount, state.currency);
const parseNum = value => {
  const amount = parseMoney(value, state.currency);
  if (amount === 0 && /[1-9-]/.test(String(value ?? ''))) showToast('Formato de monto no válido');
  return amount;
};
const editMoney = field => {
  const amount = editAmount(field, state.currency);
  field.setCustomValidity(amount === null ? 'Ingresa un monto válido.' : '');
  return amount;
};
const getSym = () => currencySymbol(state.currency);
const fmtMoney = amount => money(amount, state.currency);
const computeDistribution = () => distribute(state, activePayPeriod);
const simulateDebtPayoffPlan = (extra, strategy) => simulateDebts(state, extra, strategy);
const computeExtraPlan = dist => planExtra(state, dist);
const getTotalSavedInHistory = () => savedInHistory(state);

document.querySelector('.views-stage').innerHTML = [split, extras, goals, advice, history, settings]
  .map(view => view.markup).join('');

const navIcons = { advice: 'savings', split: 'budget', extras: 'coins', goals: 'flag', history: 'clock', settings: 'settings' };
document.querySelectorAll('.tab-btn').forEach(button => {
  button.insertAdjacentHTML('afterbegin', icon(navIcons[button.dataset.tab]));
});

const renderCalendar = createCalendarControls({ state, getPeriod: () => activePayPeriod, changePeriod, previewPaySchedule });
const renderSplitView = split.createView({
  renderCalendar, toggleEnvelopePayment, renderPeriodReview: dist => renderPeriodReview(dist),
  analyzeDebt, computeDistribution, esc, fmtInput, fmtMoney, openDebtSheet, openItemSheet, saveState, setSegmentedIndex, simulateDebtPayoffPlan, state, syncCurrencyUI
});
const renderPeriodReview = createPeriodReview({ state, computeDistribution, fmtMoney, esc, saveState, showToast, refresh: renderSplitView });
const { openExpense } = createExpenseLog({
  state, computeDistribution, fmtMoney, saveState, showToast, renderSplitView
});
const renderExtrasView = extras.createView({
  computeDistribution, computeExtraPlan, allocateExtra: dist => allocateExtraIncome(state, dist), copyAmount, esc, fmtInput, fmtMoney, saveState, setSegmentedIndex, state
});
const renderGoalsView = goals.createView({
  computeDistribution, esc, fmtInput, fmtMoney, openGoalSheet, saveState, showToast, state
});
const renderAdviceView = advice.createView({
  computeDistribution, fmtMoney, parseNum, saveState, state
});
const renderHistoryView = history.createView({
  esc, fmtMoney, getTotalSavedInHistory, openConfirm, openExpenseFromHistory, openIncomeFromHistory, saveState, showToast, state,
  addExpense: () => {
    switchTab('split', true);
    openExpense(null, null, document.getElementById('budgetPrimaryAction'));
  }
});
const { renderSettingsView } = settings.createView({
  CORE_CATEGORIES, analyzeDebt, applyFontScale, computeDistribution, esc, fmtMoney, openDebtSheet, openItemSheet, saveState, setSegmentedIndex, state, syncCurrencyUI
});

let activePayPeriod;

function saveState() {
  rememberPeriod(state);
  const saved = persistState(state);
  if (!saved) showToast('No se pudo guardar. Libera espacio o reintenta.');
  return saved;
}

function changePeriod({ date = '', frequency = state.period, schedule } = {}) {
  rememberPeriod(state);
  state.selectedPeriodDate = date;
  state.period = frequency;
  if (schedule) Object.assign(state.paySchedule, schedule);
  activePayPeriod = activatePeriod(state);
  saveState();
  renderSplitView();
  if (state.activeTab === 'settings') renderSettingsView();
}

function previewPaySchedule({ frequency = state.payFrequency, schedule } = {}) {
  const period = getPayPeriod(frequency, { ...state.paySchedule, ...schedule });
  const reserve = monthlyShare(computeDistribution().totalFixedMonthly, period, state.currency);
  renderCalendar(activePayPeriod);
  openConfirm('¿Cambiar calendario de cobros?',
    `Con el nuevo calendario, el próximo cobro será el ${formatDate(period.next)}. Reserva estimada por cobro: ${fmtMoney(reserve)}.`,
    'Aplicar cambio', () => {
      state.incomeForecast = convertReportedIncome({ ...state, paySchedule: { ...state.paySchedule, ...schedule } },
        { frequency: state.payFrequency, amount: state.incomeForecast }, frequency);
      state.payFrequency = frequency;
      changePeriod({ date: state.selectedPeriodDate, schedule });
    });
}

function setSalary(amount) {
  state.salary = amount;
  if (activePayPeriod.key === getPayPeriod(state.period, state.paySchedule).key) {
    state.incomeSource = { frequency: state.period, amount };
    syncIncome(state);
  }
}

function applySetup(setup) {
  const previous = { ...state };
  const previousPeriod = activePayPeriod;
  state.periodDrafts = Object.assign(Object.create(null), state.periodDrafts);
  state.incomeByFrequency = { ...state.incomeByFrequency };
  rememberPeriod(state);
  Object.assign(state, setup, {
    selectedPeriodDate: '',
    payFrequency: setup.period,
    incomeForecast: setup.salary,
    incomeSource: { frequency: setup.period, amount: setup.salary },
    onboardingDone: true
  });
  activePayPeriod = activatePeriod(state);
  setSalary(setup.salary);
  if (!saveState()) {
    Object.assign(state, previous);
    activePayPeriod = previousPeriod;
    return false;
  }
  switchTab('split');
  return true;
}

const openGuide = createTour({ state, switchTab, setSettingsSection });
const { openOnboarding } = createOnboarding({
  state, setBodyLocked, esc, applySetup, startTour: () => openGuide(true)
});

const TABS_ORDER = ['split', 'extras', 'goals', 'advice', 'history', 'settings'];

let editingItemRef = null;
let editingDebtId = null;
let editingGoalId = null;
let currencyDraft = 'CRC';
let inlineCustomMode = 'fixed';
let pendingConfirmFn = null;
let settingsOrigin = 'split';

let accountAccess;
let activeAccountUid;

async function wipeEverythingToZero() {
  try {
    const storageKey = STORAGE_KEY;
    if (activeAccountUid) {
      const uid = activeAccountUid;
      activeAccountUid = undefined;
      try { await accountAccess.signOut(); }
      catch (error) { activeAccountUid = uid; throw error; }
    }
    eraseLocalData(storageKey);
  } catch {
    showToast('No se pudo completar el borrado. Inténtalo de nuevo.');
    return;
  }
  window.location.reload();
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('dynamicToast');
  document.getElementById('toastText').textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function copyAmount(rawVal, btnEl) {
  const txt = String(Math.round(rawVal));
  try {
    const ta = document.createElement('textarea');
    ta.value = txt;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, txt.length);
    document.execCommand('copy');
    document.body.removeChild(ta);

    showToast('Copiado: ' + fmtMoney(rawVal));
    if (btnEl) {
      const orig = btnEl.innerHTML;
      btnEl.innerHTML = '<span class="txt-green">✓ Listo</span>';
      setTimeout(() => { btnEl.innerHTML = orig; }, 1200);
    }
  } catch (err) {
    showToast('No se pudo copiar');
  }
}

function setBodyLocked(locked) {
  document.body.classList.toggle('modal-locked', locked);
}

function openConfirm(title, message, btnText, onConfirm) {
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmMessage').textContent = message;
  document.getElementById('confirmActionBtn').textContent = btnText;
  pendingConfirmFn = onConfirm;
  document.getElementById('confirmSheet').classList.add('open');
}

function closeConfirm() {
  document.getElementById('confirmSheet').classList.remove('open');
  pendingConfirmFn = null;
}

function applyFontScale() {
  document.documentElement.style.setProperty('--font-scale', String(state.fontScale));
  const pct = Math.round(state.fontScale * 100);
  const lbl = document.getElementById('fontScaleLabel');
  if (lbl) lbl.textContent = `${pct <= 95 ? 'Pequeña' : pct === 100 ? 'Normal' : pct === 112 ? 'Grande' : 'Extra Grande'} (${pct}%)`;

  const ctrl = document.getElementById('fontScaleControl');
  if (ctrl) {
    const map = { 0.95: 0, 1: 1, 1.12: 2, 1.25: 3 };
    setSegmentedIndex(ctrl, map[state.fontScale] ?? 1);
  }
}

function animateThemeChange() {
  if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.startViewTransition(applyTheme);
  } else {
    applyTheme();
  }
}

function applyTheme() {
  const root = document.documentElement;
  const dark = state.colorMode === 'system' ? window.matchMedia('(prefers-color-scheme: dark)').matches : state.colorMode === 'dark';
  state.darkMode = dark;
  root.classList.toggle('dark', dark);
  root.dataset.theme = state.colorTheme;
  document.querySelectorAll('[name=colorTheme]').forEach(input => { input.checked = input.value === state.colorTheme; });
  document.querySelectorAll('[data-color-mode]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.colorMode === state.colorMode));
  });
  document.getElementById('appearanceSampleAmount').textContent = fmtMoney(state.currency === 'USD' ? 400 : 240000);
  document.getElementById('settingsPreview-appearance').textContent = themes[state.colorTheme];
  document.getElementById('theme-color-meta').setAttribute('content', getComputedStyle(root).getPropertyValue('--bg-base').trim());
}

function syncCurrencyUI() {
  const sym = getSym();
  const inputMode = state.currency === 'USD' ? 'decimal' : 'numeric';
  for (const id of ['extraAmountInput', 'sheetFixedInput', 'inlineCustomAmount',
    'debtAmountInput', 'debtBalanceInput', 'goalTargetInput', 'goalSavedInput']) {
    document.getElementById(id).inputMode = inputMode;
  }
  document.getElementById('salaryCurrencyPrefix').textContent = sym;
  document.getElementById('extraCurrencyPrefix').textContent = sym;
  document.getElementById('sheetCurrSym').textContent = sym;
  document.getElementById('debtCurrSym').textContent = sym;
  const currencyLabel = state.currency === 'USD' ? 'USD · Dólar estadounidense' : 'CRC · Colón costarricense';
  document.getElementById('settingsCurrencyLabel').textContent = currencyLabel;
  document.getElementById('settingsProfileCurrency').textContent = currencyLabel;
  document.getElementById('appearanceSampleAmount').textContent = fmtMoney(state.currency === 'USD' ? 400 : 240000);

}

function setSegmentedIndex(containerEl, idx) {
  if (!containerEl) return;
  containerEl.setAttribute('data-index', String(idx));
  containerEl.querySelectorAll('.segmented-btn').forEach((b, i) => {
    b.classList.toggle('is-active', i === idx);
    b.setAttribute('aria-pressed', String(i === idx));
  });
}

function getItemObj(type, id) {
  if (type === 'core') {
    const m = CORE_CATEGORIES.find(c => c.key === id);
    return m ? { meta: m, data: state.core[id], canDelete: false } : null;
  }
  const s = state.services.find(x => x.id === id);
  return s ? {
    meta: { name: s.name, desc: s.custom ? 'Gasto personalizado' : 'Servicio / suscripción', emoji: s.emoji, bgSoft: 'rgba(88,86,214,0.14)' },
    data: s, canDelete: Boolean(s.custom)
  } : null;
}

function openItemSheet(type, id) {
  editingItemRef = { type, id };
  const obj = getItemObj(type, id);
  if (!obj) return;

  const ic = document.getElementById('sheetItemIcon');
  ic.style.background = 'var(--fill-soft)';
  ic.innerHTML = icon(type === 'core' ? envelopeIcons[id] : savedIconName(obj.meta.emoji));
  document.getElementById('sheetItemTitle').textContent = obj.meta.name;
  document.getElementById('sheetItemDesc').textContent = obj.meta.desc;
  document.getElementById('sheetDeleteServiceBtn').classList.toggle('hidden', !obj.canDelete);

  syncItemSheet();
  document.getElementById('itemSheet').classList.add('open');
}

function syncItemSheet() {
  if (!editingItemRef) return;
  const obj = getItemObj(editingItemRef.type, editingItemRef.id);
  if (!obj) return;

  const m = obj.data.mode;
  setSegmentedIndex(document.getElementById('sheetModeControl'), m === 'fixed' ? 0 : (m === 'variable' ? 1 : 2));
  document.getElementById('sheetFixedPanel').classList.toggle('hidden', m !== 'fixed');
  document.getElementById('sheetVariablePanel').classList.toggle('hidden', m !== 'variable');
  document.getElementById('sheetUnusedPanel').classList.toggle('hidden', m !== 'unused');

  const fIn = document.getElementById('sheetFixedInput');
  if (document.activeElement !== fIn) fIn.setCustomValidity('');
  const amount = obj.data.paymentAmount ?? obj.data.fixedAmount;
  if (document.activeElement !== fIn) fIn.value = amount > 0 ? fmtInput(amount) : '';
  document.getElementById('sheetFixedCadence').value = obj.data.paymentCadence || 'monthly';
  const dueField = document.getElementById('sheetFixedDueDay');
  if (document.activeElement !== dueField) dueField.value = commitmentDate(obj.data, activePayPeriod.start);
  const reserve = monthlyShare(obj.data.fixedAmount, activePayPeriod, state.currency);
  const reminder = paymentReminder(obj.data, activePayPeriod);
  const editBudget = computeDistribution();
  const fixedLimit = Math.max(0, editBudget.baseSalary - editBudget.totalFixedRequired + (editBudget.amounts.savings || 0));
  document.getElementById('sheetFixedHint').textContent =
    `Se apartarán ${fmtMoney(reserve)} de este cobro. ${reminder}${editingItemRef.id === 'savings' ? ` Tope del cobro: ${fmtMoney(fixedLimit)}.` : ''}`;

  const dist = editBudget;
  const slider = document.getElementById('sheetWeightSlider');
  const percent = Math.round(dist.normalizedShare[editingItemRef.id] || 0);
  slider.value = percent;
  const editingSavings = editingItemRef.id === 'savings';
  const otherLocks = dist.variableItems.filter(item => item.id !== editingItemRef.id)
    .reduce((sum, item) => sum + (Number(item.lockedPercent) || 0), 0);
  slider.min = editingSavings && obj.data.lockedPercent ? 1 : 0;
  slider.max = obj.data.lockedPercent && editingSavings ? Math.max(0, 100 - otherLocks) : Math.max(0, Math.ceil(dist.remainingFreePercent));
  slider.disabled = (editingSavings && obj.data.lockedPercent) ? Number(slider.max) <= 0 : Boolean(obj.data.lockedPercent) || Number(slider.max) <= 0 ||
    dist.variableItems.filter(item => item.type !== 'goal' && !item.lockedPercent).length < 2;
  slider.setAttribute('aria-valuetext', `${percent}% del remanente`);
  document.getElementById('sheetWeightBadge').textContent = `${percent}% del remanente${obj.data.lockedPercent ? ' · Fijado' : ''}${editingSavings ? ` · Tope ${slider.max}%` : ''}`;
  document.getElementById('sheetLivePreview').textContent = fmtMoney(dist.amounts[editingItemRef.id] || 0);
}

function closeItemSheet() {
  document.getElementById('itemSheet').classList.remove('open');
  editingItemRef = null;
}

function readPayment(amountId, prefix) {
  return paymentDetails(parseNum(document.getElementById(amountId).value),
    document.getElementById(prefix + 'Cadence').value,
    document.getElementById(prefix + 'DueDay').value, state.currency);
}

function updateDebtSheetPreview() {
  const draft = {
    amount: readPayment('debtAmountInput', 'debtPayment').fixedAmount,
    balance: parseNum(document.getElementById('debtBalanceInput').value),
    apr: document.getElementById('debtAprInput').value === '' ? null
      : Math.max(0, document.getElementById('debtAprInput').valueAsNumber || 0),
    termMonths: Math.max(1, parseInt(document.getElementById('debtTermInput').value, 10) || 12)
  };
  const info = analyzeDebt(draft);
  document.getElementById('debtCalcPreviewBox').innerHTML = !info.hasTerms
    ? 'Completa cuota, saldo y tasa para ver una proyección. Si la tasa es cero, escribe 0.'
    : info.negativeAmort ? 'Con esta cuota el saldo no disminuye.'
    : !info.payoffLabel ? 'El plazo estimado supera 40 años.'
    : `
    Interés estimado 1er mes: <strong class="txt-red">${fmtMoney(info.estInterestMonth)}</strong> ·
    Abono a capital 1er mes: <strong class="txt-green">${fmtMoney(info.estPrincipalMonth)}</strong><br/>
    Liquidación estimada: <strong>${info.payoffLabel} (${info.months} meses)</strong> · Intereses totales est.: <strong>${fmtMoney(info.totalInterest)}</strong>
  `;
}

function openDebtSheet(debtId) {
  editingDebtId = debtId;
  const ex = debtId ? state.debts.find(d => d.id === debtId) : null;
  document.getElementById('debtSheetTitle').textContent = ex ? 'Editar deuda' : 'Agregar deuda';
  document.getElementById('debtNameInput').value = ex ? ex.name : '';
  const amount = ex?.paymentAmount ?? ex?.amount;
  document.getElementById('debtAmountInput').value = amount > 0 ? fmtInput(amount) : '';
  document.getElementById('debtPaymentCadence').value = ex?.paymentCadence || 'monthly';
  document.getElementById('debtPaymentDueDay').value = ex ? commitmentDate(ex, activePayPeriod.start) : '';
  document.getElementById('debtBalanceInput').value = ex && ex.balance > 0 ? fmtInput(ex.balance) : '';
  document.getElementById('debtAprInput').value = ex?.apr ?? '';
  document.getElementById('debtTermInput').value = ex ? ex.termMonths : '12';
  document.getElementById('debtActiveToggle').checked = ex ? ex.active : true;
  document.getElementById('deleteDebtBtn').classList.toggle('hidden', !ex);
  updateDebtSheetPreview();
  document.getElementById('debtSheet').classList.add('open');
}

function closeDebtSheet() {
  document.getElementById('debtSheet').classList.remove('open');
  editingDebtId = null;
}

function openGoalSheet(goalId) {
  editingGoalId = goalId;
  const ex = goalId ? state.goals.find(g => g.id === goalId) : null;
  document.getElementById('goalSheetTitle').textContent = ex ? 'Editar meta' : 'Nueva meta de ahorro';
  document.getElementById('goalNameInput').value = ex ? ex.name : '';
  const iconPicker = document.getElementById('goalEmojiInput');
  iconPicker.value = ex ? savedIconName(ex.emoji) : 'target';
  document.getElementById('goalMonthsInput').value = ex ? ex.months : 12;
  document.getElementById('goalTargetInput').value = ex && ex.target > 0 ? fmtInput(ex.target) : '';
  document.getElementById('goalSavedInput').value = ex && ex.saved > 0 ? fmtInput(ex.saved) : '';
  document.getElementById('deleteGoalBtn').classList.toggle('hidden', !ex);
  document.getElementById('goalSheet').classList.add('open');
}

function closeGoalSheet() {
  document.getElementById('goalSheet').classList.remove('open');
  editingGoalId = null;
}

function openCurrencySheet() {
  currencyDraft = state.currency;
  setSegmentedIndex(document.getElementById('currencyTargetControl'), currencyDraft === 'USD' ? 1 : 0);
  document.getElementById('exchangeRateInput').value = inputMoney(state.exchangeRate, 'CRC');
  document.getElementById('currencySheet').classList.add('open');
}

function closeCurrencySheet() {
  document.getElementById('currencySheet').classList.remove('open');
}

function applyCurrencyChange(convertAmounts) {
  const rate = Math.max(1, parseMoney(document.getElementById('exchangeRateInput').value, 'CRC') || 510);
  state.exchangeRate = rate;

  if (currencyDraft !== state.currency && convertAmounts) {
    const factor = currencyDraft === 'USD' ? (1 / rate) : rate;
    const conv = (v) => Math.max(0, (currencyDraft === 'USD' ? Math.round((Number(v) || 0) * factor * 100) / 100 : Math.round((Number(v) || 0) * factor)));

    state.salary = conv(state.salary);
    if (state.incomeSource) state.incomeSource.amount = conv(state.incomeSource.amount);
    state.incomeForecast = conv(state.incomeForecast);
    Object.keys(state.incomeByFrequency).forEach(key => {
      state.incomeByFrequency[key] = conv(state.incomeByFrequency[key]);
    });
    Object.values(state.periodDrafts).forEach(draft => {
      draft.salary = conv(draft.salary);
      if (draft.connectedExtra) draft.connectedExtra.amount = conv(draft.connectedExtra.amount);
    });
    const convertExpense = value => currencyDraft === 'USD'
      ? Math.max(0.01, Math.round(value * factor * 100) / 100)
      : Math.max(1, Math.round(value * factor));
    state.expenses.forEach(expense => {
      expense.amount = convertExpense(expense.amount);
      expense.principal = conv(expense.principal);
    });
    [...Object.values(state.core), ...state.services].forEach(item => {
      if (item.paymentAmount == null) item.fixedAmount = conv(item.fixedAmount);
      else Object.assign(item, paymentDetails(conv(item.paymentAmount), item.paymentCadence, item.paymentDate || item.dueDay, currencyDraft));
    });
    state.debts.forEach(d => {
      if (d.paymentAmount == null) d.amount = conv(d.amount);
      else {
        const { fixedAmount: amount, ...payment } = paymentDetails(conv(d.paymentAmount), d.paymentCadence, d.paymentDate || d.dueDay, currencyDraft);
        Object.assign(d, payment, { amount });
      }
      d.balance = conv(d.balance);
    });
    const savings = state.core.savings;
    savings.emergencyBalance = conv(savings.emergencyBalance);
    savings.riskBalance = conv(savings.riskBalance);
    if (savings.emergencyTarget) savings.emergencyTarget = conv(savings.emergencyTarget) || null;
    if (savings.riskTarget) savings.riskTarget = conv(savings.riskTarget) || null;
    state.goals.forEach(g => {
      g.target = conv(g.target);
      g.saved = conv(g.saved);
    });
    state.extraDraft.amount = conv(state.extraDraft.amount);
    if (state.extraDraft.manual) Object.keys(state.extraDraft.manual).forEach(key => { state.extraDraft.manual[key] = conv(state.extraDraft.manual[key]); });
    state.debtSim.extraMonthly = conv(state.debtSim.extraMonthly);
    state.marketSim.monthlyContrib = conv(state.marketSim.monthlyContrib);
    state.marketSim.initialSum = conv(state.marketSim.initialSum);
    if (state.connectedExtra) state.connectedExtra.amount = conv(state.connectedExtra.amount);
    state.history.forEach(h => {
      h.income = conv(h.income);
      if (h.kind === 'periodClose') {
        for (const key of Object.keys(h.summary || {})) h.summary[key] = Math.sign(h.summary[key]) * conv(Math.abs(h.summary[key]));
        const assignedBefore = (h.allocations || []).reduce((sum, row) => sum + row.amount, 0);
        h.carryTotal = conv(Math.max(0, h.carryTotal - assignedBefore)) + (h.allocations || []).reduce((sum, row) => sum + conv(row.amount), 0);
        h.closeGoalCredit = conv(h.closeGoalCredit);
      }
      if (h.savingsAmount) h.savingsAmount = conv(h.savingsAmount);
      if (h.emergencyCredit) h.emergencyCredit = conv(h.emergencyCredit);
      if (h.riskCredit) h.riskCredit = conv(h.riskCredit);
      if (h.savingsRemainder != null) {
        h.savingsRemainder = conv(h.savingsRemainder);
        h.income = (h.emergencyCredit || 0) + (h.riskCredit || 0) + h.savingsRemainder;
      }
      if (h.creditedGoalAmount != null) h.creditedGoalAmount = h.savingsRemainder ?? conv(h.creditedGoalAmount);
      if (h.amounts) Object.keys(h.amounts).forEach(k => { h.amounts[k] = conv(h.amounts[k]); });
      if (Array.isArray(h.allocations)) h.allocations.forEach(a => { a.amount = conv(a.amount); });
      if (Array.isArray(h.buckets) && h.buckets !== h.allocations) h.buckets.forEach(b => { b.amount = conv(b.amount); });
    });
  }

  state.currency = currencyDraft;
  syncIncome(state);
  if (!saveState()) return;
  closeCurrencySheet();
  renderActiveTab();
  showToast(`Moneda cambiada a ${state.currency === 'USD' ? 'Dólares ($)' : 'Colones (₡)'}`);
}

function renderActiveTab() {
  if (state.activeTab === 'split') renderSplitView();
  if (state.activeTab === 'extras') renderExtrasView();
  if (state.activeTab === 'goals') renderGoalsView();
  if (state.activeTab === 'advice') renderAdviceView();
  if (state.activeTab === 'history') renderHistoryView();
  if (state.activeTab === 'settings') renderSettingsView();
}

function switchTab(tabName, focusHeading = false) {
  const nextIdx = TABS_ORDER.indexOf(tabName);
  if (nextIdx === -1) return;

  state.activeTab = tabName;
  state.prevTabIndex = nextIdx;

  setSettingsSection('', false);
  document.getElementById('openNewGoalBtn').hidden = tabName !== 'goals' || !state.goals.length;
  document.querySelector('.app-shell').classList.toggle('viewing-settings', tabName === 'settings');
  document.querySelector('.tabbar-wrap').hidden = tabName === 'settings';

  const titles = {
    split: 'Presupuesto',
    extras: 'Ingresos extra',
    goals: 'Metas',
    advice: 'Inversión',
    history: 'Historial',
    settings: 'Ajustes'
  };
  document.getElementById('headerTitle').textContent = titles[tabName] || 'MONI';
  const navTab = tabName;
  document.getElementById('openSettingsBtn').hidden = tabName === 'settings';

  document.querySelectorAll('.tab-btn').forEach(btn => {
    const isActive = btn.dataset.tab === navTab;
    btn.classList.toggle('active', isActive);
    if (isActive) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  TABS_ORDER.forEach(t => {
    const view = document.getElementById('view-' + t);
    view.classList.remove('active', 'anim-from-right', 'anim-from-left', 'anim-fade');
    if (t === tabName) {
      view.classList.add('active', 'anim-fade');
    }
  });

  renderActiveTab();
  window.scrollTo({ top: 0 });
  if (focusHeading) document.getElementById('headerTitle').focus({ preventScroll: true });
}

function renderBackupDate() {
  const label = document.getElementById('lastBackupDate');
  try {
    const date = localStorage.getItem(STORAGE_KEY + ':lastBackup');
    label.textContent = date ? 'Último respaldo exportado: ' + new Date(date).toLocaleString('es-CR') : 'Aún no has exportado un respaldo en este dispositivo.';
  } catch { label.textContent = ''; }
}

function setSettingsSection(section, focusHeading = true) {
  if (section === 'data') renderBackupDate();
  document.getElementById('deleteMoniAccountBtn').hidden = !activeAccountUid;
  document.getElementById('signOutMoniBtn').hidden = !activeAccountUid;
  const back = document.getElementById('settingsBackBtn');
  back.hidden = state.activeTab !== 'settings';
  back.dataset.section = section;
  const sourceLabels = { split: 'Presupuesto', extras: 'Extras', goals: 'Metas', advice: 'Inversión', history: 'Historial' };
  back.textContent = '‹ ' + (section ? 'Ajustes' : sourceLabels[settingsOrigin]);
  document.getElementById('settingsMenu').hidden = Boolean(section);
  document.querySelectorAll('[data-settings-panel]').forEach(panel => {
    panel.hidden = panel.dataset.settingsPanel !== section;
  });

  if (state.activeTab === 'settings') {
    const heading = document.getElementById('headerTitle');
    heading.textContent = settings.sections[section]?.label || 'Ajustes';
    if (focusHeading) {
      window.scrollTo({ top: 0 });
      heading.focus({ preventScroll: true });
    }
  }
}

function openIncomeFromHistory(entry) {
  const frequency = entry.period || entry.periodKey?.split(':')[0];
  const date = entry.periodStart || entry.periodKey?.split(':')[1];
  if (!date || !['monthly', 'biweekly', 'weekly'].includes(frequency)
      || getPayPeriod(frequency, state.paySchedule, date).key !== entry.periodKey) {
    showToast('Este cobro corresponde a un calendario anterior.');
    return;
  }
  changePeriod({ date, frequency });
  switchTab('split', true);
  document.getElementById('editAvailableBtn').click();
}

function openExpenseFromHistory(expense) {
  if (expense.date < activePayPeriod.start || expense.date > activePayPeriod.end) {
    changePeriod({ date: expense.date });
  }
  switchTab('split', true);
  openExpense(null, expense);
}

function changeEnvelopePayments(history, checks, goalChanges) {
  const previous = { history: state.history, checkedKeys: state.checkedKeys, goals: state.goals };
  state.history = history;
  state.checkedKeys = checks;
  state.goals = state.goals.map(goal => goalChanges[goal.id]
    ? { ...goal, saved: Math.max(0, Math.round((goal.saved + goalChanges[goal.id]) * 100) / 100) }
    : goal);
  if (saveState()) return true;
  Object.assign(state, previous);
  rememberPeriod(state);
  return false;
}

function reversedGoalCredits(entries) {
  const changes = Object.create(null);
  for (const entry of entries) {
    if (entry.creditedGoalId) changes[entry.creditedGoalId] = (changes[entry.creditedGoalId] || 0) - (entry.creditedGoalAmount ?? entry.income);
  }
  return changes;
}

function toggleEnvelopePayment(dist, key, confirmed = false) {
  const checked = dist.isEnvelopeDone(key);
  const matched = dist.payments.filter(entry => entry.envelopeId === key);
  const history = checked ? state.history.filter(entry => !matched.includes(entry)) : [...state.history];
  const goalChanges = checked ? reversedGoalCredits(matched) : Object.create(null);
  const amount = Math.round(((dist.amounts[key] || 0) - (dist.paidByEnvelope[key] || 0)) * 100) / 100;
  if (key === 'savings' && !checked && amount > 0 && !confirmed) {
    openConfirm('¿Registrar ahorro?', `Vas a registrar ${fmtMoney(dist.emergencySuggestion + dist.riskSuggestion)}. Fondo de emergencia: ${fmtMoney(dist.emergencySuggestion)}. Inversión: ${fmtMoney(dist.riskSuggestion)}.`,
      'Registrar ahorro', () => toggleEnvelopePayment(computeDistribution(), key, true));
    return;
  }
  if (!checked && amount > 0) {
    const envelope = dist.allItems.find(item => item.id === key);
    const creditedGoalId = envelope?.goalId;
    if (creditedGoalId) goalChanges[creditedGoalId] = amount;
    history.unshift({
      id: 'envelope_' + (globalThis.crypto?.randomUUID?.() || Date.now()), kind: 'envelopePayment',
      date: new Date().toISOString(), budgetDate: movementDate(dist.period), paymentPeriodKey: dist.period.key,
      envelopeId: key, creditedGoalId, ...(key === 'savings' && { emergencyCredit: dist.emergencySuggestion, riskCredit: dist.riskSuggestion }), income: amount, concept: envelope?.name || 'Deudas'
    });
  }
  if (!changeEnvelopePayments(history, { ...state.checkedKeys, [key]: !checked }, goalChanges)) return;
  renderSplitView();
  if (!checked) celebrateEnvelope();
}

function celebrateEnvelope() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const confetti = document.createElement('div');
  confetti.className = 'envelope-confetti';
  confetti.setAttribute('aria-hidden', 'true');
  const colors = ['var(--ios-blue)', '#e9a23b', '#e67491', '#8ecbbc', '#92b9f2'];
  for (let i = 0; i < 32; i++) {
    const piece = document.createElement('span');
    piece.style.setProperty('--left', `${Math.random() * 100}%`);
    piece.style.setProperty('--drift', `${Math.random() * 160 - 80}px`);
    piece.style.setProperty('--delay', `${Math.random() * 250}ms`);
    piece.style.backgroundColor = colors[i % colors.length];
    confetti.appendChild(piece);
  }
  document.body.appendChild(confetti);
  setTimeout(() => confetti.remove(), 1500);
}

function clearExtraDraft() {
  Object.assign(state.extraDraft, { amount: 0, concept: '', checkedBuckets: {}, manual: {} });
}

function initEvents() {
  const exchangeRate = document.getElementById('exchangeRateInput');
  exchangeRate.addEventListener('input', () => editAmount(exchangeRate, 'CRC'));
  document.addEventListener('click', event => {
    const dateField = event.target.closest('input[type="date"]');
    if (!dateField?.showPicker) return;
    try { dateField.showPicker(); } catch { /* El selector nativo sigue disponible. */ }
  });
  document.querySelectorAll('.tab-btn').forEach(b => {
    b.addEventListener('click', () => {
      if (b.dataset.tab !== state.activeTab) switchTab(b.dataset.tab);
    });
  });

  document.querySelectorAll('[data-settings-section]').forEach(button => {
    button.addEventListener('click', () => setSettingsSection(button.dataset.settingsSection));
  });
  document.getElementById('openSettingsBtn').addEventListener('click', () => {
    settingsOrigin = state.activeTab;
    switchTab('settings', true);
  });
  document.getElementById('settingsBackBtn').addEventListener('click', event => {
    if (event.currentTarget.dataset.section) setSettingsSection('');
    else switchTab(settingsOrigin, true);
  });
  document.getElementById('openNewGoalBtn').addEventListener('click', () => openGoalSheet(null));

  document.querySelectorAll('[name=colorTheme]').forEach(input => {
    input.addEventListener('change', () => {
      if (!input.checked) return;
      state.colorTheme = input.value;
      animateThemeChange();
      saveState();
    });
  });
  document.querySelectorAll('[data-color-mode]').forEach(button => button.addEventListener('click', () => {
    state.colorMode = button.dataset.colorMode;
    animateThemeChange();
    saveState();
  }));
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    if (state.colorMode === 'system') applyTheme();
  });
  document.getElementById('settingsCurrencyBtn').addEventListener('click', openCurrencySheet);

  document.getElementById('profileNameInput').addEventListener('input', e => {
    state.profile.name = e.target.value;
    saveState();
    renderSettingsView();
  });
  document.getElementById('profileAgeInput').addEventListener('input', e => {
    state.profile.age = e.target.value;
    saveState();
    renderSettingsView();
  });
  document.getElementById('profileGoalSelect').addEventListener('change', e => {
    state.profile.goal = e.target.value;
    saveState();
    renderSettingsView();
  });
  document.querySelectorAll('#profileRiskControl .segmented-btn').forEach((b, idx) => {
    b.addEventListener('click', () => {
      state.profile.risk = b.dataset.risk;
      setSegmentedIndex(document.getElementById('profileRiskControl'), idx);
      saveState();
      renderSettingsView();
    });
  });

  document.querySelectorAll('#fontScaleControl .segmented-btn').forEach(b => {
    b.addEventListener('click', () => {
      const sc = parseFloat(b.dataset.scale) || 1;
      state.fontScale = sc;
      applyFontScale();
      saveState();
      showToast(`Letra al ${Math.round(sc * 100)}%`);
    });
  });

  document.getElementById('budgetViewToggle').addEventListener('click', event => {
    const button = event.target.closest('[data-view-frequency]');
    if (!button) return;
    const select = document.getElementById('budgetViewFrequency');
    if (select.value === button.dataset.viewFrequency) return;
    select.value = button.dataset.viewFrequency;
    select.dispatchEvent(new Event('change'));
  });
  document.getElementById('budgetViewFrequency').addEventListener('change', event => {
    const frequency = event.target.value;
    if (['monthly', 'biweekly', 'weekly'].includes(frequency) && frequency !== state.period) {
      changePeriod({ date: state.selectedPeriodDate, frequency });
    }
  });

  const salIn = document.getElementById('salaryInput');
  const incomeEditor = document.getElementById('incomeEditor');
  const incomeTriggers = [
    document.getElementById('editAvailableBtn'),
    document.getElementById('editIncomeBtn')
  ];
  let incomeOpener = null;
  let incomeReturnView = null;
  incomeTriggers.forEach(button => {
    button.addEventListener('click', () => {
      const reported = reportedIncomeForPeriod(state, activePayPeriod);
      if (reported && !reported.exact) {
        const { record, frequency } = reported;
        const date = record.periodStart || record.periodKey.split(':')[1];
        if (!date || getPayPeriod(frequency, state.paySchedule, date).key !== record.periodKey) {
          showToast('Corrige el cobro original desde Historial.');
          return;
        }
        incomeReturnView = { date: state.selectedPeriodDate, frequency: state.period };
        changePeriod({ date, frequency });
      }
      incomeOpener = button;
      document.getElementById('incomeEditorLabel').textContent = state.history.some(entry => entry.periodKey === activePayPeriod.key)
        ? 'Editar cobro' : 'Registrar cobro';
      const estimate = !reported ? convertReportedIncome(state, { frequency: state.payFrequency, amount: state.incomeForecast }, state.period) : 0;
      const useEstimate = document.getElementById('useIncomeEstimate');
      useEstimate.hidden = !(estimate > 0);
      useEstimate.textContent = estimate > 0 ? `Usar estimado · ${fmtMoney(estimate)}` : '';
      useEstimate.onclick = () => {
        salIn.value = fmtInput(estimate);
        salIn.dispatchEvent(new Event('input', { bubbles: true }));
        salIn.focus();
      };
      if (!incomeEditor.open) incomeEditor.showModal();
      incomeTriggers.forEach(trigger => trigger.setAttribute('aria-expanded', 'true'));
      salIn.focus();
      salIn.select();
    });
  });
  const budgetAction = document.getElementById('budgetPrimaryAction');
  budgetAction.addEventListener('click', () => {
    if (reportedIncomeForPeriod(state, activePayPeriod)) openExpense(null, null, budgetAction);
    else {
      document.getElementById('editAvailableBtn').click();
      incomeOpener = budgetAction;
    }
  });
  document.getElementById('envelopesList').addEventListener('click', event => {
    const trigger = event.target.closest('[data-envelope-expense]');
    if (trigger) openExpense(trigger.dataset.envelopeExpense, null, trigger);
  });
  incomeEditor.addEventListener('close', () => {
    incomeTriggers.forEach(button => button.setAttribute('aria-expanded', 'false'));
    const opener = incomeOpener;
    incomeOpener = null;
    const originalView = incomeReturnView;
    incomeReturnView = null;
    if (originalView) changePeriod(originalView);
    else renderSplitView();
    opener?.focus();
  });
  document.getElementById('cancelIncomeEditorBtn').addEventListener('click', () => incomeEditor.close());
  document.getElementById('incomeEditorForm').addEventListener('submit', event => {
    event.preventDefault();
    const amount = parseNum(salIn.value);
    if (amount <= 0) { showToast('Ingresa el monto recibido'); return; }
    const previous = { salary: state.salary, incomeSource: state.incomeSource, incomeByFrequency: { ...state.incomeByFrequency } };
    setSalary(amount);
    if (!saveBudgetRecord()) { Object.assign(state, previous); rememberPeriod(state); return; }
    incomeEditor.close();
  });
  salIn.addEventListener('input', event => editMoney(event.target));

  document.getElementById('clearSalaryBtn').addEventListener('click', () => {
    salIn.value = '';
    salIn.focus();
  });

  document.getElementById('disconnectExtraBtn').addEventListener('click', () => {
    const prior = state.connectedExtra;
    const oldHistory = state.history;
    state.connectedExtra = null;
    state.history = oldHistory.filter(entry => !entry.connected || entry.extraPeriodKey !== activePayPeriod.key);
    if (!saveState()) { state.connectedExtra = prior; state.history = oldHistory; return; }
    renderSplitView();
    showToast('Extra desconectado');
  });

  document.getElementById('resetChecksBtn').addEventListener('click', () => {
    const { payments } = computeDistribution();
    if (!changeEnvelopePayments(state.history.filter(entry => !payments.includes(entry)), {}, reversedGoalCredits(payments))) return;
    renderSplitView();
    showToast('Transferencias desmarcadas');
  });

  document.getElementById('toggleUnusedBtn').addEventListener('click', () => {
    state.unusedExpanded = !state.unusedExpanded;
    renderSplitView();
  });

  document.getElementById('quickAddCustomBtn').addEventListener('click', () => {
    settingsOrigin = 'split';
    switchTab('settings');
    setSettingsSection('categories', false);
    document.getElementById('settingsAddEnvelopeBtn').click();
  });

  const envelopesList = document.getElementById('envelopesList');
  const updateManualSavings = form => {
    const fields = form.elements;
    const emergency = editMoney(fields.emergency);
    const risk = editMoney(fields.risk);
    const scale = state.currency === 'USD' ? 100 : 1;
    const dist = computeDistribution();
    const units = Math.round(dist.savingsManualLimit * scale);
    const leftover = units - Math.round((emergency + risk) * scale);
    const destination = savingsRemainderTargets(state, dist).find(item => item.id === fields.destination.value);
    form.querySelector('output').textContent = leftover < 0
      ? `Superas el disponible por ${fmtMoney(-leftover / scale)}`
      : `Sobrante: ${fmtMoney(leftover / scale)}`;
    fields.destination.required = leftover > 0;
    fields.saveManual.disabled = emergency === null || risk === null || units <= 0 || leftover < 0 || (leftover > 0 && !destination);
    return { dist, emergency, risk, remainder: leftover / scale, destination };
  };
  envelopesList.addEventListener('input', event => {
    if (event.target.form?.id === 'manualSavingsForm') updateManualSavings(event.target.form);
  });
  envelopesList.addEventListener('submit', event => {
    const form = event.target;
    if (form.id !== 'manualSavingsForm') return;
    event.preventDefault();
    const { dist, emergency, risk, remainder, destination } = updateManualSavings(form);
    if (form.elements.saveManual.disabled) return;
    const old = dist.savingsPayment;
    const changes = reversedGoalCredits(old ? [old] : []);
    const creditedGoalId = remainder > 0 ? destination.goalId : undefined;
    if (creditedGoalId) changes[creditedGoalId] = (changes[creditedGoalId] || 0) + remainder;
    const record = {
      id: old?.id ?? 'envelope_' + (globalThis.crypto?.randomUUID?.() || Date.now()),
      kind: 'envelopePayment', envelopeId: 'savings', concept: 'Ahorro e inversión',
      date: old?.date ?? new Date().toISOString(), budgetDate: old?.budgetDate ?? movementDate(dist.period),
      paymentPeriodKey: old?.paymentPeriodKey ?? dist.period.key,
      income: dist.savingsManualLimit, emergencyCredit: emergency, riskCredit: risk,
      savingsRemainder: remainder,
      ...(remainder > 0 && { savingsDestination: destination.id, savingsDestinationName: destination.name }),
      ...(creditedGoalId && { creditedGoalId, creditedGoalAmount: remainder })
    };
    const history = old ? state.history.map(entry => entry === old ? record : entry) : [record, ...state.history];
    if (!changeEnvelopePayments(history, { ...state.checkedKeys, savings: true }, changes)) return;
    renderSplitView();
    showToast('Reparto del ahorro guardado');
  });

  envelopesList.addEventListener('change', event => {
    if (event.target.form?.id === 'manualSavingsForm') {
      updateManualSavings(event.target.form);
      return;
    }
    const { id, value } = event.target;
    const field = id === 'savingsStrategy' ? 'savingsStrategy' : null;
    if (!field) {
      if (!event.target.matches('[data-goal-free-percent]')) return;
      const goal = state.goals.find(item => item.id === event.target.dataset.goal);
      if (!goal) return;
      const before = goal.freePercent;
      const used = state.goals.reduce((sum, item) => sum + (item !== goal ? item.freePercent || 0 : 0), 0);
      const percent = event.target.valueAsNumber;
      if (value !== '' && (!Number.isInteger(percent) || percent < 0 || percent > Math.max(0, 100 - used))) {
        showToast('Ingresa un porcentaje dentro del disponible');
        event.target.value = before ?? '';
        return;
      }
      goal.freePercent = value === '' ? null : percent;
      if (!saveState()) goal.freePercent = before;
      renderSplitView();
      return;
    }
    const prior = state.core.savings[field];
    state.core.savings[field] = value === 'emergency' ? 'emergency' : 'balanced';
    if (!saveState()) state.core.savings[field] = prior;
    renderSplitView();
    document.getElementById(id)?.focus();
  });

  const surplusDialog = document.getElementById('surplusDialog');
  const surplusTargets = document.getElementById('surplusTargets');
  const surplusFields = () => Array.from(surplusTargets.querySelectorAll('input'));
  const refreshRemaining = () => {
    const remaining = computeDistribution().unassignedSurplus -
      surplusFields().reduce((sum, field) => sum + parseNum(field.value), 0);
    document.getElementById('surplusRemaining').textContent = remaining < 0
      ? `Excede el sobrante por ${fmtMoney(-remaining)}` : `Quedaría sin asignar: ${fmtMoney(remaining)}`;
  };
  const suggest = () => {
    const dist = computeDistribution();
    const scale = state.currency === 'USD' ? 100 : 1;
    const goals = dist.activeItems.filter(item => item.type === 'goal' && item.goalRemaining > 0);
    const suggested = proposeGoalAllocation(goals, dist.amounts, dist.unassignedSurplus, scale);
    surplusFields().forEach(field => { field.value = suggested[field.dataset.key] ? fmtInput(suggested[field.dataset.key]) : ''; });
    refreshRemaining();
  };
  document.getElementById('unassignedCard').addEventListener('click', () => {
    const dist = computeDistribution();
    document.getElementById('surplusLimit').textContent = `Sobrante sin asignar: ${fmtMoney(dist.unassignedSurplus)}`;
    const items = [...dist.activeItems.filter(item => item.type !== 'goal' || item.goalRemaining > 0)];
    if (dist.activeDebts.length) items.push({ id: 'debts', name: 'Deudas' });
    surplusTargets.innerHTML = items.map(item => `<label>${esc(item.name)}<input class="input-box" data-key="${esc(item.id)}" inputmode="${state.currency === 'USD' ? 'decimal' : 'numeric'}" placeholder="0"></label>`).join('');
    suggest();
    surplusDialog.showModal();
  });
  document.getElementById('suggestSurplus').addEventListener('click', suggest);
  document.getElementById('closeSurplus').addEventListener('click', () => surplusDialog.close());
  document.getElementById('leaveSurplus').addEventListener('click', () => surplusDialog.close());
  surplusTargets.addEventListener('input', event => { editMoney(event.target); refreshRemaining(); });
  document.getElementById('surplusForm').addEventListener('submit', event => {
    event.preventDefault();
    const dist = computeDistribution();
    const scale = state.currency === 'USD' ? 100 : 1;
    const rows = surplusFields().map(field => ({ key: field.dataset.key, amount: parseNum(field.value) })).filter(row => row.amount > 0);
    const goalExceeded = rows.some(row => {
      const goal = dist.activeItems.find(item => item.id === row.key && item.type === 'goal');
      return goal && Math.round(row.amount * scale) > Math.round(Math.max(0, goal.goalRemaining - (dist.amounts[row.key] || 0)) * scale);
    });
    if (goalExceeded) { showToast('Una asignación supera lo que le falta a la meta'); return; }
    const total = rows.reduce((sum, row) => sum + Math.round(row.amount * scale), 0);
    if (!total || total > Math.round(dist.unassignedSurplus * scale)) {
      showToast('Ingresa montos que no superen el sobrante'); return;
    }
    state.history.unshift({ kind: 'surplusAllocation', allocationPeriodKey: dist.period.key,
      income: 0, allocations: rows });
    if (!saveState()) { state.history.shift(); return; }
    surplusDialog.close();
    renderSplitView();
    showToast('Sobrante asignado en este período');
  });

  function saveBudgetRecord() {
    const dist = computeDistribution();
    if (dist.baseSalary <= 0 && !state.history.some(entry => entry.periodKey === dist.period.key)) {
      showToast('Ingresa un monto mayor a 0 para guardar');
      return;
    }
    const labels = { debts: ' Deudas' };
    dist.allItems.forEach(it => { labels[it.id] = `${it.name}`; });

    const { period } = dist;
    const previous = state.history.findIndex(entry => entry.periodKey === period.key);
    const record = {
      id: previous < 0 ? 'pay_' + Date.now() : state.history[previous].id,
      kind: 'salary',
      date: new Date(dist.period.start + 'T12:00:00').toISOString(),
      period: state.period,
      periodKey: period.key,
      periodStart: period.start,
      periodEnd: period.end,
      income: dist.baseSalary,
      amounts: { ...dist.amounts },
      labels
    };
    const oldHistory = [...state.history];
    if (previous < 0) state.history.unshift(record);
    else state.history[previous] = record;
    if (!saveState()) { state.history = oldHistory; return false; }
    renderSplitView();
    showToast(previous < 0 ? 'Período guardado en Historial' : 'Período actualizado en Historial');
    return true;
  }

  document.getElementById('extraAmountInput').addEventListener('input', e => {
    const v = editMoney(e.target);
    if (v === null) return;
    state.extraDraft.amount = v;
    saveState();
    renderExtrasView();
  });
  document.getElementById('extraConceptInput').addEventListener('input', e => {
    state.extraDraft.concept = e.target.value;
    saveState();
    renderExtrasView();
  });
  document.querySelectorAll('.extra-chip').forEach(c => {
    c.addEventListener('click', () => {
      state.extraDraft.concept = c.dataset.concept;
      saveState();
      renderExtrasView();
    });
  });
  document.querySelectorAll('#extraStrategyControl .segmented-btn').forEach(b => {
    b.addEventListener('click', () => {
      state.extraDraft.strategy = b.dataset.strategy;
      saveState();
      renderExtrasView();
    });
  });
  document.getElementById('saveExtraHistoryBtn').addEventListener('click', () => {
    if (state.extraDraft.amount <= 0) { showToast('Ingresa un monto extra mayor a 0'); return; }
    const dist = computeDistribution();
    const { allocations, remaining } = allocateExtraIncome(state, dist);
    if (remaining !== 0 || (state.extraDraft.strategy === 'manual' &&
        [...document.querySelectorAll('#extraManualInputs input')].some(field => !field.validity.valid))) {
      showToast('Asigna el monto completo del extra entre tus sobres');
      return;
    }
    state.history.unshift({
      id: 'ext_' + (globalThis.crypto?.randomUUID?.() || Date.now()), kind: 'extra',
      date: new Date().toISOString(), income: state.extraDraft.amount,
      concept: state.extraDraft.concept.trim() || 'Ingreso extra',
      budgetDate: movementDate(activePayPeriod), extraPeriodKey: activePayPeriod.key, allocations, buckets: allocations, savingsAmount: 0
    });
    const draft = { ...state.extraDraft };
    clearExtraDraft();
    if (!saveState()) { state.history.shift(); Object.assign(state.extraDraft, draft); return; }
    document.getElementById('extraAmountInput').value = '';
    document.getElementById('extraConceptInput').value = '';
    renderExtrasView();
    const unassigned = allocations.filter(item => item.key === 'unassigned').reduce((total, item) => total + item.amount, 0);
    showToast(unassigned ? `Extra guardado · ${fmtMoney(unassigned)} sin asignar` : 'Ingreso extra repartido y guardado');
  });

  const goalIconOptions = document.getElementById('goalEmojiInput');
  Object.entries(iconChoices).forEach(([id, label]) => goalIconOptions.appendChild(new Option(label, id)));
  document.querySelectorAll('#inlineCustomModeCtrl .segmented-btn').forEach((b, idx) => {
    b.addEventListener('click', () => {
      inlineCustomMode = b.dataset.mode;
      setSegmentedIndex(document.getElementById('inlineCustomModeCtrl'), idx);
      document.getElementById('inlineCustomFixedWrap').classList.toggle('hidden', inlineCustomMode !== 'fixed');
      document.getElementById('inlineCustomWeightWrap').classList.toggle('hidden', inlineCustomMode !== 'variable');
    });
  });
  document.getElementById('inlineCustomWeight').addEventListener('input', event => {
    document.getElementById('inlineCustomWeightValue').textContent = `${event.target.value}%`;
  });
  document.getElementById('inlineCustomAmount').addEventListener('input', e => {
    editMoney(e.target);
  });
  document.getElementById('inlineAddCustomBtn').addEventListener('click', () => {
    const title = document.getElementById('inlineCustomTitle').value.trim();
    if (!title) { showToast('Escribe un título para el gasto'); return; }
    const emoji = document.getElementById('inlineCustomEmojiInput').value.trim() || 'target';
    if (inlineCustomMode === 'fixed' && document.getElementById('inlineCustomPaymentDueDay').reportValidity?.() === false) return;
    const payment = readPayment('inlineCustomAmount', 'inlineCustomPayment');
    const weight = Math.max(1, parseInt(document.getElementById('inlineCustomWeight').value, 10) || 5);

    state.services.push({
      id: 'cus_' + Date.now(),
      name: title,
      emoji,
      color: '#5856D6',
      mode: inlineCustomMode,
      ...payment,
      weight,
      isEssential: false,
      custom: true
    });

    const added = state.services.at(-1);
    if (added.mode === 'variable') {
      added.weight = weightForShare(computeDistribution().autoWeights, added.id, weight) ?? weight;
    }
    if (!saveState()) { state.services.pop(); return; }
    document.getElementById('inlineCustomPaymentDueDay').value = '';
    document.getElementById('inlineCustomTitle').value = '';
    document.getElementById('inlineCustomAmount').value = '';
    document.getElementById('customCategoryForm').close();
    renderSettingsView();
    showToast(`"${title}" añadido a tus gastos ✓`);
  });

  const categoryDialog = document.getElementById('customCategoryForm');
  document.getElementById('settingsAddEnvelopeBtn').addEventListener('click', () => {
    if (!categoryDialog.open) categoryDialog.showModal();
    document.getElementById('inlineCustomTitle').focus();
  });
  document.getElementById('cancelCategoryBtn').addEventListener('click', () => categoryDialog.close());
  document.getElementById('settingsAddDebtBtn').addEventListener('click', () => openDebtSheet(null));
  document.getElementById('openAppGuideBtn').addEventListener('click', openGuide);
  document.getElementById('restartOnboardingBtn').addEventListener('click', openOnboarding);

  function download(content, type, name) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  document.getElementById('exportBackupBtn').addEventListener('click', () => {
    if (!saveState()) return;
    download(localStorage.getItem(STORAGE_KEY), 'application/json', 'moni-respaldo.json');
    try { localStorage.setItem(STORAGE_KEY + ':lastBackup', new Date().toISOString()); } catch { /* El archivo ya se generó. */ }
    renderBackupDate();
  });
  document.getElementById('exportPaymentCalendarBtn').addEventListener('click', () => {
    const items = [
      ...computeDistribution().fixedItems,
      ...state.debts.filter(item => item.active)
    ];
    const calendar = paymentCalendar(items);
    if (!calendar) { showToast('Configura una fecha de pago para exportar recordatorios'); return; }
    download(calendar, 'text/calendar;charset=utf-8', 'moni-pagos.ics');
  });
  const backupFile = document.getElementById('restoreBackupFile');
  document.getElementById('restoreBackupBtn').addEventListener('click', () => backupFile.click());
  backupFile.addEventListener('change', async () => {
    const file = backupFile.files?.[0];
    backupFile.value = '';
    if (!file) return;
    try {
      const raw = await file.text();
      const data = JSON.parse(raw);
      const restored = createFreshZeroState();
      if (!data?.core || !Array.isArray(data.history) || !Array.isArray(data.goals) || !loadState(restored, raw)) {
        throw new Error('Respaldo inválido');
      }
      const period = activatePeriod(restored);
      const details = `${restored.history.length} registros, ${restored.expenses.length} gastos, ${restored.goals.length} metas, ${restored.debts.length} deudas y ${restored.investments.length} inversiones.`;
      openConfirm('¿Restaurar respaldo?', `${file.name} · ${details} Este archivo reemplazará los datos de MONI en este dispositivo.`, 'Restaurar', () => {
        rememberPeriod(restored);
        if (!persistState(restored)) { showToast('No se pudo restaurar el respaldo'); return; }
        Object.assign(state, restored);
        activePayPeriod = period;
        applyFontScale();
        applyTheme();
        switchTab('split');
        showToast('Respaldo restaurado');
      });
    } catch {
      showToast('El archivo no es un respaldo válido de MONI');
    }
  });
  document.getElementById('signOutMoniBtn').addEventListener('click', async () => {
    if (!activeAccountUid || !accountAccess) return;
    try { await accountAccess.signOut(); window.location.reload(); }
    catch { showToast('No se pudo cerrar sesión.'); }
  });
  document.getElementById('deleteMoniAccountBtn').addEventListener('click', () => {
    if (!activeAccountUid || !accountAccess?.deleteAccount) return;
    openConfirm('¿Eliminar tu cuenta?', 'Se eliminará tu cuenta de MONI y el presupuesto asociado guardado en este dispositivo. Si quieres conservar tus registros, exporta un respaldo antes.', 'Eliminar cuenta', async () => {
      const key = STORAGE_KEY;
      const uid = activeAccountUid;
      activeAccountUid = undefined;
      try { await accountAccess.deleteAccount(); }
      catch (error) {
        activeAccountUid = uid;
        showToast(error.code === 'auth/requires-recent-login' ? 'Cierra la sesión y vuelve a entrar para eliminar la cuenta.' : 'No se pudo eliminar la cuenta. Intenta de nuevo.');
        return;
      }
      eraseLocalData(key);
      window.location.reload();
    });
  });
  document.getElementById('clearAllToZeroBtn').addEventListener('click', () => {
    openConfirm(
      '¿Borrar todos los datos de MONI?',
      'Esto elimina de este navegador ingresos, sobres, deudas, metas, historial, gastos, preferencias y el progreso de la guía. Si tienes una sesión abierta, se cerrará y podrás volver a entrar con la misma cuenta.',
      'Borrar todo',
      wipeEverythingToZero
    );
  });

  document.querySelectorAll('#sheetModeControl .segmented-btn').forEach(b => {
    b.addEventListener('click', () => {
      if (!editingItemRef) return;
      const obj = getItemObj(editingItemRef.type, editingItemRef.id);
      if (!obj) return;
      if (editingItemRef.id === 'savings') {
        const mode = b.dataset.mode;
        if (mode === obj.data.mode) return;
        const apply = () => {
          if (mode === 'unused') {
            const dist = computeDistribution();
            obj.data.previousSavingsMode = obj.data.mode;
            state.history = state.history.filter(entry => entry.kind !== 'savingsHold' || entry.allocationPeriodKey !== dist.period.key);
            state.history.unshift({ kind: 'savingsHold', allocationPeriodKey: dist.period.key,
              income: Math.max(0, (dist.amounts.savings || 0) - (dist.paidByEnvelope.savings || 0)) });
          }
          obj.data.mode = mode;
          saveState();
          syncItemSheet();
          renderActiveTab();
        };
        if (obj.data.mode === 'unused') {
          const preview = { ...state, core: { ...state.core, savings: { ...obj.data, mode } } };
          const proposed = distribute(preview, activePayPeriod).amounts.savings || 0;
          const previousMode = obj.data.previousSavingsMode === 'fixed' ? 'Monto fijo' : 'Porcentaje';
          openConfirm('¿Activar Ahorro e inversión?', `Última modalidad: ${previousMode}. Con la modalidad elegida, se asignarían ${fmtMoney(proposed)} en este cobro.`, 'Activar ahorro', apply);
        } else apply();
        return;
      }
      obj.data.mode = b.dataset.mode;
      if (obj.data.mode !== 'variable') obj.data.lockedPercent = null;
      saveState();
      syncItemSheet();
      renderActiveTab();
    });
  });
  function updateFixedPayment() {
    if (!editingItemRef) return;
    const obj = getItemObj(editingItemRef.type, editingItemRef.id);
    if (!obj) return;
    if (document.getElementById('sheetFixedDueDay').validity?.valid === false) return;
    const payment = readPayment('sheetFixedInput', 'sheetFixed');
    const field = document.getElementById('sheetFixedInput');
    if (editingItemRef.id === 'savings') {
      const before = computeDistribution();
      const otherFixed = before.totalFixedRequired - monthlyShare(obj.data.fixedAmount, activePayPeriod, state.currency);
      const limit = Math.max(0, before.baseSalary - otherFixed);
      if (monthlyShare(payment.fixedAmount, activePayPeriod, state.currency) > limit) {
        field.setCustomValidity(`El tope en este cobro es ${fmtMoney(limit)}`);
        field.reportValidity();
        return;
      }
      field.setCustomValidity('');
    }
    Object.assign(obj.data, payment);
    saveState();
    syncItemSheet();
    renderActiveTab();
  }
  document.getElementById('sheetFixedInput').addEventListener('input', updateFixedPayment);
  document.getElementById('sheetFixedCadence').addEventListener('change', updateFixedPayment);
  document.getElementById('sheetFixedDueDay').addEventListener('input', updateFixedPayment);
  document.getElementById('sheetWeightSlider').addEventListener('input', e => {
    if (!editingItemRef) return;
    const obj = getItemObj(editingItemRef.type, editingItemRef.id);
    if (!obj) return;
    if (editingItemRef.id === 'savings' && obj.data.lockedPercent) {
      obj.data.lockedPercent = Number(e.target.value);
      obj.data.weight = Math.max(1, obj.data.lockedPercent);
      saveState();
      syncItemSheet();
      renderActiveTab();
      return;
    }
    if (obj.data.lockedPercent) return;
    const dist = computeDistribution();
    const locked = dist.variableItems.filter(item => item.lockedPercent);
    const free = dist.remainingFreePercent;
    if (free <= 0) return;
    const weights = Object.fromEntries(Object.entries(dist.autoWeights).filter(([key]) => !locked.some(item => item.id === key)));
    const weight = weightForShare(weights, editingItemRef.id, Math.min(free, Number(e.target.value)) * 100 / free);
    if (weight === null) return;
    obj.data.weight = weight;
    saveState();
    syncItemSheet();
    renderActiveTab();
  });
  document.getElementById('sheetDeleteServiceBtn').addEventListener('click', () => {
    if (!editingItemRef || editingItemRef.type !== 'service') return;
    const delId = editingItemRef.id;
    closeItemSheet();
    openConfirm('¿Eliminar este gasto?', 'Se quitará de tu lista de gastos.', 'Eliminar', () => {
      state.services = state.services.filter(x => x.id !== delId);
      saveState();
      renderActiveTab();
      showToast('Gasto eliminado');
    });
  });
  document.getElementById('closeItemSheetBtn').addEventListener('click', closeItemSheet);
  document.getElementById('sheetDoneBtn').addEventListener('click', closeItemSheet);
  document.getElementById('itemSheet').addEventListener('click', e => { if (e.target.id === 'itemSheet') closeItemSheet(); });

  document.getElementById('debtAmountInput').addEventListener('input', e => {
    editMoney(e.target);
    updateDebtSheetPreview();
  });
  document.getElementById('debtBalanceInput').addEventListener('input', e => {
    editMoney(e.target);
    updateDebtSheetPreview();
  });
  document.getElementById('debtPaymentCadence').addEventListener('change', updateDebtSheetPreview);
  document.getElementById('debtAprInput').addEventListener('input', updateDebtSheetPreview);
  document.getElementById('debtTermInput').addEventListener('input', updateDebtSheetPreview);

  document.getElementById('saveDebtBtn').addEventListener('click', () => {
    const name = document.getElementById('debtNameInput').value.trim() || 'Deuda';
    const { fixedAmount: amount, ...payment } = readPayment('debtAmountInput', 'debtPayment');
    const balance = parseNum(document.getElementById('debtBalanceInput').value);
    const rate = document.getElementById('debtAprInput');
    const apr = rate.value === '' ? null : Math.max(0, Math.min(120, rate.valueAsNumber || 0));
    const termMonths = Math.max(1, Math.min(360, parseInt(document.getElementById('debtTermInput').value, 10) || 12));
    const active = document.getElementById('debtActiveToggle').checked;
    if (document.getElementById('debtPaymentDueDay').reportValidity?.() === false) return;
    if (amount <= 0) { showToast('Ingresa una cuota mayor a 0'); return; }

    if (editingDebtId) {
      const d = state.debts.find(x => x.id === editingDebtId);
      if (d) { d.name = name; d.amount = amount; Object.assign(d, payment); d.balance = balance; d.apr = apr; d.termMonths = termMonths; d.active = active; }
    } else {
      state.debts.push({ id: 'debt_' + Date.now(), name, amount, ...payment, balance, apr, termMonths, active });
      state.debtsExpanded = true;
    }
    if (!saveState()) return;
    closeDebtSheet();
    renderActiveTab();
    showToast('Deuda guardada ✓');
  });
  document.getElementById('deleteDebtBtn').addEventListener('click', () => {
    const id = editingDebtId;
    closeDebtSheet();
    openConfirm('¿Eliminar deuda?', 'Se quitará de tu lista permanentemente.', 'Eliminar', () => {
      state.debts = state.debts.filter(x => x.id !== id);
      saveState();
      renderActiveTab();
      showToast('Deuda eliminada');
    });
  });
  document.getElementById('closeDebtSheetBtn').addEventListener('click', closeDebtSheet);
  document.getElementById('debtSheet').addEventListener('click', e => { if (e.target.id === 'debtSheet') closeDebtSheet(); });

  document.getElementById('goalTargetInput').addEventListener('input', e => {
    editMoney(e.target);
  });
  document.getElementById('goalSavedInput').addEventListener('input', e => {
    editMoney(e.target);
  });
  document.getElementById('saveGoalBtn').addEventListener('click', () => {
    const name = document.getElementById('goalNameInput').value.trim() || 'Meta';
    const emoji = document.getElementById('goalEmojiInput').value.trim() || 'target';
    const months = Math.max(1, Math.min(240, parseInt(document.getElementById('goalMonthsInput').value, 10) || 12));
    const target = parseNum(document.getElementById('goalTargetInput').value);
    const saved = parseNum(document.getElementById('goalSavedInput').value);
    if (target <= 0) { showToast('Ingresa un monto objetivo mayor a 0'); return; }

    if (editingGoalId) {
      const g = state.goals.find(x => x.id === editingGoalId);
      if (g) { g.name = name; g.emoji = emoji; g.months = months; g.target = target; g.saved = saved; }
    } else {
      const colors = ['#0EA5E9', '#28C76F', '#AF52DE', '#FF9500'];
      state.goals.push({
        id: 'goal_' + Date.now(),
        name, emoji, months, target, saved,
        color: colors[state.goals.length % colors.length]
      });
    }
    if (!saveState()) return;
    closeGoalSheet();
    renderGoalsView();
    showToast('Meta guardada ✓');
  });
  document.getElementById('deleteGoalBtn').addEventListener('click', () => {
    const id = editingGoalId;
    closeGoalSheet();
    openConfirm('¿Eliminar esta meta?', 'Se quitará de tu pestaña Metas.', 'Eliminar', () => {
      state.goals = state.goals.filter(x => x.id !== id);
      saveState();
      renderGoalsView();
      showToast('Meta eliminada');
    });
  });
  document.getElementById('closeGoalSheetBtn').addEventListener('click', closeGoalSheet);
  document.getElementById('goalSheet').addEventListener('click', e => { if (e.target.id === 'goalSheet') closeGoalSheet(); });

  document.querySelectorAll('#currencyTargetControl .segmented-btn').forEach((b, i) => {
    b.addEventListener('click', () => {
      currencyDraft = b.dataset.curr;
      setSegmentedIndex(document.getElementById('currencyTargetControl'), i);
    });
  });
  document.getElementById('applyCurrencyConvertBtn').addEventListener('click', () => applyCurrencyChange(true));
  document.getElementById('applyCurrencySymbolBtn').addEventListener('click', () => applyCurrencyChange(false));
  document.getElementById('closeCurrencySheetBtn').addEventListener('click', closeCurrencySheet);
  document.getElementById('currencySheet').addEventListener('click', e => { if (e.target.id === 'currencySheet') closeCurrencySheet(); });

  document.getElementById('confirmActionBtn').addEventListener('click', () => {
    if (typeof pendingConfirmFn === 'function') pendingConfirmFn();
    closeConfirm();
  });
  document.getElementById('confirmCancelBtn').addEventListener('click', closeConfirm);
  document.getElementById('confirmSheet').addEventListener('click', e => { if (e.target.id === 'confirmSheet') closeConfirm(); });


}

loadState(state);
activePayPeriod = activatePeriod(state);
applyFontScale();
applyTheme();
initEvents();
renderSplitView();

function showLocalApp() {
  document.getElementById('authScreen').hidden = true;
  document.querySelector('.app-shell').hidden = false;

  if (!state.onboardingDone) openOnboarding();
}

function initAccess() {
  const form = document.getElementById('authForm');
  const password = document.getElementById('authPassword');
  const status = document.getElementById('authStatus');
  const name = document.getElementById('authName');
  const screen = document.getElementById('authScreen');
  const hostless = location.protocol === 'file:';
  const defaultStatus = hostless
    ? 'Para acceder con tu cuenta, abre MONI desde un sitio HTTPS autorizado. Puedes empezar sin cuenta aquí.'
    : status.textContent;
  const reset = document.getElementById('authResetPassword');
  const showPassword = document.getElementById('authShowPassword');
  showPassword.addEventListener('click', () => {
    const showing = password.type === 'password';
    password.type = confirmation.type = showing ? 'text' : 'password';
    showPassword.textContent = showing ? 'Ocultar contraseña' : 'Mostrar contraseña';
    showPassword.setAttribute('aria-pressed', String(showing));
  });
  form.addEventListener('reset', () => {
    password.type = confirmation.type = 'password';
    showPassword.textContent = 'Mostrar contraseña';
    showPassword.setAttribute('aria-pressed', 'false');
  });
  document.getElementById('authResetPassword').addEventListener('click', async () => {
    const email = document.getElementById('authEmail');
    if (!email.value.trim() || !email.reportValidity()) { email.focus(); return; }
    if (!accountAccess?.resetPassword) { status.textContent = 'La recuperación no está disponible sin conexión.'; return; }
    try {
      await accountAccess.resetPassword(email.value.trim());
      status.textContent = 'Si el correo está asociado a una cuenta, recibirás instrucciones.';
    } catch (error) {
      status.textContent = error.code === 'auth/user-not-found'
        ? 'Si el correo está asociado a una cuenta, recibirás instrucciones.'
        : 'No se pudo enviar la solicitud. Intenta de nuevo.';
    }
  });
  const rules = document.getElementById('authPasswordRules');
  const confirmation = document.getElementById('authConfirmPassword');
  const face = document.getElementById('authFaceId');
  const enrollment = document.getElementById('faceIdEnrollment');
  let busy = false;
  let localMode = false;
  try { localMode = sessionStorage.getItem(LOCAL_ACCESS_KEY) === '1'; } catch { /* El acceso local puede continuar. */ }

  function validateRegistrationPassword() {
    const signup = screen.dataset.mode === 'signup';
    const value = password.value;
    const passes = [Array.from(value).length >= 16, /\p{Lu}/u.test(value), /\p{Ll}/u.test(value),
      /[0-9]/.test(value), /[\p{P}\p{S}]/u.test(value), !!value && !/[\s\p{C}]/u.test(value)];
    rules.querySelectorAll('[data-password-check]').forEach((item, index) => {
      item.dataset.met = String(passes[index]);
      item.querySelector('span').textContent = passes[index] ? 'Cumplido' : 'Pendiente';
    });
    const valid = passes.every(Boolean);
    password.setCustomValidity?.(signup && !valid ? 'Cumple todas las reglas de la contraseña.' : '');
    confirmation.setCustomValidity?.(signup && confirmation.value !== value ? 'Las contraseñas deben coincidir.' : '');
    return !signup || (valid && confirmation.value === value);
  }

  function finishAccess(newAccount, user, displayName = user.displayName) {
    localMode = false;
    try { sessionStorage.removeItem(LOCAL_ACCESS_KEY); } catch { /* La sesión de cuenta puede continuar. */ }
    activeAccountUid = user.uid;
    selectAccountStorage(user.uid);
    Object.assign(state, createFreshZeroState());
    loadState(state);
    if (newAccount && displayName) state.profile.name = displayName;
    activePayPeriod = activatePeriod(state);
    applyFontScale();
    applyTheme();
    renderSplitView();
    form.reset();
    if (!newAccount || !accountAccess?.enrollFaceId) { showLocalApp(); return; }
    screen.querySelector('.moni-access-card').hidden = true;
    enrollment.hidden = false;
    screen.setAttribute('aria-labelledby', 'faceIdEnrollmentTitle');
    document.getElementById('faceIdEnrollmentTitle').focus();
  }
  const tabs = document.querySelectorAll('[data-auth-mode]');
  tabs.forEach(tab => tab.addEventListener('click', () => {
    const signup = tab.dataset.authMode === 'signup';
    tabs.forEach(button => button.setAttribute('aria-pressed', String(button === tab)));
    const label = signup ? 'Crear cuenta' : 'Iniciar sesión';
    screen.dataset.mode = signup ? 'signup' : 'login';

    document.getElementById('authTitle').textContent = signup ? 'Crea tu cuenta MONI' : 'Bienvenido de vuelta';
    document.getElementById('authSubtitle').textContent = signup
      ? 'Empieza a repartir tus ingresos y crea tu primera meta.'
      : 'Entra a tu presupuesto y retoma tus metas.';
    document.getElementById('authNameWrap').hidden = !signup;
    name.disabled = !signup;
    name.required = signup;
    document.getElementById('authGoogleLabel').textContent = signup ? 'Registrarme con Google' : 'Iniciar sesión con Google';
    face.hidden = signup || !accountAccess?.signInWithFaceId;
    rules.hidden = !signup;
    reset.hidden = signup;
    confirmation.disabled = !signup;
    confirmation.required = signup;
    confirmation.value = '';
    if (signup) password.setAttribute('aria-describedby', 'authPasswordRules');
    else password.removeAttribute('aria-describedby');
    status.textContent = defaultStatus;
    document.getElementById('authSubmit').textContent = label;
    password.autocomplete = signup ? 'new-password' : 'current-password';
    password.value = '';
    validateRegistrationPassword();
  }));
  const pending = () => {
    password.value = '';
    status.textContent = 'El acceso con cuenta aún no está conectado. Puedes continuar sin cuenta.';
  };
  password.addEventListener('input', validateRegistrationPassword);
  confirmation.addEventListener('input', validateRegistrationPassword);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!validateRegistrationPassword()) {
      form.reportValidity?.();
      status.textContent = 'Revisa las reglas y la confirmación de tu contraseña.';
      return;
    }
    if (busy) return;
    if (!accountAccess) { pending(); return; }
    busy = true;
    const signup = screen.dataset.mode === 'signup';
    const email = document.getElementById('authEmail').value.trim();
    try {
      const displayName = name.value.trim();
      const user = signup
        ? await accountAccess.register(email, password.value, displayName)
        : await accountAccess.signIn(email, password.value);
      finishAccess(signup, user, signup ? displayName : user.displayName);
    } catch {
      status.textContent = 'No pudimos completar el acceso. Revisa tus datos e inténtalo de nuevo.';
    } finally { busy = false; }
  });
  document.getElementById('authGoogle').addEventListener('click', async () => {
    if (busy) return;
    if (!accountAccess) { pending(); return; }
    busy = true;
    try {
      const result = await accountAccess.google();
      finishAccess(result.isNewUser, result.user);
    } catch (error) {
      const messages = {
        'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Abre MONI directamente en Safari o Chrome e inténtalo de nuevo.',
        'auth/popup-closed-by-user': 'Se cerró la ventana de Google. Vuelve a pulsar el botón para iniciar sesión.',
        'auth/unauthorized-domain': 'Firebase aún no autoriza el dominio desde el que abriste MONI.',
        'auth/network-request-failed': 'No pudimos conectar con Google. Revisa tu conexión e inténtalo de nuevo.'
      };
      status.textContent = messages[error.code] || 'No pudimos completar el acceso con Google.';
    } finally { busy = false; }
  });
  face.addEventListener('click', async () => {
    password.value = '';
    if (!accountAccess?.signInWithFaceId) {
      status.textContent = 'Face ID todavía no está habilitado.';
      return;
    }
    try { const user = await accountAccess.signInWithFaceId(); finishAccess(false, user); }
    catch { status.textContent = 'No pudimos iniciar sesión con Face ID.'; }
  });
  document.getElementById('faceIdSkip').addEventListener('click', showLocalApp);
  document.getElementById('faceIdEnroll').addEventListener('click', async () => {
    const message = document.getElementById('faceIdEnrollmentStatus');
    if (!accountAccess?.enrollFaceId) { message.textContent = 'Face ID todavía no está disponible. Puedes omitir este paso.'; return; }
    try { await accountAccess.enrollFaceId(); showLocalApp(); }
    catch { message.textContent = 'No se pudo activar Face ID. Puedes intentarlo de nuevo u omitirlo.'; }
  });
  document.getElementById('authLocal').addEventListener('click', () => {
    if (busy) return;
    localMode = true;
    form.reset();
    try { sessionStorage.setItem(LOCAL_ACCESS_KEY, '1'); } catch { /* Se puede entrar sin persistir la sesión. */ }
    showLocalApp();
  });
  window.addEventListener('storage', event => {
    if (event.key === STORAGE_KEY && event.newValue === null) {
      try { sessionStorage.removeItem(LOCAL_ACCESS_KEY); } catch { /* La sesión no está disponible. */ }
      window.location.reload();
    }
  });
  if (localMode) showLocalApp();
  if (hostless) {
    status.textContent = defaultStatus;
    ['authSubmit', 'authGoogle', 'authResetPassword'].forEach(id => { document.getElementById(id).disabled = true; });
    return;
  }
  connectFirebaseAccess().then(access => {
    accountAccess = access;
    face.hidden = !access.signInWithFaceId || screen.dataset.mode === 'signup';
    const user = access.currentUser();
    if (user && !localMode) finishAccess(false, user);
    access.watchSession(currentUser => {
      if (!busy && activeAccountUid && currentUser?.uid !== activeAccountUid) window.location.reload();
    });
  }).catch(() => {
    status.textContent = 'No se pudo conectar con Firebase. Recarga para volver a intentar.';
  });
}

showLocalApp();
