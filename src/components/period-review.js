import { addDays, formatDate, getPayPeriod, todayDate } from '../domain/calendar.js';
import { reviewPeriod, dueCommitments, periodClosing, followingPeriod, distributeCarry, rounded } from '../domain/period-review.js';

export const periodReviewMarkup = `
  <section id="upcomingCommitments" class="glass-card p-16 moni-review-card"></section>
  <div class="moni-review-actions">
    <button id="closeBudgetPeriod" type="button" class="btn-secondary">Cerrar período</button>
    <button id="openMonthlyReview" type="button" class="btn-secondary">Resumen mensual</button>
  </div>
  <dialog id="budgetReviewDialog" class="product-dialog">
    <div class="moni-review-card">
      <header class="dialog-heading"><h2 id="budgetReviewTitle"></h2>
        <button type="button" data-review-dismiss class="icon-control" aria-label="Cerrar">×</button>
      </header>
      <div id="budgetReviewContent"></div>
    </div>
  </dialog>`;

export function createPeriodReview({ state, computeDistribution, fmtMoney, esc, saveState, showToast, refresh }) {
  const get = id => document.getElementById(id);
  const dialog = get('budgetReviewDialog');
  const content = get('budgetReviewContent');
  dialog.setAttribute('aria-labelledby', 'budgetReviewTitle');
  dialog.querySelector('[data-review-dismiss]').onclick = () => dialog.close();
  const rows = pairs => `<dl class="moni-review-totals">${pairs.map(([label, value]) =>
    `<div><dt>${label}</dt><dd>${fmtMoney(value)}</dd></div>`).join('')}</dl>`;
  const show = (title, html) => {
    get('budgetReviewTitle').textContent = title;
    content.innerHTML = html;
    if (!dialog.open) dialog.showModal();
  };
  function render(dist) {
    const review = reviewPeriod(state, dist);
    const today = todayDate();
    const pay = getPayPeriod(state.payFrequency, state.paySchedule, today);
    const current = dist.period.start <= today && today <= dist.period.end;
    const next = current ? pay.next : dist.period.next;
    const due = dueCommitments(state, dist, review, current ? today : dist.period.start,
      current ? pay.start : dist.period.start, addDays(next, -1))
      .filter(item => item.due && item.due < next && (item.missing > 0 || item.reserved > 0));
    get('upcomingCommitments').innerHTML = `<h2>${current ? 'Vence antes de tu próximo cobro' : 'Vencimientos de este período'}</h2>
      <p class="txt-sec">${current ? 'Próximo cobro' : 'Fin del período'} · ${formatDate(current ? next : dist.period.end)}</p>
      ${due.length ? due.map(item => `<details><summary><strong>${esc(item.name)}</strong> · ${formatDate(item.due)} · ${fmtMoney(item.missing)} por cubrir</summary>
        ${rows([['Cuota completa', item.quota], ['Pagado registrado', item.paid], ['Ya apartado (estimado)', item.reserved], ['Falta por cubrir', item.missing]])}
      </details>`).join('') + '<p class="txt-sec">Para descontar pagos individuales, registra el gasto en su sobre o vincúlalo a la deuda.</p>'
      : '<p class="txt-sec">Sin cuotas pendientes con fecha configurada en este tramo.</p>'}`;
    get('closeBudgetPeriod').textContent = periodClosing(state, dist.period.key) ? 'Ver cierre' : state.period === 'biweekly' ? 'Cerrar quincena' : 'Cerrar período';
  }

  get('spendableDetails').onclick = () => {
    const dist = computeDistribution();
    const report = reviewPeriod(state, dist);
    const reserved = report.committed;
    const closing = periodClosing(state, dist.period.key);
    show('Disponible para gastar', rows([
      [report.reported?.exact ? 'Cobro recibido' : 'Equivalente estimado', report.reported?.amount || 0],
      ['Ingresos extra', report.extra], ['Saldo de períodos anteriores', report.incoming],
      ['Reservas pendientes', closing ? 0 : -reserved], ['Gastos y pagos', -report.spent],
      ['Ahorro y transferencias confirmados', -report.saved],
      ...(closing ? [['Saldo enviado al siguiente período', -closing.carryTotal], ['Aportado a meta en el cierre', -closing.closeGoalCredit]] : []),
      ['Disponible', rounded(report.forecastCash - (closing ? closing.carryTotal + closing.closeGoalCredit : reserved))]
    ]) + (report.reported && !report.reported.exact
      ? `<p class="txt-sec">Cobro original recibido: ${fmtMoney(report.reported.original)}. Esta vista usa su equivalente para estimar el reparto.</p>` : ''));
  };

  function showClose() {
    const dist = computeDistribution();
    const { period } = dist;
    const report = reviewPeriod(state, dist);
    const closing = periodClosing(state, period.key);
    if (closing) {
      show('Cierre guardado', `<p>${formatDate(period.start)} – ${formatDate(period.end)}</p>` +
        rows(Object.entries(closing.summary)) +
        '<p class="txt-sec">Este resumen refleja el momento del cierre. Reabre el período para incorporar correcciones.</p>' +
        '<button type="button" id="reopenBudgetPeriod" class="btn-secondary">Reabrir período</button>');
      get('reopenBudgetPeriod').onclick = () => {
        if (periodClosing(state, closing.toKey)) { showToast('Reabre primero el período siguiente.'); return; }
        if (!commitClosing(null, closing)) return;
        showClose();
      };
      return;
    }
    if (!report.reported?.exact || period.key.split(':')[0] !== state.payFrequency) {
      show('Cerrar período', '<p>Usa la frecuencia real de cobro y registra el dinero recibido en ese período para poder cerrarlo.</p>');
      return;
    }
    const next = followingPeriod(state, period);
    const cash = Math.max(0, report.actualCash);
    const scale = state.currency === 'USD' ? 100 : 1;
    const pending = dueCommitments(state, dist, report, period.end)
      .filter(item => item.quota > item.paid && item.reserve > 0)
      .map(item => ({ id: item.key, name: item.name, weight: Math.floor(item.reserve * scale) / scale }))
      .filter(item => item.weight > 0);
    const reserved = Math.min(Math.floor(cash * scale) / scale, pending.reduce((sum, item) => sum + item.weight, 0));
    const reservedRows = distributeCarry(reserved, pending, scale);
    const free = rounded(cash - reserved);
    const targets = dist.activeItems.filter(item => item.mode === 'variable' && item.id !== 'savings' && item.type !== 'goal');
    const summary = { Recibido: report.reported.original + report.extra, 'Saldo inicial': report.incoming,
      Gastado: report.spent, Ahorrado: report.saved, 'Saldo restante': report.actualCash };
    show('Cerrar período', `<p>${formatDate(period.start)} – ${formatDate(period.end)}</p>${rows(Object.entries(summary))}
      <p class="txt-sec">Las reservas pendientes pasan a su sobre en el período que empieza el ${formatDate(next.start)}.</p>
      <label>Destino del sobrante<select id="closeRemainderMode" class="input-box">
        <option value="keep">Conservar disponible</option>
        ${state.goals.filter(goal => goal.saved < goal.target).map(goal => `<option value="${esc('goal:' + goal.id)}">Aportar a ${esc(goal.name)}</option>`).join('')}
        ${targets.length ? '<option value="redistribute">Repartir entre sobres variables</option>' : ''}
      </select></label>
      <div id="closePreview" aria-live="polite"></div>
      <button type="button" id="confirmPeriodClose" class="btn-primary">${period.end > todayDate() ? 'Cerrar anticipadamente' : 'Confirmar cierre'}</button>`);
    const select = get('closeRemainderMode');
    function preview() {
      const mode = select.value;
      const goal = mode.startsWith('goal:') ? state.goals.find(item => item.id === mode.slice(5)) : null;
      const credit = goal ? Math.min(free, Math.max(0, goal.target - goal.saved)) : 0;
      const allocations = [...reservedRows, ...(mode === 'redistribute' ? distributeCarry(free, targets.map(item => ({
        ...item, weight: dist.autoWeights[item.id]?.effective || item.weight || 1
      })), scale) : [])];
      const unassigned = mode === 'redistribute' ? 0 : rounded(free - credit);
      get('closePreview').innerHTML = rows([
        ...allocations.map(item => [esc(item.name), item.amount]),
        ...(goal ? [[`Aporte a ${esc(goal.name)}`, credit]] : []), ['Disponible en el próximo período', unassigned]
      ]) + (report.actualCash < 0 ? '<p class="txt-sec">El período termina con un faltante. No se traslada saldo.</p>' : '');
      return { allocations, unassigned, goal, credit };
    }
    select.onchange = preview;
    preview();
    get('confirmPeriodClose').onclick = () => {
      if (periodClosing(state, period.key) || periodClosing(state, next.key)) {
        showToast('Revisa los cierres de los períodos antes de continuar.');
        return;
      }
      const { allocations, unassigned, goal, credit } = preview();
      const entry = { id: 'close:' + period.key, kind: 'periodClose', date: new Date().toISOString(),
        fromKey: period.key, toKey: next.key, budgetDate: period.end, summary, allocations,
        carryTotal: rounded(cash - credit), closeGoalId: goal?.id, closeGoalCredit: credit };
      if (commitClosing(entry)) { dialog.close(); showToast('Cierre guardado'); }
    };
  }

  function commitClosing(entry, removal) {
    const previous = { history: state.history, goals: state.goals };
    const change = entry || removal;
    const direction = entry ? 1 : -1;
    state.history = entry ? [entry, ...state.history] : state.history.filter(item => item !== removal);
    state.goals = state.goals.map(goal => goal.id === change.closeGoalId
      ? { ...goal, saved: Math.max(0, rounded(goal.saved + direction * change.closeGoalCredit)) } : goal);
    if (!saveState()) { Object.assign(state, previous); return false; }
    refresh();
    return true;
  }

  get('closeBudgetPeriod').onclick = showClose;
  get('openMonthlyReview').onclick = () => {
    show('Resumen mensual', `<label>Mes <input id="reviewMonth" class="input-box" type="month" value="${todayDate().slice(0, 7)}"></label>
      <div id="reviewMonthData"></div>`);
    const month = get('reviewMonth');
    function renderMonth() {
      if (!/^\d{4}-\d{2}$/.test(month.value)) return;
      const [year, number] = month.value.split('-').map(Number);
      const previous = new Date(Date.UTC(year, number - 2, 1)).toISOString().slice(0, 7);
      const compare = key => {
        const categories = new Map();
        const add = (id, name, field, amount) => {
          const item = categories.get(id) || { name, planned: 0, actual: 0 };
          item[field] += amount;
          categories.set(id, item);
        };
        for (const entry of state.history.filter(item => item.kind === 'salary' && (item.periodStart || item.date)?.startsWith(key))) {
          for (const [id, amount] of Object.entries(entry.amounts || {})) add(id, entry.labels?.[id] || id, 'planned', amount);
        }
        for (const expense of state.expenses.filter(item => item.date.startsWith(key))) add(expense.category, expense.categoryName, 'actual', expense.amount);
        return categories;
      };
      const current = compare(month.value);
      const before = compare(previous);
      const categories = [...new Set([...current.keys(), ...before.keys()])];
      get('reviewMonthData').innerHTML = categories.length ? `<p class="txt-sec">Usa la asignación guardada con cada cobro y los gastos registrados por fecha. Mes anterior: ${esc(previous)}.</p>
        <div class="moni-review-scroll"><table><thead><tr><th>Sobre</th><th>Previsto</th><th>Gastado</th><th>Quedó</th><th>Previsto mes anterior</th><th>Gastado mes anterior</th></tr></thead><tbody>
        ${categories.map(id => {
          const now = current.get(id) || { planned: 0, actual: 0 };
          const last = before.get(id);
          return `<tr><th>${esc(now.name || last.name)}</th><td>${fmtMoney(now.planned)}</td><td>${fmtMoney(now.actual)}</td>
            <td>${fmtMoney(now.planned - now.actual)}</td><td>${fmtMoney(last?.planned || 0)}</td><td>${fmtMoney(last?.actual || 0)}</td></tr>`;
        }).join('')}</tbody></table></div>` : '<p>Sin cobros ni gastos en estos dos meses.</p>';
    }
    month.oninput = renderMonth;
    renderMonth();
  };
  return render;
}
