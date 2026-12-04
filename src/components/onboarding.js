import { icon, savedIconName } from './icons.js';
import { getPayPeriod, normalizeSchedule } from '../domain/calendar.js';
import { computeDistribution } from '../domain/budget.js';
import { fmtMoney } from '../domain/format.js';
import { syncIncome } from '../state/pay-periods.js';
import { CORE_CATEGORIES } from '../state/defaults.js';

const guide = [
  { title: 'Tu presupuesto por cobro', icon: 'budget', copy: 'Primero apartas los fijos. Los sobres automáticos reparten lo que queda. Cambia la frecuencia para ver el ingreso previsto equivalente.', rows: [['Ingreso quincenal', '₡240.000'], ['Fijos por cobro', '₡90.000'], ['Para tus sobres', '₡150.000'], ['Ingreso mensual previsto', '₡480.000']] },
  { title: 'Reparte un ingreso extra', icon: 'coins', copy: 'Al guardar un extra, el reparto elegido pasa a Presupuesto. Con Manual decides cuánto recibe cada sobre.', rows: [['Bono recibido', '₡30.000'], ['Carro', '+₡20.000'], ['Salidas', '+₡10.000']] },
  { title: 'Ahorra para una meta', icon: 'flag', copy: 'Cada meta pendiente tiene su propio sobre. Cuando hay otros sobres automáticos, las metas comparten hasta el 15 % del remanente después de los fijos. La proyección usa tu aporte regular.', rows: [['Carro · saldo pendiente', '₡540.000'], ['Aporte mensual estimado', '₡45.000'], ['Proyección', '12 meses']] },
  { title: 'Encuentra tus pagos', icon: 'clock', copy: 'Marca un sobre cuando esté listo. La app celebra y sigues en Presupuesto. Puedes consultar el registro en Historial → Pagos.', rows: [['Sobre Vivienda', 'Marcar como listo'], ['Presupuesto', 'Sobre listo ✓'], ['Historial → Pagos', 'Pago · Vivienda']] },
  { title: 'Personaliza tu app', icon: 'settings', copy: 'En Ajustes puedes cambiar cuándo cobras, editar categorías y deudas, elegir un tema o descargar un respaldo.', rows: [['Calendario de cobros', 'Frecuencia y fechas'], ['Apariencia', 'Claro u oscuro'], ['Datos', 'Descargar respaldo']] }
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
  let replay;
  let opener;
  const shell = document.querySelector('.app-shell');

  function open(stageName, guideOnly = false) {
    draft = {
      currency: state.currency, period: state.period, salary: state.incomeByFrequency[state.period] ?? state.salary,
      schedule: { ...state.paySchedule },
      core: Object.fromEntries(Object.entries(state.core).map(([id, value]) => [id, { ...value }])),
      commitments: state.services.map(item => ({ ...item })),
      hasDebt: state.debts.some(item => item.active), debtAmount: state.debts.find(item => item.active)?.amount || 0,
      goalName: '', goalTarget: '', goalSaved: '', goalMonths: 12
    };
    stage = stageName;
    step = 0;
    replay = guideOnly;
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
    const debts = state.debts.map(item => ({ ...item }));
    const active = debts.find(item => item.active);
    const debtAmount = moneyValue(draft.debtAmount);
    if (draft.hasDebt && debtAmount > 0) {
      if (active) active.amount = debtAmount;
      else debts.push({ id: 'debt_' + uid(), name: 'Deuda principal', amount: debtAmount, balance: 0, apr: null, termMonths: 12, active: true });
    } else if (active && !draft.hasDebt) {
      debts.forEach(item => { item.active = false; });
    }
    const goals = [...state.goals];
    if (draft.goalName.trim() && moneyValue(draft.goalTarget) > 0) {
      goals.push({
        id: 'goal_' + uid(), name: draft.goalName.trim(), emoji: 'target',
        saved: moneyValue(draft.goalSaved), target: moneyValue(draft.goalTarget), months: Number(draft.goalMonths),
        color: '#0EA5E9'
      });
    }
    return {
      currency: draft.currency, period: draft.period, salary: moneyValue(draft.salary),
      paySchedule: normalizeSchedule(draft.schedule),
      core: Object.fromEntries(Object.entries(draft.core).map(([key, item]) => [key, {
        ...item, fixedAmount: moneyValue(item.fixedAmount), weight: Math.max(1, Number(item.weight) || 1)
      }])),
      services: draft.commitments.filter(item => item.name.trim()).map(({ cadence, ...item }) => {
        const multiplier = cadence === 'weekly' ? 52 / 12 : cadence === 'biweekly' ? 2 : 1;
        const scale = draft.currency === 'USD' ? 100 : 1;
        return { ...item, name: item.name.trim(), fixedAmount: Math.round(moneyValue(item.fixedAmount) * multiplier * scale) / scale };
      }), debts, goals
    };
  }

  function setupPage() {
    const field = (label, id, value, type = 'number', constraints = '') =>
      `<label>${label}<input class="input-box" name="${id}" type="${type}" value="${esc(String(value ?? ''))}" ${constraints} /></label>`;
    const money = (label, id, value) => field(label, id, value, 'number', `min="0" step="${draft.currency === 'USD' ? '0.01' : '1'}" inputmode="decimal"`);
    const options = (label, id, current, values, disabled = false) =>
      `<label>${label}<select class="input-box" name="${id}" ${disabled ? 'disabled' : ''}>${Object.entries(values).map(([key, value]) =>
        `<option value="${key}" ${String(current) === key ? 'selected' : ''}>${value}</option>`).join('')}</select></label>`;
    const modes = { variable: 'Automático', fixed: 'Fijo', unused: 'No uso' };
    if (step === 0) {
      const anchored = draft.period === 'weekly' || (draft.period === 'biweekly' && draft.schedule.fortnightMode !== 'semimonthly');
      return [
        '¿Cómo cobras?', 'Usaremos este ingreso como referencia para los próximos cobros.',
        options('Moneda', 'currency', draft.currency, { CRC: 'Colones (₡)', USD: 'Dólares ($)' }, state.onboardingDone) +
        options('Frecuencia', 'period', draft.period, { monthly: 'Mensual', biweekly: 'Quincenal', weekly: 'Semanal' }) +
        (draft.period === 'monthly' ? field('Día de cobro (31 para el último día)', 'schedule.monthlyDay', draft.schedule.monthlyDay, 'number', 'min="1" max="31" required') : '') +
        (draft.period === 'biweekly' ? options('Calendario quincenal', 'schedule.fortnightMode', draft.schedule.fortnightMode,
          { semimonthly: '15 y último día del mes', every14: 'Cada 14 días', every15: 'Cada 15 días' }) : '') +
        (anchored ? field('Fecha de un cobro', `schedule.${draft.period === 'weekly' ? 'weeklyAnchor' : 'fortnightAnchor'}`,
          draft.period === 'weekly' ? draft.schedule.weeklyAnchor : draft.schedule.fortnightAnchor, 'date', 'required min="1900-02-01" max="9998-11-30"') : '') +
        money('Ingreso neto por cobro (opcional)', 'salary', draft.salary || '')
      ];
    }
    if (step === 1) return [
      '¿Qué tienes que pagar sí o sí?', 'La app convertirá tus compromisos a montos mensuales y apartará la parte que corresponde a cada cobro.',
      money('Vivienda fija al mes', 'housing', draft.core.housing.mode === 'fixed' ? draft.core.housing.fixedAmount : '') +
      `<label class="ob-inline"><input type="checkbox" name="hasDebt" ${draft.hasDebt ? 'checked' : ''} /> Tengo cuotas de deuda</label>` +
      (draft.hasDebt ? money('Cuota mensual de la deuda principal', 'debtAmount', draft.debtAmount || '') : '') +
      draft.commitments.map((item, index) => item.custom
        ? field('Nombre del compromiso', `commitments.${index}.name`, item.name, 'text', 'maxlength="32"') +
          money('Monto del compromiso', `commitments.${index}.fixedAmount`, item.fixedAmount || '') +
          options('Frecuencia del compromiso', `commitments.${index}.cadence`, item.cadence || 'monthly', { monthly: 'Mensual', biweekly: 'Dos veces al mes', weekly: 'Semanal' })
        : money(`${icon(savedIconName(item.emoji))} ${esc(item.name)} al mes`, `commitments.${index}.fixedAmount`, item.mode === 'fixed' ? item.fixedAmount : '')
      ).join('') + '<button type="button" class="btn-secondary" data-add-commitment>Añadir otro compromiso</button>'
    ];
    if (step === 2) return [
      '¿Cómo repartimos lo que quede?', 'Fijo reserva un monto al mes. Automático reparte el remanente según la prioridad de cada sobre. No uso lo desactiva.',
      CORE_CATEGORIES.map(category => {
        const item = draft.core[category.key];
        const key = 'core.' + category.key;
        return `<fieldset class="ob-category"><legend>${esc(category.name)}</legend>
          ${options('Tipo de sobre', key + '.mode', item.mode, modes)}
          ${item.mode === 'fixed' ? money('Monto mensual', key + '.fixedAmount', item.fixedAmount || '')
            : item.mode === 'variable' ? field('Prioridad de reparto', key + '.weight', item.weight, 'number', 'min="1" required') : ''}
        </fieldset>`;
      }).join('')
    ];
    if (step === 3) return [
      '¿Tienes una meta?', 'Puedes seguir con estos campos vacíos y añadir una meta más adelante.',
      field('Nombre de la meta', 'goalName', draft.goalName, 'text', 'maxlength="34"') +
      money('Monto objetivo', 'goalTarget', draft.goalTarget) +
      money('Ya ahorrado', 'goalSaved', draft.goalSaved) +
      field('Plazo deseado en meses', 'goalMonths', draft.goalMonths, 'number', 'min="1" max="240" required')
    ];
    const preview = { ...state, ...makeSetup(), connectedExtra: null, history: [], incomeByFrequency: {} };
    preview.incomeSource = { frequency: preview.period, amount: preview.salary };
    syncIncome(preview);
    const dist = computeDistribution(preview, getPayPeriod(preview.period, preview.paySchedule));
    const cash = value => fmtMoney(value, preview.currency);
    const rows = [['Ingreso previsto', cash(dist.totalIncome)], ['Fijos por cobro', cash(dist.totalFixedRequired)],
      ...dist.activeItems.map(item => [
        item.type === 'goal' ? `${item.name} · ${item.projectedMonths ? `meta en aprox. ${item.projectedMonths} meses` : 'sin proyección con este aporte'}` : item.name,
        cash(dist.amounts[item.id] || 0)
      ])];
    return ['Revisa tu primer presupuesto', 'Puedes volver atrás para ajustar los montos antes de empezar.',
      `${dist.fixedShortfall > 0 ? `<p class="txt-red">Faltan ${cash(dist.fixedShortfall)} para cubrir los fijos previstos.</p>` : ''}
       <ul class="ob-demo">${rows.map(([name, value]) => `<li><span>${esc(name)}</span><strong>${value}</strong></li>`).join('')}</ul>`];
  }

  function render() {
    const inGuide = stage === 'guide';
    document.getElementById('obStepCounter').textContent = `${inGuide ? 'Guía' : 'Configuración'} · ${step + 1} de 5`;
    document.getElementById('obProgressFill').style.width = `${(step + 1) * 20}%`;
    back.classList.toggle('hidden', step === 0);
    skip.hidden = !inGuide && !state.onboardingDone;
    skip.textContent = inGuide ? (replay ? 'Cerrar' : 'Ir a configurar') : 'Cancelar';
    next.textContent = step === 4 ? (inGuide ? (replay ? 'Listo' : 'Configurar mi presupuesto') : 'Empezar a usar la app') : 'Siguiente';
    const scene = guide[step];
    const [title, copy, body] = inGuide ? [
      scene.title, scene.copy, `<ul class="ob-demo ob-demo-animated">${scene.rows.map(([label, value], idx) =>
        `<li style="--step:${idx}"><span>${label}</span><strong>${value}</strong></li>`).join('')}</ul>`
    ] : setupPage();
    content.innerHTML = `
      <div class="ob-intro">
        ${icon(scene.icon)}
        <h2 tabindex="-1">${title}</h2>
        <p class="txt-sec">${copy}</p>
      </div>
      ${inGuide ? body : `<form id="obSetupForm" class="ob-fields">${body}<p id="obError" class="txt-red" role="alert" hidden></p></form>`}`;
    if (inGuide && step === 2) {
      content.insertAdjacentHTML('beforeend', '<button type="button" class="btn-secondary" data-try-goal aria-pressed="false">Probar con otro aporte</button>');
    }
    content.scrollTop = 0;
    content.querySelector('h2').focus();
  }

  content.addEventListener('input', event => {
    const { name, value, checked } = event.target;
    if (!name) return;
    if (name === 'housing') {
      if (moneyValue(value) > 0) draft.core.housing.mode = 'fixed';
      else if (draft.core.housing.mode === 'fixed') draft.core.housing.mode = 'variable';
      draft.core.housing.fixedAmount = value;
      return;
    }
    const parts = name.split('.');
    const key = parts.pop();
    const target = parts.reduce((item, part) => item[part], draft);
    target[key] = name === 'hasDebt' ? checked : name === 'schedule.monthlyDay' ? Number(value) : value;
    if (parts[0] === 'commitments' && key === 'fixedAmount') {
      if (moneyValue(value) > 0) target.mode = 'fixed';
      else if (target.mode === 'fixed') target.mode = 'unused';
    }
    if (name === 'period' && draft.period !== state.period && state.onboardingDone) {
      draft.salary = state.incomeByFrequency[draft.period] ?? '';
    }
    if (name === 'period' || name === 'hasDebt' || name === 'schedule.fortnightMode' || key === 'mode') {
      render();
      [...content.querySelectorAll('[name]')].find(el => el.name === name)?.focus();
    }
  });

  content.addEventListener('click', event => {
    const demo = event.target.closest('[data-try-goal]');
    if (demo) {
      const changed = demo.getAttribute('aria-pressed') === 'true';
      const rows = content.querySelectorAll('.ob-demo strong');
      rows[1].textContent = changed ? '₡45.000' : '₡30.000';
      rows[2].textContent = changed ? '12 meses' : '18 meses';
      demo.setAttribute('aria-pressed', String(!changed));
      return;
    }
    if (!event.target.closest('[data-add-commitment]')) return;
    draft.commitments.push({ id: 'srv_' + uid(), name: '', emoji: 'wallet', color: '#5856D6', mode: 'unused', fixedAmount: 0, weight: 4, custom: true });
    render();
    content.querySelector(`[name="commitments.${draft.commitments.length - 1}.name"]`)?.focus();
  });
  content.addEventListener('submit', event => { event.preventDefault(); next.click(); });

  next.addEventListener('click', () => {
    if (stage === 'setup') {
      const form = document.getElementById('obSetupForm');
      if (form.reportValidity && !form.reportValidity()) return;
      const goalStarted = draft.goalName.trim() || moneyValue(draft.goalTarget) || moneyValue(draft.goalSaved);
      if (step === 3 && goalStarted && (!draft.goalName.trim() || moneyValue(draft.goalTarget) <= 0 ||
          moneyValue(draft.goalSaved) > moneyValue(draft.goalTarget))) {
        const error = document.getElementById('obError');
        error.textContent = 'Completa el nombre y el monto objetivo. El ahorro inicial debe ser igual o menor que el objetivo.';
        error.hidden = false;
        return;
      }
      if (step === 4) {
        if (applySetup(makeSetup())) close();
        return;
      }
    } else if (step === 4) {
      if (replay) close();
      else { stage = 'setup'; step = 0; render(); }
      return;
    }
    step++;
    render();
  });
  back.addEventListener('click', () => { if (step > 0) { step--; render(); } });
  skip.addEventListener('click', () => {
    if (stage === 'guide' && !replay) { stage = 'setup'; step = 0; render(); }
    else close();
  });

  return {
    openOnboarding: () => open(state.onboardingDone ? 'setup' : 'guide'),
    openGuide: () => open('guide', true)
  };
}
