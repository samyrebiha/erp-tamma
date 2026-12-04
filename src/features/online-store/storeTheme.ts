import { StorePriceDisplayMode, StoreThemePreset } from '../../types';
import { formatCurrency } from '../../lib/utils';

export interface ThemePalette {
  id: StoreThemePreset;
  name: string;
  swatch: string;
  heroBg: string;
  primaryBtn: string;
  accentText: string;
  softBg: string;
  borderAccent: string;
  badgeBg: string;
}

export const STORE_THEMES: Record<StoreThemePreset, ThemePalette> = {
  luxury_gold: {
    id: 'luxury_gold',
    name: 'أسود ملكي وذهبي (فخم)',
    swatch: '#D97706',
    heroBg: 'from-zinc-950 via-zinc-900 to-neutral-900',
    primaryBtn: 'bg-amber-500 hover:bg-amber-600 text-zinc-950',
    accentText: 'text-amber-500',
    softBg: 'bg-amber-500/10 text-amber-600 border-amber-500/30',
    borderAccent: 'border-amber-500',
    badgeBg: 'bg-amber-500 text-zinc-950',
  },
  royal_blue: {
    id: 'royal_blue',
    name: 'أزرق ملكي (احترافي)',
    swatch: '#1D4ED8',
    heroBg: 'from-slate-950 via-blue-950 to-indigo-950',
    primaryBtn: 'bg-blue-600 hover:bg-blue-700 text-white',
    accentText: 'text-blue-600',
    softBg: 'bg-blue-500/10 text-blue-600 border-blue-500/30',
    borderAccent: 'border-blue-600',
    badgeBg: 'bg-blue-600 text-white',
  },
  emerald_pro: {
    id: 'emerald_pro',
    name: 'أخضر زمردي (عصري)',
    swatch: '#059669',
    heroBg: 'from-slate-950 via-emerald-950 to-teal-950',
    primaryBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    accentText: 'text-emerald-600',
    softBg: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30',
    borderAccent: 'border-emerald-600',
    badgeBg: 'bg-emerald-600 text-white',
  },
  sport_red: {
    id: 'sport_red',
    name: 'أحمر رياضي (ديناميكي)',
    swatch: '#DC2626',
    heroBg: 'from-zinc-950 via-red-950 to-neutral-950',
    primaryBtn: 'bg-red-600 hover:bg-red-700 text-white',
    accentText: 'text-red-600',
    softBg: 'bg-red-500/10 text-red-600 border-red-500/30',
    borderAccent: 'border-red-600',
    badgeBg: 'bg-red-600 text-white',
  },
  classic_navy: {
    id: 'classic_navy',
    name: 'كحلي كلاسيكي (رسمي)',
    swatch: '#1E293B',
    heroBg: 'from-slate-900 via-slate-800 to-slate-950',
    primaryBtn: 'bg-slate-800 hover:bg-slate-900 text-white',
    accentText: 'text-slate-700',
    softBg: 'bg-slate-500/10 text-slate-700 border-slate-400/30',
    borderAccent: 'border-slate-800',
    badgeBg: 'bg-slate-800 text-white',
  },
};

export function formatStorePrice(
  priceDzd?: number | null,
  mode: StorePriceDisplayMode = 'both'
): { main: string; secondary?: string } {
  if (mode === 'hidden') {
    return { main: 'اتصل لمعرفة السعر' };
  }
  if (!priceDzd || priceDzd <= 0) {
    return { main: 'السعر عند الاتصال' };
  }

  const millions = priceDzd < 100000 ? priceDzd : priceDzd / 10000;
  const millionsStr = Number.isInteger(millions) ? millions.toString() : millions.toFixed(1);
  const dzdStr = formatCurrency(priceDzd < 100000 ? priceDzd * 10000 : priceDzd);

  if (mode === 'millions') {
    return { main: `${millionsStr} مليون سنتيم` };
  }
  if (mode === 'dzd') {
    return { main: dzdStr };
  }
  return {
    main: `${millionsStr} مليون`,
    secondary: dzdStr,
  };
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = (phone || '0662309669').replace(/\D/g, '');
  const intl = digits.startsWith('0') ? `213${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}

