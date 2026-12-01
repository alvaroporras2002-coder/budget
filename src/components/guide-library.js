import { basics, guides } from '../content/guides.js';

export const libraryMarkup = `
  <section id="guideLibrary" class="guide-library" aria-labelledby="guideHeading">
    <header class="guide-heading">
      <h2 id="guideHeading">Guías para decidir</h2>
      <p>Elige lo que estás viviendo y encuentra un paso que puedas dar hoy.</p>
    </header>
    <div class="guide-grid">
      ${guides.map(guide => `
        <button type="button" class="guide-card glass-card" data-guide="${guide.id}">
          <img src="${guide.cover}" alt="" loading="lazy" decoding="async" width="480" height="480" />
          <span class="guide-card-copy">
            <span class="eyebrow">${guide.tag}</span>
            <strong>${guide.title}</strong>
          </span>
        </button>`).join('')}
    </div>
  </section>

  <section class="glass-card p-16 learning-library" aria-labelledby="learningHeading">
    <h2 id="learningHeading">Dinero en la práctica</h2>
    ${basics.map(item => `<details><summary>${item.title}</summary><p>${item.body}</p></details>`).join('')}
  </section>

  <dialog class="product-dialog guide-dialog" id="guideDialog" aria-labelledby="guideDialogTitle">
    <div id="guideDetail"></div>
  </dialog>`;

export function initGuideLibrary(switchTab) {
  const library = document.getElementById('guideLibrary');
  const dialog = document.getElementById('guideDialog');
  const detail = document.getElementById('guideDetail');
  let opener = null;

  library.addEventListener('click', event => {
    const button = event.target.closest('[data-guide]');
    const guide = guides.find(guide => guide.id === button?.dataset.guide);
    if (!guide) return;
    opener = button;
    detail.innerHTML = `
      <div class="guide-dialog-cover">
        <img src="${guide.cover}" alt="" width="480" height="480" />
        <button class="icon-control" type="button" data-close-guide aria-label="Cerrar guía">×</button>
      </div>
      <div class="guide-dialog-copy">
        <span class="eyebrow">${guide.tag}</span>
        <h2 id="guideDialogTitle">${guide.title}</h2>
        <p>${guide.intro}</p>
        <ol>${guide.exercise.map(step => `<li>${step}</li>`).join('')}</ol>
        <p class="guide-prompt">${guide.prompt}</p>
        <button type="button" class="btn-primary" data-guide-action="${guide.tab}">${guide.action}</button>
      </div>`;
    dialog.showModal();
  });

  detail.addEventListener('click', event => {
    if (event.target.closest('[data-close-guide]')) dialog.close();
    const action = event.target.closest('[data-guide-action]');
    if (action) {
      dialog.close();
      switchTab(action.dataset.guideAction, true);
    }
  });
  dialog.addEventListener('close', () => {
    if (opener?.closest('.tab-view.active')) opener.focus({ preventScroll: true });
  });
}
