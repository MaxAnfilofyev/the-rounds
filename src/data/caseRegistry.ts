import case001Data from './cases/pcp_001_otitis.json';
import case002Data from './cases/pcp_002_strep.json';
import type { CaseFile } from '../types/rounds';

export const CASE_REGISTRY: Record<string, CaseFile> = {
  pcp_001_otitis: case001Data as unknown as CaseFile,
  pcp_002_strep: case002Data as unknown as CaseFile,
};

export const PLAYABLE_CASE_IDS = ['pcp_001_otitis', 'pcp_002_strep'] as const;

export const CASE_SHORT_LABELS: Record<string, string> = {
  pcp_001_otitis: 'Case #1 · Ear Pain (Room 2)',
  pcp_002_strep: 'Case #2 · Sore Throat (Room 3)',
};

export function getNextPlayableCaseId(currentCaseId: string): string | null {
  const idx = PLAYABLE_CASE_IDS.indexOf(currentCaseId as (typeof PLAYABLE_CASE_IDS)[number]);
  if (idx === -1 || idx + 1 >= PLAYABLE_CASE_IDS.length) return null;
  return PLAYABLE_CASE_IDS[idx + 1];
}
