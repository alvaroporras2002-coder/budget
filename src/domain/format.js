export function getSym(currency) {
  return currency === 'USD' ? '$' : '₡';
}

export function fmtMoney(amount, currency) {
  const val = Number(amount) || 0;
  return (val < 0 ? '−' : '') + getSym(currency) + Math.abs(val).toLocaleString('en-US', {
    maximumFractionDigits: 2
  });
}

export function fmtInput(num) {
  if (!num && num !== 0) return '';
  return Math.round(num).toLocaleString('en-US');
}

export function parseNum(str) {
  const d = String(str || '').replace(/[^\d]/g, '');
  return d ? parseInt(d, 10) : 0;
}

export function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
