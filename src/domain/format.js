export function getSym(currency) {
  return currency === 'USD' ? '$' : '₡';
}

export function fmtMoney(amount, currency) {
  const val = Number(amount) || 0;
  return (val < 0 ? '−' : '') + getSym(currency) + Math.abs(val).toLocaleString('en-US', {
    maximumFractionDigits: 2
  });
}

export function fmtInput(num, currency) {
  if (!num && num !== 0) return '';
  return Number(num).toLocaleString('en-US', { maximumFractionDigits: currency === 'USD' ? 2 : 0, useGrouping: currency !== 'USD' });
}

export function parseNum(str, currency) {
  if (currency === 'USD') {
    const raw = String(str ?? '').trim();
    const normalized = raw.includes('.') ? raw.replaceAll(',', '') : raw.replace(',', '.');
    if (!/^\d*(?:\.\d{0,2})?$/.test(normalized)) return 0;
    return Number(normalized) || 0;
  }
  const d = String(str || '').replace(/[^\d]/g, '');
  return d ? parseInt(d, 10) : 0;
}

export function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
