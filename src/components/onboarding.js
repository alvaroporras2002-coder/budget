import { commitmentDate, paymentCadences, paymentDetails } from '../domain/commitments.js';
import { icon, savedIconName } from './icons.js';
import { formatDate, getPayPeriod, monthlyShare, normalizeSchedule } from '../domain/calendar.js';
import { computeDistribution } from '../domain/budget.js?v=reparto-manual';
import { editAmount, fmtMoney } from '../domain/format.js?v=fondo-emergencia';
import { convertReportedIncome, syncIncome } from '../state/pay-periods.js?v=moni-design';
import { CORE_CATEGORIES } from '../state/defaults.js';

const guide = [
  {
    title: "Bienvenido a MONI",
    copy: "Organizar tu dinero empieza con una pregunta: ¿qué necesitas pagar antes de volver a cobrar? MONI te ayuda a separar ese dinero y a decidir qué hacer con el resto.",
    rows: [],
    steps: [
      "Un cobro es dinero que recibes, como tu salario. Ingresa lo que llegó a tu cuenta después de los descuentos.",
      "Un sobre es una parte de ese dinero que apartas para un propósito, como comida, alquiler o transporte. Los sobres son una forma de organizar tu presupuesto en MONI. El dinero sigue en tu cuenta.",
      "Una meta es algo para lo que quieres ahorrar, como una computadora. Puedes empezar con un solo sobre y añadir los demás cuando los necesites."
    ]
  },
  {
    title: "Tu presupuesto por cobro",
    copy: "Un presupuesto es un plan para el dinero que tienes. Si recibes ₡240,000 y apartas ₡90,000 para pagos fijos, quedan ₡150,000 para distribuir entre otros gastos y ahorros.",
    rows: [["Recibiste este cobro","₡240,000"],["Apartas para pagos fijos","₡90,000"],["Queda para otros sobres","₡150,000"]],
    steps: [
      "En Presupuesto, toca Pago reportado e ingresa el monto que realmente recibiste. El ingreso previsto es lo que esperas recibir.",
      "Un pago fijo es un gasto que ya conoces, como el alquiler. MONI aparta primero lo necesario para cubrir esos pagos. Los sobres automáticos, como el de comida, se reparten lo que queda según tu configuración.",
      "Usa Vista para elegir 1M (mes), 1Q (quincena) o 1S (semana). Cambiar la vista te permite consultar otra frecuencia. El dinero que ya reportaste sigue registrado."
    ]
  },
  {
    title: "Reparte un ingreso extra",
    copy: "Un ingreso extra es dinero aparte del cobro habitual, como un bono, unas horas extra o una venta. Puedes repartirlo entre lo que te urge y lo que quieres lograr.",
    rows: [["Bono recibido","₡30,000"],["Para la meta Carro","+₡20,000"],["Para salidas","+₡10,000"]],
    steps: [
      "Ve a Extras, escribe cuánto recibiste y ponle un nombre que reconozcas, como «Bono de diciembre».",
      "Revisa el reparto sugerido. Si quieres elegir cada destino y cuánto recibe, usa Manual.",
      "Toca Guardar ingreso extra. El reparto se verá en Presupuesto. Puedes consultar el registro en Historial → Extras."
    ]
  },
  {
    title: "Ahorra para una meta",
    copy: "Una meta convierte un deseo en un plan. Si te faltan ₡540,000 y apartas ₡45,000 cada mes, llegarías en unos 12 meses. Usa el botón del ejemplo para ver qué pasa si aportas menos.",
    rows: [["Lo que falta para el carro","₡540,000"],["Aporte mensual","₡45,000"],["Tiempo estimado","12 meses"]],
    steps: [
      "En Metas, toca Nueva meta o Crear primera meta. Escribe qué quieres lograr, cuánto cuesta y en cuánto tiempo quisieras conseguirlo.",
      "Si ya tienes dinero separado, regístralo. Así MONI calcula cuánto falta y te muestra cuánto podrías apartar cada mes.",
      "Un aporte es dinero que agregas a tu meta. Usa Aportar para registrar dinero que ya separaste. Si cambias el monto que puedes ahorrar, el tiempo estimado cambia."
    ]
  },
  {
    title: "Encuentra tus pagos",
    copy: "Apartar dinero y pagar ocurren en momentos distintos. Por ejemplo, puedes reservar el alquiler el día que cobras y pagarlo unos días después.",
    rows: [["Sobre Vivienda","Dinero apartado"],["Cuando haces el pago","Marcar como listo"],["Historial → Pagos","Pago de vivienda"]],
    steps: [
      "En Presupuesto, abre el sobre correspondiente. Por ejemplo, Vivienda para revisar cuánto apartaste para el alquiler.",
      "Una vez que pagues o separes el dinero de verdad, marca el sobre como listo. Para registrar un gasto específico, como una compra, usa Registrar gasto.",
      "Busca el movimiento en Historial. Si marcaste un sobre por error, vuelve a Presupuesto y desmárcalo para corregir el registro."
    ]
  },
  {
    title: "Configura tu fondo de emergencia",
    copy: "Un fondo de emergencia es dinero que guardas para un imprevisto, como una reparación urgente o quedarte sin ingresos. MONI sugiere un objetivo de tres meses de gastos básicos que puedes ajustar.",
    rows: [["Ahorro disponible","₡10,000"],["Para emergencias (80 %)","₡8,000"],["Para inversión (20 %)","₡2,000"]],
    steps: [
      "Durante la configuración indica cuánto ya tienes guardado. Puedes empezar en ₡0. En Metas puedes editar el objetivo y ver tu avance.",
      "En Presupuesto, abre Ahorro e inversión y revisa el reparto. El fondo cubre imprevistos. La inversión puede ganar o perder valor y se registra aparte en Inversión → Inversiones activas.",
      "Confirma el ahorro cuando hayas apartado el dinero. Si los montos reales fueron distintos, usa Registrar montos manuales y elige dónde enviar el sobrante."
    ]
  },
  {
    title: "Ajusta tus sobres automáticos",
    copy: "Después de los pagos fijos y las asignaciones fijadas, queda dinero libre para repartir. Un porcentaje indica qué parte recibe cada sobre. El 25 % es una cuarta parte.",
    rows: [["Dinero libre","₡20,000"],["Una cuarta parte para la meta","₡5,000"],["Queda para otros sobres","₡15,000"]],
    steps: [
      "En Presupuesto, abre un sobre automático y ajusta su porcentaje para ver cuánto recibiría de ese cobro.",
      "Los porcentajes fijados reservan su parte primero. Los sobres automáticos sin fijar se reparten lo que queda.",
      "En el sobre de una meta puedes indicar qué porcentaje del dinero libre quieres darle. Borra el valor para volver a la sugerencia de MONI."
    ]
  },
  {
    title: "Personaliza tu app",
    copy: "Puedes configurar lo básico ahora y volver a Ajustes conforme conozcas mejor cuánto cobras, qué pagas y cuánto quieres ahorrar.",
    rows: [["Calendario de cobros","Cuándo recibes dinero"],["Categorías y deudas","Qué necesitas pagar"],["Datos","Descargar respaldo"]],
    steps: [
      "En Calendario de cobros elige cuándo te pagan. Así MONI organiza tus gastos por semana, quincena o mes.",
      "En Categorías y deudas ajusta tus sobres y registra lo que debes. Si tienes una cuota, ingresa cuánto pagas y con qué frecuencia.",
      "En Apariencia cambia el tema. En Datos puedes descargar un respaldo para guardar una copia de tu información. Esta guía queda en Ajustes → Cómo funciona."
    ]
  }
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
    const inGuide = stage === 'guide';
    modal.classList.add('design-setup-mode');
    modal.classList.toggle('design-guide-mode', inGuide);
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
    next.textContent = inGuide ? (step === guide.length - 1 ? 'Ir a la configuración' : 'Siguiente') : step === 2 && debtEditor ? 'Guardar deuda'
      : step === 2 && !draft.debts.length ? 'Continuar sin deudas'
      : step === 4 ? (creatingGoal ? 'Guardar meta y empezar' : 'Ahora no') : 'Continuar';
    const scene = guide[step];
    const [title, copy, body] = !inGuide ? setupPage() : [
      scene.title, scene.copy, step === 0 ? `
        <div class="ob-welcome" aria-hidden="true">
          <div class="ob-welcome-wallet">${icon('wallet')}</div>
          ${[['calendar', 'Pagos'], ['layers', 'Sobres'], ['target', 'Metas']].map(([symbol, label], index) =>
            `<div class="ob-welcome-tile" style="--step:${index}">${icon(symbol)}<strong>${label}</strong></div>`).join('')}
        </div>` : `
        <div class="ob-guide-example">
          <div class="ob-scene" aria-hidden="true">
            ${sceneIcons[step].map((name, index) =>
              `<span class="ob-scene-node" style="--step:${index}">${icon(name)}</span>`).join('')}
          </div>
          <ul class="ob-demo ob-demo-animated" ${step === 3 ? 'aria-live="polite"' : ''}>${scene.rows.map(([label, value], idx) =>
            `<li style="--step:${idx}"><span>${label}</span><strong>${value}</strong></li>`).join('')}</ul>
        </div>`
    ];
    content.innerHTML = `
      <div class="ob-intro">
        <h2 tabindex="-1">${title}</h2>
        ${copy ? `<p class="txt-sec">${copy}</p>` : ''}
      </div>
      ${inGuide ? body : `<form id="obSetupForm" class="ob-fields">${body}<p id="obError" class="txt-red" role="alert" hidden></p></form>`}`;
    renderDebtReserve();
    if (inGuide && step === 3) {
      content.insertAdjacentHTML('beforeend', '<button type="button" class="btn-secondary" data-try-goal aria-pressed="false">Probar con otro aporte</button>');
    }
    if (inGuide) {
      content.insertAdjacentHTML('beforeend', `<section class="ob-guide-example mt-16" aria-labelledby="obGuideInstructions">
        <h3 id="obGuideInstructions">${step === 0 ? 'Tres ideas para empezar' : 'Cómo hacerlo en MONI'}</h3>
        <ol>${scene.steps.map(text => `<li class="mt-8">${esc(text)}</li>`).join('')}</ol>
      </section>`);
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
      rows[1].textContent = changed ? '₡45,000' : '₡30,000';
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
