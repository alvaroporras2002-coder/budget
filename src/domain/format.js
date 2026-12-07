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
  return Number(num).toLocaleString('en-US', { maximumFractionDigits: currency === 'USD' ? 2 : 0 });
}

// While editing, the browser can leave the previous grouping separators in place.
export function editAmount(field, currency, maximumFractionDigits = currency === 'USD' ? 2 : 0) {
  if (!maximumFractionDigits) return editColones(field);
  const raw = field.value;
  let normalized = raw.trim().replace(/^[₡$]\s*/, '').replace(/\s/g, '');
  if (/^\d{1,3}(\.\d{3})+,\d*$/.test(normalized)) {
    normalized = normalized.replaceAll('.', '').replace(',', '.');
  } else if (/^\d*,$/.test(normalized)) {
    normalized = normalized.replace(',', '.');
  } else {
    if (!/^[\d,]*(?:\.\d*)?$/.test(normalized)) return null;
    if (normalized.startsWith('0,') && /^0,\d+$/.test(normalized)) {
      normalized = normalized.replace(',', '.');
    } else normalized = normalized.replaceAll(',', '');
  }
  const [whole, fraction] = normalized.split('.');
  if (!/^\d*$/.test(whole) || (fraction !== undefined &&
      (!/^\d*$/.test(fraction) || fraction.length > maximumFractionDigits))) return null;
  const amount = Number(normalized === '.' ? 0 : normalized);
  if (!Number.isFinite(amount) || amount > Number.MAX_SAFE_INTEGER) return null;
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const formatted = fraction === undefined ? grouped : grouped + '.' + fraction;
  updateGroupedField(field, formatted);
  return amount;
}

function updateGroupedField(field, formatted) {
  const raw = field.value;
  if (formatted === raw) return;
  const cursor = field.selectionStart ?? raw.length;
  let digitsAfter = (raw.slice(cursor).match(/\d/g) || []).length;
  let next = formatted.length;
  while (next > 0 && digitsAfter > 0) {
    if (/\d/.test(formatted[--next])) digitsAfter--;
  }
  field.value = formatted;
  field.setSelectionRange?.(next, next);
}

export function editColones(field) {
  const raw = field.value;
  const digits = raw.trim().replace(/^₡\s*/, '').replace(/[.,\s]/g, '');
  const amount = Number(digits);
  if (!/^\d*$/.test(digits) || !Number.isSafeInteger(amount)) return null;

  const formatted = digits ? fmtInput(amount, 'CRC') : '';
  updateGroupedField(field, formatted);
  return amount;
}

export function parseNum(str, currency) {
  const raw = String(str ?? '').trim().replace(/^[₡$]\s*/, '').replace(/[ \u00a0\u202f]/g, '');
  if (!raw || !/^[\d.,]+$/.test(raw)) return 0;
  if (currency !== 'USD') {
    if (!/^\d+$/.test(raw) && !/^\d{1,3}([.,]\d{3})+$/.test(raw)) return 0;
    return Number(raw.replace(/[.,]/g, '')) || 0;
  }
  const comma = raw.lastIndexOf(',');
  const dot = raw.lastIndexOf('.');
  let normalized = raw;
  if (comma >= 0 && dot >= 0) {
    const local = comma > dot;
    if (!(local ? /^\d{1,3}(\.\d{3})+,\d{0,2}$/ : /^\d{1,3}(,\d{3})+\.\d{0,2}$/).test(raw)) return 0;
    normalized = local ? raw.replaceAll('.', '').replace(',', '.') : raw.replaceAll(',', '');
  } else if (/^\d{1,3}([.,]\d{3})+$/.test(raw)) {
    normalized = raw.replace(/[.,]/g, '');
  } else normalized = raw.replace(',', '.');
  return /^\d*(?:\.\d{0,2})?$/.test(normalized) ? Number(normalized) || 0 : 0;
}

export function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
