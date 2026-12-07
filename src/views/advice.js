export const markup = `
<main id="view-advice" class="tab-view">
  <button id="backToBudgetBtn" class="text-control back-link" type="button">‹ Volver a presupuesto</button>
  <section id="adviceSummary"></section>
  <details class="glass-card p-16 investment-library">
    <summary>Simulador de inversión</summary>
    <div id="adviceContainer" class="flex flex-col gap-12"></div>
  </details>
</main>
`;

export function createView({ computeDistribution, computeMarketProjection, fmtInput, fmtMoney, parseNum, saveState, showToast, state }) {
  function renderAdviceView() {
    const dist = computeDistribution();
    const monthlySavings = dist.savings * dist.div;
    const percent = amount => dist.totalIncome > 0 ? `${Math.round(100 * amount / dist.totalIncome)}%` : '—';
    const fixedWithoutDebt = dist.fixedSpending - dist.totalDebtsPeriod;
    const outlook = dist.totalIncome <= 0 ? 'Registra un cobro en Presupuesto para ver tu reparto.'
      : dist.hasShortfall ? `Faltan ${fmtMoney(dist.fixedShortfall)} para los compromisos de este período.`
      : `Tu plan de este período reserva ${fmtMoney(dist.savings)} para ahorro.`;
    const emergencyTarget = Math.round(dist.monthlyBasics * 3);
    document.getElementById('adviceSummary').innerHTML = `
      <div class="glass-card p-16 advice-summary">
        <h2>Tu período en números</h2>
        <p>${outlook}</p>
        <dl class="grid-3">
          <div><dt>Fijos sin deuda</dt><dd>${percent(fixedWithoutDebt)}</dd></div>
          <div><dt>Deudas</dt><dd>${percent(dist.totalDebtsPeriod)}</dd></div>
          <div><dt>Ahorro previsto</dt><dd>${percent(dist.savings)}</dd></div>
        </dl>
        ${emergencyTarget > 0 ? `<p class="advice-footnote">Referencia para 3 meses de gastos básicos:
          <strong>${fmtMoney(emergencyTarget)}</strong></p>` : ''}
      </div>`;

    const sim = computeMarketProjection();
    const denomSim = Math.max(sim.baseVal, 1);
    const contribPct = Math.min(100, Math.round((sim.totalContrib / denomSim) * 100));
    const gainPct = Math.max(0, 100 - contribPct);

    document.getElementById('adviceContainer').innerHTML = `
      <!-- 2. Simulador Interactivo: ¿Qué pasa si pongo mi dinero en Bolsa / ETFs? -->
      <section class="glass-card p-16">
        <div class="flex items-center justify-between gap-8 mb-6">
          <div>
            <p class="section-heading">Simulador de Mercado (Educativo)</p>
            <h2 style="font-size:1.0625rem;font-weight:900;margin:0.15rem 0 0;"> ¿Qué pasa si invierto en Bolsa?</h2>
          </div>
          <button type="button" id="useMySavingsSimBtn" class="mini-pill-btn">Usar mi ahorro</button>
        </div>
        <p class="txt-sec" style="font-size:0.75rem;margin:0 0 0.75rem;line-height:1.4;">
          ${sim.cfg.note} Estimación ilustrativa, no garantiza rendimientos futuros.
        </p>

        <div class="flex flex-wrap gap-6 mb-10">
          <button type="button" class="chip-btn msim-prof-btn ${state.marketSim.profile === 'conservative' ? 'selected' : ''}" data-prof="conservative">Escenario 5%</button>
          <button type="button" class="chip-btn msim-prof-btn ${state.marketSim.profile === 'moderate' ? 'selected' : ''}" data-prof="moderate">Escenario 8%</button>
          <button type="button" class="chip-btn msim-prof-btn ${state.marketSim.profile === 'growth' ? 'selected' : ''}" data-prof="growth">Escenario 11%</button>
        </div>

        <div class="grid-2 mb-10">
          <div>
            <label for="msimMonthlyInput" class="txt-sec" style="font-size:0.71875rem;font-weight:700;display:block;margin-bottom:0.25rem;">Aporte mensual</label>
            <input id="msimMonthlyInput" type="text" inputmode="numeric" value="${sim.pmt > 0 ? fmtInput(sim.pmt) : ''}" placeholder="0" class="input-box" style="padding:0.55rem 0.7rem;font-size:0.875rem;" />
          </div>
          <div>
            <label for="msimInitialInput" class="txt-sec" style="font-size:0.71875rem;font-weight:700;display:block;margin-bottom:0.25rem;">Monto inicial</label>
            <input id="msimInitialInput" type="text" inputmode="numeric" value="${sim.init > 0 ? fmtInput(sim.init) : ''}" placeholder="0" class="input-box" style="padding:0.55rem 0.7rem;font-size:0.875rem;" />
          </div>
        </div>

        <div class="flex items-center justify-between flex-wrap gap-6 mb-10">
          <span class="txt-sec" style="font-size:0.71875rem;font-weight:700;">Plazo:</span>
          <div class="flex gap-4 flex-wrap">
            ${[1, 3, 5, 10, 20].map(yr => `
              <button type="button" class="chip-btn msim-yr-btn ${sim.years === yr ? 'selected' : ''}" data-yr="${yr}" style="padding:0.25rem 0.6rem;min-height:1.75rem;font-size:0.71875rem;">${yr} ${yr === 1 ? 'año' : 'años'}</button>
            `).join('')}
          </div>
        </div>

        <div style="padding:0.85rem;border-radius:1rem;background:var(--fill-soft);border:1px solid var(--glass-border-soft);">
          <div class="flex items-baseline justify-between gap-8">
            <span class="txt-sec" style="font-size:0.75rem;font-weight:700;">Proyección base (${sim.years} ${sim.years === 1 ? 'año' : 'años'})</span>
            <span class="txt-green" style="font-size:1.3rem;font-weight:900;">${fmtMoney(sim.baseVal)}</span>
          </div>

          <div class="sim-bar-track mt-8">
            <div style="width:${contribPct}%;background:var(--ios-blue);height:100%;"></div>
            <div style="width:${gainPct}%;background:var(--ios-green);height:100%;"></div>
          </div>

          <div class="flex items-center justify-between flex-wrap gap-6 mt-8" style="font-size:0.71875rem;">
            <span><span style="color:var(--ios-blue);">●</span> Aportes: <strong>${fmtMoney(sim.totalContrib)}</strong></span>
            <span><span style="color:var(--ios-green);">●</span> Ganancia est.: <strong class="txt-green">+${fmtMoney(sim.estGain)}</strong></span>
          </div>

          <div class="grid-2 mt-8" style="gap:0.45rem;font-size:0.71875rem;">
            <div style="padding:0.45rem 0.6rem;border-radius:0.65rem;background:var(--glass-bg-strong);">
              <span class="txt-ter">Escenario cauto:</span> <strong>${fmtMoney(sim.lowVal)}</strong>
            </div>
            <div style="padding:0.45rem 0.6rem;border-radius:0.65rem;background:var(--glass-bg-strong);">
              <span class="txt-ter">Escenario alto:</span> <strong>${fmtMoney(sim.highVal)}</strong>
            </div>
          </div>
        </div>
      </section>

    `;

    document.getElementById('useMySavingsSimBtn').addEventListener('click', () => {
      const suggested = Math.max(0, Math.round(monthlySavings));
      state.marketSim.monthlyContrib = suggested;
      saveState();
      renderAdviceView();
      showToast(`Aporte mensual puesto en ${fmtMoney(suggested)}`);
    });

    document.getElementById('adviceContainer').querySelectorAll('.msim-prof-btn').forEach(b => {
      b.addEventListener('click', () => {
        state.marketSim.profile = b.dataset.prof;
        saveState();
        renderAdviceView();
      });
    });

    document.getElementById('adviceContainer').querySelectorAll('.msim-yr-btn').forEach(b => {
      b.addEventListener('click', () => {
        state.marketSim.years = parseInt(b.dataset.yr, 10) || 5;
        saveState();
        renderAdviceView();
      });
    });

    const mIn = document.getElementById('msimMonthlyInput');
    if (mIn) {
      mIn.addEventListener('input', (e) => {
        const v = parseNum(e.target.value);
        state.marketSim.monthlyContrib = v;
        e.target.value = v > 0 ? fmtInput(v) : '';
        saveState();
        renderAdviceView();
      });
    }

    const iIn = document.getElementById('msimInitialInput');
    if (iIn) {
      iIn.addEventListener('input', (e) => {
        const v = parseNum(e.target.value);
        state.marketSim.initialSum = v;
        e.target.value = v > 0 ? fmtInput(v) : '';
        saveState();
        renderAdviceView();
      });
    }
  }

  return renderAdviceView;
}
