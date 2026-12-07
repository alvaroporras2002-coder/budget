import { editColones } from '../domain/format.js';
import { calculatePosition, projectInterest } from '../domain/investment.js?v=lotaje';

const symbols = [
  ['XAU/USD', 'Oro'], ['XAG/USD', 'Plata'], ['EUR/USD', 'Euro / dólar'],
  ['GBP/USD', 'Libra / dólar'], ['BTC/USD', 'Bitcoin'], ['ETH/USD', 'Ethereum'],
  ['SOL/USD', 'Solana'], ['AAPL', 'Apple'], ['NVDA', 'NVIDIA'], ['MSFT', 'Microsoft'],
  ['SPY', 'ETF S&P 500'], ['QQQ', 'ETF Nasdaq 100'], ['DIA', 'ETF Dow Jones']
];
const frequency = '<option value="1">Anual</option><option value="4">Trimestral</option><option value="12" selected>Mensual</option><option value="52">Semanal</option>';
const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 8 });
const forex = new Set(['EUR/USD', 'GBP/USD']);
const accountCurrencies = { USD: 'Dólar estadounidense', CRC: 'Colón costarricense', EUR: 'Euro', GBP: 'Libra esterlina' };
function readNumber(value, grouped = false) {
  const text = value.trim().replace(/[\s\u00a0\u202f]/g, '');
  if (grouped && /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) return Number(text.replaceAll(',', ''));
  if (grouped && /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(text)) return Number(text.replaceAll('.', '').replace(',', '.'));
  return /^\d+(?:[.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : NaN;
}

export const markup = `
<main id="view-advice" class="tab-view">
  <div class="design-switch design-invest-switch" role="group" aria-label="Herramienta de inversión">
    <button type="button" data-invest="interest" aria-pressed="true">Interés compuesto</button>
    <button type="button" data-invest="position" aria-pressed="false">Lotaje</button>
  </div>
  <section class="investment-tool design-invest-tool" data-invest-panel="interest">
    <div class="balance-hero design-interest-summary" id="interestResults" aria-live="polite"></div>
    <div id="interestChart" class="investment-chart"></div>
    <p class="txt-sec">Proyección educativa con tasa constante y aportes al cierre de cada período.</p>
    <form id="interestForm" class="investment-grid">
      <label>Monto inicial<input name="principal" class="input-box" inputmode="decimal" placeholder="0"></label>
      <label id="contributionLabel"><span>Aporte mensual</span><input name="contribution" class="input-box" inputmode="decimal" placeholder="0"></label>
      <label>Tasa anual nominal (%)<input name="rate" class="input-box" type="number" min="0" max="100" step="any" value="5"></label>
      <label>Plazo en años<input name="years" class="input-box" type="number" min="1" max="60" value="5"></label>
      <label>Frecuencia de aporte<select name="deposits" class="input-box">${frequency}</select></label>
      <label>Capitalización<select name="compounding" class="input-box">${frequency}</select></label>
    </form>
    <button id="useMonthlySavings" type="button" class="btn-secondary">Usar mi ahorro mensual estimado</button>
  </section>
  <section class="glass-card p-16 investment-tool design-invest-tool" data-invest-panel="position" hidden>
    <h2>Calculadora de riesgo y volumen</h2>
    <label>Instrumento<select name="instrument" id="marketSymbol" class="input-box">${symbols.map(([id, name]) => `<option value="${id}" ${id === 'EUR/USD' ? 'selected' : ''}>${id} · ${name}</option>`).join('')}</select></label>
    <form id="positionForm" class="investment-grid">
      <label>Divisa de depósito<select name="currency" class="input-box">${Object.entries(accountCurrencies).map(([id, name]) => `<option value="${id}">${name} (${id})</option>`).join('')}</select></label>
      <label>Stop loss (en pips)<input name="stopPips" class="input-box" inputmode="decimal" value="200" required></label>
      <label>Saldo de la cuenta<input name="balance" class="input-box" inputmode="decimal" value="100000" required></label>
      <div class="position-risk">
        <label>Riesgo<input name="riskInput" class="input-box" inputmode="decimal" value="2" required></label>
        <label>Modo<select name="riskMode" class="input-box"><option value="percent">%</option><option value="amount">Monto fijo</option></select></label>
      </div>
      <details class="design-contract"><summary>Datos del contrato</summary>
        <label>Tamaño de 1 pip<input name="pipSize" class="input-box" inputmode="decimal" value="0,0001" required></label>
        <label>Unidades por lote<input name="unitsPerLot" class="input-box" inputmode="decimal" value="100000" required></label>
      </details>
      <label id="positionConversion" hidden><span id="positionConversionLabel"></span><input name="conversion" class="input-box" inputmode="decimal" disabled></label>
      <button type="submit" class="btn-primary position-submit">Calcular</button>
    </form>
    <div id="positionResults" class="investment-results" aria-live="polite" hidden></div>
  </section>
</main>`;

export function createView({ computeDistribution, fmtMoney, parseNum, saveState, state }) {
  const get = id => document.getElementById(id);
  const interest = get('interestForm');
  const position = get('positionForm');
  const moneyFields = [interest.elements.principal, interest.elements.contribution];
  const selectedMarket = get('marketSymbol');
  const conversionField = position.elements.conversion;
  let initialized = false;
  const switches = [...document.querySelectorAll('[data-invest]')];
  const panels = [...document.querySelectorAll('[data-invest-panel]')];
  switches.forEach(button => button.addEventListener('click', () => {
    switches.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    panels.forEach(panel => { panel.hidden = panel.dataset.investPanel !== button.dataset.invest; });
  }));
  position.addEventListener('invalid', event => {
    const details = event.target.closest('details');
    if (details) details.open = true;
  }, true);

  function grouped(field) {
    if (state.currency !== 'USD') { editColones(field); return; }
    const raw = field.value.replaceAll(',', '');
    if (!/^\d*(\.\d{0,2})?$/.test(raw)) return;
    const [head, tail] = raw.split('.');
    const text = head.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (tail === undefined ? '' : '.' + tail);
    if (text === field.value) return;
    const after = field.value.slice(field.selectionStart).replaceAll(',', '').length;
    field.value = text;
    let caret = text.length;
    let left = after;
    while (caret && left) if (text[--caret] !== ',') left--;
    field.setSelectionRange(caret, caret);
  }

  function saveProjection() {
    const data = new FormData(interest);
    state.marketSim.initialSum = parseNum(data.get('principal'));
    state.marketSim.monthlyContrib = parseNum(data.get('contribution'));
    state.marketSim.years = Math.max(1, Math.min(60, Number(data.get('years')) || 5));
    state.marketSim.rate = Math.max(0, Math.min(100, Number(data.get('rate')) || 0));
    state.marketSim.deposits = Number(data.get('deposits'));
    state.marketSim.compounding = Number(data.get('compounding'));
    saveState();
  }

  function renderProjection() {
    const deposits = Number(interest.elements.deposits.value);
    get('contributionLabel').firstElementChild.textContent = {
      1: 'Aporte anual', 4: 'Aporte trimestral', 12: 'Aporte mensual', 52: 'Aporte semanal'
    }[deposits];
    const result = projectInterest({
      principal: parseNum(interest.elements.principal.value), contribution: parseNum(interest.elements.contribution.value),
      rate: Math.max(0, Math.min(100, Number(interest.elements.rate.value) || 0)),
      years: Math.max(1, Math.min(60, Number(interest.elements.years.value) || 5)),
      deposits, compounding: Number(interest.elements.compounding.value)
    });
    get('interestResults').innerHTML = `<span>Monto final estimado</span><strong>${fmtMoney(result.total)}</strong>
      <div class="design-interest-breakdown"><span>Aportes <b>${fmtMoney(result.contributed)}</b></span>
      <span>Intereses <b>${fmtMoney(result.interest)}</b></span></div>`;
    get('interestChart').innerHTML = `<div role="img" aria-label="Aportes ${fmtMoney(result.contributed)} más interés ${fmtMoney(result.interest)}">
      <span style="width:${result.total ? result.contributed / result.total * 100 : 0}%"></span>
    </div><small>Aportes <span>Interés</span></small>`;
  }

  const positionOutput = get('positionResults');
  const resetPosition = () => { positionOutput.hidden = true; };
  function updatePositionInstrument() {
    const symbol = selectedMarket.value;
    const isForex = forex.has(symbol);
    position.elements.pipSize.value = isForex ? '0,0001' : '';
    position.elements.unitsPerLot.value = isForex ? '100000' : '';
    position.querySelector('.design-contract').open = !isForex;
  }

  function updatePositionCurrency() {
    const code = position.elements.currency.value;
    const needsConversion = code !== 'USD';
    get('positionConversion').hidden = !needsConversion;
    conversionField.disabled = !needsConversion;
    conversionField.required = needsConversion;
    conversionField.value = code === 'CRC' && state.exchangeRate > 0 ? String(state.exchangeRate) : '';
    get('positionConversionLabel').textContent = `Cuántos ${code} vale 1 USD`;
  }

  position.addEventListener('submit', event => {
    event.preventDefault();
    const { balance, riskInput, riskMode, stopPips, pipSize, unitsPerLot, currency } = position.elements;
    const result = calculatePosition({
      balance: readNumber(balance.value, true), riskInput: readNumber(riskInput.value, riskMode.value === 'amount'),
      riskMode: riskMode.value, stopPips: readNumber(stopPips.value),
      pipSize: readNumber(pipSize.value), unitsPerLot: readNumber(unitsPerLot.value, true),
      conversion: conversionField.disabled ? 1 : readNumber(conversionField.value)
    });
    positionOutput.hidden = false;
    if (!result) {
      positionOutput.textContent = 'Revisa que los valores sean positivos y que el riesgo no supere el saldo de la cuenta.';
      return;
    }
    const money = new Intl.NumberFormat('es-CR', { style: 'currency', currency: currency.value });
    positionOutput.innerHTML = `<p>Lotes <strong>${decimal.format(result.lots)}</strong></p>
      <p>Unidades <strong>${decimal.format(result.units)}</strong></p>
      <p>Dinero en riesgo <strong>${money.format(result.risk)}</strong></p>`;
  });
  position.addEventListener('input', resetPosition);
  position.elements.currency.addEventListener('change', updatePositionCurrency);
  updatePositionInstrument();
  updatePositionCurrency();

  selectedMarket.addEventListener('change', () => {
    updatePositionInstrument();
    resetPosition();
  });
  interest.addEventListener('submit', event => event.preventDefault());
  interest.addEventListener('input', event => {
    if (moneyFields.includes(event.target)) grouped(event.target);
    renderProjection();
  });
  interest.addEventListener('change', saveProjection);
  get('useMonthlySavings').addEventListener('click', () => {
    const dist = computeDistribution();
    const perYear = { weekly: 52, biweekly: state.paySchedule.fortnightMode === 'semimonthly' ? 24 :
      365 / (state.paySchedule.fortnightMode === 'every14' ? 14 : 15), monthly: 12 }[state.period];
    interest.elements.deposits.value = '12';
    interest.elements.contribution.value = String(Math.round((dist.amounts.savings || 0) * perYear / 12));
    grouped(interest.elements.contribution);
    saveProjection();
    renderProjection();
  });

  return function renderAdviceView() {
    const sim = state.marketSim;
    if (!initialized || !interest.contains(document.activeElement)) {
      moneyFields[0].value = sim.initialSum ? String(sim.initialSum) : '';
      moneyFields[1].value = sim.monthlyContrib ? String(sim.monthlyContrib) : '';
      moneyFields.forEach(grouped);
      interest.elements.rate.value = sim.rate ?? 5;
      interest.elements.years.value = sim.years || 5;
      interest.elements.deposits.value = sim.deposits || 12;
      interest.elements.compounding.value = sim.compounding || 12;
      initialized = true;
    }
    renderProjection();
  };
}
