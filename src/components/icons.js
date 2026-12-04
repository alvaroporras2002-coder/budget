const paths = {
  target: '<path d="M22 12a10 10 0 1 1-10-10m6 10a6 6 0 1 1-6-6m0 6L22 2m-5 0v5h5"/>',
  car: '<path d="M3 16V9l3-5h12l3 5v7H3zm0-7h18M5 16v3m14-3v3M6 12h2m8 0h2"/>',
  plane: '<path d="m22 2-7 20-4-9-9-4 20-7Zm0 0L11 13"/>',
  gym: '<path d="M2 9v6m4-9v12m12-12v12m4-9v6M6 12h12"/>',
  film: '<path d="M3 9h18v12H3zm0 0-1-5 17-3 1 5zM7 3l4 4m3-5 4 4M3 13h18"/>',
  pet: '<path d="M7 17c0-2 3-5 5-5s5 3 5 5-2 4-5 3c-3 1-5-1-5-3ZM4 11h.01M8 6h.01M16 6h.01M20 11h.01"/>',
  phone: '<path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm3 16h4"/>',
  wifi: '<path d="M3 9a14 14 0 0 1 18 0M6 13a9 9 0 0 1 12 0m-9 4a4 4 0 0 1 6 0m-3 3h.01"/>',
  water: '<path d="M12 2C8 8 5 11 5 15a7 7 0 0 0 14 0c0-4-3-7-7-13Z"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
  health: '<path d="M3 3h18v18H3zm9 4v10m-5-5h10"/>',
  book: '<path d="M12 5c-3-2-6-2-10-2v16c4 0 7 0 10 2 3-2 6-2 10-2V3c-4 0-7 0-10 2Zm0 0v16"/>',
  game: '<path d="M7 7h10c3 0 4 3 5 7 1 5-3 5-6 1H8c-3 4-7 4-6-1 1-4 2-7 5-7Zm0 3v4m-2-2h4m7 0h.01m3-2h.01"/>',
  coffee: '<path d="M4 8h13v5a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6Zm13 1h2a3 3 0 0 1 0 6h-3M2 22h19M8 2v3m5-3v3"/>',
  alert: '<path d="M12 3 2 21h20L12 3Zm0 6v5m0 3h.01"/>',
  lock: '<path d="M5 10h14v11H5zm3 0V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
  ban: '<path d="M5 5l14 14M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0"/>',

  budget: '<path d="M11 3a9 9 0 1 0 10 10H11z M14 2v8h8a9 9 0 0 0-8-8z"/>',
  coins: '<ellipse cx="16" cy="5" rx="5" ry="2.5"/><path d="M11 5v4m10-4v10c0 1.4-2.2 2.5-5 2.5m5-7.5c0 1.4-2.2 2.5-5 2.5"/><ellipse cx="8" cy="12" rx="5" ry="2.5"/><path d="M3 12v6c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5v-6m-10 3c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5"/>',
  flag: '<path d="M4 22V3m0 1c6-5 9 4 16 0v12c-7 4-10-5-16 0"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l5 3"/>',
  settings: '<path d="M10 2h4l.7 3 2 .9 2.7-1.6 2.2 3.1-2.1 2.3.3 2.2 2.7 1.5-1.3 3.7-3.1-.2-1.6 1.5.3 3.1-3.8 1.1-1.5-2.7-2.2-.3-2.3 2-3.1-2.3 1.6-2.7-.9-2-3-.7v-4l3-.7.9-2-1.6-2.7 3.1-2.3L9 5z"/><circle cx="12" cy="12" r="3.4"/>',
  house: '<path d="M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9"/>',
  cart: '<path d="M2 4h3l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  bus: '<rect x="4" y="3" width="16" height="17" rx="4"/><path d="M4 8h16M4 14h16m-13 6v2m10-2v2m-9-5h.01M16 17h.01"/>',
  heart: '<path d="M12 21S2 15 2 8a5.3 5.3 0 0 1 10-2 5.3 5.3 0 0 1 10 2c0 7-10 13-10 13Z"/>',
  wallet: '<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h18m-5 6h2"/>',
  shield: '<path d="M12 2c3 2 6 3 9 4 0 8-3 13-9 16-6-3-9-8-9-16 3-1 6-2 9-4z"/><path d="M10.5 8h3v3h3v3h-3v3h-3v-3h-3v-3h3z"/>',
  travel: '<rect x="4" y="6" width="16" height="14" rx="3"/><path d="M9 6V3h6v3m-8 14v2m10-2v2M8 10v6m4-6v6m4-6v6"/>',
  person: '<circle cx="12" cy="7" r="4"/><path d="M3 21a9 9 0 1 1 18 0Z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6m10-6v6M3 10h18m-13 4h.01m4 0h.01m4 0h.01m-8 3h.01m4 0h.01m4 0h.01"/>',
  layers: '<path d="M2 8l10-6 10 6-10 6zM2 12l10 6 10-6M2 16l10 6 10-6"/>',
  appearance: '<circle cx="12" cy="12" r="9"/><path fill="currentColor" d="M12 3a9 9 0 0 1 0 18Z"/>',
  data: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5m-16 5c0 1.7 3.6 3 8 3s8-1.3 8-3m-16 4.5c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  edit: '<path d="m14.5 5.5 4 4M4 20l4-.8L20 7.2a2.8 2.8 0 0 0-4-4L4.8 16z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  savings: '<path d="M4 14a6 6 0 0 1 3-8l1-3 4 2h3l3-2v4l3 3v5h-2l-1 4h-3l-1-2H9l-1 2H5l-1-5H2v-3h2m13-1h.01M9 8h4"/>'
};
export const envelopeIcons = { housing: 'house', food: 'cart', transport: 'bus', couple: 'heart', savings: 'savings', debts: 'coins' };

export function icon(name) {
  return `<svg class="line-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(Object.hasOwn(paths, name) ? paths[name] : paths.wallet)}</svg>`;
}

export const iconChoices = {"target": "Meta", "car": "Auto", "plane": "Viajes", "shield": "Seguro", "gym": "Gimnasio", "film": "Cine", "pet": "Mascotas", "phone": "Teléfono", "wifi": "Internet", "water": "Agua", "bolt": "Electricidad", "health": "Salud", "book": "Estudios", "game": "Videojuegos", "coffee": "Café", "house": "Vivienda"};
const legacyIcons = {"🎟": "film", "🎫": "film", "📓": "book", "📔": "book","🎯": "target", "🚗": "car", "✈": "plane", "🛡": "shield", "🏋": "gym", "🎬": "film", "🐶": "pet", "📱": "phone", "📶": "wifi", "💧": "water", "⚡": "bolt", "🏥": "health", "📚": "book", "🎮": "game", "☕": "coffee", "🏡": "house", "🏠": "house", "🛒": "cart", "🚌": "bus", "❤": "heart", "📈": "savings", "💳": "coins"};
export function savedIconName(value) {
  const key = String(value || '').replaceAll('\uFE0F', '');
  return Object.hasOwn(paths, key) ? key : legacyIcons[key] || 'target';
}

export function goalIconName(name, value) {
  const selected = savedIconName(value);
  if (selected !== 'target') return selected;
  if (/emergencia/i.test(name)) return 'shield';
  if (/viaje|vacaciones/i.test(name)) return 'travel';
  if (/carro|auto|vehículo/i.test(name)) return 'car';
  return selected;
}
