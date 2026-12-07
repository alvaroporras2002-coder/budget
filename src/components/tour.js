const sections = {
  split: 'Presupuesto', extras: 'Ingresos extra', goals: 'Metas',
  history: 'Historial', advice: 'Inversión', settings: 'Ajustes'
};

const fullSteps = [
  ['split', '#editAvailableBtn', 'Empieza con tu cobro', 'Toca Pago reportado para anotar lo que realmente recibiste. Presupuestar es decidir qué harás con ese dinero antes de gastarlo.'],
  ['split', '#budgetViewToggle', 'Elige qué período ver', 'Elige una frecuencia. 1M es mes, 1Q es quincena y 1S es semana. Así puedes revisar tu presupuesto en otra frecuencia.'],
  ['split', '#budgetPrimaryAction', 'Registra lo que sucede', 'Toca el botón principal. Si aún falta reportar el cobro, podrás anotarlo. Cuando ya lo hayas reportado, aquí podrás registrar un gasto y elegir de qué sobre sale.'],
  ['split', '#sumFixedAmt', 'Entiende cómo se repartió', 'Los pagos fijos son montos que ya conoces, como el alquiler. Mira el detalle para ver qué se apartó para fijos, sobres automáticos, ahorro y metas.'],
  ['split', '#quickAddCustomBtn', 'Separa dinero en sobres', 'Un sobre agrupa dinero para un propósito, como comida o transporte. Toca Añadir sobre para crear el tuyo. Abre un sobre existente para revisar su monto, editarlo o marcarlo como listo cuando realmente apartes el dinero.'],
  ['split', '[data-card-key="savings"] > summary', 'Aparta dinero para el futuro', 'Abre Ahorro e inversión. Revisa cuánto destinas al fondo de emergencia y cuánto a inversión. Puedes ingresar los montos reales y elegir a qué sobre o meta va el sobrante.'],
  ['split', '#unassignedCard', 'Decide qué hacer con el sobrante', 'Si queda dinero sin asignar, toca esta tarjeta para repartirlo o dejarlo disponible.'],
  ['extras', '.extra-amount', 'Reparte dinero extra', 'Anota un bono, una venta u otro ingreso aparte. Escribe el monto para ver el reparto sugerido. Con Manual eliges los destinos; toca Guardar cuando el reparto esté listo.'],
  ['extras', '#extraConceptInput', 'Ponle nombre al ingreso', 'Escribe de dónde salió el dinero, por ejemplo, «Bono de diciembre». El concepto te ayudará a encontrarlo después en el historial.'],
  ['extras', '#extraStrategyControl, #extraAmountInput', 'Elige cómo repartirlo', 'El reparto aparece al ingresar un monto. Usa Sugerido para ver la propuesta, Ahorro o Deudas para priorizar esos destinos, o Manual para elegir cada monto.'],
  ['goals', '#openNewGoalBtn, .create-first-goal', 'Ponle un objetivo a tu ahorro', 'Toca Nueva meta o Crear primera meta. Indica qué quieres, cuánto cuesta y en cuánto tiempo. Usa Aportar cuando ya tengas dinero separado.'],
  ['goals', '[data-savings-card="emergency"] summary', 'Protege tus gastos básicos', 'El fondo de emergencia es dinero reservado para imprevistos. Toca Editar fondo de emergencia para ajustar el objetivo, el saldo inicial o dónde lo guardas.'],
  ['goals', '.goal-contribution > summary, #openNewGoalBtn, .create-first-goal', 'Registra un aporte', 'Si ya tienes una meta, toca Aportar en su tarjeta. Ingresa cuánto separaste y elige un sobre disponible o dinero fuera del presupuesto.'],
  ['history', '.design-history-date', 'Encuentra tus movimientos', 'Toca Período para elegir el mes. Usa los filtros para encontrar cobros, pagos, extras, aportes o gastos. Toca un registro para ver sus detalles.'],
  ['history', '.history-filters', 'Busca por tipo de movimiento', 'Elige Pagos para ver cobros y sobres marcados, Extras para ingresos adicionales, Aportes para dinero destinado a metas o Gastos para compras registradas.'],
  ['advice', '[data-invest="interest"]', 'Prueba una proyección', 'Toca Interés compuesto. Cambia el monto inicial, lo que aportarías y el plazo para comparar escenarios. El resultado es una estimación.'],
  ['advice', '[data-invest="position"]', 'Revisa el tamaño de una operación', 'Toca Lotaje. La calculadora usa el instrumento, el saldo y cuánto arriesgarías para estimar el tamaño de la operación.'],
  ['advice', '[data-invest="active"]', 'Lleva tus inversiones registradas', 'Toca Inversiones activas para registrar qué compraste, el monto y si fue en colones o dólares. Allí también encuentras el tipo de cambio de referencia.'],
  ['advice', '#addInvestmentBtn', 'Registra cuánto invertiste', 'Toca Añadir inversión. Ingresa el nombre o instrumento, el tipo y el monto en la moneda que usaste. Puedes editar cada registro desde la lista.', 'active'],
  ['settings', '#settingsCurrencyBtn', 'Configura tu perfil y moneda', 'En Perfil puedes indicar tu nombre y elegir la moneda que usa el presupuesto. Toca la fila de moneda para revisar las opciones de conversión antes de guardar.', 'profile'],
  ['settings', '#settingsNextPay', 'Ajusta cuándo cobras', 'En Calendario de cobros configura si te pagan por mes, quincena o semana y ajusta los días correspondientes. La parte superior muestra cuándo esperas recibir el próximo cobro.', 'calendar'],
  ['settings', '#settingsAddEnvelopeBtn', 'Configura tus sobres', 'Toca Añadir sobre y elige un nombre. Usa Pago fijo si ya conoces el monto y Automático si quieres asignarle una parte del dinero que quede.', 'categories'],
  ['settings', '#settingsAddDebtBtn', 'Registra una deuda', 'Anota cuánto debes, cuánto pagas por cuota y con qué frecuencia. Así MONI puede reservar parte del cobro para ese pago.', 'categories'],
  ['settings', '#fontScaleControl', 'Adapta la vista a tu gusto', 'En Apariencia puedes probar distintos tamaños de letra y elegir los colores que prefieras. La vista de ejemplo te ayuda a revisar cómo se verá.', 'appearance'],
  ['settings', '#exportBackupBtn', 'Conserva una copia', 'Toca Exportar respaldo para guardar una copia de tus datos. En esta pantalla también puedes restaurar un respaldo, exportar el calendario o volver a editar tu configuración. Puedes volver al recorrido desde Ajustes → Recorrido guiado.', 'data']
];

export function createTour({ switchTab, setSettingsSection, state }) {
  const panel = document.createElement('aside');
  panel.id = 'appTour';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Recorrido de MONI');
  panel.innerHTML = `
    <div aria-live="polite">
      <div class="app-tour-top"><small></small><button type="button" class="app-tour-close" data-tour="stop" aria-label="Salir del recorrido">×</button></div>
      <progress aria-label="Progreso del recorrido"></progress>
      <select class="input-box" id="tourChapter" aria-label="Ir a una sección del recorrido" hidden>
        ${Object.entries(sections).map(([key, name]) => `<option value="${key}">${name}</option>`).join('')}
      </select>
      <h2 tabindex="-1"></h2>
      <p></p>
    </div>
    <div class="app-tour-actions">
      <button type="button" class="btn-secondary" data-tour="back">‹ Anterior</button>
      <button type="button" class="btn-primary" data-tour="next">Siguiente</button>
    </div>`;
  const spotlight = document.createElement('div');
  spotlight.id = 'appTourSpotlight';
  spotlight.hidden = true;
  spotlight.setAttribute('aria-hidden', 'true');
  document.body.append(spotlight, panel);
  const title = panel.querySelector('h2');
  const counter = panel.querySelector('small');
  const copy = panel.querySelector('p');
  const next = panel.querySelector('[data-tour="next"]');
  const back = panel.querySelector('[data-tour="back"]');
  let steps = fullSteps;
  const chapter = panel.querySelector('#tourChapter');
  chapter.addEventListener('change', () => {
    const nextIndex = steps.findIndex(step => step[0] === chapter.value);
    if (nextIndex < 0) return;
    index = nextIndex;
    display();
  });
  let index = -1;
  let target;
  let opener;
  let frame;
  const progress = panel.querySelector("progress");
  progress.max = fullSteps.length;

  const visible = node => node.getClientRects().length > 0;
  function clearTarget() { target?.classList.remove('app-tour-target'); }
  function positionBubble() {
    if (index < 0) return;
    const gutter = 10;
    const gap = 12;
    const viewport = window.visualViewport;
    const leftEdge = (viewport?.offsetLeft || 0) + gutter;
    const topEdge = (viewport?.offsetTop || 0) + gutter;
    const rightEdge = leftEdge + (viewport?.width || document.documentElement.clientWidth) - gutter * 2;
    const bottomEdge = topEdge + (viewport?.height || window.innerHeight) - gutter * 2;
    const bounds = target?.isConnected && visible(target) ? target.getBoundingClientRect() : null;
    const near = bounds && bounds.bottom > topEdge && bounds.top < bottomEdge &&
      bounds.right > leftEdge && bounds.left < rightEdge;
    panel.dataset.anchor = 'none';
    panel.dataset.tight = 'false';
    panel.style.removeProperty('--tour-space');
    panel.style.removeProperty('--tour-width');
    spotlight.hidden = !near;
    const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
    if (!near) {
      panel.style.left = (leftEdge + rightEdge - panel.offsetWidth) / 2 + 'px';
      panel.style.top = Math.max(topEdge, bottomEdge - panel.offsetHeight - 68) + 'px';
      return;
    }

    const left = Math.max(leftEdge - gutter, bounds.left - 4);
    const top = Math.max(topEdge - gutter, bounds.top - 4);
    const right = Math.min(rightEdge + gutter, bounds.right + 4);
    const bottom = Math.min(bottomEdge + gutter, bounds.bottom + 4);
    Object.assign(spotlight.style, {
      left: left + 'px', top: top + 'px', width: right - left + 'px', height: bottom - top + 'px'
    });
    const middle = (left + right) / 2;
    const above = Math.max(0, top - gap - topEdge);
    const below = Math.max(0, bottomEdge - bottom - gap);
    const naturalHeight = panel.offsetHeight;
    const placeBelow = below >= naturalHeight || below >= above;
    const space = placeBelow ? below : above;
    const sideLeft = left - gap - leftEdge;
    const sideRight = rightEdge - right - gap;

    // Use the space beside the control when neither vertical slot fits.
    if (space < naturalHeight && Math.max(sideLeft, sideRight) >= 220) {
      const toRight = sideRight >= sideLeft;
      panel.style.setProperty('--tour-width', Math.min(320, toRight ? sideRight : sideLeft) + 'px');
      panel.style.setProperty('--tour-space', bottomEdge - topEdge + 'px');
      panel.style.left = (toRight ? right + gap : left - gap - panel.offsetWidth) + 'px';
      panel.style.top = clamp((top + bottom - panel.offsetHeight) / 2, topEdge, bottomEdge - panel.offsetHeight) + 'px';
      return;
    }

    panel.style.setProperty('--tour-space', space + 'px');
    panel.dataset.tight = String(space < 135);
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const panelX = clamp(middle - width / 2, leftEdge, rightEdge - width);
    panel.dataset.anchor = placeBelow ? 'below' : 'above';
    panel.style.setProperty('--tour-pointer', clamp(middle - panelX, 17, width - 17) + 'px');
    panel.style.left = panelX + 'px';
    panel.style.top = (placeBelow ? bottom + gap : top - height - gap) + 'px';
  }
  function schedulePosition() {
    if (index < 0 || frame) return;
    frame = requestAnimationFrame(() => { frame = null; positionBubble(); });
  }
  window.addEventListener('resize', schedulePosition);
  document.addEventListener('animationend', event => {
    if (target && event.target instanceof Element && event.target.contains(target)) schedulePosition();
  });
  document.fonts?.ready.then(schedulePosition);
  window.visualViewport?.addEventListener('resize', schedulePosition);
  window.visualViewport?.addEventListener('scroll', schedulePosition);
  document.addEventListener('scroll', schedulePosition, { passive: true, capture: true });
  function pointAt() {
    clearTarget();
    target = steps[index][1].split(',').flatMap(selector => Array.from(document.querySelectorAll(selector))).find(visible);
    if (target) {
      target.classList.add('app-tour-target');
      target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    }
    positionBubble();
    schedulePosition();
  }
  function display(direction = 1) {
    const [tab, , heading, help, section] = steps[index];
    switchTab(tab);
    if (tab === 'settings' && section) setSettingsSection(section, false);
    if (tab === 'advice' && section === 'active') document.querySelector('[data-invest="active"]')?.click();
    progress.value = index + 1;
    chapter.value = tab;
    counter.textContent = `${sections[tab]} · ${index + 1} de ${steps.length}`;
    title.textContent = heading;
    copy.textContent = help;
    back.disabled = index === 0;
    next.textContent = index === steps.length - 1 ? 'Terminar' : 'Siguiente';
    panel.hidden = false;
    pointAt();
    if (!target && steps[index][1] === '#unassignedCard') {
      steps = steps.filter((_, position) => position !== index);
      progress.max = steps.length;
      if (direction < 0) index--;
      display();
      return;
    }
    title.focus({ preventScroll: true });
  }
  function stop() {
    index = -1;
    clearTarget();
    panel.hidden = true;
    spotlight.hidden = true;
    const focus = opener?.isConnected && visible(opener) ? opener : document.getElementById('headerTitle');
    focus?.focus({ preventScroll: true });
  }
  panel.addEventListener('click', event => {
    const action = event.target.closest('[data-tour]')?.dataset.tour;
    if (action === 'stop' || (action === 'next' && index === steps.length - 1)) stop();
    else if (action === 'next' || action === 'back') {
      const direction = action === 'back' ? -1 : 1;
      index += direction;
      display(direction);
    }
  });
  document.addEventListener('keydown', event => {
    if (index >= 0 && event.key === 'Escape' && !document.querySelector('dialog[open], .sheet-backdrop.open')) stop();
  });
  return quick => {
    if (!state.onboardingDone) return;
    chapter.hidden = quick === true;
    steps = quick === true ? fullSteps.filter(step => [
      '#editAvailableBtn', '#budgetViewToggle', '#budgetPrimaryAction', '#quickAddCustomBtn', '[data-card-key="savings"] > summary'
    ].includes(step[1])) : [...fullSteps];
    progress.max = steps.length;
    opener = document.activeElement;
    index = 0;
    display();
  };
}
