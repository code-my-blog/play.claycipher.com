import type { Grade, LabPuzzle } from '../types/game';
import { generatedLabsForGrade, rememberStoredLabs } from './labBank';
import { labContentKey } from './questionContent';

const LIVE_API_ORIGIN = 'https://play.claycipher.com';

function isNativeApp(): boolean {
  const capacitor = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(capacitor?.isNativePlatform?.());
}

function apiUrl(path: string): string {
  return isNativeApp() ? `${LIVE_API_ORIGIN}${path}` : path;
}

function isLabPuzzle(value: unknown): value is LabPuzzle {
  if (!value || typeof value !== 'object') return false;
  const lab = value as Partial<LabPuzzle>;
  if (typeof lab.id !== 'string' || typeof lab.title !== 'string') return false;
  if (lab.kind !== 'chem-balance' && lab.kind !== 'physics-force' && lab.kind !== 'rupee-shop' && lab.kind !== 'english-forge') {
    return false;
  }
  if (!Array.isArray(lab.grades) || lab.grades.length !== 2) return false;
  if (!Array.isArray(lab.boards) || lab.boards.length === 0) return false;
  return true;
}

function toStored(lab: LabPuzzle) {
  return {
    id: lab.id,
    contentKey: labContentKey(lab),
    gradeMin: lab.grades[0],
    gradeMax: lab.grades[1],
    kind: lab.kind,
    lab,
  };
}

export async function syncLabBank(grade: Grade): Promise<{ configured: boolean; fetched: number; stored: number }> {
  if (typeof window === 'undefined') return { configured: false, fetched: 0, stored: 0 };
  const localLabs = generatedLabsForGrade(grade);
  rememberStoredLabs(grade, localLabs);

  try {
    const response = await fetch(apiUrl(`/api/labs?grade=${grade}`));
    if (!response.ok) return { configured: false, fetched: 0, stored: 0 };
    const body = (await response.json()) as {
      configured?: boolean;
      labs?: Array<{ id: string; lab: unknown }>;
    };
    if (!body.configured) return { configured: false, fetched: 0, stored: 0 };

    const fetchedLabs = (body.labs ?? []).map((row) => row.lab).filter(isLabPuzzle);
    if (fetchedLabs.length > 0) rememberStoredLabs(grade, fetchedLabs);

    const known = new Set(fetchedLabs.map((lab) => labContentKey(lab)));
    const uploads = localLabs.filter((lab) => !known.has(labContentKey(lab))).map(toStored);
    let stored = 0;
    for (let offset = 0; offset < uploads.length; offset += 40) {
      const batch = uploads.slice(offset, offset + 40);
      const upload = await fetch(apiUrl('/api/labs'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ labs: batch }),
      });
      if (!upload.ok) continue;
      const result = (await upload.json()) as { stored?: number };
      stored += result.stored ?? 0;
    }

    if (uploads.length > 0) {
      const refreshed = await fetch(apiUrl(`/api/labs?grade=${grade}`));
      if (refreshed.ok) {
        const next = (await refreshed.json()) as { labs?: Array<{ lab: unknown }> };
        const labs = (next.labs ?? []).map((row) => row.lab).filter(isLabPuzzle);
        if (labs.length > 0) rememberStoredLabs(grade, labs);
      }
    }

    return { configured: true, fetched: fetchedLabs.length, stored };
  } catch {
    rememberStoredLabs(grade, localLabs);
    return { configured: false, fetched: 0, stored: 0 };
  }
}
