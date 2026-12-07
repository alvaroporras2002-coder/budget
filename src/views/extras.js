import { extraTargets } from '../domain/extras.js';
import { icon } from '../components/icons.js';

export const markup = `
<main id="view-extras" class="tab-view">
  <section class="glass-card extra-entry">
    <div class="extra-entry-heading">${icon('clock')} <h2 id="extraConceptHeading">Registrar dinero extra</h2></div>
    <div class="extra-amount">
      <span id="extraCurrencyPrefix" aria-hidden="true">₡</span>
      <input id="extraAmountInput" type="text" inputmode="numeric" autocomplete="off" placeholder="0" aria-label="Monto extra recibido" />
    </div>
    <label class="extra-concept">Concepto
      <input id="extraConceptInput" type="text" maxlength="38" placeholder="Ej. Horas extra" class="input-box" />
    </label>
    <details class="secondary-details">
      <summary>Conceptos frecuentes</summary>
      <div id="extraConceptChips" class="flex flex-wrap gap-6">
        ${['Horas extra', 'Bono', 'Freelance', 'Venta', 'Regalo'].map(concept =>
          `<button type="button" class="chip-btn extra-chip" data-concept="${concept}">${concept}</button>`).join('')}
      </div>
    </details>
  </section>

  <section class="extra-plan">
    <h2>Reparto propuesto</h2>
    <div id="extraStrategyControl" class="segmented cols-4" data-index="0">
      <div class="segmented-thumb"></div>
      <button type="button" class="segmented-btn is-active" data-strategy="smart">Inteligente</button>
      <button type="button" class="segmented-btn" data-strategy="wealth">Ahorro</button>
      <button type="button" class="segmented-btn" data-strategy="debt">Deudas</button>
      <button type="button" class="segmented-btn" data-strategy="manual">Manual</button>
    </div>
    <div id="extraManualInputs" class="glass-card p-14" hidden></div>
    <p id="extraManualRemaining" class="txt-sec" aria-live="polite" hidden></p>
    <div id="extraBreakdownList" class="glass-card row-list"></div>
  </section>

  <button id="saveExtraHistoryBtn" type="button" class="btn-primary">Guardar ingreso extra</button>
  <details class="glass-card p-16 compact-section">
    <summary>Detalle de la estrategia</summary>
    <h3 id="extraStrategyTitle"></h3>
    <p id="extraStrategySubtitle" class="txt-sec"></p>
    <div id="extraContextBox"></div>
  </details>
</main>
`;

export function createView({ computeDistribution, computeExtraPlan, allocateExtra, copyAmount, esc, fmtInput, fmtMoney, saveState, setSegmentedIndex, state }) {
  function renderExtrasView() {
    const dist = computeDistribution();
    const plan = computeExtraPlan(dist);

    const amtIn = document.getElementById('extraAmountInput');
    if (document.activeElement !== amtIn) amtIn.value = state.extraDraft.amount > 0 ? fmtInput(state.extraDraft.amount) : '';
    const conIn = document.getElementById('extraConceptInput');
    if (document.activeElement !== conIn) conIn.value = state.extraDraft.concept;

    document.getElementById('extraConceptHeading').textContent = state.extraDraft.concept.trim() || 'Registrar dinero extra';

    const sIdx = ['smart', 'wealth', 'debt', 'manual'].indexOf(state.extraDraft.strategy);
    setSegmentedIndex(document.getElementById('extraStrategyControl'), sIdx);

    const hasAmount = state.extraDraft.amount > 0;
    const saveButton = document.getElementById('saveExtraHistoryBtn');
    saveButton.disabled = !hasAmount;
    const manual = state.extraDraft.strategy === 'manual' && hasAmount;
    const manualInputs = document.getElementById('extraManualInputs');
    const remainingLabel = document.getElementById('extraManualRemaining');
    const listEl = document.getElementById('extraBreakdownList');
    manualInputs.hidden = remainingLabel.hidden = !manual;
    listEl.hidden = manual;
    if (manual) {
      manualInputs.innerHTML = extraTargets(dist).map(target =>
        `<label class="extra-concept mt-8">${esc(target.name)}
          <input class="input-box" type="number" inputmode="decimal" min="0" step="${state.currency === 'USD' ? '0.01' : '1'}"
            data-envelope="${esc(target.key)}" value="${state.extraDraft.manual?.[target.key] || ''}" />
        </label>`).join('') || '<p>No hay sobres activos para repartir este extra.</p>';
      const updateRemaining = () => {
        const { remaining } = allocateExtra(dist);
        saveButton.disabled = remaining !== 0 || [...manualInputs.querySelectorAll('input')].some(input => !input.validity.valid);
        remainingLabel.textContent = remaining < 0 ? `Te pasaste por ${fmtMoney(-remaining)}` : `Por asignar: ${fmtMoney(remaining)}`;
      };
      manualInputs.oninput = event => {
        const field = event.target;
        if (!field.dataset.envelope) return;
        state.extraDraft.manual ||= {};
        state.extraDraft.manual[field.dataset.envelope] = field.validity.valid ? (field.valueAsNumber || 0) : 0;
        updateRemaining();
        saveState();
      };
      updateRemaining();
    }

    const ctx = document.getElementById('extraContextBox');
    if (dist.hasShortfall) {
      ctx.innerHTML = `<p class="txt-red" style="font-size:0.8125rem;font-weight:800;margin:0;">${icon('alert')} Déficit de ${fmtMoney(dist.fixedShortfall)} en Presupuesto</p><p class="txt-sec" style="font-size:0.75rem;margin:0.1875rem 0 0;">Guarda este extra para cubrir tus fijos sin estrés.</p>`;
    } else if (dist.activeDebts.length > 0) {
      ctx.innerHTML = `<p class="txt-blue" style="font-size:0.8125rem;font-weight:800;margin:0;">${icon('bolt')} Tienes ${dist.activeDebts.length} ${dist.activeDebts.length === 1 ? 'deuda activa' : 'deudas activas'}</p><p class="txt-sec" style="font-size:0.75rem;margin:0.1875rem 0 0;">Elige cómo repartir cualquier ingreso extra que recibas.</p>`;
    } else {
      ctx.innerHTML = `<p class="txt-green" style="font-size:0.8125rem;font-weight:800;margin:0;">${icon('check')} Listo para repartir tus extras</p><p class="txt-sec" style="font-size:0.75rem;margin:0.1875rem 0 0;">Escribe un monto arriba para calcular el desglose antes de guardarlo.</p>`;
    }

    document.getElementById('extraStrategyTitle').textContent = manual ? 'Reparto manual' : plan.title;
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
