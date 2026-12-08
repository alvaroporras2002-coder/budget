import { normalizeSavingsProduct, savingsProducts } from '../domain/savings.js';
import { normalizeWallpaper, themes } from '../components/appearance.js';
import { normalizeDueDay, paymentCadences } from '../domain/commitments.js';
import { isDateKey, normalizeSchedule } from '../domain/calendar.js';
import { normalizeExpense } from '../domain/expenses.js';
import { normalizePeriodData } from './pay-periods.js?v=moni-design';
import { CORE_CATEGORIES, zeroCore } from './defaults.js?v=inversiones-activas';

const GUEST_STORAGE_KEY = 'mi_salario_zero_v1';
export let STORAGE_KEY = GUEST_STORAGE_KEY;

export function selectAccountStorage(uid) {
  STORAGE_KEY = uid ? `moni_account_v1:${uid}` : GUEST_STORAGE_KEY;
}
export const LOCAL_ACCESS_KEY = 'moni_local_access';

function savedPayment(item, fallbackAmount) {
  return {
    paymentAmount: Number.isFinite(item.paymentAmount) ? Math.max(0, item.paymentAmount) : fallbackAmount,
    paymentCadence: Object.hasOwn(paymentCadences, item.paymentCadence) ? item.paymentCadence : 'monthly',
    dueDay: normalizeDueDay(item.dueDay),
    paymentDate: isDateKey(item.paymentDate) ? item.paymentDate : null
  };
}

export function loadState(state, backup) {
  try {
    const raw = backup ?? localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        state.darkMode = true;
      }
      return;
    }
    const p = JSON.parse(raw);
    if (!p || typeof p !== 'object' || Array.isArray(p)) return false;

    state.currency = p.currency === 'USD' ? 'USD' : 'CRC';
    state.exchangeRate = Math.max(1, Number(p.exchangeRate) || 510);
    state.period = ['monthly', 'biweekly', 'weekly'].includes(p.period) ? p.period : 'monthly';
    state.salary = Math.max(0, Number(p.salary) || 0);
    state.fontScale = [0.95, 1, 1.12, 1.25].includes(Number(p.fontScale)) ? Number(p.fontScale) : 1;
    state.lowMonthMode = Boolean(p.lowMonthMode);
    state.darkMode = Boolean(p.darkMode);
    state.colorMode = ['system', 'light', 'dark'].includes(p.colorMode) ? p.colorMode : state.darkMode ? 'dark' : 'light';
    state.colorTheme = Object.hasOwn(themes, p.colorTheme) ? p.colorTheme : 'forest';
    state.wallpaper = normalizeWallpaper(p.wallpaper);
    state.checkedKeys = p.checkedKeys && typeof p.checkedKeys === 'object' ? p.checkedKeys : {};
    state.onboardingDone = Boolean(p.onboardingDone);
    state.history = Array.isArray(p.history) ? p.history : [];
    state.paySchedule = normalizeSchedule(p.paySchedule);
    Object.assign(state, normalizePeriodData(p));
    state.payFrequency = ['monthly', 'biweekly', 'weekly'].includes(p.payFrequency) ? p.payFrequency
      : state.incomeSource?.frequency || state.period;
    const legacyIncome = state.incomeSource;
    const matchesReport = legacyIncome && state.history.some(entry => entry.kind === 'salary'
      && entry.period === legacyIncome.frequency && entry.income === legacyIncome.amount);
    state.incomeForecast = p.incomeForecast == null ? (matchesReport ? 0 : legacyIncome?.amount || 0)
      : Math.max(0, Number(p.incomeForecast) || 0);
    state.expenses = Array.isArray(p.expenses) ? p.expenses.map(normalizeExpense).filter(Boolean) : [];

    if (p.profile && typeof p.profile === 'object') {
      state.profile = {
        name: String(p.profile.name || ''),
        age: String(p.profile.age || ''),
        goal: String(p.profile.goal || 'balance'),
        risk: ['conservative', 'moderate', 'aggressive'].includes(p.profile.risk) ? p.profile.risk : 'moderate'
      };
    }

    if (p.debtSim && typeof p.debtSim === 'object') {
      state.debtSim = {
        extraMonthly: Math.max(0, Number(p.debtSim.extraMonthly) || 0),
        strategy: p.debtSim.strategy === 'snowball' ? 'snowball' : 'avalanche'
      };
    }

    if (p.marketSim && typeof p.marketSim === 'object') {
      state.marketSim = {
        profile: ['conservative', 'moderate', 'growth'].includes(p.marketSim.profile) ? p.marketSim.profile : 'moderate',
        monthlyContrib: Math.max(0, Number(p.marketSim.monthlyContrib) || 0),
        initialSum: Math.max(0, Number(p.marketSim.initialSum) || 0),
        years: Math.min(60, Math.max(1, Number(p.marketSim.years) || 5)),
        rate: p.marketSim.rate == null ? ({ conservative: 5, moderate: 8, growth: 11 }[p.marketSim.profile] ?? 5)
          : Math.max(0, Math.min(100, Number(p.marketSim.rate) || 0)),
        deposits: [1, 4, 12, 52].includes(p.marketSim.deposits) ? p.marketSim.deposits : 12,
        compounding: [1, 4, 12, 52].includes(p.marketSim.compounding) ? p.marketSim.compounding : 12
      };
    }

    if (p.core && typeof p.core === 'object') {
      const def = zeroCore();
      CORE_CATEGORIES.forEach(c => {
        const sc = p.core[c.key];
        if (sc && typeof sc === 'object') {
          def[c.key] = {
            mode: ['fixed', 'variable', 'unused'].includes(sc.mode) ? sc.mode : def[c.key].mode,
            fixedAmount: Math.max(0, Number(sc.fixedAmount) || 0),
            ...savedPayment(sc, Math.max(0, Number(sc.fixedAmount) || 0)),
            weight: Math.max(1, Number(sc.weight) || def[c.key].weight),
            lockedPercent: Math.max(0, Math.min(100, Number(sc.lockedPercent) || 0)),
            ...(c.key === 'savings' ? {
              emergencyBalance: Math.max(0, Number(sc.emergencyBalance) || 0),
              emergencyTarget: Number.isFinite(sc.emergencyTarget) && sc.emergencyTarget > 0 ? sc.emergencyTarget : null,
              riskBalance: Number.isFinite(sc.riskBalance) ? Math.max(0, sc.riskBalance) : 0,
              riskTarget: Number.isFinite(sc.riskTarget) && sc.riskTarget > 0 ? sc.riskTarget : null,
              emergencyProduct: normalizeSavingsProduct(sc.emergencyProduct, 'emergency'),
              riskProduct: normalizeSavingsProduct(sc.riskProduct, 'risk'),
              savingsStrategy: sc.savingsStrategy === 'emergency' ? 'emergency' : 'balanced',
              previousSavingsMode: sc.previousSavingsMode === 'fixed' ? 'fixed' : 'variable'
            } : {})
          };
        }
      });
      state.core = def;
    }

    if (Array.isArray(p.debts)) {
      state.debts = p.debts.map(d => ({
        id: String(d.id || 'debt_' + Math.random().toString(36).slice(2, 7)),
        name: String(d.name || 'Deuda'),
        amount: Math.max(0, Number(d.amount) || 0),
        ...savedPayment(d, Math.max(0, Number(d.amount) || 0)),
        balance: Math.max(0, Number(d.balance) || 0),
        apr: d.apr == null ? null : Math.max(0, Math.min(120, Number(d.apr) || 0)),
        termMonths: Math.max(1, Math.min(360, parseInt(d.termMonths, 10) || 12)),
        active: Boolean(d.active)
      }));
    }

    if (Array.isArray(p.goals)) {
      state.goals = p.goals.map(g => ({
        id: String(g.id || 'goal_' + Math.random().toString(36).slice(2, 7)),
        name: String(g.name || 'Meta'),
        emoji: String(g.emoji || '🎯'),
        target: Math.max(1, Number(g.target) || 0),
        saved: Math.max(0, Number(g.saved) || 0),
        months: Math.max(1, parseInt(g.months, 10) || 12),
        freePercent: Number.isFinite(g.freePercent) ? Math.max(0, Math.min(100, g.freePercent)) : null,
        color: String(g.color || '#0EA5E9')
      }));
    }

    if (Array.isArray(p.services)) {
      state.services = p.services.map(s => ({
        id: String(s.id || 'srv_' + Math.random().toString(36).slice(2, 7)),
        name: String(s.name || 'Gasto'),
        emoji: String(s.emoji || '🎯'),
        color: String(s.color || '#5856D6'),
        mode: ['fixed', 'variable', 'unused'].includes(s.mode) ? s.mode : 'unused',
        fixedAmount: Math.max(0, Number(s.fixedAmount) || 0),
        ...savedPayment(s, Math.max(0, Number(s.fixedAmount) || 0)),
        weight: Math.max(1, Number(s.weight) || 4),
        lockedPercent: Math.max(0, Math.min(100, Number(s.lockedPercent) || 0)),
        isEssential: Boolean(s.isEssential),
        custom: Boolean(s.custom)
      }));
    }

    if (p.connectedExtra && p.connectedExtra.amount > 0) {
      state.connectedExtra = {
        amount: Number(p.connectedExtra.amount),
        concept: String(p.connectedExtra.concept || 'Extra')
      };
    }

    if (p.extraDraft && typeof p.extraDraft === 'object') {
      state.extraDraft = {
        amount: Math.max(0, Number(p.extraDraft.amount) || 0),
        concept: String(p.extraDraft.concept || ''),
        strategy: ['smart', 'wealth', 'debt', 'manual'].includes(p.extraDraft.strategy) ? p.extraDraft.strategy : 'smart',
        checkedBuckets: p.extraDraft.checkedBuckets || {},
        manual: Object.fromEntries(Object.entries(p.extraDraft.manual || {}).filter(([, value]) => Number.isFinite(value) && value > 0))
      };
    }
    const legacy = state.core.savings;
    state.investments = Array.isArray(p.investments) ? p.investments
      .filter(row => row && typeof row.id === 'string' && typeof row.title === 'string' &&
        row.title.trim() && ['CRC', 'USD'].includes(row.currency) && Number.isFinite(row.amount) && row.amount > 0)
      .map(row => ({ id: row.id, title: row.title.trim().slice(0, 80),
        type: Object.hasOwn(savingsProducts.risk, row.type) ? row.type : 'other', currency: row.currency, amount: row.amount,
        ...(Number.isFinite(row.currentValue) && row.currentValue >= 0 ? { currentValue: row.currentValue } : {}) }))
      : legacy.riskBalance > 0 ? [{
        id: 'legacy-risk', title: 'Inversión registrada anteriormente', type: legacy.riskProduct?.type || 'other',
        currency: state.currency, amount: legacy.riskBalance
      }] : [];
    return true;
  } catch (err) {
    console.warn('Error cargando estado:', err);
    return false;
  }
}

export function persistState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      currency: state.currency,
      exchangeRate: state.exchangeRate,
      period: state.period,
      payFrequency: state.payFrequency,
      incomeForecast: state.incomeForecast,
      paySchedule: state.paySchedule,
      selectedPeriodDate: state.selectedPeriodDate,
      activePeriodKey: state.activePeriodKey,
      incomeSource: state.incomeSource,
      incomeByFrequency: state.incomeByFrequency,
      periodDrafts: state.periodDrafts,
      expenses: state.expenses,
      salary: state.salary,
      fontScale: state.fontScale,
      lowMonthMode: state.lowMonthMode,
      darkMode: state.darkMode,
      colorMode: state.colorMode,
      colorTheme: state.colorTheme,
      wallpaper: state.wallpaper,
      checkedKeys: state.checkedKeys,
      profile: state.profile,
      debtSim: state.debtSim,
      marketSim: state.marketSim,
      onboardingDone: state.onboardingDone,
      core: state.core,
      debts: state.debts,
      goals: state.goals,
      investments: state.investments,
      services: state.services,
      extraDraft: state.extraDraft,
      connectedExtra: state.connectedExtra,
      history: state.history
    }));
    return true;
  } catch (err) {
    console.warn('Error guardando estado:', err);
    return false;
  }
}

export function eraseLocalData(key = STORAGE_KEY) {
  localStorage.removeItem(key);
  localStorage.removeItem(key + ':lastBackup');
  try { sessionStorage.removeItem(LOCAL_ACCESS_KEY); } catch { /* No hay una sesión accesible. */ }
}
