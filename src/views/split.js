import { envelopeIcons, icon, savedIconName } from '../components/icons.js';
import { monthlyShare } from '../domain/calendar.js';
import { calendarMarkup } from '../components/pay-calendar.js';
import { expenseMarkup } from '../components/expense-log.js';

export const markup = `
<main id="view-split" class="tab-view active">

  ${calendarMarkup}

  <button id="editAvailableBtn" type="button" class="balance-hero editable-balance"
    aria-controls="incomeEditor" aria-expanded="false" aria-describedby="incomeEditorLabel">
    <span class="editable-balance-label">Disponible hasta el próximo cobro ${icon('edit')}</span>
    <strong id="availableBudgetAmount">₡0</strong>
  </button>

  <section class="budget-totals" aria-label="Movimientos del período">
    <button type="button" id="editIncomeBtn" aria-controls="incomeEditor" aria-expanded="false" aria-label="Editar ingreso recibido">
      <span id="budgetIncomeLabel">Ingreso previsto</span><strong id="receivedBudgetAmount">₡0</strong>
    </button>
    <div><span>Comprometido</span><strong id="committedBudgetAmount">₡0</strong></div>
    <div><span>Gastado</span><strong id="spentBudgetAmount">₡0</strong></div>
  </section>

  <details id="incomeEditor" class="glass-card p-16 compact-section">
    <summary id="incomeEditorLabel">Registrar o editar ingreso</summary>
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
    <button id="closeIncomeEditorBtn" type="button" class="btn-secondary mt-12">Listo</button>
  </details>

  <section id="variableAlert" class="hidden glass-card p-14"></section>

  <div class="section-row">
    <h2>Tus sobres</h2>
    <button id="quickAddCustomBtn" type="button" class="text-control">+ Categoría</button>
  </div>
  <section id="envelopesList" class="flex flex-col gap-10"></section>

  ${expenseMarkup}

  <details class="glass-card p-16 compact-section">
    <summary>Detalle del reparto</summary>

  <!-- Resumen centrado en 3 columnas: Fijo | Auto % | Ahorro -->
  <section class="grid-3 budget-summary" aria-label="Reparto previsto">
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
  </section>

    <div class="flex items-center justify-between gap-8 mb-6">

      <span id="doneCounterText" class="txt-blue" style="font-size:0.75rem;font-weight:800;">0 sobres listos</span>
    </div>

    <div id="stackedBar" style="width:100%;height:0.75rem;border-radius:999px;overflow:hidden;display:flex;background:var(--fill-soft);"></div>

    <div style="width:100%;height:0.3125rem;border-radius:999px;overflow:hidden;background:var(--fill-soft);margin-top:0.625rem;">
      <div id="doneProgressBar" style="height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,var(--ios-blue),var(--ios-green));transition:width 0.4s var(--spring);"></div>
    </div>

    <div class="flex items-center justify-between gap-8 mt-8" style="font-size:0.71875rem;">
      <button id="budgetOverviewBtn" type="button" class="text-control">Resumen financiero</button>
      <button id="resetChecksBtn" type="button" class="mini-pill-btn hidden">Desmarcar</button>
    </div>
  </details>

  <!-- Tarjeta Consolidada de Deudas con interés, plazo y simulación -->
  <section id="debtsCardContainer"></section>

  <!-- Acordeón de rubros en "No uso" -->
  <section id="unusedSection" class="hidden glass-card p-14">
    <button id="toggleUnusedBtn" type="button" class="w-full flex items-center justify-between gap-8"
      style="border:none;background:transparent;color:var(--text-primary);cursor:pointer;padding:0.125rem 0;">
      <span id="unusedCountLabel" style="font-size:0.8125rem;font-weight:700;color:var(--text-secondary);"> En "No uso" (0)</span>
      <span id="unusedChevron" class="txt-blue" style="font-size:0.75rem;font-weight:800;">Ver / Activar</span>
    </button>
    <div id="unusedList" class="hidden flex flex-wrap gap-8 mt-12" style="padding-top:0.625rem;border-top:1px solid var(--separator);"></div>
  </section>

  <!-- Tarjeta de Sobrante Libre -->
  <section id="unassignedCard" class="hidden glass-card p-14" style="border-color:rgba(24,169,87,0.4);">
    <div class="flex items-center justify-between gap-10">
      <div>
        <p class="txt-green" style="font-size:0.84375rem;font-weight:800;margin:0;">Sobrante libre sin asignar</p>
        <p class="txt-sec" style="font-size:0.75rem;margin:0.125rem 0 0;">Todos tus rubros activos son fijos; este monto queda libre.</p>
      </div>
      <p id="unassignedAmount" class="txt-green" style="font-size:1.125rem;font-weight:900;margin:0;">₡0</p>
    </div>
  </section>

  <!-- Botón Guardar en Historial -->
  <button id="saveHistoryBtn" type="button" class="btn-primary mt-4">
    <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
    </svg>
    <span id="saveHistoryBtnText">Guardar este mes en Historial</span>
  </button>
</main>
`;

export function createView({ analyzeDebt, computeDistribution, copyAmount, esc, fmtInput, fmtMoney, openDebtSheet, openItemSheet, parseNum, saveState, setSegmentedIndex, simulateDebtPayoffPlan, state, syncCurrencyUI,
  renderCalendar, renderExpenseLog }) {
  function renderSplitView() {
    const dist = computeDistribution();
    syncCurrencyUI();
    renderCalendar(dist.period);
    const expenses = renderExpenseLog(dist);

    // A fixed expense already recorded belongs to spending instead of the outstanding reserve.
    const remainingFixed = dist.fixedItems.filter(item => item.id !== 'savings')
      .reduce((sum, item) => sum + Math.max(0, dist.amounts[item.id] - (expenses.byCategory[item.id] || 0)),
        Math.max(0, dist.totalDebtsPeriod - (expenses.byCategory.debts || 0)));
    const committed = remainingFixed + dist.savings;
    const available = dist.totalIncome - committed - expenses.total;
    document.getElementById('receivedBudgetAmount').textContent = fmtMoney(dist.totalIncome);
    document.getElementById('committedBudgetAmount').textContent = fmtMoney(committed);
    document.getElementById('spentBudgetAmount').textContent = fmtMoney(expenses.total);
    document.getElementById('availableBudgetAmount').textContent = fmtMoney(available);
    document.getElementById('expenseBalance').textContent = `Disponible hasta el próximo cobro: ${fmtMoney(available)}`;
    document.getElementById('expenseBalance').classList.toggle('txt-red', available < 0);


    const pIdx = state.period === 'monthly' ? 0 : (state.period === 'biweekly' ? 1 : 2);
    setSegmentedIndex(document.getElementById('periodControl'), pIdx);

    const saved = state.history.some(entry => entry.periodKey === dist.period.key);
    document.getElementById('budgetIncomeLabel').textContent = saved ? 'Recibido' : 'Ingreso previsto';
    document.getElementById('saveHistoryBtnText').textContent = saved
      ? 'Actualizar Historial' : 'Guardar período en Historial';

    const salInput = document.getElementById('salaryInput');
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
    document.getElementById('sumSaveAmt').textContent = fmtMoney(dist.savings);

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

    const barEl = document.getElementById('stackedBar');
    barEl.innerHTML = dist.totalIncome > 0
      ? dist.segments.map(s => `<div style="width:${s.pct}%;background:${s.color};height:100%;transition:width 0.4s var(--spring);"></div>`).join('')
      : '';

    const trackKeys = [];
    if (dist.activeDebts.length > 0) trackKeys.push('debts');
    dist.activeItems.forEach(it => trackKeys.push(it.id));

    const doneCount = trackKeys.filter(k => state.checkedKeys[k]).length;
    document.getElementById('doneCounterText').textContent = `${doneCount} de ${trackKeys.length} sobres listos`;
    document.getElementById('doneProgressBar').style.width = `${trackKeys.length ? (doneCount / trackKeys.length) * 100 : 0}%`;
    document.getElementById('resetChecksBtn').classList.toggle('hidden', doneCount === 0);

    renderDebtsCard(dist, expenses.byCategory.debts || 0);

    const listEl = document.getElementById('envelopesList');
    const expanded = new Set([...listEl.querySelectorAll('details[open]')].map(card => card.dataset.cardKey));
    if (dist.activeItems.length === 0) {
      listEl.innerHTML = `<div class="glass-card p-18 text-center txt-sec" style="font-size:0.8125rem;">Todos tus gastos están en "No uso". Activa alguno abajo.</div>`;
    } else {
      listEl.innerHTML = dist.activeItems.map(it => {
        const isFixed = it.mode === 'fixed';
        const amt = dist.amounts[it.id] || 0;
        const isDone = Boolean(state.checkedKeys[it.id]);
        const spent = expenses.byCategory[it.id] || 0;
        const remaining = amt - spent;
        const fixedTag = 'Fijo';

        const pillHtml = isFixed
          ? `<button type="button" class="badge-pill edit-item-btn" data-type="${it.type}" data-id="${it.id}" style="background:rgba(217,119,6,0.15);color:var(--ios-orange);">${fixedTag}</button>`
          : `<button type="button" class="badge-pill edit-item-btn" data-type="${it.type}" data-id="${it.id}" style="background:rgba(0,122,255,0.14);color:var(--ios-blue);">${icon('bolt')} ${(dist.normalizedShare[it.id] || 0).toFixed(0)}% Auto</button>`;

        let splitSub = '';
        if (it.hasSplitDetail && amt > 0) {
          const h1 = Math.round(amt / 2);
          const h2 = amt - h1;
          splitSub = `
            <div class="grid-2 mt-10" style="padding-top:0.625rem;border-top:1px solid var(--separator);">
              <div style="padding:0.45rem 0.625rem;border-radius:0.75rem;background:var(--fill-soft);font-size:0.71875rem;">
                <span class="txt-ter" style="display:block;">50% Emergencia</span>
                <strong style="font-size:0.78125rem;">${fmtMoney(h1)}</strong>
              </div>
              <div style="padding:0.45rem 0.625rem;border-radius:0.75rem;background:var(--fill-soft);font-size:0.71875rem;">
                <span class="txt-ter" style="display:block;">50% Inversión</span>
                <strong class="txt-teal" style="font-size:0.78125rem;">${fmtMoney(h2)}</strong>
              </div>
            </div>
          `;
        }

        const pct = amt ? Math.round(spent / amt * 100) : 0;
        const progressValue = Math.min(100, Math.max(0, pct));
        const isSavings = it.id === 'savings';
        const categoryIcon = it.type === 'core' ? icon(envelopeIcons[it.id]) : icon(savedIconName(it.emoji));
        return `
          <details class="glass-card envelope-card ${isDone ? 'is-done' : ''}" data-card-key="${esc(it.id)}" ${expanded.has(it.id) ? 'open' : ''}>
            <summary class="envelope-summary">
              <span class="envelope-icon">${categoryIcon}</span>
              <span class="envelope-label">
                <strong class="envelope-name">${esc(it.name)} ${isDone ? icon('check') : ''}</strong>
                ${isSavings
                  ? `<span class="envelope-numbers"><span>${fmtMoney(amt)} previsto</span></span>`
                  : `<span class="envelope-numbers"><span>${fmtMoney(spent)} de ${fmtMoney(amt)}</span><span>${pct} %</span></span>
                     <progress class="money-progress ${remaining < 0 ? 'over-budget' : ''}" max="100" value="${progressValue}" aria-label="Presupuesto usado en ${esc(it.name)}"></progress>`}
              </span>
            </summary>
            <div class="envelope-actions">
              <p class="txt-sec">${esc(it.desc)}</p>
              <div class="flex items-center gap-8 flex-wrap">
                <button type="button" class="check-circle ${isDone ? 'checked' : ''}" data-check="${esc(it.id)}" aria-pressed="${isDone}" aria-label="Marcar ${esc(it.name)}">
                  ${isDone ? icon('check') : ''}
                </button>
                ${pillHtml}
                <button type="button" class="mini-pill-btn copy-btn" data-copy="${amt}">Copiar</button>
                ${isSavings ? '' : `<button class="text-control" type="button" data-expense-category="${esc(it.id)}" aria-label="Registrar gasto en ${esc(it.name)}">+ Gasto</button>`}
              </div>
              ${isSavings ? splitSub : `<p class="${remaining < 0 ? 'txt-red' : 'txt-sec'}">${remaining < 0 ? 'Excedente de gasto' : 'Disponible'} <strong>${fmtMoney(Math.abs(remaining))}</strong></p>`}
            </div>
          </details>
        `;
      }).join('');
    }

    const unusedSec = document.getElementById('unusedSection');
    const unusedList = document.getElementById('unusedList');
    if (dist.unusedItems.length > 0) {
      unusedSec.classList.remove('hidden');
      document.getElementById('unusedCountLabel').textContent = ` En "No uso" (${dist.unusedItems.length})`;
      document.getElementById('unusedChevron').textContent = state.unusedExpanded ? 'Ocultar' : 'Ver / Activar';
      unusedList.classList.toggle('hidden', !state.unusedExpanded);

      unusedList.innerHTML = dist.unusedItems.map(it => `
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

    const unCard = document.getElementById('unassignedCard');
    if (dist.unassignedSurplus > 0) {
      unCard.classList.remove('hidden');
      document.getElementById('unassignedAmount').textContent = fmtMoney(dist.unassignedSurplus);
    } else {
      unCard.classList.add('hidden');
    }

    listEl.querySelectorAll('.check-circle').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.check;
        const nextState = !state.checkedKeys[key];
        state.checkedKeys[key] = nextState;
        saveState();
        renderSplitView();
        if (nextState) {
          const card = listEl.querySelector(`[data-card-key="${key}"]`);
          if (card) card.classList.add('just-checked');
        }
      });
    });

    listEl.querySelectorAll('.copy-btn').forEach(btn => {
      btn.addEventListener('click', () => copyAmount(Number(btn.dataset.copy), btn));
    });

    listEl.querySelectorAll('.edit-item-btn').forEach(btn => {
      btn.addEventListener('click', () => openItemSheet(btn.dataset.type, btn.dataset.id));
    });
  }

  function renderDebtsCard(dist, spent) {
    const container = document.getElementById('debtsCardContainer');
    const activeCount = dist.activeDebts.length;
    const isDone = Boolean(state.checkedKeys.debts);
    const fixedTag = 'Fijo';
    const sim = simulateDebtPayoffPlan(state.debtSim.extraMonthly, state.debtSim.strategy);

    const detailsHtml = state.debtsExpanded ? `
      <div class="flex flex-col gap-10 mt-12" style="padding-top:0.65rem;border-top:1px solid var(--separator);">
        ${state.debts.length === 0
          ? `<p class="txt-sec" style="font-size:0.78125rem;margin:0;">Sin deudas registradas (0). Agrega una cuando la necesites con cuota, saldo y tasa.</p>`
          : state.debts.map(d => {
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
                      ${d.active ? `<button type="button" class="mini-pill-btn copy-btn" data-copy="${pAmt}">Copiar</button>` : ''}
                    </div>
                  </div>
                  ${d.active ? `
                    <div class="flex items-center justify-between flex-wrap gap-6 mt-6 txt-sec" style="font-size:0.6875rem;">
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
              <input id="debtExtraSimInput" type="text" inputmode="numeric" value="${state.debtSim.extraMonthly > 0 ? fmtInput(state.debtSim.extraMonthly) : ''}" placeholder="0" class="input-box" style="padding:0.45rem 0.65rem;font-size:0.84375rem;font-weight:800;" />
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
            <p class="amount-text" style="font-size:1.03125rem;font-weight:900;margin:0;">${fmtMoney(dist.totalDebtsPeriod)}</p>
            ${activeCount > 0
              ? `<button type="button" class="mini-pill-btn copy-btn mt-4" data-copy="${dist.totalDebtsPeriod}">Copiar</button>`
              : `<button type="button" id="splitAddDebtQuick" class="mini-pill-btn mt-4" style="color:var(--ios-red);">+ Agregar</button>`}
          </div>
        </div>
        ${activeCount ? `<div class="envelope-spending">
        <span>Pagado <strong>${fmtMoney(spent)}</strong></span>
        <button class="text-control" type="button" data-expense-category="debts">+ Gasto de deuda</button>
      </div>` : ''}
      ${detailsHtml}
      </article>
    `;

    const chk = document.getElementById('checkDebtsBtn');
    if (chk) {
      chk.addEventListener('click', () => {
        state.checkedKeys.debts = !state.checkedKeys.debts;
        saveState();
        renderSplitView();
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
    container.querySelectorAll('.copy-btn').forEach(b => {
      b.addEventListener('click', () => copyAmount(Number(b.dataset.copy), b));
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
        const v = parseNum(e.target.value);
        state.debtSim.extraMonthly = v;
        e.target.value = v > 0 ? fmtInput(v) : '';
        saveState();
        renderSplitView();
        const reIn = document.getElementById('debtExtraSimInput');
        if (reIn) {
          reIn.focus();
          try { reIn.setSelectionRange(reIn.value.length, reIn.value.length); } catch (_) {}
        }
      });
    }
  }

  return renderSplitView;
}
