import { themes } from '../components/appearance.js';
import { formatDate, getPayPeriod, monthlyShare, todayDate } from '../domain/calendar.js';
import { nextPaymentDate, paymentReminder } from '../domain/commitments.js';
import { icon, iconChoices, savedIconName } from '../components/icons.js';
import { calendarFields } from '../components/pay-calendar.js?v=moni-design';

export const sections = {
  profile: { label: 'Perfil', icon: 'person' },
  calendar: { label: 'Calendario de cobros', icon: 'calendar' },
  categories: { label: 'Sobres y deudas', icon: 'layers' },
  appearance: { label: 'Apariencia', icon: 'appearance' },
  data: { label: 'Datos y respaldos', icon: 'data' }
};

const setupGroups = [
  ['Presupuesto', ['calendar', 'categories']],
  ['Preferencias', ['appearance']],
  ['Ayuda y datos', ['data', 'guide']]
];

export const markup = `
<main id="view-settings" class="tab-view">

  <div id="settingsMenu">
    <button type="button" data-settings-section="profile" class="glass-card settings-profile">
      <span class="profile-avatar">${icon('person')}</span>
      <span><strong id="settingsProfileName">Tu perfil</strong><small id="settingsProfileCurrency">CRC · Colón costarricense</small></span>
      ${icon('chevron')}
    </button>
    ${setupGroups.map(([title, keys]) => `
      <section class="design-settings-group">
        <h2>${title}</h2>
        <div class="glass-card row-list">
          ${keys.map(key => key === 'guide' ? `<button id="openAppGuideBtn" type="button" class="ledger-row settings-row">
            ${icon('book')}<span>Recorrido guiado</span>${icon('chevron')}
          </button>` : `<button type="button" class="ledger-row settings-row" data-settings-section="${key}">
            ${icon(sections[key].icon)}<span>${sections[key].label}</span>
            <small id="settingsPreview-${key}"></small>${icon('chevron')}
          </button>`).join('')}
        </div>
      </section>`).join('')}
  </div>

  <div class="settings-section" data-settings-panel="profile" hidden>
    <section class="glass-card p-16">
      <h2>Moneda</h2>
      <button id="settingsCurrencyBtn" type="button" class="category-row">
        <span id="settingsCurrencyLabel">₡ Colones</span>
        ${icon('chevron')}
      </button>
    </section>
    <section class="glass-card p-16 design-profile-fields">
      <h2>Información personal</h2>
      <div class="design-profile-fields">
        <div>
          <label for="profileNameInput" class="txt-sec" style="font-size:0.71875rem;font-weight:700;display:block;margin-bottom:0.25rem;">Nombre</label>
          <input id="profileNameInput" type="text" maxlength="28" placeholder="Tu nombre" class="input-box" />
        </div>
        <div>
          <label for="profileAgeInput" class="txt-sec" style="font-size:0.71875rem;font-weight:700;display:block;margin-bottom:0.25rem;">Edad (opcional)</label>
          <input id="profileAgeInput" type="number" min="15" max="99" placeholder="Ej. 25" class="input-box" />
        </div>
      </div>
    </section>
    <section class="glass-card p-16 design-profile-fields">
      <h2>Preferencias</h2>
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
      <p class="txt-sec">Tu preferencia de riesgo se guarda en el perfil. Puedes elegir la tasa de cada simulación en Inversión.</p>
    </section>
  </div>

  <div class="settings-section" data-settings-panel="calendar" hidden>
    <section class="balance-hero design-next-pay-hero"><span>Próximo cobro</span><strong id="settingsNextPay"></strong><small>Fecha programada</small></section>
    <section class="glass-card p-16"><h2>Cómo cobras</h2>${calendarFields}</section>
    <div class="design-equivalent"><span>Reserva estimada por cobro</span><strong id="settingsPayReserve"></strong></div>
    <section class="glass-card p-16" id="settingsUpcomingPayments"></section>
  </div>

  <div class="settings-section" data-settings-panel="appearance" hidden>
    <fieldset class="glass-card theme-picker">
      <legend>Tema</legend>
      <div class="theme-options">
        ${Object.entries(themes).map(([id, name]) => `
          <label class="theme-option">
            <input type="radio" name="colorTheme" value="${id}" />
            <span class="theme-preview swatch-${id}" aria-hidden="true"><i></i><i></i><i></i></span>
            <span>${name}</span><span class="theme-tick">${icon('check')}</span>
          </label>`).join('')}
      </div>
    </fieldset>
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

    <h2>Modo</h2>
    <div class="design-switch" role="group" aria-label="Modo de color">
      <button type="button" data-color-mode="system" aria-pressed="false">Sistema</button>
      <button type="button" data-color-mode="light" aria-pressed="false">Claro</button>
      <button type="button" data-color-mode="dark" aria-pressed="false">Oscuro</button>
    </div>
  </section>
  <section class="design-appearance-example" aria-label="Vista previa">
    <h2>Vista previa</h2>
    <div class="balance-hero"><span>Pago reportado</span><strong id="appearanceSampleAmount">₡240.000</strong></div>
    <div class="glass-card ledger-row">${icon('cart')}<span>Alimentación</span>${icon('chevron')}</div>
  </section>
  </div>

  <div class="settings-section" data-settings-panel="categories" hidden>
  <div class="section-row"><h2>Sobres</h2><button type="button" class="text-control" id="settingsAddEnvelopeBtn">Añadir sobre</button></div>
  <div class="glass-card row-list" id="settingsActiveEnvelopeList"></div>
  <details class="glass-card p-16 compact-section" id="settingsInactiveGroup">
    <summary>Ver sobres inactivos</summary>
    <div id="settingsInactiveEnvelopeList"></div>
  </details>
  <dialog class="product-dialog design-envelope-dialog" id="customCategoryForm" aria-labelledby="customCategoryTitle">
    <div class="product-form">
    <header class="dialog-heading"><h2 id="customCategoryTitle">Nuevo sobre</h2>
      <button id="cancelCategoryBtn" type="button" class="icon-control" aria-label="Cerrar">×</button>
    </header>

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
    </div>
  </dialog>

  <!-- Mis Deudas Detalladas -->
  <section class="glass-card p-16">
    <div class="flex items-center justify-between gap-8 mb-10">
      <div>
        <h2>Deudas</h2>
      </div>
      <button id="settingsAddDebtBtn" type="button" class="text-control shrink-0">
        Añadir deuda
      </button>
    </div>
    <div id="settingsDebtsList" class="flex flex-col gap-8"></div>
  </section>

  <section class="glass-card p-16">
    <div class="flex items-center justify-between gap-8" style="padding:0.625rem 0.75rem;border-radius:0.875rem;background:var(--fill-soft);font-size:0.8125rem;">
      <span class="txt-sec" style="font-weight:600;">Compromisos fijos mensuales:</span>
      <span id="settingsFixedTotal" style="font-weight:900;font-size:0.9375rem;">₡0</span>
    </div>

  </section>
  </div>

  <div class="settings-section" data-settings-panel="data" hidden>
    <p class="design-equivalent">Tu presupuesto se guarda en este dispositivo.</p>
    <section class="design-settings-group">
      <h2>Respaldos</h2>
      <p class="txt-sec">Para mover tu presupuesto, exporta el archivo JSON y ábrelo desde Restaurar respaldo en el otro dispositivo.</p>
      <div class="glass-card row-list">
        <p id="lastBackupDate" class="txt-sec"></p>
        <button id="exportBackupBtn" type="button" class="ledger-row settings-row">${icon('data')}<span>Exportar respaldo</span>${icon('chevron')}</button>
        <button id="restoreBackupBtn" type="button" class="ledger-row settings-row">${icon('data')}<span>Restaurar respaldo</span>${icon('chevron')}</button>
        <input id="restoreBackupFile" type="file" accept=".json,application/json" hidden />
      </div>
    </section>
    <section class="design-settings-group">
      <h2>Configuración</h2>
      <div class="glass-card row-list">
        <button id="restartOnboardingBtn" type="button" class="ledger-row settings-row">${icon('settings')}<span>Editar configuración inicial</span>${icon('chevron')}</button>
        <button id="exportPaymentCalendarBtn" type="button" class="ledger-row settings-row">${icon('calendar')}<span>Exportar recordatorios</span>${icon('chevron')}</button>
      </div>
    </section>
    <button id="signOutMoniBtn" type="button" class="btn-secondary" hidden>Cerrar sesión</button>
    <button id="deleteMoniAccountBtn" type="button" class="btn-secondary txt-red" hidden>Eliminar cuenta</button>
    <button id="clearAllToZeroBtn" type="button" class="glass-card ledger-row settings-row txt-red"><span>Borrar datos del dispositivo</span>${icon('chevron')}</button>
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
    document.getElementById('settingsPreview-categories').textContent = `${dist.activeItems.length} sobres · ${dist.activeDebts.length} ${dist.activeDebts.length === 1 ? 'deuda' : 'deudas'}`;
    syncCurrencyUI();
    applyFontScale();
    renderInlineEmojiPicker();

    const upcoming = [...dist.fixedItems, ...state.debts.filter(debt => debt.active)]
      .map(item => ({ name: item.name, date: nextPaymentDate(item), amount: item.paymentAmount ?? item.fixedAmount ?? item.amount }))
      .filter(item => item.date && item.date >= todayDate())
      .sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
    const payPeriod = getPayPeriod(state.payFrequency, state.paySchedule);
    document.getElementById('settingsNextPay').textContent = formatDate(payPeriod.next);
    document.getElementById('settingsPayReserve').textContent = fmtMoney(monthlyShare(dist.totalFixedMonthly, payPeriod, state.currency));
    document.getElementById('settingsPreview-calendar').textContent = { monthly: 'Mensual', biweekly: 'Quincenal', weekly: 'Semanal' }[state.payFrequency];
    document.getElementById('settingsPreview-appearance').textContent = themes[state.colorTheme];
    document.getElementById('settingsUpcomingPayments').innerHTML = `
      <h2>Próximos vencimientos</h2>
      ${upcoming.length ? `<ul>${upcoming.map(item => `<li><span>${esc(item.name)}<small>${formatDate(item.date)}</small></span><strong>${fmtMoney(item.amount)}</strong></li>`).join('')}</ul>`
        : '<p class="txt-sec">Añade fechas de vencimiento a tus compromisos para verlos aquí.</p>'}`;
    const pNameEl = document.getElementById('profileNameInput');
    const pAgeEl = document.getElementById('profileAgeInput');
    const pGoalEl = document.getElementById('profileGoalSelect');
    if (document.activeElement !== pNameEl) pNameEl.value = state.profile.name;
    if (document.activeElement !== pAgeEl) pAgeEl.value = state.profile.age;
    if (document.activeElement !== pGoalEl) pGoalEl.value = state.profile.goal;

    const riskIdx = state.profile.risk === 'conservative' ? 0 : (state.profile.risk === 'aggressive' ? 2 : 1);
    setSegmentedIndex(document.getElementById('profileRiskControl'), riskIdx);

    const nm = state.profile.name.trim();
    document.getElementById('settingsProfileName').textContent = nm || 'Tu perfil';

    const dEl = document.getElementById('settingsDebtsList');
    dEl.innerHTML = state.debts.length === 0
      ? `<p class="txt-sec" style="font-size:0.8125rem;margin:0;">Aún no tienes deudas registradas.</p>`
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
      const pct = (dist.normalizedShare[id] || 0).toFixed(0);
      const rightTxt = cfg.mode === 'fixed' ? `Fijo · ${fmtMoney(cfg.fixedAmount)}/mes` : (cfg.mode === 'variable' ? `${pct} % automático` : 'Inactivo');
      return `
        <div class="flex flex-col gap-6">
          <button type="button" class="category-row set-open-item" data-type="${type}" data-id="${id}">
            <span class="flex items-center gap-8 min-w-0">
              <span style="font-size:1.0625rem;">${icon(savedIconName(emoji))}</span>
              <span class="truncate" style="font-size:0.875rem;font-weight:700;">${esc(name)}</span>
            </span>
            <span class="category-mode">${rightTxt} ›</span>
          </button>
          ${cfg.mode === 'fixed' && cfg.dueDay ? `<small class="txt-sec">${paymentReminder(cfg, dist.period)}</small>` : ''}

        </div>
      `;
    }

    const envelopes = [
      ...CORE_CATEGORIES.map(c => ({ type: 'core', id: c.key, emoji: c.emoji, name: c.name, cfg: state.core[c.key] })),
      ...state.services.map(s => ({ type: 'service', id: s.id, emoji: s.emoji, name: s.name, cfg: s }))
    ];
    const renderRow = ({ type, id, emoji, name, cfg }) => buildModeRow(type, id, emoji, name, cfg);
    const inactive = envelopes.filter(item => item.cfg.mode === 'unused');
    document.getElementById('settingsActiveEnvelopeList').innerHTML = envelopes.filter(item => item.cfg.mode !== 'unused').map(renderRow).join('')
      || '<p class="txt-sec design-list-empty">Aún no hay sobres activos.</p>';
    document.getElementById('settingsInactiveGroup').hidden = !inactive.length;
    document.getElementById('settingsInactiveEnvelopeList').innerHTML = inactive.map(renderRow).join('');
    document.getElementById('settingsFixedTotal').textContent = fmtMoney(dist.totalFixedMonthly);

    document.querySelectorAll('.set-open-item').forEach(b => {
      b.addEventListener('click', () => openItemSheet(b.dataset.type, b.dataset.id));
    });
  }

  return { renderSettingsView, renderInlineEmojiPicker };
}
