import { normalizeSchedule } from '../domain/calendar.js';

export const CORE_CATEGORIES = [
  { key: 'housing',   name: 'Vivienda',           desc: 'Alquiler o aporte de casa',     color: '#007AFF', bgSoft: 'rgba(0,122,255,0.14)',   emoji: '🏠', isEssential: true },
  { key: 'food',      name: 'Alimentación',       desc: 'Supermercado y comidas',        color: '#28C76F', bgSoft: 'rgba(40,199,111,0.14)',  emoji: '🛒', isEssential: true },
  { key: 'transport', name: 'Transporte',         desc: 'Movilidad, bus o combustible',  color: '#FF9500', bgSoft: 'rgba(255,149,0,0.14)',   emoji: '🚌', isEssential: true },
  { key: 'couple',    name: 'Pareja y salidas',   desc: 'Citas, ocio y disfrute',        color: '#AF52DE', bgSoft: 'rgba(175,82,222,0.14)',  emoji: '❤️', isEssential: false },
  { key: 'savings',   name: 'Ahorro e inversión', desc: 'Fondo de emergencia + futuro',  color: '#0EA5E9', bgSoft: 'rgba(14,165,233,0.15)',  emoji: '📈', hasSplitDetail: true, isEssential: false }
];

export const EMOJI_CHOICES = ['🎯', '🚗', '✈️', '🛡️', '🏋️', '🎬', '🐶', '📱', '📶', '💧', '⚡', '🏥', '📚', '🎮', '☕', '🏡'];

export function zeroCore() {
  return {
    housing:   { mode: 'variable', fixedAmount: 0, weight: 25 },
    food:      { mode: 'variable', fixedAmount: 0, weight: 25 },
    transport: { mode: 'variable', fixedAmount: 0, weight: 20 },
    couple:    { mode: 'variable', fixedAmount: 0, weight: 15 },
    savings:   { mode: 'variable', fixedAmount: 0, weight: 15 }
  };
}

function zeroServices() {
  return [
    { id: 'srv_phone',    name: 'Teléfono',      emoji: '📱', color: '#5856D6', mode: 'unused', fixedAmount: 0, weight: 3, isEssential: true,  custom: false },
    { id: 'srv_internet', name: 'Internet casa', emoji: '📶', color: '#007AFF', mode: 'unused', fixedAmount: 0, weight: 5, isEssential: true,  custom: false },
    { id: 'srv_water',    name: 'Agua',          emoji: '💧', color: '#0EA5E9', mode: 'unused', fixedAmount: 0, weight: 2, isEssential: true,  custom: false },
    { id: 'srv_electric', name: 'Luz',           emoji: '⚡', color: '#FF9500', mode: 'unused', fixedAmount: 0, weight: 4, isEssential: true,  custom: false },
    { id: 'srv_subs',     name: 'Suscripciones', emoji: '🎬', color: '#FF2D55', mode: 'unused', fixedAmount: 0, weight: 3, isEssential: false, custom: false }
  ];
}

export function createFreshZeroState(previous) {
  return {
    activeTab: 'split',
    prevTabIndex: 0,
    currency: previous ? previous.currency : 'CRC',
    exchangeRate: previous ? previous.exchangeRate : 510,
    period: 'biweekly',
    payFrequency: 'biweekly',
    incomeForecast: 0,
    paySchedule: normalizeSchedule(),
    selectedPeriodDate: '',
    activePeriodKey: '',
    incomeSource: null,
    incomeByFrequency: {},
    periodDrafts: Object.create(null),
    expenses: [],
    salary: 0,
    fontScale: previous ? previous.fontScale : 1,
    lowMonthMode: false,
    colorTheme: previous?.colorTheme || 'navy',
    colorMode: previous?.colorMode || 'system',
    wallpaper: previous?.wallpaper ?? 0,
    darkMode: previous ? previous.darkMode : false,
    debtsExpanded: false,
    unusedExpanded: false,
    checkedKeys: {},
    profile: {
      name: '',
      age: '',
      goal: 'balance',
      risk: 'moderate'
    },
    debtSim: {
      extraMonthly: 0,
      strategy: 'avalanche'
    },
    marketSim: {
      profile: 'moderate',
      monthlyContrib: 0,
      initialSum: 0,
      years: 5
    },
    onboardingDone: false,
    core: zeroCore(),
    debts: [],
    goals: [],
    investments: [],
    services: zeroServices(),
    extraDraft: {
      amount: 0,
      concept: '',
      strategy: 'smart',
      checkedBuckets: {}
    },
    connectedExtra: null,
    history: []
  };
}
