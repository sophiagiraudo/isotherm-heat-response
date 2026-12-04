import { useMemo } from 'react';
import { useStore, getActiveScenario, getDraftScenario } from './store';
import { computeCoverage, type CoverageResult } from '../model/coverage';
import type { Scenario } from '../model/scenario';

/** Registry baseline: open sites on standard hours, no outreach. */
export function useBaseline(): CoverageResult {
  const sites = useStore((s) => s.sites);
  return useMemo(() => computeCoverage(sites, null), [sites]);
}

/** What the city is actually running: the active plan, or the baseline when none. */
export function useOperating(): { result: CoverageResult; plan: Scenario | null } {
  const sites = useStore((s) => s.sites);
  const plan = useStore(getActiveScenario);
  const result = useMemo(() => computeCoverage(sites, plan), [sites, plan]);
  return { result, plan };
}

export function useScenarioCoverage(sc: Scenario | null): CoverageResult | null {
  const sites = useStore((s) => s.sites);
  return useMemo(() => (sc ? computeCoverage(sites, sc) : null), [sites, sc]);
}

export function useDraft() {
  return useStore(getDraftScenario);
}
