import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { SEED_SITES, type Site } from '../data/sites';
import { cityPeakHour } from '../data/forecast';
import { HOURS } from '../lib/time';
import { clamp } from '../lib/rng';
import { newScenario, type Preset, type Scenario } from '../model/scenario';

export type AtlasLayer = 'hi' | 'night' | 'vulnerable' | 'gap';
export type ThemePref = 'system' | 'light' | 'dark';
export type MotionPref = 'system' | 'reduce' | 'full';

export interface LogEntry {
  id: string;
  at: number;
  kind: 'activated' | 'deactivated' | 'site' | 'reset';
  title: string;
  detail?: string;
  scenarioId?: string;
  metrics?: { gap: number; baselineGap: number; staffHours: number; baselineStaffHours: number; changes: number };
  /** Frozen copy of the plan at activation time, for export/audit. */
  snapshot?: Scenario;
}

export interface State {
  sites: Site[];
  scenarios: Scenario[];
  activeId: string | null;
  draftId: string | null;
  log: LogEntry[];
  cursor: number;
  layer: AtlasLayer;
  selectedDistrict: string | null;
  theme: ThemePref;
  motion: MotionPref;
  /** Set when stored data was unreadable and the demo was restored to seed. */
  recovered: boolean;
}

export interface Actions {
  setCursor: (h: number) => void;
  setLayer: (l: AtlasLayer) => void;
  selectDistrict: (id: string | null) => void;
  setTheme: (t: ThemePref) => void;
  setMotion: (m: MotionPref) => void;
  dismissRecovered: () => void;

  updateSite: (id: string, patch: Partial<Site>) => Site | undefined;
  restoreSite: (site: Site) => void;

  createScenario: (name?: string, from?: Scenario) => string;
  openScenario: (id: string) => void;
  renameScenario: (id: string, name: string) => void;
  deleteScenario: (id: string) => void;
  setPreset: (scenarioId: string, siteId: string, day: number, preset: Preset) => void;
  setPresetRange: (scenarioId: string, siteId: string, days: number[], preset: Preset) => void;
  assignTeam: (scenarioId: string, teamId: string, day: number, districtId: string | null) => void;
  activate: (scenarioId: string, entry: Omit<LogEntry, 'id' | 'at' | 'kind' | 'title' | 'scenarioId'>) => void;
  deactivate: () => void;
  resetDemo: () => void;
}

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

const seed = (): State => ({
  sites: SEED_SITES.map((s) => ({ ...s })),
  scenarios: [],
  activeId: null,
  draftId: null,
  log: [],
  cursor: cityPeakHour(4),
  layer: 'hi',
  selectedDistrict: null,
  theme: 'system',
  motion: 'system',
  recovered: false,
});

export const STORAGE_KEY = 'isotherm:v1';
export const STORE_VERSION = 1;

let recoveredOnLoad = false;
/** localStorage wrapper that survives corrupt JSON and unavailable storage (private mode). */
const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      const raw = localStorage.getItem(name);
      if (raw) JSON.parse(raw);
      return raw;
    } catch {
      recoveredOnLoad = true;
      try { localStorage.removeItem(name); } catch { /* storage unavailable */ }
      return null;
    }
  },
  setItem: (name, value) => {
    try { localStorage.setItem(name, value); } catch { /* quota or private mode: keep in memory */ }
  },
  removeItem: (name) => {
    try { localStorage.removeItem(name); } catch { /* noop */ }
  },
};

const touch = (sc: Scenario): Scenario => ({ ...sc, updatedAt: Date.now() });

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...seed(),
      setCursor: (h) => set({ cursor: clamp(Math.round(h), 0, HOURS - 1) }),
      setLayer: (layer) => set({ layer }),
      selectDistrict: (selectedDistrict) => set({ selectedDistrict }),
      setTheme: (theme) => set({ theme }),
      setMotion: (motion) => set({ motion }),
      dismissRecovered: () => set({ recovered: false }),

      updateSite: (id, patch) => {
        const prev = get().sites.find((s) => s.id === id);
        if (!prev) return undefined;
        const next = { ...prev, ...patch };
        const changed = Object.keys(patch).filter((k) => prev[k as keyof Site] !== next[k as keyof Site]);
        if (!changed.length) return prev;
        set((st) => ({
          sites: st.sites.map((s) => (s.id === id ? next : s)),
          log: [
            { id: uid('log'), at: Date.now(), kind: 'site', title: `${prev.name} updated`, detail: changed.map((k) => `${k}: ${String(prev[k as keyof Site] ?? '—')} → ${String(next[k as keyof Site] ?? '—')}`).join(' · ') },
            ...st.log,
          ],
        }));
        return prev;
      },
      restoreSite: (site) =>
        set((st) => ({
          sites: st.sites.map((s) => (s.id === site.id ? site : s)),
          log: [{ id: uid('log'), at: Date.now(), kind: 'site', title: `${site.name} change undone` }, ...st.log],
        })),

      createScenario: (name, from) => {
        const id = uid('sc');
        const n = get().scenarios.length + 1;
        const base = from
          ? { ...structuredClone(from), id, name: name ?? `${from.name} (copy)`, createdAt: Date.now(), updatedAt: Date.now() }
          : newScenario(get().sites, name ?? `Scenario ${String.fromCharCode(64 + Math.min(n, 26))}`, id, Date.now());
        set((st) => ({ scenarios: [...st.scenarios, base], draftId: id }));
        return id;
      },
      openScenario: (draftId) => set({ draftId }),
      renameScenario: (id, name) =>
        set((st) => ({ scenarios: st.scenarios.map((s) => (s.id === id ? touch({ ...s, name: name.trim() || s.name }) : s)) })),
      deleteScenario: (id) =>
        set((st) => {
          const scenarios = st.scenarios.filter((s) => s.id !== id);
          return {
            scenarios,
            draftId: st.draftId === id ? (scenarios[scenarios.length - 1]?.id ?? null) : st.draftId,
            activeId: st.activeId === id ? null : st.activeId,
          };
        }),
      setPreset: (scenarioId, siteId, day, preset) => get().setPresetRange(scenarioId, siteId, [day], preset),
      setPresetRange: (scenarioId, siteId, days, preset) =>
        set((st) => ({
          scenarios: st.scenarios.map((s) => {
            if (s.id !== scenarioId) return s;
            const row = [...(s.schedule[siteId] ?? Array(7).fill('closed'))] as Preset[];
            days.forEach((d) => (row[d] = preset));
            return touch({ ...s, schedule: { ...s.schedule, [siteId]: row } });
          }),
        })),
      assignTeam: (scenarioId, teamId, day, districtId) =>
        set((st) => ({
          scenarios: st.scenarios.map((s) => {
            if (s.id !== scenarioId) return s;
            const row = [...(s.outreach[teamId] ?? Array(7).fill(null))];
            row[day] = districtId;
            return touch({ ...s, outreach: { ...s.outreach, [teamId]: row } });
          }),
        })),
      activate: (scenarioId, entry) => {
        const sc = get().scenarios.find((s) => s.id === scenarioId);
        if (!sc) return;
        const prev = get().scenarios.find((s) => s.id === get().activeId);
        set((st) => ({
          activeId: scenarioId,
          log: [
            {
              id: uid('log'),
              at: Date.now(),
              kind: 'activated',
              title: `${sc.name} activated`,
              detail: prev && prev.id !== sc.id ? `Replaced ${prev.name}` : undefined,
              scenarioId,
              snapshot: structuredClone(sc),
              ...entry,
            },
            ...st.log,
          ],
        }));
      },
      deactivate: () => {
        const sc = get().scenarios.find((s) => s.id === get().activeId);
        set((st) => ({
          activeId: null,
          log: [{ id: uid('log'), at: Date.now(), kind: 'deactivated', title: `${sc?.name ?? 'Plan'} deactivated`, detail: 'Operations revert to the registry baseline.' }, ...st.log],
        }));
      },
      resetDemo: () => set({ ...seed(), theme: get().theme, motion: get().motion }),
    }),
    {
      name: STORAGE_KEY,
      version: STORE_VERSION,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ sites, scenarios, activeId, draftId, log, cursor, layer, theme, motion }) => ({ sites, scenarios, activeId, draftId, log, cursor, layer, theme, motion }),
      // Unknown/older shapes are discarded rather than half-migrated.
      migrate: () => {
        recoveredOnLoad = true;
        return seed();
      },
      merge: (persisted, current) => {
        const p = persisted as Partial<State> | undefined;
        if (!p || !Array.isArray(p.sites) || !Array.isArray(p.scenarios)) return { ...current, recovered: recoveredOnLoad };
        return { ...current, ...p, recovered: recoveredOnLoad };
      },
      onRehydrateStorage: () => (state) => {
        if (state && recoveredOnLoad) state.recovered = true;
      },
    },
  ),
);

export const peakCursor = (day: number) => cityPeakHour(day);
export const getActiveScenario = (s: State) => s.scenarios.find((x) => x.id === s.activeId) ?? null;
export const getDraftScenario = (s: State) => s.scenarios.find((x) => x.id === s.draftId) ?? null;
