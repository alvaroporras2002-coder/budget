import { icon } from '../components/icons.js';

const bucketIcons = { save: 'savings', debt: 'coins', fun: 'wallet', deficit: 'shield' };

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
    <div id="extraStrategyControl" class="segmented cols-3" data-index="0">
      <div class="segmented-thumb"></div>
      <button type="button" class="segmented-btn is-active" data-strategy="smart">Inteligente</button>
      <button type="button" class="segmented-btn" data-strategy="wealth">Ahorro</button>
      <button type="button" class="segmented-btn" data-strategy="debt">Deudas</button>
    </div>
    <div id="extraBreakdownList" class="glass-card row-list"></div>
  </section>

  <button id="saveExtraHistoryBtn" type="button" class="btn-primary">Guardar ingreso extra</button>
  <button id="connectExtraToSplitBtn" type="button" class="btn-secondary">
    <span id="connectExtraBtnLabel">Conectar al presupuesto</span>
  </button>
  <small class="txt-sec">Al conectar el extra, se suma al ingreso del período y se vuelve a repartir según tus sobres. El reparto propuesto queda como referencia en Historial.</small>
  <details class="glass-card p-16 compact-section">
    <summary>Detalle de la estrategia</summary>
    <h3 id="extraStrategyTitle"></h3>
    <p id="extraStrategySubtitle" class="txt-sec"></p>
    <div id="extraContextBox"></div>
  </details>
</main>
`;

export function createView({ computeDistribution, computeExtraPlan, copyAmount, esc, fmtInput, fmtMoney, saveState, setSegmentedIndex, state }) {
  function renderExtrasView() {
    const dist = computeDistribution();
    const plan = computeExtraPlan(dist);

    const amtIn = document.getElementById('extraAmountInput');
    if (document.activeElement !== amtIn) amtIn.value = state.extraDraft.amount > 0 ? fmtInput(state.extraDraft.amount) : '';
    const conIn = document.getElementById('extraConceptInput');
    if (document.activeElement !== conIn) conIn.value = state.extraDraft.concept;

    document.getElementById('extraConceptHeading').textContent = state.extraDraft.concept.trim() || 'Registrar dinero extra';

    const sIdx = state.extraDraft.strategy === 'smart' ? 0 : (state.extraDraft.strategy === 'wealth' ? 1 : 2);
    setSegmentedIndex(document.getElementById('extraStrategyControl'), sIdx);

    const ctx = document.getElementById('extraContextBox');
    if (dist.hasShortfall) {
      ctx.innerHTML = `<p class="txt-red" style="font-size:0.8125rem;font-weight:800;margin:0;">${icon('alert')} Déficit de ${fmtMoney(dist.fixedShortfall)} en Presupuesto</p><p class="txt-sec" style="font-size:0.75rem;margin:0.1875rem 0 0;">Conecta este extra para cubrir tus fijos sin estrés.</p>`;
    } else if (dist.activeDebts.length > 0) {
      ctx.innerHTML = `<p class="txt-blue" style="font-size:0.8125rem;font-weight:800;margin:0;">${icon('bolt')} Tienes ${dist.activeDebts.length} ${dist.activeDebts.length === 1 ? 'deuda activa' : 'deudas activas'}</p><p class="txt-sec" style="font-size:0.75rem;margin:0.1875rem 0 0;">Elige cómo repartir cualquier ingreso extra que recibas.</p>`;
    } else {
      ctx.innerHTML = `<p class="txt-green" style="font-size:0.8125rem;font-weight:800;margin:0;">${icon('check')} Listo para repartir tus extras</p><p class="txt-sec" style="font-size:0.75rem;margin:0.1875rem 0 0;">Escribe un monto arriba para calcular el desglose o conectarlo a Presupuesto.</p>`;
    }

    document.getElementById('extraStrategyTitle').textContent = plan.title;
    document.getElementById('extraStrategySubtitle').textContent = plan.subtitle;

    const listEl = document.getElementById('extraBreakdownList');
    const expanded = new Set([...listEl.querySelectorAll('details[open]')].map(row => row.dataset.bucket));
    if (plan.buckets.length === 0) {
      listEl.innerHTML = `<p class="txt-sec text-center" style="font-size:0.8125rem;padding:0.75rem 0;">Monto extra actual: <strong>${fmtMoney(0)}</strong>. Escribe un número arriba para comenzar.</p>`;
    } else {
      listEl.innerHTML = plan.buckets.map(b => {
        const chk = Boolean(state.extraDraft.checkedBuckets[b.key]);
        return `
          <details data-bucket="${b.key}" ${expanded.has(b.key) ? 'open' : ''}>
            <summary class="ledger-row">
              ${icon(bucketIcons[b.key])}
              <span>${esc(b.name)}</span>
              <strong class="${chk ? 'bucket-checked' : ''}">${fmtMoney(b.amount)}</strong>
            </summary>
            <div class="row-detail">
              <p class="txt-sec">${esc(b.desc)}</p>
              <div class="flex items-center gap-8 flex-wrap">
                <button type="button" class="check-circle extra-chk ${chk ? 'checked' : ''}" data-bkey="${b.key}"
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

    document.getElementById('connectExtraBtnLabel').textContent =
      (state.connectedExtra && state.connectedExtra.amount > 0)
        ? 'Actualizar extra conectado en Presupuesto'
        : 'Conectar al presupuesto de Presupuesto';
  }

  return renderExtrasView;
}
