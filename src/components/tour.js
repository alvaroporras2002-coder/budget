const steps = [
  ['split', '#editAvailableBtn', 'Empieza con tu cobro', 'Toca Pago reportado para anotar lo que realmente recibiste. Presupuestar es decidir qué harás con ese dinero antes de gastarlo.'],
  ['split', '#budgetViewFrequency', 'Elige qué período ver', 'Toca Vista. 1M es mes, 1Q es quincena y 1S es semana. Así puedes revisar tu presupuesto en otra frecuencia.'],
  ['split', '#budgetPrimaryAction', 'Registra lo que sucede', 'Toca el botón principal. Si aún falta reportar el cobro, podrás anotarlo. Cuando ya lo hayas reportado, aquí podrás registrar un gasto y elegir de qué sobre sale.'],
  ['split', '#sumFixedAmt', 'Entiende cómo se repartió', 'Los pagos fijos son montos que ya conoces, como el alquiler. Mira el detalle para ver qué se apartó para fijos, sobres automáticos, ahorro y metas.'],
  ['split', '#quickAddCustomBtn', 'Separa dinero en sobres', 'Un sobre agrupa dinero para un propósito, como comida o transporte. Toca Añadir sobre para crear el tuyo. Abre un sobre existente para revisar su monto, editarlo o marcarlo como listo cuando realmente apartes el dinero.'],
  ['split', '[data-card-key="savings"] > summary', 'Aparta dinero para el futuro', 'Abre Ahorro e inversión. Revisa cuánto destinas al fondo de emergencia y cuánto a inversión. Puedes ingresar los montos reales y elegir a qué sobre o meta va el sobrante.'],
  ['split', '#unassignedCard', 'Decide qué hacer con el sobrante', 'Si queda dinero sin asignar, toca esta tarjeta para repartirlo o dejarlo disponible.'],
  ['extras', '#extraAmountInput', 'Reparte dinero extra', 'Anota un bono, una venta u otro ingreso aparte. Escribe el monto para ver el reparto sugerido. Con Manual eliges los destinos; toca Guardar cuando el reparto esté listo.'],
  ['goals', '#openNewGoalBtn, .create-first-goal', 'Ponle un objetivo a tu ahorro', 'Toca Nueva meta o Crear primera meta. Indica qué quieres, cuánto cuesta y en cuánto tiempo. Usa Aportar cuando ya tengas dinero separado.'],
  ['goals', '[data-savings-card="emergency"] summary', 'Protege tus gastos básicos', 'El fondo de emergencia es dinero reservado para imprevistos. Toca Editar fondo de emergencia para ajustar el objetivo, el saldo inicial o dónde lo guardas.'],
  ['history', '#historyMonth', 'Encuentra tus movimientos', 'Toca Período para elegir el mes. Usa los filtros para encontrar cobros, pagos, extras, aportes o gastos. Toca un registro para ver sus detalles.'],
  ['advice', '[data-invest="interest"]', 'Prueba una proyección', 'Toca Interés compuesto. Cambia el monto inicial, lo que aportarías y el plazo para comparar escenarios. El resultado es una estimación.'],
  ['advice', '[data-invest="position"]', 'Revisa el tamaño de una operación', 'Toca Lotaje. La calculadora usa el instrumento, el saldo y cuánto arriesgarías para estimar el tamaño de la operación.'],
  ['advice', '[data-invest="active"]', 'Lleva tus inversiones registradas', 'Toca Inversiones activas para registrar qué compraste, el monto y si fue en colones o dólares. Allí también encuentras el tipo de cambio de referencia.'],
  ['settings', '[data-settings-section="profile"]', 'Personaliza tu perfil', 'Toca Perfil para ajustar tus datos, preferencias y moneda del presupuesto.'],
  ['settings', '[data-settings-section="calendar"]', 'Ajusta cuándo cobras', 'Abre el calendario de cobros para revisar las fechas y la frecuencia con que recibes dinero.'],
  ['settings', '[data-settings-section="categories"]', 'Edita sobres y deudas', 'En Categorías y deudas puedes añadir sobres, cambiar su reparto y registrar el saldo y la cuota de una deuda.'],
  ['settings', '[data-settings-section="appearance"]', 'Adapta la vista a tu gusto', 'En Apariencia puedes cambiar el tema y el tamaño del texto.'],
  ['settings', '[data-settings-section="data"]', 'Conserva una copia', 'En Datos puedes exportar o restaurar un respaldo, exportar el calendario y volver a editar la configuración. Desde Ajustes → Cómo funciona puedes repetir este recorrido.']
];

export function createTour({ switchTab, state }) {
  const panel = document.createElement('aside');
  panel.id = 'appTour';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Recorrido de MONI');
  panel.innerHTML = `
    <div aria-live="polite">
      <div class="app-tour-top"><small></small><button type="button" class="app-tour-close" data-tour="stop" aria-label="Salir del recorrido">×</button></div>
      <progress aria-label="Progreso del recorrido"></progress>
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
  let index = -1;
  let target;
  let opener;
  let frame;
  const progress = panel.querySelector("progress");
  progress.max = steps.length;

  const visible = node => node.getClientRects().length > 0;
  function clearTarget() { target?.classList.remove('app-tour-target'); }
  function positionBubble() {
    if (index < 0) return;
    const gutter = 12;
    const gap = 16;
    const viewportX = document.documentElement.clientWidth;
    const viewportY = window.innerHeight;
    const bounds = target?.isConnected && visible(target) ? target.getBoundingClientRect() : null;
    const near = bounds && bounds.bottom > 0 && bounds.top < viewportY;
    spotlight.hidden = !near;
    panel.dataset.anchor = 'none';
    if (!near) {
      panel.style.left = Math.max(gutter, (viewportX - panel.offsetWidth) / 2) + 'px';
      panel.style.top = Math.max(gutter, viewportY - panel.offsetHeight - 82) + 'px';
      return;
    }
    const left = Math.max(3, bounds.left - 5);
    const top = Math.max(3, bounds.top - 5);
    const right = Math.min(viewportX - 3, bounds.right + 5);
    const bottom = Math.min(viewportY - 3, bounds.bottom + 5);
    Object.assign(spotlight.style, {
      left: left + 'px', top: top + 'px', width: right - left + 'px', height: bottom - top + 'px'
    });
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const middle = (left + right) / 2;
    const clamp = (value, min, max) => Math.min(Math.max(min, max), Math.max(min, value));
    const panelX = clamp(middle - width / 2, gutter, viewportX - width - gutter);
    const above = top - gap - gutter;
    const below = viewportY - bottom - gap - gutter;
    const placeBelow = below >= height || below >= above;
    const space = placeBelow ? below : above;
    const panelY = placeBelow ? bottom + gap : top - height - gap;
    panel.dataset.anchor = space >= height ? (placeBelow ? 'below' : 'above') : 'none';
    panel.style.setProperty('--tour-pointer', clamp(middle - panelX, 21, width - 21) + 'px');
    panel.style.left = panelX + 'px';
    panel.style.top = clamp(panelY, gutter, viewportY - height - gutter) + 'px';
  }
  function schedulePosition() {
    if (index < 0 || frame) return;
    frame = requestAnimationFrame(() => { frame = null; positionBubble(); });
  }
  window.addEventListener('resize', schedulePosition);
  document.addEventListener('scroll', schedulePosition, { passive: true, capture: true });
  function pointAt() {
    clearTarget();
    target = Array.from(document.querySelectorAll(steps[index][1])).find(visible);
    if (target) {
      target.classList.add('app-tour-target');
      target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    }
    positionBubble();
    schedulePosition();
  }
  function display() {
    const [tab, , heading, help] = steps[index];
    switchTab(tab);
    progress.value = index + 1;
    counter.textContent = `Paso ${index + 1} de ${steps.length}`;
    title.textContent = heading;
    copy.textContent = help;
    back.disabled = index === 0;
    next.textContent = index === steps.length - 1 ? 'Terminar' : 'Siguiente';
    panel.hidden = false;
    pointAt();
    if (!target && steps[index][1] === '#unassignedCard') {
      copy.textContent += ' La tarjeta aparece cuando hay un sobrante.';
    }
    positionBubble();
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
      index += action === 'back' ? -1 : 1;
      display();
    }
  });
  document.addEventListener('keydown', event => {
    if (index >= 0 && event.key === 'Escape' && !document.querySelector('dialog[open], .sheet-backdrop.open')) stop();
  });
  return () => {
    if (!state.onboardingDone) return;
    opener = document.activeElement;
    index = 0;
    display();
  };
}
