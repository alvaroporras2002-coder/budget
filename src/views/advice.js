import { editColones } from '../domain/format.js';
import { calculatePosition, projectInterest } from '../domain/investment.js';

const symbols = [
  ['XAU/USD', 'Oro'], ['XAG/USD', 'Plata'], ['EUR/USD', 'Euro / dólar'],
  ['GBP/USD', 'Libra / dólar'], ['BTC/USD', 'Bitcoin'], ['ETH/USD', 'Ethereum'],
  ['SOL/USD', 'Solana'], ['AAPL', 'Apple'], ['NVDA', 'NVIDIA'], ['MSFT', 'Microsoft'],
  ['SPY', 'ETF S&P 500'], ['QQQ', 'ETF Nasdaq 100'], ['DIA', 'ETF Dow Jones']
];
const publicCrypto = new Set(['BTC/USD', 'ETH/USD', 'SOL/USD']);
const frequency = '<option value="1">Anual</option><option value="4">Trimestral</option><option value="12" selected>Mensual</option><option value="52">Semanal</option>';
const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 8 });
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const markup = `
<main id="view-advice" class="tab-view">
  <button id="backToBudgetBtn" type="button" class="text-control">‹ Volver a Presupuesto</button>
  <section id="investmentBudgetSummary" class="glass-card p-16"></section>
  <section class="glass-card p-16 investment-tool">
    <h2>Simulador de interés compuesto</h2>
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
    <div id="interestResults" class="investment-results" aria-live="polite"></div>
    <div id="interestChart" class="investment-chart"></div>
  </section>
  <section class="glass-card p-16 investment-tool">
    <h2>Tamaño de posición</h2>
    <p class="txt-sec">Calculadora educativa. El resultado excluye costos y deslizamiento. Para usar USD el precio debe cotizar en USD.</p>
    <label>Activo en USD<select id="marketSymbol" class="input-box">${symbols.map(([id, name]) => `<option value="${id}">${name} · ${id}</option>`).join('')}</select></label>
    <details>
      <summary>Conectar cotizaciones de Twelve Data</summary>
      <p class="txt-sec">Oro, plata, forex y acciones requieren una clave personal y cobertura para el símbolo. La clave se usa desde este navegador durante esta sesión de la página.</p>
      <label>Clave personal<input id="marketKey" class="input-box" type="password" autocomplete="off" spellcheck="false"></label>
    </details>
    <button id="refreshQuote" type="button" class="btn-secondary">Actualizar cotización</button>
    <button id="useMarketQuote" type="button" class="btn-secondary" disabled>Usar como entrada</button>
    <p id="marketQuote" class="txt-sec" aria-live="polite">Puedes ingresar el precio manualmente.</p>
    <form id="positionForm" class="investment-grid">
      <label>Saldo en USD<input name="balance" class="input-box" type="number" min="0" step="any" inputmode="decimal"></label>
      <label>Riesgo (%)<input name="riskPercent" class="input-box" type="number" min="0" max="100" step="any" inputmode="decimal" value="1"></label>
      <label>Entrada<input name="entry" class="input-box" type="number" min="0" step="any" inputmode="decimal"></label>
      <label>Stop loss<input name="stop" class="input-box" type="number" min="0" step="any" inputmode="decimal"></label>
      <label>Dirección<select name="direction" class="input-box"><option value="buy">Compra</option><option value="sell">Venta</option></select></label>
      <label>Unidades por lote<input name="unitsPerLot" class="input-box" type="number" min="0" step="any" inputmode="decimal" value="1"></label>
      <label>Paso de lote del bróker<input name="step" class="input-box" type="number" min="0" step="any" inputmode="decimal" value="0.01"></label>
    </form>
    <p class="txt-sec">Confirma el tamaño del contrato y el paso de lote con tu bróker.</p>
    <div id="positionResults" class="investment-results" aria-live="polite"></div>
  </section>
</main>`;

export function createView({ computeDistribution, fmtMoney, parseNum, saveState, state }) {
  const get = id => document.getElementById(id);
  const interest = get('interestForm');
  const position = get('positionForm');
  const moneyFields = [interest.elements.principal, interest.elements.contribution];
  const selectedMarket = get('marketSymbol');
  const quoteOutput = get('marketQuote');
  const refresh = get('refreshQuote');
  const useQuote = get('useMarketQuote');
  const quotes = new Map();
  let initialized = false;
  let quoteRequest;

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
    get('interestResults').innerHTML = `<p>Aportado <strong>${fmtMoney(result.contributed)}</strong></p>
      <p>Interés acumulado <strong>${fmtMoney(result.interest)}</strong></p>
      <p>Monto final <strong>${fmtMoney(result.total)}</strong></p>`;
    get('interestChart').innerHTML = `<div role="img" aria-label="Aportes ${fmtMoney(result.contributed)} más interés ${fmtMoney(result.interest)}">
      <span style="width:${result.total ? result.contributed / result.total * 100 : 0}%"></span>
    </div><small>Aportes <span>Interés</span></small>`;
  }

  function renderPosition() {
    const values = Object.fromEntries(new FormData(position));
    const result = calculatePosition({ ...Object.fromEntries(Object.entries(values).map(([key, value]) => [key, Number(value)])), direction: values.direction });
    get('positionResults').innerHTML = result ? `<p>Tamaño <strong>${decimal.format(result.lots)} lotes</strong> · ${decimal.format(result.units)} unidades</p>
      <p>Riesgo máximo <strong>${usd.format(result.risk)}</strong></p>
      <p>Pérdida estimada al stop <strong>${usd.format(result.estimatedLoss)}</strong></p>
      ${state.exchangeRate > 0 ? `<p>Equivalente al stop <strong>₡${decimal.format(Math.round(result.estimatedLoss * state.exchangeRate))}</strong> al tipo de cambio de MONI</p>` : ''}`
      : '<p>Completa los campos. En una compra el stop va debajo de la entrada; en una venta, encima.</p>';
  }

  function renderQuote(message = '') {
    const quote = quotes.get(selectedMarket.value);
    useQuote.disabled = !quote;
    if (!quote) { quoteOutput.textContent = message || 'Puedes ingresar el precio manualmente.'; return; }
    const status = quote.closed ? 'Mercado cerrado' : !quote.time ? 'Hora sin verificar'
      : Date.now() - quote.time > 120000 ? 'Con retraso'
      : quote.publicCrypto ? 'En vivo (última operación)' : 'Reciente · latencia del proveedor sin verificar';
    quoteOutput.textContent = [`$${decimal.format(quote.price)} · ${quote.source} · ${status}`,
      quote.time ? new Date(quote.time).toLocaleString('es-CR') : '', message].filter(Boolean).join(' · ');
  }

  selectedMarket.addEventListener('change', () => {
    quoteRequest?.abort();
    refresh.disabled = false;
    renderQuote();
  });
  refresh.addEventListener('click', async () => {
    const symbol = selectedMarket.value;
    const isCrypto = publicCrypto.has(symbol);
    const key = get('marketKey').value.trim();
    if (!isCrypto && !key) { renderQuote('Ingresa tu clave personal de Twelve Data o usa un precio manual.'); return; }
    const url = isCrypto ? new URL(`https://api.exchange.coinbase.com/products/${symbol.replace('/', '-')}/ticker`)
      : new URL('https://api.twelvedata.com/quote');
    if (!isCrypto) url.search = new URLSearchParams({ symbol, interval: '1min', apikey: key });
    const request = new AbortController();
    quoteRequest = request;
    const timeout = setTimeout(() => request.abort(), 10000);
    refresh.disabled = true;
    renderQuote('Consultando…');
    try {
      const response = await fetch(url, { signal: request.signal, referrerPolicy: 'no-referrer' });
      const data = await response.json();
      const price = Number(isCrypto ? data.price : data.close);
      if (!response.ok || data.status === 'error' || !Number.isFinite(price) || price <= 0) throw new Error('Cotización indisponible');
      quotes.set(symbol, {
        price, source: isCrypto ? 'Coinbase Exchange' : 'Twelve Data',
        time: isCrypto ? Date.parse(data.time) : Number(data.timestamp) * 1000,
        closed: data.is_market_open === false, publicCrypto: isCrypto
      });
      if (selectedMarket.value === symbol) renderQuote();
    } catch {
      if (selectedMarket.value === symbol) renderQuote('Cotización indisponible. Puedes usar el último dato o ingresar el precio manual.');
    } finally {
      clearTimeout(timeout);
      if (quoteRequest === request) refresh.disabled = false;
    }
  });
  useQuote.addEventListener('click', () => {
    const quote = quotes.get(selectedMarket.value);
    if (quote) position.elements.entry.value = quote.price;
    renderPosition();
  });
  for (const form of [interest, position]) form.addEventListener('submit', event => event.preventDefault());
  interest.addEventListener('input', event => {
    if (moneyFields.includes(event.target)) grouped(event.target);
    renderProjection();
  });
  interest.addEventListener('change', saveProjection);
  position.addEventListener('input', renderPosition);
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
    const dist = computeDistribution();
    get('investmentBudgetSummary').innerHTML = `<h2>Tu presupuesto</h2><p>Ahorro e inversión en este cobro <strong>${fmtMoney(dist.amounts.savings || 0)}</strong></p>`;
    renderProjection();
    renderPosition();
    renderQuote();
  };
}
