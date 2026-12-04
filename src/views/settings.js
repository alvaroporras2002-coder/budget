import { themes, wallpaperCount } from '../components/appearance.js';
import { paymentReminder } from '../domain/commitments.js';
import { icon, iconChoices, savedIconName } from '../components/icons.js';

export const sections = {
  profile: { label: 'Perfil', icon: 'person' },
  calendar: { label: 'Calendario de cobros', icon: 'calendar' },
  categories: { label: 'Categorías y deudas', icon: 'layers' },
  appearance: { label: 'Apariencia', icon: 'appearance' },
  data: { label: 'Datos', icon: 'data' }
};

export const markup = `
<main id="view-settings" class="tab-view">

  <div id="settingsMenu">
    <button type="button" data-settings-section="profile" class="glass-card settings-profile">
      <span class="profile-avatar">${icon('person')}</span>
      <span><strong id="settingsProfileName">Tu perfil</strong><small id="settingsProfileCurrency">CRC · Colón costarricense</small></span>
    </button>
    <div class="glass-card row-list">
      ${Object.entries(sections).map(([key, section]) => `
        <button type="button" class="ledger-row settings-row" data-settings-section="${key}">
          ${icon(section.icon)}<span>${section.label}</span>${icon('chevron')}
        </button>
      `).join('')}
      <button id="openAppGuideBtn" type="button" class="ledger-row settings-row">
        ${icon('book')}<span>Cómo funciona</span>${icon('chevron')}
      </button>
    </div>
  </div>

  <div class="settings-section" data-settings-panel="profile" hidden>
    <section class="glass-card p-16">
      <p id="settingsProfileSub" class="txt-sec"></p>
      <button id="settingsCurrencyBtn" type="button" class="btn-secondary mb-10">
        <span id="settingsCurrencyLabel">₡ Colones</span>
      </button>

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
          <option value="balance"> Equilibrio: vivir, disfrutar y ahorrar</option>
          <option value="emergency"> Crear fondo de emergencia sólido</option>
          <option value="invest"> Invertir y hacer crecer mi capital</option>
          <option value="debt"> Salir rápido de deudas e intereses</option>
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

    </div>
    </section>
  </div>

  <div class="settings-section" data-settings-panel="calendar" hidden>
    <section class="glass-card p-16" id="settingsCalendarFields"></section>
  </div>

  <div class="settings-section" data-settings-panel="appearance" hidden>
    <fieldset class="glass-card theme-picker">
      <legend>Paleta de colores</legend>
      <div class="theme-options">
        ${Object.entries(themes).map(([id, name]) => `
          <label class="theme-option">
            <input type="radio" name="colorTheme" value="${id}" />
            <span class="theme-swatch swatch-${id}" aria-hidden="true"></span>
            <span>${name}</span>
          </label>`).join('')}
      </div>
    </fieldset>
    <label class="glass-card wallpaper-picker" for="wallpaperSelect">
      <strong>Fondo iridiscente</strong>
      <select id="wallpaperSelect" class="input-box">
        <option value="0">Según la pantalla</option>
        ${Array.from({ length: wallpaperCount }, (_, index) => `<option value="${index + 1}">Diseño ${index + 1}</option>`).join('')}
      </select>
    </label>
    <section class="glass-card p-16">
      <div class="flex flex-col gap-10">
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
      </div>
      <label class="ios-switch">
        <input id="darkModeToggle" type="checkbox" aria-label="Modo oscuro" />
        <span class="ios-switch-track"></span>
      </label>
    </div>
  </section>

  </div>

  <div class="settings-section" data-settings-panel="categories" hidden>
  <!-- Sección Dedicada: Añadir Otro Gasto Personalizado -->
  <section class="glass-card p-16">
    <div class="text-center mb-10">
      <h2 style="font-size:1rem;font-weight:800;margin:0;">Añadir gasto personalizado</h2>
      <p class="txt-sec" style="font-size:0.75rem;margin:0.2rem 0 0;">Crea cualquier rubro con título, ícono y modo (Fijo, Auto o No uso)</p>
    </div>

    <div class="flex flex-col gap-10">
      <div>
        <div class="flex items-center justify-between mb-6">
          <span class="txt-sec" style="font-size:0.75rem;font-weight:700;">Elige un ícono</span>
          <input id="inlineCustomEmojiInput" type="hidden" value="target" />
        </div>
        <div id="inlineEmojiPicker" class="flex flex-wrap gap-6 justify-center"></div>
      </div>

      <input id="inlineCustomTitle" type="text" maxlength="32" placeholder="Título (ej. Gimnasio, Mascota, Seguro...)" class="input-box" />

      <div id="inlineCustomModeCtrl" class="segmented cols-3 compact" data-index="0">
        <div class="segmented-thumb"></div>
        <button type="button" class="segmented-btn is-active" data-mode="fixed">${icon('lock')} Fijo</button>
        <button type="button" class="segmented-btn" data-mode="variable">${icon('bolt')} Auto %</button>
        <button type="button" class="segmented-btn" data-mode="unused">${icon('ban')} No uso</button>
      </div>

      <div id="inlineCustomFixedWrap">
        <input id="inlineCustomAmount" type="text" inputmode="numeric" aria-label="Monto fijo" placeholder="Monto fijo" class="input-box" />
        <label for="inlineCustomPaymentCadence">Frecuencia de pago</label>
          <select id="inlineCustomPaymentCadence" class="input-box">
            <option value="monthly">Mensual</option><option value="biweekly">Quincenal (dos veces al mes)</option><option value="weekly">Semanal</option>
          </select>
          <label for="inlineCustomPaymentDueDay">Fecha de pago de referencia (opcional)</label>
          <input id="inlineCustomPaymentDueDay" class="input-box" type="date" min="1900-02-01" max="9998-11-30" />
      </div>
      <div id="inlineCustomWeightWrap" class="hidden">
        <label for="inlineCustomWeight">Porcentaje del remanente <output id="inlineCustomWeightValue">5%</output></label>
        <input id="inlineCustomWeight" type="range" min="0" max="100" value="5" class="ios-range" />
        <p class="txt-sec">Los demás sobres automáticos se ajustan para repartir el resto.</p>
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
  <details class="glass-card p-16 compact-section">
    <summary>Categorías Principales</summary>
    <div id="settingsCoreList" class="flex flex-col gap-12"></div>
  </details>

  <!-- Servicios, Suscripciones y Otros Gastos -->
  <details class="glass-card p-16 compact-section">
    <summary>Servicios y Otros Gastos</summary>
    <div id="settingsServicesList" class="flex flex-col gap-12"></div>
  </details>

  <section class="glass-card p-16">
    <div class="flex items-center justify-between gap-8" style="padding:0.625rem 0.75rem;border-radius:0.875rem;background:var(--fill-soft);font-size:0.8125rem;">
      <span class="txt-sec" style="font-weight:600;">Compromisos fijos mensuales:</span>
      <span id="settingsFixedTotal" style="font-weight:900;font-size:0.9375rem;">₡0</span>
    </div>

  </section>
  </div>

  <div class="settings-section" data-settings-panel="data" hidden>
    <section class="glass-card p-16 flex flex-col gap-10">
      <button id="restartOnboardingBtn" type="button" class="btn-glass w-full">Editar configuración inicial</button>
      <button id="exportPaymentCalendarBtn" type="button" class="btn-secondary w-full">Exportar recordatorios al calendario</button>
      <button id="restoreBackupBtn" type="button" class="btn-secondary w-full">Restaurar respaldo</button>
      <input id="restoreBackupFile" type="file" accept=".json,application/json" hidden />
      <button id="exportBackupBtn" type="button" class="btn-secondary w-full">Descargar respaldo</button>
      <button id="clearAllToZeroBtn" type="button" class="btn-secondary txt-red w-full">Borrar todos los datos</button>
    </section>
  </div>
</main>
`;

export function createView({ CORE_CATEGORIES, analyzeDebt, applyFontScale, computeDistribution, esc, fmtMoney, openDebtSheet, openItemSheet, saveState, setSegmentedIndex, state, syncCurrencyUI }) {
  function renderInlineEmojiPicker() {
    const cur = savedIconName(document.getElementById('inlineCustomEmojiInput').value);
    const el = document.getElementById('inlineEmojiPicker');
    el.innerHTML = Object.entries(iconChoices).map(([em, label]) => `
      <button type="button" data-em="${em}" class="pressable" aria-label="${label}" title="${label}" aria-pressed="${cur === em}"
        style="width:2.25rem;height:2.25rem;border-radius:0.6875rem;font-size:1.125rem;border:${cur === em ? '2px solid var(--ios-blue)' : '1px solid var(--glass-border-soft)'};background:var(--fill-soft);display:inline-flex;align-items:center;justify-content:center;">
        ${icon(em)}
      </button>
    `).join('');
    el.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => {
        document.getElementById('inlineCustomEmojiInput').value = b.dataset.em;
        renderInlineEmojiPicker();
        el.querySelector(`[data-em="${b.dataset.em}"]`).focus();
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
    document.getElementById('settingsProfileName').textContent = nm || 'Tu perfil';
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
                ${d.active && d.dueDay ? `<small class="txt-sec">${paymentReminder(d, dist.period)}</small>` : ''}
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
              <span style="font-size:1.0625rem;">${icon(savedIconName(emoji))}</span>
              <span class="truncate" style="font-size:0.875rem;font-weight:700;">${esc(name)}</span>
            </div>
            <button type="button" class="mini-pill-btn set-open-item shrink-0" data-type="${type}" data-id="${id}">${rightTxt}</button>
          </div>
          ${cfg.mode === 'fixed' && cfg.dueDay ? `<small class="txt-sec">${paymentReminder(cfg, dist.period)}</small>` : ''}
          <div class="segmented cols-3 compact" data-index="${idx}">
            <div class="segmented-thumb"></div>
            <button type="button" class="segmented-btn set-mode-btn ${idx === 0 ? 'is-active' : ''}" data-type="${type}" data-id="${id}" data-mode="fixed">${icon('lock')} Fijo</button>
            <button type="button" class="segmented-btn set-mode-btn ${idx === 1 ? 'is-active' : ''}" data-type="${type}" data-id="${id}" data-mode="variable">${icon('bolt')} Auto</button>
            <button type="button" class="segmented-btn set-mode-btn ${idx === 2 ? 'is-active' : ''}" data-type="${type}" data-id="${id}" data-mode="unused">${icon('ban')} No uso</button>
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
        if (type === 'core') {
          state.core[id].mode = mode;
          if (mode !== 'variable') state.core[id].lockedPercent = null;
        }
        else {
          const s = state.services.find(x => x.id === id);
          if (s) {
            s.mode = mode;
            if (mode !== 'variable') s.lockedPercent = null;
          }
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
