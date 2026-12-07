import { formatDate, getPayPeriod, isDateKey, todayDate } from '../domain/calendar.js';

export const calendarFields = `
  <div class="calendar-fields">
    <label>Frecuencia de cobro
      <select class="input-box" id="payFrequency">
        <option value="monthly">Mensual</option><option value="biweekly">Quincenal</option><option value="weekly">Semanal</option>
      </select>
    </label>
    <label id="fortnightModeField">Frecuencia quincenal
      <select class="input-box" id="fortnightMode">
        <option value="semimonthly">Días 15 y último día del mes</option>
        <option value="every15">Cada 15 días desde un cobro</option>
        <option value="every14">Cada 14 días desde un cobro</option>
      </select>
    </label>
    <label id="payAnchorField">Fecha de un cobro
      <input type="date" class="input-box" id="payAnchor" min="1900-02-01" max="9998-11-30" />
    </label>
    <label id="monthlyDayField">Día de pago mensual
      <select class="input-box" id="monthlyPayDay">
        ${Array.from({ length: 31 }, (_, index) =>
          `<option value="${index + 1}">${index === 30 ? 'Último día del mes' : index + 1}</option>`).join('')}
      </select>
    </label>
    <p class="txt-sec" id="fixedScheduleHint"></p>
  </div>
`;

export const calendarMarkup = `
  <div class="pay-calendar design-period">
    <button type="button" class="icon-control" id="prevPayPeriod" aria-label="Período anterior">‹</button>
    <label class="period-trigger">
      <input id="budgetDatePicker" type="date" aria-label="Elegir fecha del presupuesto" min="1900-02-01" max="9998-11-30" />
      <strong id="payPeriodRange" aria-live="polite"></strong><span aria-hidden="true">⌄</span>
    </label>
    <button type="button" class="icon-control" id="nextPayPeriod" aria-label="Período siguiente">›</button>
    <button type="button" id="currentPayPeriod" class="text-control" hidden>Volver al período actual</button>
  </div>
`;

const shortDate = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'long', timeZone: 'UTC' });

function formatRange(start, end) {
  if (start.slice(0, 7) === end.slice(0, 7) && start.slice(0, 4) === todayDate().slice(0, 4)) {
    return `${Number(start.slice(8))}–${shortDate.format(new Date(end))}`;
  }
  return `${formatDate(start)} – ${formatDate(end)}`;
}

export function createCalendarControls({ state, getPeriod, changePeriod, previewPaySchedule }) {
  const get = id => document.getElementById(id);
  const picker = get('budgetDatePicker');
  picker.addEventListener('change', () => {
    if (isDateKey(picker.value) && picker.validity?.valid !== false) changePeriod({ date: picker.value });
  });
  const current = get('currentPayPeriod');
  const frequency = get('payFrequency');
  const mode = get('fortnightMode');
  const anchor = get('payAnchor');
  const monthlyDay = get('monthlyPayDay');
  const prev = get('prevPayPeriod');
  const next = get('nextPayPeriod');

  prev.addEventListener('click', () => changePeriod({ date: getPeriod().previous }));
  next.addEventListener('click', () => changePeriod({ date: getPeriod().next }));
  current.addEventListener('click', () => changePeriod({ date: '' }));
  frequency.addEventListener('change', () => previewPaySchedule({ frequency: frequency.value }));
  mode.addEventListener('change', () => previewPaySchedule({
    schedule: { fortnightMode: mode.value }
  }));
  anchor.addEventListener('change', () => {
    if (!anchor.validity.valid || !isDateKey(anchor.value)) return;
    const field = state.payFrequency === 'weekly' ? 'weeklyAnchor' : 'fortnightAnchor';
    previewPaySchedule({ schedule: { [field]: anchor.value } });
  });
  monthlyDay.addEventListener('change', () => previewPaySchedule({
    schedule: { monthlyDay: Number(monthlyDay.value) }
  }));

  return function renderCalendar(period) {
    const today = todayDate();
    picker.value = state.selectedPeriodDate || (today >= period.start && today <= period.end ? today : period.start);
    const withinPeriod = today >= period.start && today <= period.end;
    get('payPeriodRange').textContent = formatRange(period.start, period.end);
    current.hidden = withinPeriod && !state.selectedPeriodDate;
    prev.disabled = period.previous < '1900-02-01';
    next.disabled = period.next > '9998-11-30';
    get('fortnightModeField').hidden = state.payFrequency !== 'biweekly';
    get('payAnchorField').hidden = state.payFrequency === 'monthly'
      || (state.payFrequency === 'biweekly' && state.paySchedule.fortnightMode === 'semimonthly');
    get('monthlyDayField').hidden = state.payFrequency !== 'monthly';
    mode.value = state.paySchedule.fortnightMode;
    anchor.value = state.payFrequency === 'weekly' ? state.paySchedule.weeklyAnchor : state.paySchedule.fortnightAnchor;
    monthlyDay.value = state.paySchedule.monthlyDay;
    frequency.value = state.payFrequency;
    const payPeriod = getPayPeriod(state.payFrequency, state.paySchedule, today);
    get('fixedScheduleHint').textContent = payPeriod.paymentsInMonth === 1
      ? 'Los fijos mensuales se reservan en este cobro. Si el día elegido no existe, se usa el último del mes.'
      : `Este cobro reserva una parte de tus fijos mensuales (${payPeriod.paymentIndex + 1} de ${payPeriod.paymentsInMonth} cobros).`;
  };
}
