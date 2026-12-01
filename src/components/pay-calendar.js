import { formatDate, isDateKey, todayDate } from '../domain/calendar.js';

export const calendarMarkup = `
  <section class="glass-card p-16 pay-calendar" aria-label="Calendario de pagos">
    <div class="pay-calendar-row">
      <button type="button" class="icon-control" id="prevPayPeriod" aria-label="Período anterior">‹</button>
      <div class="period-heading">
        <span class="eyebrow" id="payPeriodCaption">Período de pago</span>
        <strong id="payPeriodRange" aria-live="polite"></strong>
      </div>
      <button type="button" class="icon-control" id="nextPayPeriod" aria-label="Período siguiente">›</button>
    </div>
    <div class="calendar-links">
      <details id="payCalendarOptions">
        <summary>Calendario de cobros</summary>
        <div class="calendar-fields">
<div id="periodControl" class="segmented cols-3" data-index="0">
    <div class="segmented-thumb"></div>
    <button type="button" class="segmented-btn is-active" data-period="monthly">Mensual</button>
    <button type="button" class="segmented-btn" data-period="biweekly">Quincenal</button>
    <button type="button" class="segmented-btn" data-period="weekly">Semanal</button>
  </div>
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
              ${Array.from({length: 31}, (_, index) =>
                `<option value="${index + 1}">${index === 30 ? 'Último día del mes' : index + 1}</option>`).join('')}
            </select>
          </label>
          <p class="txt-sec" id="fixedScheduleHint"></p>
        </div>
      </details>
      <button type="button" id="currentPayPeriod" class="text-control">Período actual</button>
    </div>
  </section>
`;

export function createCalendarControls({ state, getPeriod, changePeriod }) {
  const get = id => document.getElementById(id);
  const current = get('currentPayPeriod');
  const mode = get('fortnightMode');
  const anchor = get('payAnchor');
  const monthlyDay = get('monthlyPayDay');
  const prev = get('prevPayPeriod');
  const next = get('nextPayPeriod');

  prev.addEventListener('click', () => changePeriod({ date: getPeriod().previous }));
  next.addEventListener('click', () => changePeriod({ date: getPeriod().next }));
  current.addEventListener('click', () => changePeriod({ date: '' }));
  mode.addEventListener('change', () => changePeriod({
    date: '', schedule: { fortnightMode: mode.value }
  }));
  anchor.addEventListener('change', () => {
    if (!anchor.validity.valid || !isDateKey(anchor.value)) return;
    const field = state.period === 'weekly' ? 'weeklyAnchor' : 'fortnightAnchor';
    changePeriod({ date: '', schedule: { [field]: anchor.value } });
  });
  monthlyDay.addEventListener('change', () => changePeriod({
    date: '', schedule: { monthlyDay: Number(monthlyDay.value) }
  }));

  return function renderCalendar(period) {
    const today = todayDate();
    const withinPeriod = today >= period.start && today <= period.end;
    get('payPeriodCaption').textContent = withinPeriod ? 'Período actual' : 'Período de pago';
    get('payPeriodRange').textContent = `${formatDate(period.start)} – ${formatDate(period.end)}`;
    current.hidden = withinPeriod && !state.selectedPeriodDate;
    prev.disabled = period.previous < '1900-02-01';
    next.disabled = period.next > '9998-11-30';
    get('fortnightModeField').hidden = state.period !== 'biweekly';
    get('payAnchorField').hidden = state.period === 'monthly'
      || (state.period === 'biweekly' && state.paySchedule.fortnightMode === 'semimonthly');
    get('monthlyDayField').hidden = state.period !== 'monthly';
    mode.value = state.paySchedule.fortnightMode;
    anchor.value = state.period === 'weekly' ? state.paySchedule.weeklyAnchor : state.paySchedule.fortnightAnchor;
    monthlyDay.value = state.paySchedule.monthlyDay;
    get('fixedScheduleHint').textContent = period.paymentsInMonth === 1
      ? 'Los fijos mensuales se reservan en este cobro. Si el día elegido no existe, se usa el último del mes.'
      : `Este cobro reserva una parte de tus fijos mensuales (${period.paymentIndex + 1} de ${period.paymentsInMonth} cobros).`;
  };
}
