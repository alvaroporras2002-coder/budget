export function createOnboarding({
  state, setBodyLocked, parseNum, fmtInput, esc, setSegmentedIndex, configureIncome, saveState, renderActiveTab
}) {
  let obDraft = {};
  let obStep = 0;
  let wtStep = 0;

  /* ----------------------------------------------------------------------
     13. ONBOARDING DESDE CERO (SIN VALORES PRELLENADOS NI AHORRO FORZADO)
     ---------------------------------------------------------------------- */
  function openOnboarding() {
    obStep = 0;
    obDraft = {
      currency: state.currency,
      period: state.period,
      salary: state.salary || 0,
      housingFixed: state.core.housing.fixedAmount || 0,
      debtFixed: state.debts[0] ? state.debts[0].amount : 0,
      selectedServices: state.services.filter(s => s.mode !== 'unused').map(s => s.id)
    };
    setBodyLocked(true);
    renderOnboardingStep('next');
    document.getElementById('onboardingModal').classList.add('open');
  }

  function closeOnboarding() {
    document.getElementById('onboardingModal').classList.remove('open');
    setBodyLocked(false);
  }

  function renderOnboardingStep(dir) {
    document.getElementById('obStepCounter').textContent = `Paso ${obStep + 1} de 3`;
    document.getElementById('obProgressFill').style.width = `${((obStep + 1) / 3) * 100}%`;
    document.getElementById('obPrevBtn').classList.toggle('hidden', obStep === 0);
    document.getElementById('obNextBtn').textContent = obStep === 2 ? 'Ir a mi presupuesto' : 'Siguiente';

    const box = document.getElementById('obStepContent');
    box.classList.remove('anim-next', 'anim-prev');
    void box.offsetWidth;
    box.classList.add(dir === 'prev' ? 'anim-prev' : 'anim-next');

    const sym = obDraft.currency === 'USD' ? '$' : '₡';

    if (obStep === 0) {
      box.innerHTML = `
        <div class="text-center mb-10">
          <div style="font-size:2.35rem;margin-bottom:0.35rem;">💱</div>
          <h2 style="font-size:1.25rem;font-weight:900;margin:0;">Moneda y Frecuencia</h2>
          <p class="txt-sec" style="font-size:0.8125rem;margin:0.35rem 0 0;">¿En qué moneda manejas tu dinero y cada cuánto recibes pagos?</p>
        </div>
        <div class="flex flex-col gap-12">
          <div>
            <p class="txt-sec text-center mb-6" style="font-size:0.75rem;font-weight:700;">Moneda principal</p>
            <div id="obCurrSeg" class="segmented" data-index="${obDraft.currency === 'USD' ? 1 : 0}">
              <div class="segmented-thumb"></div>
              <button type="button" class="segmented-btn ${obDraft.currency === 'CRC' ? 'is-active' : ''}" data-c="CRC">₡ Colones</button>
              <button type="button" class="segmented-btn ${obDraft.currency === 'USD' ? 'is-active' : ''}" data-c="USD">$ Dólares</button>
            </div>
          </div>
          <div>
            <p class="txt-sec text-center mb-6" style="font-size:0.75rem;font-weight:700;">Frecuencia de pago</p>
            <div id="obPerSeg" class="segmented cols-3" data-index="${obDraft.period === 'monthly' ? 0 : (obDraft.period === 'biweekly' ? 1 : 2)}">
              <div class="segmented-thumb"></div>
              <button type="button" class="segmented-btn ${obDraft.period === 'monthly' ? 'is-active' : ''}" data-p="monthly">Mensual</button>
              <button type="button" class="segmented-btn ${obDraft.period === 'biweekly' ? 'is-active' : ''}" data-p="biweekly">Quincenal</button>
              <button type="button" class="segmented-btn ${obDraft.period === 'weekly' ? 'is-active' : ''}" data-p="weekly">Semanal</button>
            </div>
          </div>
        </div>
      `;
      document.querySelectorAll('#obCurrSeg .segmented-btn').forEach((b, i) => {
        b.addEventListener('click', () => {
          obDraft.currency = b.dataset.c;
          setSegmentedIndex(document.getElementById('obCurrSeg'), i);
        });
      });
      document.querySelectorAll('#obPerSeg .segmented-btn').forEach((b, i) => {
        b.addEventListener('click', () => {
          obDraft.period = b.dataset.p;
          setSegmentedIndex(document.getElementById('obPerSeg'), i);
        });
      });
    } else if (obStep === 1) {
      box.innerHTML = `
        <div class="text-center mb-10">
          <div style="font-size:2.35rem;margin-bottom:0.35rem;">💵</div>
          <h2 style="font-size:1.25rem;font-weight:900;margin:0;">Ingreso Inicial (Opcional)</h2>
          <p class="txt-sec" style="font-size:0.8125rem;margin:0.35rem 0 0;">Déjalo en 0 o escribe el monto que quieras probar hoy.</p>
        </div>
        <div class="flex items-center justify-center gap-8 input-box" style="padding:0.875rem;">
          <span class="txt-blue" style="font-size:1.625rem;font-weight:900;">${sym}</span>
          <input id="obSalary" type="text" inputmode="numeric" value="${obDraft.salary > 0 ? fmtInput(obDraft.salary) : ''}" placeholder="0"
            style="width:11rem;background:transparent;border:none;outline:none;font-size:1.75rem;font-weight:900;text-align:center;color:var(--text-primary);" />
        </div>
      `;
      document.getElementById('obSalary').addEventListener('input', e => {
        const v = parseNum(e.target.value);
        obDraft.salary = v;
        e.target.value = v > 0 ? fmtInput(v) : '';
      });
    } else {
      box.innerHTML = `
        <div class="text-center mb-10">
          <div style="font-size:2.1rem;margin-bottom:0.25rem;">🧾</div>
          <h2 style="font-size:1.1875rem;font-weight:900;margin:0;">Fijos y Servicios (Opcional)</h2>
          <p class="txt-sec" style="font-size:0.78125rem;margin:0.25rem 0 0;">Todo inicia en 0. Escribe un monto solo si ya tienes uno fijo.</p>
        </div>
        <div class="flex flex-col gap-10">
          <div>
            <label class="txt-sec" style="font-size:0.75rem;font-weight:700;display:block;margin-bottom:0.25rem;">🏠 Vivienda fija mensual (0 si es variable)</label>
            <input id="obHouse" type="text" inputmode="numeric" value="${obDraft.housingFixed ? fmtInput(obDraft.housingFixed) : ''}" placeholder="0" class="input-box" />
          </div>
          <div>
            <label class="txt-sec" style="font-size:0.75rem;font-weight:700;display:block;margin-bottom:0.25rem;">💳 Cuota mensual de deuda (0 si no tienes)</label>
            <input id="obDebt" type="text" inputmode="numeric" value="${obDraft.debtFixed ? fmtInput(obDraft.debtFixed) : ''}" placeholder="0" class="input-box" />
          </div>
          <div>
            <p class="txt-sec mb-6" style="font-size:0.75rem;font-weight:700;">Activar servicios separados (inician en 0):</p>
            <div class="flex flex-wrap gap-6" id="obSrvChips">
              ${state.services.slice(0, 5).map(s => `
                <button type="button" class="chip-btn ${obDraft.selectedServices.includes(s.id) ? 'selected' : ''}" data-sid="${s.id}">
                  ${s.emoji} ${esc(s.name)}
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      `;
      document.getElementById('obHouse').addEventListener('input', e => {
        const v = parseNum(e.target.value);
        obDraft.housingFixed = v;
        e.target.value = v > 0 ? fmtInput(v) : '';
      });
      document.getElementById('obDebt').addEventListener('input', e => {
        const v = parseNum(e.target.value);
        obDraft.debtFixed = v;
        e.target.value = v > 0 ? fmtInput(v) : '';
      });
      document.querySelectorAll('#obSrvChips button').forEach(b => {
        b.addEventListener('click', () => {
          const sid = b.dataset.sid;
          if (obDraft.selectedServices.includes(sid)) {
            obDraft.selectedServices = obDraft.selectedServices.filter(x => x !== sid);
            b.classList.remove('selected');
          } else {
            obDraft.selectedServices.push(sid);
            b.classList.add('selected');
          }
        });
      });
    }
  }

  function commitOnboarding() {
    configureIncome(obDraft);

    if (obDraft.housingFixed > 0) {
      state.core.housing.mode = 'fixed';
      state.core.housing.fixedAmount = obDraft.housingFixed;
    } else {
      state.core.housing.mode = 'variable';
      state.core.housing.fixedAmount = 0;
    }

    if (obDraft.debtFixed > 0) {
      if (state.debts.length === 0) {
        state.debts.push({ id: 'debt_main', name: 'Deuda principal', amount: obDraft.debtFixed, balance: 0, apr: null, termMonths: 12, active: true });
      } else {
        state.debts[0].amount = obDraft.debtFixed;
        state.debts[0].active = true;
      }
    }

    state.services.forEach(s => {
      if (!obDraft.selectedServices.includes(s.id)) s.mode = 'unused';
      else if (s.mode === 'unused') s.mode = 'fixed';
    });

    state.onboardingDone = true;
    state.walkthroughDone = true;
    saveState();
    renderActiveTab();
    closeOnboarding();
  }

  /* ----------------------------------------------------------------------
     14. WALKTHROUGH ANIMADO (5 PANELES NO EDITABLES + SWIPE)
     ---------------------------------------------------------------------- */
  function openWalkthrough() {
    wtStep = 0;
    syncCurrencyUI();
    setBodyLocked(true);
    updateWalkthroughUI();
    document.getElementById('walkthroughModal').classList.add('open');
  }

  function closeWalkthrough() {
    document.getElementById('walkthroughModal').classList.remove('open');
    setBodyLocked(false);
    state.walkthroughDone = true;
    saveState();
  }

  function updateWalkthroughUI() {
    document.getElementById('wtTrack').style.transform = `translateX(-${wtStep * 20}%)`;
    document.getElementById('wtStepBadge').textContent = `${wtStep + 1} de 5`;
    document.getElementById('wtPrevBtn').classList.toggle('hidden', wtStep === 0);
    document.getElementById('wtNextBtn').textContent = wtStep === 4 ? 'Empezar en 0' : 'Siguiente';

    document.querySelectorAll('#wtDots .wt-dot').forEach((d, idx) => {
      d.classList.toggle('active', idx === wtStep);
    });
  }

  // Onboarding
  document.getElementById('obNextBtn').addEventListener('click', () => {
    if (obStep < 2) { obStep++; renderOnboardingStep('next'); }
    else commitOnboarding();
  });
  document.getElementById('obPrevBtn').addEventListener('click', () => {
    if (obStep > 0) { obStep--; renderOnboardingStep('prev'); }
  });
  document.getElementById('obSkipBtn').addEventListener('click', () => {
    state.onboardingDone = true;
    state.walkthroughDone = true;
    saveState();
    closeOnboarding();
  });

  // Walkthrough + Swipe
  document.getElementById('wtNextBtn').addEventListener('click', () => {
    if (wtStep < 4) { wtStep++; updateWalkthroughUI(); }
    else closeWalkthrough();
  });
  document.getElementById('wtPrevBtn').addEventListener('click', () => {
    if (wtStep > 0) { wtStep--; updateWalkthroughUI(); }
  });
  document.getElementById('wtSkipBtn').addEventListener('click', closeWalkthrough);
  document.querySelectorAll('#wtDots .wt-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      wtStep = parseInt(dot.dataset.step, 10);
      updateWalkthroughUI();
    });
  });

  const wtViewport = document.getElementById('wtViewport');
  let touchStartX = 0;
  wtViewport.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  wtViewport.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 42) {
      if (dx < 0 && wtStep < 4) { wtStep++; updateWalkthroughUI(); }
      if (dx > 0 && wtStep > 0) { wtStep--; updateWalkthroughUI(); }
    }
  }, { passive: true });

  return { openOnboarding, openWalkthrough };
}
