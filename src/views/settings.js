export const markup = `
<main id="view-settings" class="tab-view">

  <!-- Perfil Completo + Escala de Letra + Moneda + Tema -->
  <section class="glass-card p-16">
    <div class="flex items-center justify-between gap-10">
      <div class="min-w-0">
        <p id="settingsProfileName" class="truncate" style="font-size:1rem;font-weight:900;margin:0;">Tu Perfil</p>
        <p id="settingsProfileSub" class="txt-sec" style="font-size:0.75rem;margin:0.1875rem 0 0;"></p>
      </div>
      <button id="settingsCurrencyBtn" type="button" class="mini-pill-btn shrink-0" style="padding:0.42rem 0.75rem;font-size:0.78125rem;">
        <span id="settingsCurrencyLabel">₡ Colones</span>
      </button>
    </div>

    <div class="divider mt-12 mb-12"></div>

    <!-- Edición reactiva del perfil -->
    <div class="flex flex-col gap-10">
      <div class="grid-2">
        <div>
          <label for="profileNameInput" class="txt-sec" style="font-size:0.71875rem;font-weight:700;display:block;margin-bottom:0.25rem;">Nombre</label>
          <input id="profileNameInput" type="text" maxlength="28" placeholder="Tu nombre" class="input-box" />
        </div>
        <div>
          <label for="profileAgeInput" class="txt-sec" style="font-size:0.71875rem;font-weight:700;display:block;margin-bottom:0.25rem;">Edad</label>
          <input id="profileAgeInput" type="number" min="15" max="99" placeholder="Ej. 25" class="input-box" />
        </div>
      </div>

      <div>
        <label for="profileGoalSelect" class="txt-sec" style="font-size:0.71875rem;font-weight:700;display:block;margin-bottom:0.25rem;">Meta principal</label>
        <select id="profileGoalSelect" class="input-box">
          <option value="balance">✨ Equilibrio: vivir, disfrutar y ahorrar</option>
          <option value="emergency">🛡️ Crear fondo de emergencia sólido</option>
          <option value="invest">📈 Invertir y hacer crecer mi capital</option>
          <option value="debt">🔥 Salir rápido de deudas e intereses</option>
        </select>
      </div>

      <div>
        <span class="txt-sec" style="font-size:0.71875rem;font-weight:700;display:block;margin-bottom:0.375rem;">Perfil de riesgo al invertir</span>
        <div id="profileRiskControl" class="segmented cols-3 compact" data-index="1">
          <div class="segmented-thumb"></div>
          <button type="button" class="segmented-btn" data-risk="conservative">Conservador</button>
          <button type="button" class="segmented-btn is-active" data-risk="moderate">Moderado</button>
          <button type="button" class="segmented-btn" data-risk="aggressive">Crecimiento</button>
        </div>
      </div>

      <!-- Tamaño de letra adaptable (0.95 a 1.25) -->
      <div>
        <div class="flex items-center justify-between mb-6">
          <span class="txt-sec" style="font-size:0.71875rem;font-weight:700;">Tamaño de letra en toda la app</span>
          <span id="fontScaleLabel" class="txt-blue" style="font-size:0.75rem;font-weight:800;">Normal (100%)</span>
        </div>
        <div id="fontScaleControl" class="segmented cols-4 compact" data-index="1">
          <div class="segmented-thumb"></div>
          <button type="button" class="segmented-btn" data-scale="0.95">Pequeña</button>
          <button type="button" class="segmented-btn is-active" data-scale="1">Normal</button>
          <button type="button" class="segmented-btn" data-scale="1.12">Grande</button>
          <button type="button" class="segmented-btn" data-scale="1.25">Extra</button>
        </div>
      </div>
    </div>

    <div class="divider mt-12 mb-10"></div>

    <div class="flex items-center justify-between gap-10">
      <div>
        <p style="font-size:0.9rem;font-weight:700;margin:0;">Modo oscuro</p>
        <p class="txt-sec" style="font-size:0.75rem;margin:0.125rem 0 0;">Estética Liquid Glass nocturna</p>
      </div>
      <label class="ios-switch">
        <input id="darkModeToggle" type="checkbox" />
        <span class="ios-switch-track"></span>
      </label>
    </div>
  </section>

  <!-- Sección Dedicada: Añadir Otro Gasto Personalizado -->
  <section class="glass-card p-16">
    <div class="text-center mb-10">
      <h2 style="font-size:1rem;font-weight:800;margin:0;">✨ Añadir Otro Gasto</h2>
      <p class="txt-sec" style="font-size:0.75rem;margin:0.2rem 0 0;">Crea cualquier rubro con título, emoji y modo (Fijo, Auto o No uso)</p>
    </div>

    <div class="flex flex-col gap-10">
      <div>
        <div class="flex items-center justify-between mb-6">
          <span class="txt-sec" style="font-size:0.75rem;font-weight:700;">Elige un emoji</span>
          <input id="inlineCustomEmojiInput" type="text" maxlength="4" value="🎯" aria-label="Emoji personalizado"
            style="width:2.75rem;height:2.125rem;text-align:center;font-size:1.125rem;border-radius:0.625rem;border:1px solid var(--glass-border-soft);background:var(--fill-soft);color:var(--text-primary);outline:none;" />
        </div>
        <div id="inlineEmojiPicker" class="flex flex-wrap gap-6 justify-center"></div>
      </div>

      <input id="inlineCustomTitle" type="text" maxlength="32" placeholder="Título (ej. Gimnasio, Mascota, Seguro...)" class="input-box" />

      <div id="inlineCustomModeCtrl" class="segmented cols-3 compact" data-index="0">
        <div class="segmented-thumb"></div>
        <button type="button" class="segmented-btn is-active" data-mode="fixed">🔒 Fijo</button>
        <button type="button" class="segmented-btn" data-mode="variable">⚡ Auto %</button>
        <button type="button" class="segmented-btn" data-mode="unused">🚫 No uso</button>
      </div>

      <div id="inlineCustomFixedWrap">
        <input id="inlineCustomAmount" type="text" inputmode="numeric" placeholder="Monto mensual fijo (ej. 0)" class="input-box" />
      </div>
      <div id="inlineCustomWeightWrap" class="hidden">
        <input id="inlineCustomWeight" type="number" min="1" max="50" value="5" placeholder="Peso proporcional (%)" class="input-box" />
      </div>

      <button id="inlineAddCustomBtn" type="button" class="btn-primary" style="padding:0.75rem 1rem;font-size:0.90625rem;">
        + Añadir a mi lista de gastos
      </button>
    </div>
  </section>

  <!-- Mis Deudas Detalladas -->
  <section class="glass-card p-16">
    <div class="flex items-center justify-between gap-8 mb-10">
      <div>
        <h2 style="font-size:1rem;font-weight:800;margin:0;">Mis Deudas</h2>
        <p class="txt-sec" style="font-size:0.75rem;margin:0.125rem 0 0;">Con saldo, tasa anual (% APR/TEA) y plazo en meses</p>
      </div>
      <button id="settingsAddDebtBtn" type="button" class="mini-pill-btn shrink-0" style="background:rgba(220,38,38,0.14);color:var(--ios-red);padding:0.38rem 0.75rem;">
        + Agregar
      </button>
    </div>
    <div id="settingsDebtsList" class="flex flex-col gap-8"></div>
  </section>

  <!-- Categorías Principales -->
  <section class="glass-card p-16">
    <h2 style="font-size:1rem;font-weight:800;margin:0;">Categorías Principales</h2>
    <p class="txt-sec" style="font-size:0.75rem;margin:0.2rem 0 0.75rem;">Alterna entre 🔒 Fijo, ⚡ Auto (%) o 🚫 No uso</p>
    <div id="settingsCoreList" class="flex flex-col gap-12"></div>
  </section>

  <!-- Servicios, Suscripciones y Otros Gastos -->
  <section class="glass-card p-16">
    <h2 style="font-size:1rem;font-weight:800;margin:0;">Servicios y Otros Gastos</h2>
    <p class="txt-sec" style="font-size:0.75rem;margin:0.2rem 0 0.75rem;">Inician pausados en 0 hasta que los actives</p>
    <div id="settingsServicesList" class="flex flex-col gap-12"></div>
  </section>

  <!-- Acciones rápidas: Vaciar a cero, Tour, Onboarding, Restaurar -->
  <section class="glass-card p-16 flex flex-col gap-10">
    <div class="flex items-center justify-between gap-8" style="padding:0.625rem 0.75rem;border-radius:0.875rem;background:var(--fill-soft);font-size:0.8125rem;">
      <span class="txt-sec" style="font-weight:600;">Compromisos fijos mensuales:</span>
      <span id="settingsFixedTotal" style="font-weight:900;font-size:0.9375rem;">₡0</span>
    </div>

    <button id="clearAllToZeroBtn" type="button" class="btn-primary btn-red w-full">
      🧹 Vaciar todo a cero (0)
    </button>

    <button id="replayWalkthroughBtn" type="button" class="btn-glass w-full">
      ✨ Ver Tour Animado de la app
    </button>

    <button id="restartOnboardingBtn" type="button" class="btn-glass w-full">
      🧭 Reiniciar configuración inicial (Onboarding)
    </button>


  </section>

  <!-- Guía rápida para instalar en iPhone -->
  <section class="glass-card p-16">
    <h3 class="text-center" style="font-size:0.9375rem;font-weight:800;margin:0 0 0.625rem;">📱 Instalar en tu iPhone</h3>
    <ol class="txt-sec flex flex-col gap-8" style="font-size:0.8125rem;padding-left:1.125rem;margin:0;line-height:1.45;">
      <li>Abre este archivo en <strong>Safari</strong> desde tu iPhone.</li>
      <li>Toca el botón <strong>Compartir</strong> en la barra inferior.</li>
      <li>Elige <strong>"Agregar a pantalla de inicio"</strong> para usarla como app nativa.</li>
    </ol>
  </section>
</main>
`;

export function createView({ CORE_CATEGORIES, EMOJI_CHOICES, analyzeDebt, applyFontScale, computeDistribution, esc, fmtMoney, openDebtSheet, openItemSheet, saveState, setSegmentedIndex, state, syncCurrencyUI }) {
  function renderInlineEmojiPicker() {
    const cur = document.getElementById('inlineCustomEmojiInput').value || '🎯';
    const el = document.getElementById('inlineEmojiPicker');
    el.innerHTML = EMOJI_CHOICES.map(em => `
      <button type="button" data-em="${em}" class="pressable"
        style="width:2.25rem;height:2.25rem;border-radius:0.6875rem;font-size:1.125rem;border:${cur === em ? '2px solid var(--ios-blue)' : '1px solid var(--glass-border-soft)'};background:var(--fill-soft);display:inline-flex;align-items:center;justify-content:center;">
        ${em}
      </button>
    `).join('');
    el.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        document.getElementById('inlineCustomEmojiInput').value = b.dataset.em;
        renderInlineEmojiPicker();
      });
    });
  }

  function renderSettingsView() {
    const dist = computeDistribution();
    syncCurrencyUI();
    applyFontScale();
    renderInlineEmojiPicker();

    const pNameEl = document.getElementById('profileNameInput');
    const pAgeEl = document.getElementById('profileAgeInput');
    const pGoalEl = document.getElementById('profileGoalSelect');
    if (document.activeElement !== pNameEl) pNameEl.value = state.profile.name;
    if (document.activeElement !== pAgeEl) pAgeEl.value = state.profile.age;
    if (document.activeElement !== pGoalEl) pGoalEl.value = state.profile.goal;

    const riskIdx = state.profile.risk === 'conservative' ? 0 : (state.profile.risk === 'aggressive' ? 2 : 1);
    setSegmentedIndex(document.getElementById('profileRiskControl'), riskIdx);

    const nm = state.profile.name.trim();
    const riskLabel = state.profile.risk === 'conservative' ? 'Conservador' : (state.profile.risk === 'aggressive' ? 'Crecimiento' : 'Moderado');
    document.getElementById('settingsProfileName').textContent = nm ? `${nm}${state.profile.age ? ' · ' + state.profile.age + ' años' : ''}` : 'Tu Perfil';
    document.getElementById('settingsProfileSub').textContent = `Riesgo: ${riskLabel} · ${state.goals.length} metas · ${state.debts.length} deudas`;

    const dEl = document.getElementById('settingsDebtsList');
    dEl.innerHTML = state.debts.length === 0
      ? `<p class="txt-sec" style="font-size:0.8125rem;margin:0;">Sin deudas registradas (0). Toca "+ Agregar" para crear una.</p>`
      : state.debts.map(d => {
          const info = analyzeDebt(d);
          return `
            <div class="flex items-center justify-between gap-8" style="padding:0.625rem 0.75rem;border-radius:0.875rem;background:var(--fill-soft);">
              <div class="min-w-0">
                <p class="truncate" style="font-size:0.875rem;font-weight:800;margin:0;${d.active ? '' : 'text-decoration:line-through;opacity:.55;'}">${esc(d.name)}</p>
                <p class="txt-sec" style="font-size:0.71875rem;margin:0.125rem 0 0;">Cuota ${fmtMoney(d.amount)}/mes · Saldo ${fmtMoney(info.bal)} · ${info.apr === null ? 'Tasa pendiente' : info.apr + '%'}</p>
              </div>
              <button type="button" class="mini-pill-btn set-edit-debt shrink-0" data-id="${d.id}">Editar</button>
            </div>
          `;
        }).join('');

    dEl.querySelectorAll('.set-edit-debt').forEach(b => b.addEventListener('click', () => openDebtSheet(b.dataset.id)));

    function buildModeRow(type, id, emoji, name, cfg) {
      const idx = cfg.mode === 'fixed' ? 0 : (cfg.mode === 'variable' ? 1 : 2);
      const pct = (dist.normalizedShare[id] || 0).toFixed(0);
      const rightTxt = cfg.mode === 'fixed' ? fmtMoney(cfg.fixedAmount) : (cfg.mode === 'variable' ? `${pct}% Auto` : 'No uso');
      return `
        <div class="flex flex-col gap-6">
          <div class="flex items-center justify-between gap-8">
            <div class="flex items-center gap-8 min-w-0">
              <span style="font-size:1.0625rem;">${emoji}</span>
              <span class="truncate" style="font-size:0.875rem;font-weight:700;">${esc(name)}</span>
            </div>
            <button type="button" class="mini-pill-btn set-open-item shrink-0" data-type="${type}" data-id="${id}">${rightTxt}</button>
          </div>
          <div class="segmented cols-3 compact" data-index="${idx}">
            <div class="segmented-thumb"></div>
            <button type="button" class="segmented-btn set-mode-btn ${idx === 0 ? 'is-active' : ''}" data-type="${type}" data-id="${id}" data-mode="fixed">🔒 Fijo</button>
            <button type="button" class="segmented-btn set-mode-btn ${idx === 1 ? 'is-active' : ''}" data-type="${type}" data-id="${id}" data-mode="variable">⚡ Auto</button>
            <button type="button" class="segmented-btn set-mode-btn ${idx === 2 ? 'is-active' : ''}" data-type="${type}" data-id="${id}" data-mode="unused">🚫 No uso</button>
          </div>
        </div>
      `;
    }

    document.getElementById('settingsCoreList').innerHTML = CORE_CATEGORIES.map(c => buildModeRow('core', c.key, c.emoji, c.name, state.core[c.key])).join('');
    document.getElementById('settingsServicesList').innerHTML = state.services.map(s => buildModeRow('service', s.id, s.emoji, s.name, s)).join('');
    document.getElementById('settingsFixedTotal').textContent = fmtMoney(dist.totalFixedMonthly);

    document.querySelectorAll('.set-mode-btn').forEach(b => {
      b.addEventListener('click', () => {
        const { type, id, mode } = b.dataset;
        if (type === 'core') state.core[id].mode = mode;
        else {
          const s = state.services.find(x => x.id === id);
          if (s) s.mode = mode;
        }
        saveState();
        renderSettingsView();
      });
    });

    document.querySelectorAll('.set-open-item').forEach(b => {
      b.addEventListener('click', () => openItemSheet(b.dataset.type, b.dataset.id));
    });
  }

  return { renderSettingsView, renderInlineEmojiPicker };
}
