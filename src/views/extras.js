export const markup = `
<main id="view-extras" class="tab-view">
  <section class="glass-card p-18 text-center">
    <h2 style="font-size:1rem;font-weight:800;margin:0;">Registrar dinero extra</h2>
    <p class="txt-sec" style="font-size:0.78125rem;margin:0.25rem 0 0.75rem;">Bonos, horas extra, ventas, propinas o trabajos aparte</p>

    <div class="flex items-center justify-center gap-8" style="padding:0.375rem 0;border-bottom:1px solid var(--separator);">
      <span id="extraCurrencyPrefix" class="txt-green" style="font-size:1.75rem;font-weight:900;">₡</span>
      <input id="extraAmountInput" type="text" inputmode="numeric" autocomplete="off" placeholder="0"
        style="width:100%;max-width:13rem;background:transparent;border:none;outline:none;font-size:2rem;font-weight:900;letter-spacing:-0.03em;text-align:center;color:var(--text-primary);"
        aria-label="Monto extra recibido" />
    </div>

    <input id="extraConceptInput" type="text" maxlength="38" placeholder="Concepto (ej. Horas extra, Bono...)"
      class="input-box mt-12 text-center" />

    <div id="extraConceptChips" class="flex flex-wrap justify-center gap-6 mt-10">
      <button type="button" class="chip-btn extra-chip" data-concept="Horas extra">Horas extra</button>
      <button type="button" class="chip-btn extra-chip" data-concept="Bono">Bono</button>
      <button type="button" class="chip-btn extra-chip" data-concept="Freelance">Freelance</button>
      <button type="button" class="chip-btn extra-chip" data-concept="Venta">Venta</button>
      <button type="button" class="chip-btn extra-chip" data-concept="Regalo">Regalo</button>
    </div>
  </section>

  <!-- Diagnóstico contextual -->
  <section id="extraContextBox" class="glass-card p-14"></section>

  <!-- Selector de 3 Estrategias -->
  <section>
    <p class="section-heading text-center mb-6">Elige cómo repartirlo</p>
    <div id="extraStrategyControl" class="segmented cols-3" data-index="0">
      <div class="segmented-thumb"></div>
      <button type="button" class="segmented-btn is-active" data-strategy="smart">Inteligente</button>
      <button type="button" class="segmented-btn" data-strategy="wealth">Patrimonio</button>
      <button type="button" class="segmented-btn" data-strategy="debt">Matar Deudas</button>
    </div>
  </section>

  <!-- Desglose recomendado -->
  <section class="glass-card p-16">
    <div class="flex items-center justify-between gap-8 mb-10">
      <div>
        <h3 id="extraStrategyTitle" style="font-size:0.96875rem;font-weight:800;margin:0;">Reparto Inteligente</h3>
        <p id="extraStrategySubtitle" class="txt-sec" style="font-size:0.75rem;margin:0.125rem 0 0;"></p>
      </div>
      <span id="extraTotalBadge" class="txt-green" style="font-size:0.9375rem;font-weight:900;">₡0</span>
    </div>
    <div id="extraBreakdownList" class="flex flex-col gap-8"></div>
  </section>

  <!-- Botones de acción -->
  <div class="flex flex-col gap-10">
    <button id="connectExtraToSplitBtn" type="button" class="btn-primary btn-green">
      <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/>
      </svg>
      <span id="connectExtraBtnLabel">Conectar al presupuesto de Dividir</span>
    </button>

    <button id="saveExtraHistoryBtn" type="button" class="btn-primary">
      <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
      </svg>
      <span>Guardar reparto de este extra en Historial</span>
    </button>
  </div>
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

    const sIdx = state.extraDraft.strategy === 'smart' ? 0 : (state.extraDraft.strategy === 'wealth' ? 1 : 2);
    setSegmentedIndex(document.getElementById('extraStrategyControl'), sIdx);

    const ctx = document.getElementById('extraContextBox');
    if (dist.hasShortfall) {
      ctx.style.borderColor = 'rgba(220,38,38,0.4)';
      ctx.innerHTML = `<p class="txt-red" style="font-size:0.8125rem;font-weight:800;margin:0;">⚠️ Déficit de ${fmtMoney(dist.fixedShortfall)} en Dividir</p><p class="txt-sec" style="font-size:0.75rem;margin:0.1875rem 0 0;">Conecta este extra para cubrir tus fijos sin estrés.</p>`;
    } else if (dist.activeDebts.length > 0) {
      ctx.style.borderColor = 'rgba(0,122,255,0.35)';
      ctx.innerHTML = `<p class="txt-blue" style="font-size:0.8125rem;font-weight:800;margin:0;">💡 Tienes ${dist.activeDebts.length} ${dist.activeDebts.length === 1 ? 'deuda activa' : 'deudas activas'}</p><p class="txt-sec" style="font-size:0.75rem;margin:0.1875rem 0 0;">Elige cómo repartir cualquier ingreso extra que recibas.</p>`;
    } else {
      ctx.style.borderColor = 'rgba(24,169,87,0.4)';
      ctx.innerHTML = `<p class="txt-green" style="font-size:0.8125rem;font-weight:800;margin:0;">✨ Listo para repartir tus extras</p><p class="txt-sec" style="font-size:0.75rem;margin:0.1875rem 0 0;">Escribe un monto arriba para calcular el desglose o conectarlo a Dividir.</p>`;
    }

    document.getElementById('extraStrategyTitle').textContent = plan.title;
    document.getElementById('extraStrategySubtitle').textContent = plan.subtitle;
    document.getElementById('extraTotalBadge').textContent = fmtMoney(state.extraDraft.amount);

    const listEl = document.getElementById('extraBreakdownList');
    if (plan.buckets.length === 0) {
      listEl.innerHTML = `<p class="txt-sec text-center" style="font-size:0.8125rem;padding:0.75rem 0;">Monto extra actual: <strong>${fmtMoney(0)}</strong>. Escribe un número arriba para comenzar.</p>`;
    } else {
      listEl.innerHTML = plan.buckets.map(b => {
        const chk = Boolean(state.extraDraft.checkedBuckets[b.key]);
        return `
          <div class="flex items-center gap-10" style="padding:0.625rem 0.75rem;border-radius:1rem;background:var(--fill-soft);${chk ? 'opacity:.6;' : ''}">
            <button type="button" class="check-circle extra-chk ${chk ? 'checked' : ''}" data-bkey="${b.key}">
              ${chk ? '<svg width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>' : ''}
            </button>
            <div class="icon-box" style="width:2.25rem;height:2.25rem;font-size:1.0625rem;background:var(--glass-bg-strong);">${b.emoji}</div>
            <div class="min-w-0 flex-1">
              <p class="truncate" style="font-size:0.84375rem;font-weight:800;margin:0;">${esc(b.name)}</p>
              <p class="txt-sec truncate" style="font-size:0.71875rem;margin:0.0625rem 0 0;">${esc(b.desc)}</p>
            </div>
            <div class="text-right shrink-0">
              <p style="font-size:0.90625rem;font-weight:900;margin:0;color:${b.color};${chk ? 'text-decoration:line-through;' : ''}">${fmtMoney(b.amount)}</p>
              <button type="button" class="mini-pill-btn copy-btn mt-4" data-copy="${b.amount}">Copiar</button>
            </div>
          </div>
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
        ? 'Actualizar extra conectado en Dividir'
        : 'Conectar al presupuesto de Dividir';
  }

  return renderExtrasView;
}
