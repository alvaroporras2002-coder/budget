import { isDateKey } from './calendar.js';

const cacheKey = 'moni_fx_bccr_usd_crc_v1';
const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica', year: 'numeric', month: '2-digit', day: '2-digit' });
let pending;
let lastAttempt = 0;

function validQuote(quote) {
  return quote && Number.isFinite(quote.rate) && quote.rate > 0 &&
    isDateKey(quote.date);
}

export function cachedExchangeRate() {
  try {
    const quote = JSON.parse(localStorage.getItem(cacheKey));
    return validQuote(quote) ? quote : null;
  } catch { return null; }
}

export async function refreshExchangeRate() {
  const cached = cachedExchangeRate();
  const now = Date.now();
  if (pending) return pending;
  if (cached?.date === dayFormat.format(now) || (lastAttempt && now - lastAttempt < (cached ? 3600000 : 60000))) return cached;
  lastAttempt = now;
  pending = (async () => {
    try {
      const response = await fetch('https://api.frankfurter.dev/v2/providers/bccr/rate/crc/usd', {
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) return cached;
      const row = await response.json();
      const quote = { date: row.date, rate: 1 / row.rate };
      if (typeof row.rate !== 'number' || row.base !== 'CRC' || row.quote !== 'USD' || !validQuote(quote) || (cached && quote.date < cached.date)) return cached;
      try { localStorage.setItem(cacheKey, JSON.stringify(quote)); } catch { /* Available for this view. */ }
      return quote;
    } catch {
      return cached;
    } finally {
      pending = null;
    }
  })();
  return pending;
}
