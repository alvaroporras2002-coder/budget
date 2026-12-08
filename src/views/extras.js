import { formatDate } from '../domain/calendar.js';
import { computeDistribution as distribute } from '../domain/budget.js';
import { editAmount } from '../domain/format.js?v=fondo-emergencia';
import { extraTargets } from '../domain/extras.js';
import { icon } from '../components/icons.js';

export const markup = `
<main id="view-extras" class="tab-view">
  <section class="glass-card extra-entry">
    <div class="extra-entry-heading"><h2>Monto extra</h2></div>
    <div class="extra-amount">
      <span id="extraCurrencyPrefix" aria-hidden="true">₡</span>
      <input id="extraAmountInput" type="text" inputmode="numeric" autocomplete="off" placeholder="0" aria-label="Monto extra recibido" />
    </div>
    <label class="extra-concept">Concepto
      <input id="extraConceptInput" type="text" maxlength="38" placeholder="Ej. Horas extra" class="input-box" />
    </label>
    <div aria-label="Conceptos frecuentes">
      <div id="extraConceptChips" class="flex flex-wrap gap-6">
        ${['Horas extra', 'Bono', 'Freelance', 'Venta', 'Regalo'].map(concept =>
          `<button type="button" class="chip-btn extra-chip" data-concept="${concept}">${concept}</button>`).join('')}
      </div>
    </div>
  </section>

  <section class="extra-plan" id="extraPlan" hidden>
    <h2>Reparto propuesto</h2>
    <div id="extraStrategyControl" class="segmented cols-4" data-index="0">
      <div class="segmented-thumb"></div>
      <button type="button" class="segmented-btn is-active" data-strategy="smart">Sugerido</button>
      <button type="button" class="segmented-btn" data-strategy="wealth">Ahorro</button>
      <button type="button" class="segmented-btn" data-strategy="debt">Deudas</button>
      <button type="button" class="segmented-btn" data-strategy="manual">Manual</button>
    </div>
    <div id="extraManualInputs" class="glass-card p-14" hidden></div>
    <p id="extraPeriodLabel" class="txt-sec"></p>
    <details class="glass-card p-16"><summary>Por qué este reparto</summary>
      <p id="extraWhyText" class="txt-sec"></p><div id="extraAfter"></div>
    </details>
    <div id="extraBreakdownList" class="glass-card row-list"></div>
    <p id="extraStrategySubtitle" class="txt-sec"></p>
  </section>
  <p id="extraNudge" class="txt-sec">Ingresa un monto para ver el reparto.</p>
  <div class="extra-save-dock"><p id="extraManualRemaining" class="txt-sec" aria-live="polite" hidden></p>
  <button id="saveExtraHistoryBtn" type="button" class="btn-primary">Guardar ingreso extra</button></div>
</main>
`;

export function createView({ computeDistribution, computeExtraPlan, allocateExtra, copyAmount, esc, fmtInput, fmtMoney, saveState, setSegmentedIndex, state }) {
  function renderExtrasView() {
    const dist = computeDistribution();
    const plan = computeExtraPlan(dist);
    document.getElementById('extraPeriodLabel').textContent = `Período: ${formatDate(dist.period.start)} – ${formatDate(dist.period.end)}`;
    const explanations = {
      smart: 'Primero cubre el faltante de los gastos fijos. El resto usa los porcentajes de la estrategia.',
      wealth: 'Envía 70 % a ahorro y metas y 30 % a sobres variables.',
      debt: dist.activeDebts.length ? 'Envía 75 % a deudas y 25 % a ahorro y metas.' : 'Envía el total a ahorro y metas.',
      manual: 'Las cifras vienen de tu reparto manual.'
    };
    document.getElementById('extraWhyText').textContent = explanations[state.extraDraft.strategy] +
      (state.extraDraft.strategy === 'manual' ? '' : ' Dentro de cada grupo, MONI divide el monto según el peso de cada sobre y redondea a la unidad de la moneda.');
    function renderAfter() {
      const { allocations, remaining } = allocateExtra(dist);
      const node = document.getElementById('extraAfter');
      if (remaining) { node.textContent = 'Completa el reparto para ver la asignación de los sobres.'; return; }
      const projected = distribute({ ...state, history: [...state.history, {
        kind: 'extra', extraPeriodKey: dist.period.key, income: state.extraDraft.amount, allocations
      }] }, dist.period);
      node.innerHTML = '<p>Asignación actual → con el extra</p>' + extraTargets(dist).map(item =>
        `<div class="history-detail-row"><span>${esc(item.name)}</span><strong>${fmtMoney(dist.amounts[item.key] || 0)} → ${fmtMoney(projected.amounts[item.key] || 0)}</strong></div>`).join('') +
        allocations.filter(row => row.coversFixed || row.key === 'unassigned').map(row =>
          `<p class="txt-sec">${row.coversFixed ? 'Cubre una reserva existente' : 'Sin asignar'} · ${esc(row.name)} · ${fmtMoney(row.amount)}</p>`).join('');
    }
    renderAfter();

    const amtIn = document.getElementById('extraAmountInput');
    if (document.activeElement !== amtIn) amtIn.value = state.extraDraft.amount > 0 ? fmtInput(state.extraDraft.amount) : '';
    const conIn = document.getElementById('extraConceptInput');
    if (document.activeElement !== conIn) conIn.value = state.extraDraft.concept;


    document.querySelectorAll('#extraConceptChips button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.concept === state.extraDraft.concept));
    });
    const sIdx = ['smart', 'wealth', 'debt', 'manual'].indexOf(state.extraDraft.strategy);
    setSegmentedIndex(document.getElementById('extraStrategyControl'), sIdx);

    const hasAmount = state.extraDraft.amount > 0;
    document.getElementById('extraPlan').hidden = !hasAmount;
    document.getElementById('extraNudge').hidden = hasAmount;
    const saveButton = document.getElementById('saveExtraHistoryBtn');
    saveButton.disabled = !hasAmount;
    saveButton.textContent = hasAmount ? `Guardar ${fmtMoney(state.extraDraft.amount)}` : "Guardar ingreso extra";
    const manual = state.extraDraft.strategy === 'manual' && hasAmount;
    const manualInputs = document.getElementById('extraManualInputs');
    const remainingLabel = document.getElementById('extraManualRemaining');
    const listEl = document.getElementById('extraBreakdownList');
    manualInputs.hidden = remainingLabel.hidden = !manual;
    remainingLabel.parentElement.classList.toggle('is-manual', manual);
    listEl.hidden = manual;
    if (manual) {
      manualInputs.innerHTML = extraTargets(dist).map(target =>
        `<div class="extra-manual-row"><label class="extra-concept">${esc(target.name)}
          <input class="input-box" type="text" inputmode="${state.currency === 'USD' ? 'decimal' : 'numeric'}"
            data-envelope="${esc(target.key)}" placeholder="${fmtMoney(0)}" value="${fmtInput(state.extraDraft.manual?.[target.key] || '')}" />
        </label><button class="text-control" type="button" data-use-rest>Usar restante</button></div>`).join('') || '<p>No hay sobres activos para repartir este extra.</p>';
      const updateRemaining = () => {
        const { remaining } = allocateExtra(dist);
        saveButton.disabled = remaining !== 0 || [...manualInputs.querySelectorAll('input')].some(input => !input.validity.valid);
        remainingLabel.textContent = `Asignado ${fmtMoney(state.extraDraft.amount - remaining)} de ${fmtMoney(state.extraDraft.amount)} · ${remaining < 0 ? 'Excedes por ' + fmtMoney(-remaining) : remaining > 0 ? 'Faltan ' + fmtMoney(remaining) : 'Listo'}`;
        manualInputs.querySelectorAll('[data-use-rest]').forEach(button => {
          button.disabled = remaining <= 0;
          button.textContent = remaining > 0 ? `Asignar ${fmtMoney(remaining)} aquí` : 'Usar restante';
        });
      };
      manualInputs.oninput = event => {
        const field = event.target;
        if (!field.dataset.envelope) return;
        state.extraDraft.manual ||= {};
        const amount = editAmount(field, state.currency);
        field.setCustomValidity(amount === null ? 'Ingresa un monto válido.' : '');
        if (amount !== null) state.extraDraft.manual[field.dataset.envelope] = amount;
        updateRemaining();
        renderAfter();
        saveState();
      };
      manualInputs.onclick = event => {
        const button = event.target.closest('[data-use-rest]');
        if (!button) return;
        const { remaining } = allocateExtra(dist);
        if (remaining <= 0) return;
        const field = button.parentElement.querySelector('input');
        field.value = fmtInput((state.extraDraft.manual?.[field.dataset.envelope] || 0) + remaining);
        field.dispatchEvent(new Event('input', { bubbles: true }));
      };
      updateRemaining();
    }

    document.getElementById('extraStrategySubtitle').textContent = manual ? 'Asigna el monto completo entre tus sobres.' : plan.subtitle;

    const expanded = new Set([...listEl.querySelectorAll('details[open]')].map(row => row.dataset.bucket));
    const { allocations } = allocateExtra(dist);
    if (allocations.length === 0) {
      listEl.innerHTML = `<p class="txt-sec text-center" style="font-size:0.8125rem;padding:0.75rem 0;">Ingresa un monto para ver cómo quedaría el reparto.</p>`;
    } else {
      listEl.innerHTML = allocations.map(b => {
        const chk = Boolean(state.extraDraft.checkedBuckets[b.key]);
        return `
          <details data-bucket="${esc(b.key)}" ${expanded.has(b.key) ? 'open' : ''}>
            <summary class="ledger-row">
              ${icon(b.isSavings ? 'savings' : b.key === 'debts' ? 'coins' : 'wallet')}
              <span>${esc(b.name)}</span>
              <strong class="${chk ? 'bucket-checked' : ''}">${fmtMoney(b.amount)}</strong>
            </summary>
            <div class="row-detail">
              <p class="txt-sec">${b.coversFixed ? 'Para cubrir fijos pendientes' : 'Asignado al sobre'}</p>
              <div class="flex items-center gap-8 flex-wrap">
                <button type="button" class="check-circle extra-chk ${chk ? 'checked' : ''}" data-bkey="${esc(b.key)}"
                  aria-pressed="${chk}" aria-label="Marcar ${esc(b.name)}">${chk ? icon('check') : ''}</button>
                <button type="button" class="mini-pill-btn copy-btn" data-copy="${b.amount}">Copiar</button>
              </div>
            </div>
          </details>
        `;
      }).join('');

      listEl.querySelectorAll('.extra-chk').forEach(b => {
        b.addEventListener('click', () => {
          const k = b.dataset.bkey;
          state.extraDraft.checkedBuckets[k] = !state.extraDraft.checkedBuckets[k];
          saveState();
          renderExtrasView();
        });
      });
      listEl.querySelectorAll('.copy-btn').forEach(b => {
        b.addEventListener('click', () => copyAmount(Number(b.dataset.copy), b));
      });
    }

  }

  return renderExtrasView;
}
