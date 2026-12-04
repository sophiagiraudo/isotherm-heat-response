import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { en, type Dict } from './en';
import { es } from './es';

export type Lang = 'en' | 'es';
const DICTS: Record<Lang, Dict> = { en, es };

const detect = (): Lang => (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('es') ? 'es' : 'en');

interface LangState {
  lang: Lang;
  introSeen: boolean;
  setLang: (l: Lang) => void;
  setIntroSeen: (v: boolean) => void;
}

/** Language and onboarding preferences, stored apart from the demo data so "Reset demo" keeps them. */
export const useLang = create<LangState>()(
  persist(
    (set) => ({
      lang: detect(),
      introSeen: false,
      setLang: (lang) => set({ lang }),
      setIntroSeen: (introSeen) => set({ introSeen }),
    }),
    {
      name: 'isotherm:prefs',
      storage: createJSONStorage(() => ({
        getItem: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
        setItem: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
        removeItem: (k) => { try { localStorage.removeItem(k); } catch { /* noop */ } },
      })),
    },
  ),
);

/** Current dictionary, outside React (formatters, model helpers). */
export const dict = (): Dict => DICTS[useLang.getState().lang];

/** Current dictionary inside React; re-renders on language change. */
export function useT(): Dict {
  const lang = useLang((s) => s.lang);
  return DICTS[lang];
}
