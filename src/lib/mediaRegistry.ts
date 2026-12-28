import bedsidePatientImg from '../assets/media/pcp-001-bedside-patient.jpg';
import bedsidePatient2Img from '../assets/media/pcp-002-bedside-patient.jpg';
import bedsidePatient3Img from '../assets/media/pcp-003-bedside-patient.jpg';
import bedsidePatient4Img from '../assets/media/pcp-004-bedside-patient.jpg';
import bedsidePatient5Img from '../assets/media/pcp-005-bedside-patient.jpg';
import bedsidePatient6Img from '../assets/media/pcp-006-bedside-patient.jpg';
import bedsidePatient7Img from '../assets/media/pcp-007-bedside-patient.jpg';
import otoscopeLeftImg from '../assets/media/pcp-001-otoscope-left.jpg?inline';
import otoscopeRightImg from '../assets/media/pcp-001-otoscope-right.jpg?inline';
import debriefAnatomyImg from '../assets/media/pcp-001-debrief-anatomy.jpg?inline';

const MEDIA_ASSET_MAP: Record<string, string> = {
  '/media/pcp-001-bedside-patient.jpg': bedsidePatientImg,
  '/media/pcp-002-bedside-patient.jpg': bedsidePatient2Img,
  '/media/pcp-003-bedside-patient.jpg': bedsidePatient3Img,
  '/media/pcp-004-bedside-patient.jpg': bedsidePatient4Img,
  '/media/pcp-005-bedside-patient.jpg': bedsidePatient5Img,
  '/media/pcp-006-bedside-patient.jpg': bedsidePatient6Img,
  '/media/pcp-007-bedside-patient.jpg': bedsidePatient7Img,
  '/media/pcp-001-otoscope-left.jpg': otoscopeLeftImg,
  '/media/pcp-001-otoscope-right.jpg': otoscopeRightImg,
  '/media/pcp-001-debrief-anatomy.jpg': debriefAnatomyImg,
};

/**
 * Resolves case JSON media paths to Vite-bundled static assets,
 * falling back to the raw URL for future external or custom case packs.
 */
export function resolveCaseMediaUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  return MEDIA_ASSET_MAP[path] ?? path;
}
