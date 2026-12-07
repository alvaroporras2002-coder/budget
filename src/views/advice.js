import { editColones } from '../domain/format.js';
import { calculatePosition, projectInterest } from '../domain/investment.js?v=lotaje';

const symbols = [
  ['XAU/USD', 'Oro'], ['XAG/USD', 'Plata'], ['EUR/USD', 'Euro / dólar'],
  ['GBP/USD', 'Libra / dólar'], ['BTC/USD', 'Bitcoin'], ['ETH/USD', 'Ethereum'],
  ['SOL/USD', 'Solana'], ['AAPL', 'Apple'], ['NVDA', 'NVIDIA'], ['MSFT', 'Microsoft'],
  ['SPY', 'ETF S&P 500'], ['QQQ', 'ETF Nasdaq 100'], ['DIA', 'ETF Dow Jones']
];
const publicCrypto = new Set(['BTC/USD', 'ETH/USD', 'SOL/USD']);
const frequency = '<option value="1">Anual</option><option value="4">Trimestral</option><option value="12" selected>Mensual</option><option value="52">Semanal</option>';
const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 8 });
const forex = new Set(['EUR/USD', 'GBP/USD']);
const accountCurrencies = { USD: 'Dólar estadounidense', CRC: 'Colón costarricense', EUR: 'Euro', GBP: 'Libra esterlina' };
const charts = {
  'EUR/USD': 'FX-EURUSD', 'GBP/USD': 'FX-GBPUSD', 'XAU/USD': 'OANDA-XAUUSD', 'XAG/USD': 'OANDA-XAGUSD',
  'BTC/USD': 'COINBASE-BTCUSD', 'ETH/USD': 'COINBASE-ETHUSD', 'SOL/USD': 'COINBASE-SOLUSD',
  AAPL: 'NASDAQ-AAPL', NVDA: 'NASDAQ-NVDA', MSFT: 'NASDAQ-MSFT',
  SPY: 'AMEX-SPY', QQQ: 'NASDAQ-QQQ', DIA: 'AMEX-DIA'
};

function readNumber(value, grouped = false) {
  const text = value.trim().replace(/[\s\u00a0\u202f]/g, '');
  if (grouped && /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text)) return Number(text.replaceAll(',', ''));
  if (grouped && /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(text)) return Number(text.replaceAll('.', '').replace(',', '.'));
  return /^\d+(?:[.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : NaN;
}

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
    <h2>Calculadora de riesgo y volumen</h2>
    <label>Instrumento<select name="instrument" id="marketSymbol" class="input-box">${symbols.map(([id, name]) => `<option value="${id}" ${id === 'EUR/USD' ? 'selected' : ''}>${id} · ${name}</option>`).join('')}</select></label>
    <section class="market-chart" aria-labelledby="marketChartTitle">
      <h3 id="marketChartTitle">Precio y gráfico del instrumento</h3>
      <iframe id="marketChart" loading="lazy"
        title="Precio y gráfico de mercado" referrerpolicy="no-referrer"></iframe>
      <p id="marketChartStatus" class="txt-sec" role="status"></p>
      <details id="marketFallback" hidden><summary>Ver referencia diaria de Forex</summary><p id="marketReference"></p><svg id="marketReferenceLine" viewBox="0 0 240 55" width="100%" height="75" role="img" aria-label="Evolución de la referencia diaria"></svg></details>
      <p class="txt-sec">Forex y cripto en tiempo real según el proveedor. Algunas bolsas suministran datos con retraso.</p>
      <div class="position-links"><a id="marketLiveChart" target="_blank" rel="noopener">Abrir gráfico en TradingView</a><a id="marketHistoryChart" target="_blank" rel="noopener">Histórico del instrumento</a></div>
    </section>
    <form id="positionForm" class="investment-grid">
      <label>Divisa de depósito<select name="currency" class="input-box">${Object.entries(accountCurrencies).map(([id, name]) => `<option value="${id}">${name} (${id})</option>`).join('')}</select></label>
      <label>Stop loss (en pips)<input name="stopPips" class="input-box" inputmode="decimal" value="200" required></label>
      <label>Saldo de la cuenta<input name="balance" class="input-box" inputmode="decimal" value="100000" required></label>
      <label>Tamaño de 1 pip<input name="pipSize" class="input-box" inputmode="decimal" value="0,0001" required></label>
      <div class="position-risk">
        <label>Riesgo<input name="riskInput" class="input-box" inputmode="decimal" value="2" required></label>
        <label>Modo<select name="riskMode" class="input-box"><option value="percent">%</option><option value="amount">Monto fijo</option></select></label>
      </div>
      <label>Tamaño del contrato (unidades por lote)<input name="unitsPerLot" class="input-box" inputmode="decimal" value="100000" required></label>
      <label id="positionConversion" hidden><span id="positionConversionLabel"></span><input name="conversion" class="input-box" inputmode="decimal" disabled></label>
      <button type="submit" class="btn-primary position-submit">Calcular</button>
    </form>
    <div id="positionResults" class="investment-results" aria-live="polite">Pulsa Calcular para ver lotes, unidades y dinero en riesgo.</div>
    <p class="txt-sec">Tamaño teórico antes de costos, deslizamiento y redondeo del bróker. Verifica el pip y las unidades por lote de tu contrato.</p>
    <details>
      <summary>Cotización de referencia</summary>
      <p class="txt-sec">Oro, plata, forex y acciones requieren una clave personal de Twelve Data y cobertura para el símbolo.</p>
      <label>Clave personal<input id="marketKey" class="input-box" type="password" autocomplete="off" spellcheck="false"></label>
      <button id="refreshQuote" type="button" class="btn-secondary">Actualizar cotización</button>
      <p id="marketQuote" class="txt-sec" aria-live="polite">La cotización es opcional para calcular.</p>
    </details>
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
  const conversionField = position.elements.conversion;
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

  const positionOutput = get('positionResults');
  const resetPosition = () => { positionOutput.textContent = 'Pulsa Calcular para actualizar los resultados.'; };
  const chartFrame = get('marketChart');
  let activeChart;

  function renderMarketChart() {
    const instrument = selectedMarket.value;
    const chart = charts[instrument];
    if (!chart) return;
    const theme = state.darkMode ? 'dark' : 'light';
    const chartKey = chart + ':' + theme;
    if (chartKey === activeChart) return;
    activeChart = chartKey;
    const symbol = chart.replace('-', ':');
    const url = new URL('https://s.tradingview.com/widgetembed/');
    url.search = new URLSearchParams({
      symbol, interval: '15', theme, style: '1', locale: 'es',
      timezone: 'America/Costa_Rica', hideideas: '1', hide_side_toolbar: '1'
    });
    chartFrame.title = `Precio y gráfico de ${instrument}`;
    chartFrame.src = url.href;
    loadMarketReference(instrument, chartKey);
  }

  async function loadMarketReference(instrument, chartKey) {
    const panel = get('marketFallback');
    panel.hidden = !forex.has(instrument);
    panel.open = false;
    const output = get('marketReference');
    const plot = get('marketReferenceLine');
    const status = get('marketChartStatus');
    status.textContent = 'Si el gráfico en vivo no carga, puedes abrirlo en TradingView.';
    plot.replaceChildren();
    output.textContent = '';
    if (panel.hidden) return;
    output.textContent = 'Consultando la referencia diaria…';
    const [base, quote] = instrument.split('/');
    const from = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
    const url = new URL(`https://api.frankfurter.dev/v1/${from}..`);
    url.search = new URLSearchParams({ base, symbols: quote });
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error('Referencia indisponible');
      const data = await response.json();
      if (activeChart !== chartKey) return;
      const rates = Object.entries(data.rates || {}).sort().map(([date, row]) => [date, row[quote]])
        .filter(([, rate]) => Number.isFinite(rate) && rate > 0);
      if (rates.length < 2) throw new Error('Serie incompleta');
      const [date, rate] = rates.at(-1);
      output.textContent = `1 ${base} = ${decimal.format(rate)} ${quote} · ${date} · Frankfurter, dato diario.`;
      const min = Math.min(...rates.map(([, value]) => value));
      const max = Math.max(...rates.map(([, value]) => value));
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      line.setAttribute('points', rates.map(([, value], index) =>
        `${4 + index * 232 / (rates.length - 1)},${max === min ? 27.5 : 49 - (value - min) * 43 / (max - min)}`).join(' '));
      line.setAttribute('fill', 'none');
      line.setAttribute('stroke', 'currentColor');
      line.setAttribute('stroke-width', '2');
      plot.replaceChildren(line);
    } catch {
      if (activeChart === chartKey) output.textContent = 'La referencia diaria no está disponible en este momento.';
    }
  }

  function updatePositionInstrument() {
    const symbol = selectedMarket.value;
    const isForex = forex.has(symbol);
    position.elements.pipSize.value = isForex ? '0,0001' : '';
    position.elements.unitsPerLot.value = isForex ? '100000' : '';
    const chart = charts[symbol];
    get('marketLiveChart').href = `https://www.tradingview.com/chart/?symbol=${chart.replace('-', '%3A')}`;
    get('marketHistoryChart').href = `https://www.tradingview.com/symbols/${chart}/`;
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

  function renderQuote(message = '') {
    const quote = quotes.get(selectedMarket.value);
    if (!quote) { quoteOutput.textContent = message || 'La cotización es opcional para calcular.'; return; }
    const status = quote.closed ? 'Mercado cerrado' : !quote.time ? 'Hora sin verificar'
      : Date.now() - quote.time > 120000 ? 'Con retraso'
      : quote.publicCrypto ? 'En vivo (última operación)' : 'Reciente · latencia del proveedor sin verificar';
    quoteOutput.textContent = [`$${decimal.format(quote.price)} · ${quote.source} · ${status}`,
      quote.time ? new Date(quote.time).toLocaleString('es-CR') : '', message].filter(Boolean).join(' · ');
  }

  selectedMarket.addEventListener('change', () => {
    updatePositionInstrument();
    renderMarketChart();
    resetPosition();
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
    const dist = computeDistribution();
    get('investmentBudgetSummary').innerHTML = `<h2>Tu presupuesto</h2><p>Ahorro e inversión en este cobro <strong>${fmtMoney(dist.amounts.savings || 0)}</strong></p>`;
    renderProjection();
    renderMarketChart();
    renderQuote();
  };
}
