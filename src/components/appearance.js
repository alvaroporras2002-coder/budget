export const themes = {
  forest: 'Bosque',
  burgundy: 'Burgundy',
  terracotta: 'Terracota',
  navy: 'Navy'
};

export const wallpaperCount = 10;

const wallpapersByScreen = {
  split: 1,
  extras: 2,
  goals: 3,
  history: 4,
  settings: 5,
  login: 6,
  signup: 7,
  advice: 9,
  appearance: 10
};

export function normalizeWallpaper(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 1 && number <= wallpaperCount ? number : 0;
}

export function wallpaperPath(theme, darkMode, selection, screen) {
  const palette = Object.hasOwn(themes, theme) ? theme : 'forest';
  const index = normalizeWallpaper(selection) || wallpapersByScreen[screen] || 1;
  const mode = darkMode ? 'oscuro' : 'claro';
  return `./assets/iridiscencia/${palette}-${String(index).padStart(2, '0')}-${mode}.webp`;
}
