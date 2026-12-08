import { editAmount } from '../domain/format.js?v=fondo-emergencia';
import { periodReviewMarkup } from '../components/period-review.js';
import { dueCommitments, periodClosing, reviewPeriod, rounded } from '../domain/period-review.js';
import { paymentReminder } from '../domain/commitments.js';
import { savingsRemainderTargets } from '../domain/budget.js?v=limpieza';
import { expensesForPeriod } from '../domain/expenses.js';
import { envelopeIcons, icon, savedIconName, goalIconName } from '../components/icons.js';
import { formatDate, getPayPeriod, monthlyShare } from '../domain/calendar.js';
import { calendarMarkup } from '../components/pay-calendar.js?v=moni-design';
import { convertReportedIncome } from '../state/pay-periods.js?v=moni-design';

const frequencyLabel = { monthly: 'Mensual', biweekly: 'Quincenal', weekly: 'Semanal' };
import { expenseMarkup } from '../components/expense-log.js?v=moni-design';

export const markup = `
<main id="view-split" class="tab-view active">

  <div class="budget-report-row">
  <button id="editAvailableBtn" type="button" class="balance-hero editable-balance"
    aria-controls="incomeEditor" aria-expanded="false" aria-describedby="incomeEditorLabel">
    <span class="editable-balance-label"><span id="budgetHeroLabel">Pago reportado</span> ${icon('edit')}</span>
    <strong id="availableBudgetAmount">₡0</strong>
    <small id="reportedIncomeOrigin" hidden></small>
  <span class="design-next-pay">${icon('calendar')}<span id="nextBudgetPayday"></span></span>

  </button>
  </div>
  <div class="period-dashboard">
  ${calendarMarkup}
  <div class="budget-view-selector" id="budgetViewToggle" role="group" aria-label="Vista de presupuesto">
    <button type="button" data-view-frequency="monthly" aria-label="Mensual" aria-pressed="false">1M</button>
    <button type="button" data-view-frequency="biweekly" aria-label="Quincenal" aria-pressed="false">1Q</button>
    <button type="button" data-view-frequency="weekly" aria-label="Semanal" aria-pressed="false">1S</button>
    <select id="budgetViewFrequency" hidden>
      <option value="monthly">Mensual</option><option value="biweekly">Quincenal</option><option value="weekly">Semanal</option>
    </select>
  </div>
  </div>
  <section id="equivalentIncome" class="design-equivalent" hidden>
    <span id="equivalentIncomeLabel"></span><strong id="equivalentIncomeAmount"></strong>
  </section>
  <button type="button" id="budgetPrimaryAction" class="btn-primary" aria-describedby="addExpenseHint">Registrar cobro</button>

  <section class="glass-card p-16 ux-available">
    <span id="spendableLabel">Disponible para gastar</span>
    <button id="spendableDetails" type="button" class="moni-spendable" aria-label="Ver desglose del disponible"><strong id="spendableAmount">—</strong></button>
    <small id="spendableHint">Reporta tu cobro para calcularlo.</small>
  </section>
  ${periodReviewMarkup}
  <section class="budget-totals" aria-label="Movimientos del período">
    <button type="button" id="editIncomeBtn" aria-controls="incomeEditor" aria-expanded="false" aria-label="Editar ingreso recibido">
      <span id="budgetIncomeLabel">Ingreso previsto</span><strong id="receivedBudgetAmount">₡0</strong>
    </button>
    <div><div class="budget-total-label"><span>Reservado</span><details class="commitment-help"><summary aria-label="Qué significa Comprometido">ⓘ</summary><small>Pendiente de apartar para pagos, ahorro y metas, después de restar lo que ya registraste.</small></details></div><strong id="committedBudgetAmount">₡0</strong></div>
    <div><span>Gastos</span><strong id="spentBudgetAmount">₡0</strong></div>
  </section>

  <small id="budgetTransferNote" class="txt-sec" hidden></small>

  <dialog id="incomeEditor" class="product-dialog" aria-labelledby="incomeEditorLabel">
    <form id="incomeEditorForm" class="product-form">
    <header class="dialog-heading">
      <h2 id="incomeEditorLabel">Registrar cobro</h2>
      <button id="cancelIncomeEditorBtn" class="icon-control" type="button" aria-label="Cerrar">×</button>
    </header>
    <label for="salaryInput" class="txt-sec" style="font-size:0.8125rem;font-weight:700;display:block;">
      Ingreso neto del período
    </label>

    <div class="flex items-center justify-center gap-8 mt-8" style="padding:0.5rem 0;border-bottom:1px solid var(--separator);">
      <span id="salaryCurrencyPrefix" class="txt-blue" style="font-size:1.875rem;font-weight:900;">₡</span>
      <input
        id="salaryInput"
        type="text"
        inputmode="numeric"
        enterkeyhint="done"
        autocomplete="off"
        placeholder="0"
        style="width:100%;max-width:14rem;background:transparent;border:none;outline:none;font-size:2.125rem;font-weight:900;letter-spacing:-0.03em;text-align:center;color:var(--text-primary);"
        aria-label="Monto exacto recibido"
      />
      <button id="clearSalaryBtn" type="button" aria-label="Poner monto en cero" class="pressable"
        style="width:1.75rem;height:1.75rem;border-radius:50%;border:none;background:var(--fill-soft);color:var(--text-tertiary);display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
        <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>
    </div>

    <!-- Banner de Extra Conectado -->
    <div id="connectedExtraBanner" class="hidden mt-12 flex items-center justify-between gap-8 text-left"
      style="padding:0.625rem 0.75rem;border-radius:0.875rem;background:rgba(24,169,87,0.13);border:1px solid rgba(24,169,87,0.35);">
      <div class="min-w-0">
        <p id="connectedExtraText" class="txt-green truncate" style="font-size:0.78125rem;font-weight:800;margin:0;"></p>
        <p id="connectedExtraSub" class="txt-sec truncate" style="font-size:0.71875rem;margin:0.125rem 0 0;"></p>
      </div>
      <button id="disconnectExtraBtn" type="button" class="mini-pill-btn shrink-0" style="color:var(--text-secondary);">
        Quitar
      </button>
    </div>
    <button id="useIncomeEstimate" type="button" class="btn-secondary" hidden>Usar monto estimado</button>
    <button id="closeIncomeEditorBtn" type="submit" class="btn-primary mt-12">Guardar cobro</button>
    </form>
  </dialog>

  <section id="variableAlert" class="hidden glass-card p-14"></section>

  <section class="design-repartition">
    <h2>Detalle del reparto</h2>
    <div class="ux-budget-bar" id="uxBudgetBar" aria-hidden="true"><i></i><i></i><i></i><i></i></div>

  <!-- Resumen centrado en 3 columnas: Fijo | Auto % | Ahorro -->
  <section class="budget-summary report-distribution" aria-label="Reparto previsto">
    <div class="glass-card text-center" style="border-radius:1.125rem;padding:0.75rem 0.45rem;">
      <p class="txt-ter" style="font-size:0.6875rem;font-weight:800;margin:0;">Fijos</p>
      <p id="sumFixedAmt" style="font-size:0.96875rem;font-weight:900;margin:0.25rem 0 0;letter-spacing:-0.02em;">₡0</p>
    </div>
    <div class="glass-card text-center" style="border-radius:1.125rem;padding:0.75rem 0.45rem;">
      <p class="txt-ter" style="font-size:0.6875rem;font-weight:800;margin:0;">Variables</p>
      <p id="sumAutoAmt" class="txt-blue" style="font-size:0.96875rem;font-weight:900;margin:0.25rem 0 0;letter-spacing:-0.02em;">₡0</p>
    </div>
    <div class="glass-card text-center" style="border-radius:1.125rem;padding:0.75rem 0.45rem;">
      <p class="txt-ter" style="font-size:0.6875rem;font-weight:800;margin:0;">Ahorro previsto</p>
      <p id="sumSaveAmt" class="txt-teal" style="font-size:0.96875rem;font-weight:900;margin:0.25rem 0 0;letter-spacing:-0.02em;">₡0</p>
    </div>
    <div><strong>Metas</strong><p id="sumGoalAmt" class="txt-teal">₡0</p></div>
  </section>

    <div class="flex items-center justify-between gap-8 mb-6">

      <span id="doneCounterText" class="txt-blue" style="font-size:0.75rem;font-weight:800;">0 sobres listos</span>
    </div>


    <div style="width:100%;height:0.3125rem;border-radius:999px;overflow:hidden;background:var(--fill-soft);margin-top:0.625rem;">
      <div id="doneProgressBar" style="height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,var(--ios-blue),var(--ios-green));transition:width 0.4s var(--spring);"></div>
    </div>

    <div class="flex items-center justify-between gap-8 mt-8" style="font-size:0.71875rem;">
      <button id="resetChecksBtn" type="button" class="mini-pill-btn hidden">Desmarcar</button>
    </div>
  </section>

  <div class="section-row">
    <h2>Tus sobres</h2>
    <button id="quickAddCustomBtn" type="button" class="text-control">Añadir sobre</button>
  </div>
  <section id="envelopesList" class="flex flex-col gap-10"></section>

  <!-- Tarjeta Consolidada de Deudas con interés, plazo y simulación -->
  <section id="debtsCardContainer" hidden></section>

  <!-- Acordeón de rubros en "No uso" -->
  <section id="unusedSection" class="hidden glass-card p-14">
    <button id="toggleUnusedBtn" type="button" class="w-full flex items-center justify-between gap-8"
      style="border:none;background:transparent;color:var(--text-primary);cursor:pointer;padding:0.125rem 0;">
      <span id="unusedCountLabel" style="font-size:0.8125rem;font-weight:700;color:var(--text-secondary);"> Sobres inactivos (0)</span>
      <span id="unusedChevron" class="txt-blue" style="font-size:0.75rem;font-weight:800;">Ver / Activar</span>
    </button>
    <div id="unusedList" class="hidden flex flex-wrap gap-8 mt-12" style="padding-top:0.625rem;border-top:1px solid var(--separator);"></div>
  </section>

  <!-- Tarjeta de Sobrante Libre -->
  <button type="button" id="unassignedCard" class="hidden glass-card p-14" style="border-color:rgba(24,169,87,0.4);">
    <div class="flex items-center justify-between gap-10">
      <div>
        <p class="txt-green" style="font-size:0.84375rem;font-weight:800;margin:0;">Sobrante sin asignar</p>
        <p class="txt-sec" style="font-size:0.75rem;margin:0.125rem 0 0;">Repartir sobrante</p>
      </div>
      <p id="unassignedAmount" class="txt-green" style="font-size:1.125rem;font-weight:900;margin:0;">₡0</p>
    </div>
  </button>
  <p id="budgetMissing" class="txt-red" hidden></p>

  <dialog id="surplusDialog" class="product-dialog">
    <form id="surplusForm" class="product-form">
      <header class="dialog-heading"><h2>Repartir sobrante</h2><button id="closeSurplus" class="icon-control" type="button" aria-label="Cerrar">×</button></header>
      <p id="surplusLimit"></p>
      <button type="button" class="btn-secondary" id="suggestSurplus">Proponer reparto entre mis metas</button>
      <div id="surplusTargets"></div>
      <p id="surplusRemaining" aria-live="polite"></p>
      <button type="submit" class="btn-primary">Confirmar reparto</button>
      <button type="button" class="btn-secondary" id="leaveSurplus">Dejar sin asignar</button>
    </form>
  </dialog>

  ${expenseMarkup}
</main>
`;

export function createView({ analyzeDebt, computeDistribution, esc, fmtInput, fmtMoney, openDebtSheet, openItemSheet, saveState, simulateDebtPayoffPlan, state, syncCurrencyUI,
  renderCalendar, toggleEnvelopePayment, renderPeriodReview }) {
  function renderSplitView() {
    const dist = computeDistribution();
    syncCurrencyUI();
    renderCalendar(dist.period);
    const expenses = expensesForPeriod(state.expenses, dist.period);

    const review = reviewPeriod(state, dist);
    const { paid, transfers, transferred, committed, reported } = review;
    const closing = periodClosing(state, dist.period.key);
    const spending = review.spent;
    renderPeriodReview(dist);
    document.getElementById('committedBudgetAmount').textContent = fmtMoney(closing ? 0 : committed);
    document.getElementById('spentBudgetAmount').textContent = fmtMoney(spending);
    const deductions = closing ? closing.carryTotal + closing.closeGoalCredit : committed;
    const available = rounded(review.forecastCash - deductions);
    const hasCash = Boolean(reported || review.extra || review.incoming);
    document.getElementById('spendableLabel').textContent = available < 0 && hasCash ? 'Faltante del período' : 'Disponible para gastar';
    document.getElementById('spendableAmount').textContent = hasCash ? fmtMoney(Math.abs(available)) : '—';
    document.getElementById('spendableHint').textContent = hasCash
      ? 'Toca el monto para ver el desglose.'
      : 'Reporta tu cobro para calcularlo.';
    document.getElementById('budgetHeroLabel').textContent = reported && !reported.exact
      ? 'Equivalente estimado · ' + frequencyLabel[state.period].toLowerCase() : 'Dinero recibido';
    document.getElementById('availableBudgetAmount').textContent = reported ? fmtMoney(reported.amount) : 'Sin reportar';
    const origin = document.getElementById('reportedIncomeOrigin');
    origin.hidden = !reported;
    origin.textContent = reported ? `Cobro ${frequencyLabel[reported.frequency].toLowerCase()}${reported.record.periodStart ? ' · ' + formatDate(reported.record.periodStart) : ''}` : '';
    document.getElementById('equivalentIncome').hidden = !reported || reported.exact;
    document.getElementById('equivalentIncomeLabel').textContent = `Dinero recibido en el cobro original ${reported ? '· ' + frequencyLabel[reported.frequency].toLowerCase() : ''}`;
    document.getElementById('equivalentIncomeAmount').textContent = reported ? fmtMoney(reported.original) : '';
    document.getElementById('budgetViewFrequency').value = state.period;
    document.querySelectorAll('[data-view-frequency]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.viewFrequency === state.period));
    });
    document.querySelector('label[for="salaryInput"]').textContent = `Ingreso neto del cobro · ${frequencyLabel[state.period]}`;


    const transferNote = document.getElementById('budgetTransferNote');
    transferNote.hidden = !transferred;
    transferNote.textContent = `Transferido a metas: ${fmtMoney(transferred)}`;
    const nextPay = getPayPeriod(state.payFrequency, state.paySchedule).next;
    document.getElementById('nextBudgetPayday').textContent = `Próximo cobro · ${formatDate(nextPay)}`;
    const saved = Boolean(reported);
    document.getElementById('budgetPrimaryAction').textContent = saved ? 'Registrar gasto' : 'Registrar cobro';


    document.getElementById('budgetIncomeLabel').textContent = 'Ingreso previsto';
    const forecast = convertReportedIncome(state, { frequency: state.payFrequency, amount: state.incomeForecast }, state.period);
    document.getElementById('receivedBudgetAmount').textContent = forecast ? fmtMoney(forecast) : 'Sin previsión configurada';

    const salInput = document.getElementById('salaryInput');
    salInput.inputMode = state.currency === 'USD' ? 'decimal' : 'numeric';
    if (document.activeElement !== salInput) {
      salInput.value = state.salary > 0 ? fmtInput(state.salary) : '';
    }

    const extraBanner = document.getElementById('connectedExtraBanner');
    if (state.connectedExtra && state.connectedExtra.amount > 0) {
      extraBanner.classList.remove('hidden');
      document.getElementById('connectedExtraText').textContent =
        `+ ${fmtMoney(state.connectedExtra.amount)} extra (${state.connectedExtra.concept})`;
      document.getElementById('connectedExtraSub').textContent = `Total disponible: ${fmtMoney(dist.totalIncome)}`;
    } else {
      extraBanner.classList.add('hidden');
    }

    const fixedEl = document.getElementById('sumFixedAmt');
    fixedEl.textContent = fmtMoney(dist.fixedSpending);
    fixedEl.style.color = dist.hasShortfall ? 'var(--ios-red)' : 'var(--text-primary)';
    document.getElementById('sumAutoAmt').textContent = fmtMoney(dist.variableSpending);
    const savings = dist.amounts.savings || 0;
    document.getElementById('sumSaveAmt').textContent = fmtMoney(savings);
    document.getElementById('sumGoalAmt').textContent = fmtMoney(dist.savings - savings);
    [dist.fixedSpending, dist.variableSpending, savings, dist.savings - savings].forEach((amount, index) => {
      document.getElementById('uxBudgetBar').children[index].style.flexGrow = Math.max(0, amount);
    });

    const alertEl = document.getElementById('variableAlert');
    if (dist.hasShortfall) {
      alertEl.className = 'glass-card p-14';
      alertEl.style.borderColor = 'rgba(220,38,38,0.45)';
      alertEl.style.background = 'rgba(220,38,38,0.10)';
      alertEl.innerHTML = `
        <div class="flex items-start gap-10">
          <span style="font-size:1.25rem;">${icon('alert')}</span>
          <div>
            <p class="txt-red" style="font-size:0.84375rem;font-weight:800;margin:0;">Tus fijos superan este pago por ${fmtMoney(dist.fixedShortfall)}</p>
            <p class="txt-sec" style="font-size:0.75rem;margin:0.2rem 0 0;">Revisa tus compromisos o conecta un ingreso extra.</p>
          </div>
        </div>
      `;
    } else {
      alertEl.className = 'hidden';
      alertEl.innerHTML = '';
    }

    const trackKeys = [];
    if (dist.activeDebts.length > 0) trackKeys.push('debts');
    dist.activeItems.forEach(it => trackKeys.push(it.id));

    const doneCount = trackKeys.filter(dist.isEnvelopeDone).length;
    const expenseHint = document.getElementById('addExpenseHint');
    expenseHint.hidden = Boolean(trackKeys.length) || !reported;
    expenseHint.textContent = 'Puedes registrar un gasto como Otro gasto mientras configuras tus sobres.';
    document.getElementById('doneCounterText').textContent = `${doneCount} de ${trackKeys.length} sobres listos`;
    document.getElementById('doneProgressBar').style.width = `${trackKeys.length ? (doneCount / trackKeys.length) * 100 : 0}%`;
    document.getElementById('resetChecksBtn').classList.toggle('hidden', doneCount === 0);

    renderDebtsCard(dist);

    const listEl = document.getElementById('envelopesList');
    const savingsOptionsOpen = listEl.querySelector('#savingsOptions')?.open;
    const expanded = new Set([...listEl.querySelectorAll('.envelope-card[open]')].map(card => card.dataset.cardKey));
    const savingsTargets = savingsRemainderTargets(state, dist);
    const savingsPayment = dist.savingsPayment;
    const savingsDestination = savingsTargets.some(item => item.id === savingsPayment?.savingsDestination)
      ? savingsPayment.savingsDestination : savingsTargets[0]?.id;
    const displayedItems = [dist.allItems.find(item => item.id === 'savings'),
      ...dist.activeItems.filter(item => item.id !== 'savings')];
    const unusedItems = dist.unusedItems.filter(item => item.id !== 'savings');
    listEl.innerHTML = displayedItems.map(it => {
      const isFixed = it.mode === 'fixed';
      const amt = dist.amounts[it.id] || 0;
      const isDone = dist.isEnvelopeDone(it.id);
      const reminder = isFixed ? paymentReminder(it, dist.period) : '';
      const fixedTag = 'Fijo';

      const isGoal = it.type === 'goal';
      const goal = isGoal ? state.goals.find(item => item.id === it.goalId) : null;
      const freeLimit = goal ? Math.max(0, 100 - state.goals.reduce((sum, item) =>
        sum + (item !== goal ? item.freePercent || 0 : 0), 0)) : 0;
      const pillHtml = it.mode === 'unused' ? '<span class="badge-pill">En pausa</span>' : isGoal ? '<span class="badge-pill">Automático · Meta</span>' : isFixed
        ? `<button type="button" class="badge-pill edit-item-btn" data-type="${it.type}" data-id="${it.id}" style="background:rgba(217,119,6,0.15);color:var(--ios-orange);">${fixedTag}</button>`
        : `<button type="button" class="badge-pill edit-item-btn" data-type="${it.type}" data-id="${it.id}" style="background:rgba(0,122,255,0.14);color:var(--ios-blue);">${icon('bolt')} ${(dist.normalizedShare[it.id] || 0).toFixed(0)}% Auto</button>`;

      const envelopeExpenses = expenses.items.filter(expense => expense.category === it.id);
      const categoryIcon = it.type === 'core' ? icon(envelopeIcons[it.id]) : icon(isGoal ? goalIconName(it.name, it.emoji) : savedIconName(it.emoji));
      return `
        <details class="glass-card envelope-card ${isDone ? 'is-done' : ''}" data-card-key="${esc(it.id)}" ${expanded.has(it.id) ? 'open' : ''}>
          <summary class="envelope-summary">
            <span class="envelope-icon">${categoryIcon}</span>
            <span class="envelope-label">
              <strong class="envelope-name">${esc(it.name)} ${isDone ? '<small class="ux-envelope-done">Listo</small>' : ''}</strong>
              ${paid(it.id) ? `<small class="txt-sec">${fmtMoney(paid(it.id))} gastado o pagado</small>` : ''}
              ${dist.paidByEnvelope[it.id] > 0 && !isDone
                ? `<small class="txt-sec">Pendiente: ${fmtMoney(amt - dist.paidByEnvelope[it.id])}</small>` : ''}
              ${transfers[it.id] ? `<small class="txt-sec">${fmtMoney(transfers[it.id])} aportado a metas</small>` : ''}
              ${reminder ? `<small class="txt-sec">${reminder}</small>` : ''}
              ${isGoal ? `<small class="txt-sec ux-goal-recommendation">${it.recommendedPercent === null
                ? 'Ingresa tu salario para ver el porcentaje recomendado'
                : ` Recomendado: ${it.recommendedPercent.toLocaleString('es-CR', { maximumFractionDigits: 1 })} % del ingreso mensual`}</small>
                <small class="txt-sec">${it.projectedMonths
                  ? `En ~${it.projectedMonths} ${it.projectedMonths === 1 ? 'mes' : 'meses'}`
                  : 'Sin proyección con el aporte actual'}</small>` : ''}
            </span>
            <span class="design-envelope-right"><strong>${fmtMoney(amt - paid(it.id) - (transfers[it.id] || 0))}</strong><small class="sr-only">disponible</small>${icon('chevron')}</span>
          </summary>
          <div class="envelope-actions">
            <dl class="moni-envelope-breakdown">
              <div><dt>Asignado</dt><dd>${fmtMoney(amt)}</dd></div>
              <div><dt>${it.id === 'savings' || isGoal ? 'Confirmado' : 'Gastado'}</dt><dd>${fmtMoney(paid(it.id))}</dd></div>
              <div><dt>Disponible</dt><dd>${fmtMoney(amt - paid(it.id) - (transfers[it.id] || 0))}</dd></div>
            </dl>
            ${envelopeExpenses.length ? `<ul class="design-envelope-movements">${envelopeExpenses.map(expense => `<li><span>${esc(expense.note || formatDate(expense.date))}</span><strong>${fmtMoney(expense.amount)}</strong></li>`).join('')}</ul>` : ''}
            ${it.id === 'savings' ? `<div class="savings-suggestion savings-compact">
              <div class="savings-progress-summary"><strong>${savingsPayment ? 'Reparto registrado' : 'Reparto de este cobro'}</strong>${pillHtml}</div>
              <div class="savings-allocation">
                <div><span>Fondo de emergencia</span><strong>${fmtMoney(savingsPayment?.emergencyCredit ?? dist.emergencySuggestion)}</strong></div>
                <div><span>Inversión con riesgo</span><strong>${fmtMoney(savingsPayment?.riskCredit ?? dist.riskSuggestion)}</strong></div>
                ${savingsPayment?.savingsRemainder > 0 ? `<div><span>Sobrante · ${esc(savingsPayment.savingsDestinationName)}</span><strong>${fmtMoney(savingsPayment.savingsRemainder)}</strong></div>` : ''}
              </div>
              ${dist.emergencyTarget > 0 ? `<div class="savings-progress">
                <div><span>Avance del fondo</span><strong>${Math.min(100, Math.round(dist.emergencyBalance / dist.emergencyTarget * 100))} %</strong></div>
                <progress value="${Math.min(dist.emergencyBalance, dist.emergencyTarget)}" max="${dist.emergencyTarget}" aria-label="Avance del fondo de emergencia"></progress>
                <small>${fmtMoney(dist.emergencyBalance)} de ${fmtMoney(dist.emergencyTarget)}</small>
              </div>` : ''}
              <div class="savings-actions">
                ${it.mode !== 'unused' || isDone ? `<button type="button" class="${isDone ? 'btn-secondary' : 'btn-primary'}" data-check="savings" aria-pressed="${isDone}">${isDone ? 'Deshacer confirmación' : 'Confirmar ahorro'}</button>` : ''}
                ${it.mode === 'unused' ? '<button type="button" class="btn-secondary edit-item-btn" data-type="core" data-id="savings">Editar sobre</button>' : ''}
              </div>
              <details id="savingsOptions" class="secondary-details" ${savingsOptionsOpen ? 'open' : ''}>
                <summary>Cambiar reparto</summary>
              <label for="savingsStrategy">Estrategia de reparto
                <select id="savingsStrategy" class="input-box">
                  <option value="balanced" ${state.core.savings.savingsStrategy !== 'emergency' ? 'selected' : ''}>Reparto sugerido · 80 % / 20 %</option>
                  <option value="emergency" ${state.core.savings.savingsStrategy === 'emergency' ? 'selected' : ''}>Completar el fondo primero</option>
                </select>
              </label>

              ${it.mode !== 'unused' && dist.savingsManualLimit > 0 ? `<details class="secondary-details">
                <summary>${savingsPayment ? 'Editar montos confirmados' : 'Registrar montos manuales'}</summary>
                <form id="manualSavingsForm" class="goal-contribution-controls">
                  <p>Disponible para repartir: <strong>${fmtMoney(dist.savingsManualLimit)}</strong></p>
                  <label>Fondo de emergencia <input class="input-box" name="emergency" inputmode="${state.currency === 'USD' ? 'decimal' : 'numeric'}"
                    value="${fmtInput(savingsPayment?.emergencyCredit ?? dist.emergencySuggestion)}" /></label>
                  <label>Inversión de riesgo <input class="input-box" name="risk" inputmode="${state.currency === 'USD' ? 'decimal' : 'numeric'}"
                    value="${fmtInput(savingsPayment?.riskCredit ?? dist.riskSuggestion)}" /></label>
                  <label>Destino del sobrante
                    <select class="input-box" name="destination" ${!savingsTargets.length ? 'disabled' : ''}>
                      ${savingsTargets.map(item => `<option value="${esc(item.id)}" ${item.id === savingsDestination ? 'selected' : ''}>${esc(item.name)}${item.goalId ? ' · Meta' : ''}</option>`).join('')
                        || '<option value="">Activa otro sobre o crea una meta personal</option>'}
                    </select>
                  </label>
                  <output aria-live="polite">Sobrante: ${fmtMoney(savingsPayment?.savingsRemainder || 0)}</output>
                  <button class="btn-primary" type="submit" name="saveManual">Guardar reparto manual</button>
                </form>
              </details>` : ''}

              </details>
            </div>` : ''}
            ${goal ? `<label>Aporte del remanente libre (%)
              <input class="input-box" type="number" data-goal-free-percent data-goal="${esc(goal.id)}"
                min="0" max="${freeLimit}" step="1" placeholder="Sugerido" value="${goal.freePercent ?? ''}" />
            </label><p class="txt-sec">Disponible para esta meta: hasta ${freeLimit} %. Borra el valor para usar el aporte sugerido. El cambio solo afecta el reparto automático libre.</p>` : ''}
            ${it.id !== 'savings' ? `
            <p class="txt-sec">${isGoal ? `Aporte mensual estimado: ${fmtMoney(it.projectedMonthly)} · Para tu plazo original: ${fmtMoney(it.recommendedMonthly)} al mes` : esc(it.desc)}</p>
            <div class="flex items-center gap-8 flex-wrap">
              ${it.mode === 'unused' && !isDone ? '' : `<button type="button" class="check-circle ${isDone ? 'checked' : ''}" data-check="${esc(it.id)}" aria-pressed="${isDone}" aria-label="${isDone ? 'Desmarcar' : 'Marcar'} ${esc(it.name)}">
                ${isDone ? icon('check') : ''}
              </button>`}
              ${it.id === 'savings' && it.mode !== 'unused' ? `<small>${isDone ? 'Ahorro confirmado' : 'Confirmar ahorro'}</small>` : ''}
              ${pillHtml}
              ${isGoal ? '' : `<button type="button" class="btn-secondary" data-envelope-expense="${esc(it.id)}">Registrar gasto</button>`}
            </div>
            ` : ''}
          </div>
        </details>
        `;
    }).join('');

    const unusedSec = document.getElementById('unusedSection');
    const unusedList = document.getElementById('unusedList');
    if (unusedItems.length > 0) {
      unusedSec.classList.remove('hidden');
      document.getElementById('unusedCountLabel').textContent = ` Sobres inactivos (${unusedItems.length})`;
      document.getElementById('unusedChevron').textContent = state.unusedExpanded ? 'Ocultar' : 'Ver / Activar';
      unusedList.classList.toggle('hidden', !state.unusedExpanded);

      unusedList.innerHTML = unusedItems.map(it => `
        <button type="button" class="chip-btn reactivate-btn" data-type="${it.type}" data-id="${it.id}">
          ${icon(savedIconName(it.emoji))} ${esc(it.name)} <span class="txt-blue">+</span>
        </button>
      `).join('');

      unusedList.querySelectorAll('.reactivate-btn').forEach(b => {
        b.addEventListener('click', () => openItemSheet(b.dataset.type, b.dataset.id));
      });
    } else {
      unusedSec.classList.add('hidden');
    }

    const missing = document.getElementById('budgetMissing');
    missing.hidden = dist.fixedShortfall <= 0;
    missing.textContent = `Monto faltante: ${fmtMoney(dist.fixedShortfall)}`;
    const unCard = document.getElementById('unassignedCard');
    if (dist.unassignedSurplus > 0) {
      unCard.classList.remove('hidden');
      document.getElementById('unassignedAmount').textContent = fmtMoney(dist.unassignedSurplus);
    } else {
      unCard.classList.add('hidden');
    }

    listEl.querySelectorAll('[data-check]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.check;
        toggleEnvelopePayment(dist, key);
      });
    });

    listEl.querySelectorAll('.edit-item-btn').forEach(btn => {
      btn.addEventListener('click', () => openItemSheet(btn.dataset.type, btn.dataset.id));
    });
  }

  function renderDebtsCard(dist) {
    const container = document.getElementById('debtsCardContainer');
    container.hidden = state.debts.length === 0;
    if (container.hidden) {
      container.replaceChildren();
      return;
    }
    const activeCount = dist.activeDebts.length;
    const isDone = dist.isEnvelopeDone('debts');
    const fixedTag = 'Fijo';
    const obligations = new Map(dueCommitments(state, dist, reviewPeriod(state, dist)).filter(row => row.key === 'debts').map(row => [row.id, row]));
    const sim = simulateDebtPayoffPlan(state.debtSim.extraMonthly, state.debtSim.strategy);

    const detailsHtml = state.debtsExpanded ? `
      <div class="flex flex-col gap-10 mt-12" style="padding-top:0.65rem;border-top:1px solid var(--separator);">
        ${state.debts.length === 0
          ? `<p class="txt-sec" style="font-size:0.78125rem;margin:0;">Sin deudas registradas (0). Agrega una cuando la necesites con cuota, saldo y tasa.</p>`
          : state.debts.map(d => {
              const debt = obligations.get(d.id);
              const pAmt = monthlyShare(d.amount, dist.period, state.currency);
              const info = analyzeDebt(d);
              return `
                <div style="padding:0.625rem 0.75rem;border-radius:0.875rem;background:var(--fill-soft);">
                  <div class="flex items-center justify-between gap-8">
                    <button type="button" class="edit-debt-inline flex items-center gap-8 min-w-0 flex-1 text-left"
                      data-debt-id="${d.id}" style="border:none;background:transparent;color:var(--text-primary);cursor:pointer;padding:0;">
                      <span style="width:0.5rem;height:0.5rem;border-radius:50%;background:${d.active ? 'var(--ios-red)' : 'var(--text-tertiary)'};flex-shrink:0;"></span>
                      <span class="truncate" style="font-size:0.8125rem;font-weight:800;${d.active ? '' : 'text-decoration:line-through;opacity:.55;'}">${esc(d.name)}</span>
                    </button>
                    <div class="flex items-center gap-6 shrink-0">
                      <span style="font-size:0.84375rem;font-weight:900;${d.active ? '' : 'opacity:.5;'}">${d.active ? fmtMoney(pAmt) : fmtMoney(0)}</span>
                    </div>
                  </div>
                  ${d.active ? `
                    <div class="flex items-center justify-between flex-wrap gap-6 mt-6 txt-sec" style="font-size:0.6875rem;">
                      ${debt?.due ? `<span>Vence el ${formatDate(debt.due)}</span>` : '<span>Fecha por configurar</span>'}
                      ${debt ? `<span>Cuota completa <strong>${fmtMoney(debt.quota)}</strong> · Ya apartado (est.) <strong>${fmtMoney(debt.reserved)}</strong> · Falta por cubrir <strong>${fmtMoney(debt.missing)}</strong></span>` : ''}
                      <span>Saldo: <strong>${fmtMoney(info.bal)}</strong> · Tasa: <strong>${info.apr === null ? 'Por completar' : info.apr + '%'}</strong></span>
                      ${info.payoffLabel ? `<span>Fin estimado: <strong>${info.payoffLabel}</strong></span>` : ''}
                    </div>
                    ${info.negativeAmort ? `<p class="txt-red" style="font-size:0.6875rem;font-weight:700;margin:0.25rem 0 0;">${icon('alert')} Cuota baja frente al interés mensual: sube la cuota o haz adelantos.</p>` : ''}
                  ` : ''}
                </div>
              `;
            }).join('')}

        ${sim ? `
          <div style="padding:0.75rem;border-radius:1rem;background:var(--fill-soft);border:1px solid var(--glass-border-soft);">
            <div class="flex items-center justify-between gap-8 mb-8 flex-wrap">
              <span style="font-size:0.875rem;font-weight:800;">Simular un abono</span>
              <div class="flex gap-4">
                <button type="button" class="chip-btn debt-strat-btn ${state.debtSim.strategy === 'avalanche' ? 'selected' : ''}" data-strat="avalanche" style="padding:0.22rem 0.55rem;min-height:1.6rem;font-size:0.6875rem;">Avalancha</button>
                <button type="button" class="chip-btn debt-strat-btn ${state.debtSim.strategy === 'snowball' ? 'selected' : ''}" data-strat="snowball" style="padding:0.22rem 0.55rem;min-height:1.6rem;font-size:0.6875rem;">Bola de nieve</button>
              </div>
            </div>

            <div class="flex items-center gap-8">
              <label for="debtExtraSimInput" class="txt-sec" style="font-size:0.8125rem;font-weight:700;">Abono adicional por mes</label>
              <input id="debtExtraSimInput" type="text" inputmode="${state.currency === 'USD' ? 'decimal' : 'numeric'}" value="${state.debtSim.extraMonthly > 0 ? fmtInput(state.debtSim.extraMonthly) : ''}" placeholder="0" class="input-box" style="padding:0.45rem 0.65rem;font-size:0.84375rem;font-weight:800;" />
            </div>

            <div class="grid-2 mt-8" style="gap:0.45rem;">
              <div style="padding:0.45rem 0.6rem;border-radius:0.7rem;background:var(--glass-bg-strong);font-size:0.71875rem;">
                <span class="txt-ter" style="display:block;">Tiempo ahorrado</span>
                <strong class="txt-green" style="font-size:0.84375rem;">${sim.monthsSaved === null ? '—' : `${sim.monthsSaved} meses`}</strong>
              </div>
              <div style="padding:0.45rem 0.6rem;border-radius:0.7rem;background:var(--glass-bg-strong);font-size:0.71875rem;">
                <span class="txt-ter" style="display:block;">Intereses ahorrados</span>
                <strong class="txt-blue" style="font-size:0.84375rem;">${sim.interestSaved === null ? '—' : fmtMoney(sim.interestSaved)}</strong>
              </div>
            </div>
            <p class="sim-terms">Sin abono: <strong>${sim.baseMonths ?? 'más de 480'} meses</strong>
              · Con abono: <strong>${sim.newMonths ?? 'más de 480'} meses</strong></p>
          </div>
        ` : activeCount ? '<p class="txt-sec sim-terms">Completa la cuota, el saldo y la tasa de cada deuda activa para simular un abono.</p>' : ''}

        <div class="flex items-center justify-between">
          <span class="txt-sec" style="font-size:0.71875rem;">Saldo total: <strong>${fmtMoney(dist.totalDebtBalance)}</strong></span>
          <button type="button" id="splitAddDebtBtn" class="mini-pill-btn" style="color:var(--ios-red);background:rgba(220,38,38,0.12);">+ Agregar deuda</button>
        </div>
      </div>
    ` : '';

    container.innerHTML = `
      <article class="glass-card envelope-card p-14 ${isDone && activeCount > 0 ? 'is-done' : ''}">
        <div class="flex items-center gap-10">
          ${activeCount > 0 ? `
            <button type="button" id="checkDebtsBtn" class="check-circle ${isDone ? 'checked' : ''}" aria-label="Marcar deudas" aria-pressed="${isDone}">
              ${isDone ? '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>' : ''}
            </button>
          ` : ''}

          <div class="icon-box" style="background:rgba(220,38,38,0.14);">${icon('coins')}</div>

          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-6 flex-wrap">
              <h3 style="font-size:0.90625rem;font-weight:800;margin:0;">Deudas (${activeCount})</h3>
              <span class="badge-pill" style="background:rgba(220,38,38,0.13);color:var(--ios-red);cursor:default;">${fixedTag}</span>
            </div>
            <button type="button" id="toggleDebtsBtn" class="txt-blue" style="border:none;background:transparent;padding:0;font-size:0.75rem;font-weight:700;cursor:pointer;margin-top:0.125rem;">
              ${state.debtsExpanded ? 'Ocultar detalle ▲' : 'Ver detalle / agregar deuda ▼'}
            </button>
          </div>

          <div class="text-right shrink-0">
            <p class="amount-text" style="font-size:1.03125rem;font-weight:900;margin:0;">${fmtMoney(dist.amounts.debts)}</p>
            ${activeCount === 0 ? `<button type="button" id="splitAddDebtQuick" class="mini-pill-btn mt-4" style="color:var(--ios-red);">+ Agregar</button>` : ''}
          </div>
        </div>
      ${detailsHtml}
      </article>
    `;

    const chk = document.getElementById('checkDebtsBtn');
    if (chk) {
      chk.addEventListener('click', () => {
        toggleEnvelopePayment(dist, 'debts');
      });
    }
    document.getElementById('toggleDebtsBtn').addEventListener('click', () => {
      state.debtsExpanded = !state.debtsExpanded;
      renderSplitView();
    });
    const addBtn = document.getElementById('splitAddDebtBtn') || document.getElementById('splitAddDebtQuick');
    if (addBtn) addBtn.addEventListener('click', () => openDebtSheet(null));

    container.querySelectorAll('.edit-debt-inline').forEach(b => {
      b.addEventListener('click', () => openDebtSheet(b.dataset.debtId));
    });
    container.querySelectorAll('.debt-strat-btn').forEach(b => {
      b.addEventListener('click', () => {
        state.debtSim.strategy = b.dataset.strat;
        saveState();
        renderSplitView();
      });
    });

    const simIn = document.getElementById('debtExtraSimInput');
    if (simIn) {
      simIn.addEventListener('input', (e) => {
        const amount = editAmount(e.target, state.currency);
        if (amount === null) return;
        const { value, selectionStart } = e.target;
        state.debtSim.extraMonthly = amount;
        saveState();
        renderSplitView();
        const field = document.getElementById('debtExtraSimInput');
        if (field) {
          field.value = value;
          field.focus();
          field.setSelectionRange(selectionStart, selectionStart);
        }
      });
    }
  }

  return renderSplitView;
}
