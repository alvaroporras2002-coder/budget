import { commitmentDate, paymentCadences, paymentDetails } from '../domain/commitments.js';
import { icon, savedIconName } from './icons.js';
import { formatDate, getPayPeriod, monthlyShare, normalizeSchedule } from '../domain/calendar.js';
import { computeDistribution } from '../domain/budget.js?v=fondo-emergencia';
import { editAmount, fmtMoney } from '../domain/format.js?v=fondo-emergencia';
import { convertReportedIncome, syncIncome } from '../state/pay-periods.js?v=moni-design';
import { CORE_CATEGORIES } from '../state/defaults.js';

const guide = [
  { title: 'Conoce a Bugy', icon: 'savings', copy: 'La misión de MONI es ayudarte a organizar cada cobro: separar lo que debes pagar, repartir lo que queda y ahorrar para lo que te importa.', rows: [] },
  { title: 'Tu presupuesto por cobro', icon: 'budget', copy: 'Primero apartas los fijos. Los sobres automáticos reparten lo que queda. Cambia la frecuencia para ver el ingreso previsto equivalente.', rows: [['Ingreso quincenal', '₡240.000'], ['Fijos por cobro', '₡90.000'], ['Para tus sobres', '₡150.000'], ['Ingreso mensual previsto', '₡480.000']] },
  { title: 'Reparte un ingreso extra', icon: 'coins', copy: 'Al guardar un extra, el reparto elegido pasa a Presupuesto. Con Manual decides cuánto recibe cada sobre.', rows: [['Bono recibido', '₡30.000'], ['Carro', '+₡20.000'], ['Salidas', '+₡10.000']] },
  { title: 'Ahorra para una meta', icon: 'flag', copy: 'Cada meta pendiente tiene su propio sobre. Cuando hay otros sobres automáticos, las metas comparten hasta el 15 % del remanente después de los fijos. La proyección usa tu aporte regular.', rows: [['Carro · saldo pendiente', '₡540.000'], ['Aporte mensual estimado', '₡45.000'], ['Proyección', '12 meses']] },
  { title: 'Encuentra tus pagos', icon: 'clock', copy: 'Marca un sobre cuando esté listo. La app celebra y sigues en Presupuesto. Puedes consultar el registro en Historial → Pagos.', rows: [['Sobre Vivienda', 'Marcar como listo'], ['Presupuesto', 'Sobre listo ✓'], ['Historial → Pagos', 'Pago · Vivienda']] },
  { title: 'Configura tu fondo de emergencia', icon: 'savings', copy: 'En la configuración inicial, indica cuánto tenías reservado y elige una estrategia. La meta usa tres meses de gastos básicos como referencia. Cuando apartes el dinero, marca Ahorro e inversión como listo. MONI suma la parte de emergencias en Metas. Si te equivocaste, desmarca el sobre para retirar ese aporte.', rows: [['Ahorro de este cobro', '₡10,000'], ['Estrategia 80 / 20', '₡8,000 al fondo'], ['Después de marcar como listo', 'Ver avance en Metas']] },
  { title: 'Ajusta tus sobres automáticos', icon: 'layers', copy: 'En Presupuesto, abre un sobre automático para ajustar su porcentaje. Primero se cubren los pagos fijos y los porcentajes fijados. Las metas con porcentaje personalizado toman su parte del remanente libre y los demás sobres automáticos comparten lo que queda. Borra el porcentaje de una meta para volver al cálculo sugerido según su plazo.', rows: [['Remanente libre', '₡20,000'], ['Meta al 25 % del libre', '₡5,000'], ['Otros sobres automáticos', '₡15,000']] },
  { title: 'Personaliza tu app', icon: 'settings', copy: 'En Ajustes puedes cambiar cuándo cobras, editar categorías y deudas, elegir un tema o descargar un respaldo.', rows: [['Calendario de cobros', 'Frecuencia y fechas'], ['Apariencia', 'Claro u oscuro'], ['Datos', 'Descargar respaldo']] }
];

const sceneIcons = [
  [],
  ['wallet', 'layers', 'budget'],
  ['coins', 'layers', 'flag'],
  ['flag', 'savings', 'car'],
  ['check', 'clock', 'calendar'],
  ['wallet', 'savings', 'flag'],
  ['layers', 'budget', 'target'],
  ['settings', 'appearance', 'data']
];

const moneyValue = value => Math.max(0, Number(value) || 0);
const uid = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function createOnboarding({ state, setBodyLocked, esc, applySetup }) {
  const modal = document.getElementById('onboardingModal');
  const content = document.getElementById('obStepContent');
  const next = document.getElementById('obNextBtn');
  const back = document.getElementById('obPrevBtn');
  const skip = document.getElementById('obSkipBtn');
  let draft;
  let stage;
  let step;
  let startedWithGuide;
  let opener;
  let debtEditor = null;
  let creatingGoal = false;
  const openEnvelopes = new Set();
  const shell = document.querySelector('.app-shell');

  function open(stageName) {
    openEnvelopes.clear();
    debtEditor = null;
    creatingGoal = false;
    draft = {
      currency: state.currency, period: state.payFrequency, salary: state.incomeForecast,
      schedule: { ...state.paySchedule },
      core: Object.fromEntries(Object.entries(state.core).map(([id, value]) => [id,
        state.onboardingDone || id === 'savings' ? { ...value } : { ...value, mode: 'unused', lockedPercent: null }
      ])),
      commitments: state.services.map(item => state.onboardingDone ? { ...item } : { ...item, mode: 'unused', lockedPercent: null }),
      debts: state.debts.filter(item => item.active).map(item => ({
        ...item, paymentAmount: item.paymentAmount ?? item.amount, paymentDate: commitmentDate(item),
        paymentCadence: item.paymentCadence || 'monthly'
      })),
      goalName: '', goalTarget: '', goalSaved: '', goalMonths: 12
    };
    const { normalizedShare } = previewDistribution();
    Object.entries(draft.core).forEach(([id, item]) => {
      if (item.mode !== "variable") return;
      item.weight = Math.max(1, Math.min(100, Math.round(normalizedShare[id] ?? item.weight)));
    });
    draft.commitments.forEach(item => {
      if (item.mode !== "variable") return;
      item.weight = Math.max(1, Math.min(100, Math.round(normalizedShare[item.id] ?? item.weight)));
    });
    stage = stageName;
    step = 0;
    startedWithGuide = stageName === 'guide';
    opener = document.activeElement;
    setBodyLocked(true);
    if (shell && !shell.contains(modal)) shell.inert = true;
    modal.classList.add('open');
    render();
  }

  function close() {
    content.querySelector('video')?.pause?.();
    modal.classList.remove('open');
    setBodyLocked(false);
    if (shell && !shell.contains(modal)) shell.inert = false;
    if (opener?.isConnected && !opener.closest('[hidden], .tab-view:not(.active)')) opener.focus();
  }

  function makeSetup() {
    const debts = [
      ...state.debts.filter(item => !draft.debts.some(debt => debt.id === item.id)).map(item => ({ ...item, active: false })),
      ...draft.debts.filter(item => item.name.trim() && moneyValue(item.paymentAmount) > 0).map(item => {
        const { fixedAmount: amount, ...payment } = paymentDetails(item.paymentAmount, item.paymentCadence, item.paymentDate, draft.currency);
        return { ...item, ...payment, name: item.name.trim(), amount, balance: moneyValue(item.balance),
          apr: item.apr === '' || item.apr == null ? null : Number(item.apr), termMonths: Number(item.termMonths) || 12, active: true };
      })
    ];
    const goals = [...state.goals];
    if (draft.goalName.trim() && moneyValue(draft.goalTarget) > 0) {
      goals.push({
        id: 'goal_' + uid(), name: draft.goalName.trim(), emoji: 'target',
        saved: moneyValue(draft.goalSaved), target: moneyValue(draft.goalTarget), months: Number(draft.goalMonths) || 12,
        color: '#0EA5E9'
      });
    }
    return {
      currency: draft.currency, period: draft.period, salary: moneyValue(draft.salary),
      paySchedule: normalizeSchedule(draft.schedule),
      core: Object.fromEntries(Object.entries(draft.core).map(([key, item]) => [key, {
        ...item, ...paymentDetails(item.paymentAmount ?? item.fixedAmount, item.paymentCadence, item.paymentDate ?? item.dueDay, draft.currency), weight: Math.max(1, Number(item.weight) || 1)
      }])),
      services: draft.commitments.filter(item => item.name.trim()).map(item => ({
        ...item, name: item.name.trim(),
        ...paymentDetails(item.paymentAmount ?? item.fixedAmount, item.paymentCadence, item.paymentDate ?? item.dueDay, draft.currency)
      })), debts, goals
    };
  }

  function previewDistribution() {
    const preview = { ...state, ...makeSetup(), connectedExtra: null, history: [], incomeByFrequency: {} };
    preview.incomeSource = { frequency: preview.period, amount: preview.salary };
    syncIncome(preview);
    preview.period = 'monthly';
    preview.salary = preview.incomeByFrequency.monthly;
    return computeDistribution(preview, getPayPeriod('monthly', preview.paySchedule));
  }

  function autoItems() {
    return [...Object.values(draft.core), ...draft.commitments].filter(item => item.mode === 'variable');
  }

  function lockedTotal() {
    return autoItems().reduce((sum, item) => sum + (item.lockedPercent || 0), 0);
  }

  function setupPage() {
    const field = (label, id, value, type = 'number', constraints = '') =>
      `<label>${label}<input class="input-box" name="${id}" type="${type}" value="${esc(String(value ?? ''))}" ${constraints} /></label>`;
    const money = (label, id, value) => field(label, id,
      value === '' || value == null ? '' : Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 }),
      'text', `data-money inputmode="${draft.currency === 'USD' ? 'decimal' : 'numeric'}"`);
    const options = (label, id, current, values, disabled = false) =>
      `<label>${label}<select class="input-box" name="${id}" ${disabled ? 'disabled' : ''}>${Object.entries(values).map(([key, value]) =>
        `<option value="${key}" ${String(current) === key ? 'selected' : ''}>${value}</option>`).join('')}</select></label>`;
    const modes = { variable: 'Automático', fixed: 'Fijo', unused: 'No uso' };
    if (step === 0) {
      const anchored = draft.period === 'weekly' || (draft.period === 'biweekly' && draft.schedule.fortnightMode !== 'semimonthly');
      return [
        '¿Cómo cobras?', '',
        options('Moneda', 'currency', draft.currency, { CRC: 'Colones (₡)', USD: 'Dólares ($)' }, state.onboardingDone) +
        options('Frecuencia', 'period', draft.period, { monthly: 'Mensual', biweekly: 'Quincenal', weekly: 'Semanal' }) +
        (draft.period === 'monthly' ? options('Día de cobro', 'schedule.monthlyDay', draft.schedule.monthlyDay,
          Object.fromEntries(Array.from({length: 31}, (_, index) => [index + 1, index === 30 ? 'Último día del mes' : 'Día ' + (index + 1)]))) : '') +
        (draft.period === 'biweekly' ? options('Calendario quincenal', 'schedule.fortnightMode', draft.schedule.fortnightMode,
          { semimonthly: '15 y último día del mes', every14: 'Cada 14 días', every15: 'Cada 15 días' }) : '') +
        (anchored ? field('Fecha de un cobro', `schedule.${draft.period === 'weekly' ? 'weeklyAnchor' : 'fortnightAnchor'}`,
          draft.period === 'weekly' ? draft.schedule.weeklyAnchor : draft.schedule.fortnightAnchor, 'date', 'required min="1900-02-01" max="9998-11-30"') : '') +
        money('Ingreso estimado por cobro (opcional)', 'salary', draft.salary || '') +
        `<p class="design-equivalent">${icon('calendar')} Próximo cobro · ${formatDate(getPayPeriod(draft.period, normalizeSchedule(draft.schedule)).next)}</p>`
      ];
    }
    if (step === 1) {
      const fixed = (key, item) =>
        money('Monto fijo por pago', key + '.paymentAmount', item.paymentAmount ?? item.fixedAmount ?? '') +
        options('Frecuencia de pago', key + '.paymentCadence', item.paymentCadence || 'monthly', paymentCadences) +
        field('Fecha de pago (opcional)', key + '.paymentDate', commitmentDate(item), 'date', 'min="1900-02-01" max="9998-11-30"');
      const envelope = (name, key, item, id, custom = false) => {
        const locked = item.lockedPercent > 0;
        const exhausted = !locked && lockedTotal() === 100;
        const percent = item.lockedPercent || item.weight;
        const status = item.mode === 'fixed' ? 'Pago fijo' : item.mode === 'variable' ? (locked ? 'Fijado · ' + percent + '%' : 'Automático') : 'Sin activar';
        return `<details class="ob-envelope" data-envelope="${esc(id)}" ${openEnvelopes.has(id) ? 'open' : ''}>
          <summary><span>${name}</span><small>${status} ›</small></summary>
          <div class="ob-envelope-fields">
          ${custom ? field('Nombre del gasto', key + '.name', item.name, 'text', 'maxlength="32" required') : ''}
          ${options('Tipo de sobre', key + '.mode', item.mode, modes)}
          ${item.mode === 'fixed' ? fixed(key, item) : item.mode === 'variable'
            ? `<label>Porcentaje deseado <output data-share-for="${esc(id)}">${percent}%</output>
                <input class="ios-range" type="range" min="1" max="100" step="1"
                  data-share="${esc(id)}" name="${key}.weight" value="${percent}" ${locked || exhausted ? 'disabled' : ''} />
              </label>
              <button type="button" class="btn-secondary" name="${key}.lock" data-lock-share="${key}"
                aria-pressed="${locked}" ${exhausted ? 'disabled' : ''}>${locked ? 'Liberar %' : 'Fijar %'}</button>
              ${exhausted ? '<p class="txt-red">Libera % para poder continuar.</p>' : ''}` : ''}
          </div>
        </details>`;
      };
      const rows = [
        ...CORE_CATEGORIES.map(item => ({ item: draft.core[item.key], id: item.key, key: 'core.' + item.key, name: item.name, emoji: item.emoji })),
        ...draft.commitments.map((item, index) => ({ item, id: item.id, key: 'commitments.' + index, name: item.name, emoji: item.emoji }))
      ];
      const inactive = rows.filter(row => row.id !== 'savings' && row.item.mode === 'unused' && !row.item.custom);
      const active = rows.filter(row => !inactive.includes(row));
      const customFirst = [...active.filter(row => row.id === 'savings'), ...active.filter(row => row.item.custom).reverse(),
        ...active.filter(row => row.id !== 'savings' && !row.item.custom)];
      const card = row => envelope(`${icon(savedIconName(row.emoji))} ${esc(row.name || 'Nuevo gasto')}`, row.key, row.item, row.id, row.item.custom);
      return [
        '¿En qué gastas cada mes?',
        'Agrega los pagos que ya conoces. Usa Pago fijo si conoces el monto y Automático si quieres repartir lo que quede. Toca un sobre para ajustar su configuración.',
        `<section class="ob-expense-start">
          <button type="button" class="btn-primary" data-add-commitment>+ Agregar gasto</button>
          ${inactive.length ? `<small>Gastos frecuentes</small><div class="ob-expense-shortcuts">
            ${inactive.map(row => `<button type="button" class="btn-secondary" data-ob-quick="${esc(row.key)}" data-envelope-id="${esc(row.id)}">+ ${esc(row.name)}</button>`).join('')}
          </div>` : ''}
        </section>
        <h3 class="ob-envelope-title">Tus sobres (${active.length})</h3>
        ${customFirst.map(card).join('') || '<p class="design-equivalent">Todavía no tienes sobres. Puedes agregarlos ahora o después.</p>'}
        `
      ];
    }
    if (step === 2) {
      if (!debtEditor) return [
        'Mis deudas', '',
        (draft.debts.length ? `<div class="glass-card row-list">${draft.debts.map((item, index) =>
          `<button type="button" class="ledger-row settings-row" data-edit-debt="${index}">${icon('wallet')}<span>${esc(item.name)}
            <small>Cuota ${fmtMoney(item.paymentAmount, draft.currency)} · ${paymentCadences[item.paymentCadence]}</small></span>${icon('chevron')}</button>`).join('')}</div>`
          : `<div class="design-onboarding-empty"><span class="design-empty-icon">${icon('wallet')}</span>
            <h3>Aún no hay deudas</h3><p class="txt-sec">Agrega una cuota para calcular cuánto reservar.</p></div>`) +
        `<button type="button" class="btn-secondary" data-add-debt>${draft.debts.length ? 'Añadir otra deuda' : 'Añadir deuda'}</button>`
      ];
      const { index } = debtEditor;
      const item = draft.debts[index];
      const key = 'debts.' + index;
      return [
        debtEditor.previous ? 'Editar deuda' : 'Añadir deuda', '',
        field('Nombre', key + '.name', item.name, 'text', 'required maxlength="48"') +
        money('Saldo pendiente', key + '.balance', item.balance) +
        money('Cuota', key + '.paymentAmount', item.paymentAmount) +
        options('Frecuencia de la cuota', key + '.paymentCadence', item.paymentCadence, paymentCadences) +
        '<div id="obDebtReserve" class="design-equivalent" aria-live="polite" hidden></div>' +
        `<details class="glass-card design-ob-optional"><summary>Detalles opcionales</summary>
          ${field('Vencimiento', key + '.paymentDate', item.paymentDate, 'date')}
          ${field('Tasa anual %', key + '.apr', item.apr, 'number', 'min="0" max="120" step="0.01"')}
          ${field('Plazo en meses', key + '.termMonths', item.termMonths, 'number', 'min="1" max="360"')}
        </details>` +
        (debtEditor.previous ? `<button type="button" class="btn-secondary txt-red" data-remove-debt="${index}">Quitar deuda</button>` : '')
      ];
    }
    if (step === 3) return [
      'Prepara tu fondo de emergencia',
      'Este fondo te ayuda a cubrir gastos imprevistos. Si ya tenías dinero separado, registra cuánto. Si vas a empezar desde cero, deja el campo en blanco.',
      money('Saldo inicial del fondo (opcional)', 'core.savings.emergencyBalance', draft.core.savings.emergencyBalance ?? '') +
      options('Cómo repartir tus próximos aportes', 'core.savings.savingsStrategy', draft.core.savings.savingsStrategy || 'balanced', {
        balanced: '80 % emergencias · 20 % inversión',
        emergency: 'Completar el fondo primero'
      }) +
      '<p class="design-equivalent">MONI muestra el fondo en Metas. Los nuevos aportes se suman al marcar Ahorro e inversión como listo. El saldo inicial se registra una sola vez, separado de esos aportes.</p>'
    ];
    if (step === 4) return [
      '¿Tienes una meta?', 'Separa dinero para algo que te importa.',
      creatingGoal
        ? field('Nombre de la meta', 'goalName', draft.goalName, 'text', 'required maxlength="34"') +
          money('Monto objetivo', 'goalTarget', draft.goalTarget) +
          money('Ya ahorrado (opcional)', 'goalSaved', draft.goalSaved) +
          field('Plazo deseado en meses (opcional)', 'goalMonths', draft.goalMonths, 'number', 'min="1" max="240"')
        : `<div class="design-onboarding-empty"><span class="design-empty-icon">${icon('target')}</span></div>
          <button type="button" class="btn-primary" data-create-goal>Crear una meta</button>`
    ];

  }

  function renderDebtReserve() {
    if (!debtEditor) return;
    const output = document.getElementById('obDebtReserve');
    const item = draft.debts[debtEditor.index];
    const payment = paymentDetails(item.paymentAmount, item.paymentCadence, item.paymentDate, draft.currency);
    const period = getPayPeriod(draft.period, normalizeSchedule(draft.schedule));
    output.hidden = !payment.fixedAmount;
    output.textContent = `Reserva por cobro · ${fmtMoney(monthlyShare(payment.fixedAmount, period, draft.currency), draft.currency)}`;
  }

  function render(fieldName) {
    const previousScroll = content.scrollTop;
    content.querySelector('video')?.pause?.();
    const inGuide = stage === 'guide';
    modal.classList.toggle('design-setup-mode', !inGuide);
    const setupSteps = 5;
    const totalSteps = setupSteps + (startedWithGuide ? guide.length : 0);
    const position = step + 1 + (!inGuide && startedWithGuide ? guide.length : 0);
    document.getElementById('obStepCounter').textContent = `Paso ${position} de ${totalSteps}`;
    document.getElementById('obProgressFill').style.width = `${position * 100 / totalSteps}%`;
    back.classList.toggle('hidden', position === 1);
    skip.hidden = !state.onboardingDone && (inGuide || step !== 0);
    skip.textContent = state.onboardingDone ? 'Cerrar' : 'Más tarde';
    const deferGoal = !inGuide && step === 4 && !creatingGoal;
    next.classList.toggle('btn-primary', !deferGoal);
    next.classList.toggle('btn-secondary', deferGoal);
    next.textContent = inGuide ? 'Siguiente' : step === 2 && debtEditor ? 'Guardar deuda'
      : step === 2 && !draft.debts.length ? 'Continuar sin deudas'
      : step === 4 ? (creatingGoal ? 'Guardar meta y empezar' : 'Ahora no') : 'Continuar';
    const scene = guide[inGuide ? step : step + 1];
    const isBugy = inGuide && step === 0;
    const [title, copy, body] = isBugy ? [
      scene.title, '', `<video class="ob-bugy-video" autoplay loop playsinline preload="auto"
        disablepictureinpicture disableremoteplayback aria-label="Bugy, la mascota de MONI">
        <source src="./assets/bugy-intro.mp4?v=7" type="video/mp4" />
      </video><button type="button" class="btn-secondary ob-bugy-sound" hidden>Activar sonido</button><p class="ob-bugy-mission txt-sec">${scene.copy}</p>`
    ] : inGuide ? [
      scene.title, scene.copy, `
      <div class="ob-scene" aria-hidden="true">
        ${sceneIcons[step].map((name, index) =>
          `<span class="ob-scene-node" style="--step:${index}">${icon(name)}</span>`).join('')}
      </div>
      <ul class="ob-demo ob-demo-animated" ${step === 3 ? 'aria-live="polite"' : ''}>${scene.rows.map(([label, value], idx) =>
        `<li style="--step:${idx}"><span>${label}</span><strong>${value}</strong></li>`).join('')}</ul>`
    ] : setupPage();
    content.innerHTML = `
      <div class="ob-intro">
        ${isBugy || !inGuide ? '' : icon(scene.icon)}
        <h2 tabindex="-1">${title}</h2>
        ${copy ? `<p class="txt-sec">${copy}</p>` : ''}
      </div>
      ${inGuide ? body : `<form id="obSetupForm" class="ob-fields">${body}<p id="obError" class="txt-red" role="alert" hidden></p></form>`}`;
    renderDebtReserve();
    const video = content.querySelector('video');
    if (video) {
      const sound = content.querySelector('.ob-bugy-sound');
      sound.addEventListener('click', async () => {
        video.muted = false;
        try {
          await video.play();
          sound.hidden = true;
        } catch {
          video.muted = true;
          video.play?.()?.catch(() => {});
        }
      });
      video.play?.()?.catch(() => {
        if (!video.isConnected) return;
        video.muted = true;
        sound.hidden = false;
        video.play?.()?.catch(() => {});
      });
    }
    if (inGuide && step === 3) {
      content.insertAdjacentHTML('beforeend', '<button type="button" class="btn-secondary" data-try-goal aria-pressed="false">Probar con otro aporte</button>');
    }
    if (fieldName) {
      [...content.querySelectorAll('[name]')].find(el => el.name === fieldName)?.focus({ preventScroll: true });
      content.scrollTop = previousScroll;
    } else {
      content.scrollTop = 0;
      content.querySelector('h2').focus({ preventScroll: true });
    }
  }

  function updateField(event) {
    const field = event.target;
    const envelope = field.closest('details[data-envelope]');
    if (envelope?.open) openEnvelopes.add(envelope.dataset.envelope);
    const { name, value, checked } = field;
    if (!name) return;
    const discrete = field.tagName === 'SELECT' || field.type === 'checkbox';
    if (discrete !== (event.type === 'change')) return;
    const parts = name.split('.');
    const key = parts.pop();
    const target = parts.reduce((item, part) => item[part], draft);
    const id = field.dataset.share;
    if (id) {
      target.weight = Number(value);
      field.setAttribute('aria-valuetext', value + '%');
      const output = field.parentElement.querySelector('output');
      output.textContent = value + '%';
      return;
    }
    if (field.hasAttribute('data-money')) {
      const amount = editAmount(field, draft.currency);
      field.setCustomValidity(amount === null ? 'Ingresa un monto válido.' : '');
      if (amount !== null) target[key] = field.value ? amount : '';
      renderDebtReserve();
      return;
    }
    target[key] = name === 'hasDebt' ? checked : name === 'schedule.monthlyDay' ? Number(value) : value;
    if (key === 'mode' && value !== 'variable') target.lockedPercent = null;
    if (name === 'period' && state.onboardingDone) {
      draft.salary = convertReportedIncome(state, { frequency: state.payFrequency, amount: state.incomeForecast }, draft.period);
    }
    if (name === 'period' || name === 'schedule.monthlyDay' || name === 'schedule.fortnightMode' || key === 'mode') render(name);
    else if (name === 'schedule.weeklyAnchor' || name === 'schedule.fortnightAnchor') {
      const preview = content.querySelector('.design-equivalent');
      if (preview && field.validity.valid && field.value) preview.textContent = 'Próximo cobro · ' + formatDate(getPayPeriod(draft.period, normalizeSchedule(draft.schedule)).next);
    } else renderDebtReserve();
  }
  content.addEventListener('toggle', event => {
    const id = event.target.dataset.envelope;
    if (!id || !content.contains(event.target)) return;
    if (event.target.open) openEnvelopes.add(id);
    else openEnvelopes.delete(id);
  }, true);
  content.addEventListener('invalid', event => {
    const envelope = event.target.closest('.ob-envelope');
    if (envelope) envelope.open = true;
  }, true);
  content.addEventListener('input', updateField);
  content.addEventListener('change', updateField);

  content.addEventListener('click', event => {
    if (event.target.closest('[data-add-debt]')) {
      debtEditor = { index: draft.debts.length };
      draft.debts.push({ id: 'debt_' + uid(), name: '', balance: '', paymentAmount: '', paymentCadence: 'monthly' });
      render(`debts.${debtEditor.index}.name`);
      return;
    }
    const editDebt = event.target.closest('[data-edit-debt]');
    if (editDebt) {
      const index = Number(editDebt.dataset.editDebt);
      debtEditor = { index, previous: { ...draft.debts[index] } };
      render(`debts.${index}.name`);
      return;
    }
    const removeDebt = event.target.closest('[data-remove-debt]');
    if (removeDebt) { draft.debts.splice(Number(removeDebt.dataset.removeDebt), 1); debtEditor = null; render(); return; }
    if (event.target.closest('[data-create-goal]')) { creatingGoal = true; render('goalName'); return; }
    const lock = event.target.closest('[data-lock-share]');
    if (lock) {
      const item = lock.dataset.lockShare.split('.').reduce((value, part) => value[part], draft);
      if (item.lockedPercent) item.lockedPercent = null;
      else if (lockedTotal() + item.weight > 100) {
        const hint = lock.parentElement.querySelector('[role="alert"]') || document.createElement('p');
        hint.setAttribute('role', 'alert');
        hint.className = 'txt-red';
        hint.textContent = `Solo queda ${100 - lockedTotal()}%. Baja este porcentaje o libera % en otro sobre.`;
        lock.after(hint);
        return;
      } else item.lockedPercent = item.weight;
      render(lock.name);
      return;
    }
    const demo = event.target.closest('[data-try-goal]');
    if (demo) {
      const changed = demo.getAttribute('aria-pressed') === 'true';
      const rows = content.querySelectorAll('.ob-demo strong');
      rows[1].textContent = changed ? '₡45.000' : '₡30.000';
      rows[2].textContent = changed ? '12 meses' : '18 meses';
      demo.setAttribute('aria-pressed', String(!changed));
      if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        [rows[1], rows[2]].forEach((row, index) => row.animate?.(
          [{ transform: 'translateY(.35rem)', opacity: .45 }, { transform: 'translateY(0)', opacity: 1 }],
          { duration: 320, delay: index * 90, easing: 'ease-out' }
        ));
      }
      return;
    }
    const quick = event.target.closest('[data-ob-quick]');
    if (quick) {
      const key = quick.dataset.obQuick;
      const [group, index] = key.split('.');
      draft[group][index].mode = 'fixed';
      openEnvelopes.add(quick.dataset.envelopeId);
      render(key + '.paymentAmount');
      document.activeElement?.scrollIntoView?.({ block: 'nearest' });
      return;
    }
    if (!event.target.closest('[data-add-commitment]')) return;
    const id = 'srv_' + uid();
    openEnvelopes.add(id);
    draft.commitments.push({ id, name: '', emoji: 'wallet', color: '#5856D6', mode: 'fixed', fixedAmount: 0, weight: 4, custom: true });
    render(`commitments.${draft.commitments.length - 1}.name`);
    document.activeElement?.scrollIntoView?.({ block: 'nearest' });
  });
  content.addEventListener('submit', event => { event.preventDefault(); next.click(); });

  next.addEventListener('click', () => {
    if (stage === 'setup') {
      const form = document.getElementById('obSetupForm');
      if (form.reportValidity && !form.reportValidity()) return;
      if (step === 1) {
        if (lockedTotal() === 100 && autoItems().some(item => !item.lockedPercent)) {
            const error = document.getElementById('obError');
          error.textContent = 'Libera % para poder continuar o cambia a No uso los sobres automáticos que no necesitan asignación.';
          error.hidden = false;
          error.scrollIntoView?.({ block: 'nearest' });
          return;
        }
        const names = [...CORE_CATEGORIES.map(item => item.name), ...draft.commitments.filter(item => !item.custom).map(item => item.name)];
        const normalize = name => name.trim().toLocaleLowerCase('es-CR');
        const used = new Set(names.map(normalize));
        const existing = new Set(state.services.map(item => item.id));
        for (const item of draft.commitments.filter(item => item.custom)) {
          const name = normalize(item.name);
          if (used.has(name) && !existing.has(item.id)) {
            const error = document.getElementById('obError');
            error.textContent = `Ya tienes un sobre llamado «${item.name.trim()}». Ajusta ese sobre o elige otro nombre.`;
            error.hidden = false;
            return;
          }
          used.add(name);
        }
      }
      if (step === 2 && debtEditor) {
        const item = draft.debts[debtEditor.index];
        if (!item.name.trim() || item.balance == null || item.balance === '' || moneyValue(item.paymentAmount) <= 0) {
        const error = document.getElementById('obError');
          error.textContent = 'Completa el nombre, el saldo pendiente y una cuota mayor que cero.';
          error.hidden = false;
          error.scrollIntoView({ block: 'nearest' });
          return;
        }
        debtEditor = null;
        render();
        return;
      }
      const goalStarted = draft.goalName.trim() || moneyValue(draft.goalTarget) || moneyValue(draft.goalSaved);
      if (step === 4 && (goalStarted || creatingGoal) && (!draft.goalName.trim() || moneyValue(draft.goalTarget) <= 0 ||
          moneyValue(draft.goalSaved) > moneyValue(draft.goalTarget))) {
        const error = document.getElementById('obError');
        error.textContent = 'Completa el nombre y el monto objetivo. El ahorro inicial debe ser igual o menor que el objetivo.';
        error.hidden = false;
        return;
      }
      if (step === 4) {
        if (applySetup(makeSetup())) close();
        else {
          const error = document.getElementById('obError');
          error.textContent = 'No se pudo guardar la configuración. Vuelve a intentar.';
          error.hidden = false;
        }
        return;
      }
    } else if (step === guide.length - 1) {
      stage = 'setup'; step = 0; render();
      return;
    }
    step++;
    render();
  });
  back.addEventListener('click', () => {
    if (debtEditor) {
      if (debtEditor.previous) draft.debts[debtEditor.index] = debtEditor.previous;
      else draft.debts.splice(debtEditor.index, 1);
      debtEditor = null;
      render();
      return;
    }
    if (stage === 'setup' && step === 4 && creatingGoal) {
      creatingGoal = false;
      Object.assign(draft, { goalName: '', goalTarget: '', goalSaved: '', goalMonths: 12 });
      render();
      return;
    }
    if (step > 0) step--;
    else if (stage === 'setup' && startedWithGuide) {
      stage = 'guide';
      step = guide.length - 1;
    } else return;
    render();
  });
  skip.addEventListener('click', () => {
    if (state.onboardingDone) close();
    else if (stage === 'setup' && step === 0 && applySetup(makeSetup())) close();
  });

  return {
    openOnboarding: () => open('setup'),
    openGuide: () => open('guide')
  };
}
