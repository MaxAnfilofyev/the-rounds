import data from '../../exam-areas.json';
import { auth } from './firebase';
import { mayaViews } from './mayaViews';

const catalog: { areas: Record<string,string[]>; overrides: Record<string,Record<string,string>> } = data;
export const areas = Object.keys(catalog.areas);
export const findArea = (text: string) => areas.find(area =>
  new RegExp('\\b(?:' + catalog.areas[area][0] + ')\\b', 'i').test(text.toLowerCase()));

export function examInfo(caseId: string, area: string) {
  const asset = caseId === 'pcp_002_strep' ? mayaViews.find(view => view.area === area) : undefined;
  const description = catalog.overrides[caseId]?.[area] ?? catalog.areas[area][1];
  return { asset, description };
}

const images = new Map<string, Promise<string>>();
export function loadExam(caseId: string, area: string) {
  const { description } = examInfo(caseId, area);
  const key = '/exam-cache/v4/' + [caseId, data.patients[caseId as keyof typeof data.patients], area, description].map(encodeURIComponent).join('/');
  const existing = images.get(key);
  if (existing) return existing;
  const task = (async () => {
    const cache = await window.caches?.open('rounds-exams-v4').catch(() => undefined);
    const saved = await cache?.match(key).catch(() => undefined);
    if (saved) return URL.createObjectURL(await saved.blob());
    await auth.authStateReady();
    const token = await auth.currentUser?.getIdToken().catch(() => undefined);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    const response = await fetch('/api/exam-image', {
      method: 'POST',
      headers,
      body: JSON.stringify({ caseId, area }),
    });
    if (response.status === 401) throw Error('Sign in with Google to generate a clinical exam photo.');
    if (response.status === 403) throw Error('Image generation requires an enabled AI API key in AI Settings.');
    if (response.status === 429) throw Error('Please wait a few seconds and retry.');
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) {
      const detail = await response.json().then((d: { error?: string }) => d?.error).catch(() => '');
      if (detail) console.error('Exam image error:', detail);
      throw Error(detail ? `Clinical photo unavailable (${detail}).` : 'Clinical photo unavailable. You can still review the case description.');
    }
    const image = await response.blob();
    const bitmap = await createImageBitmap(image);
    bitmap.close();
    await cache?.put(key, new Response(image)).catch(() => undefined);
    return URL.createObjectURL(image);
  })().catch(error => { images.delete(key); throw error; });
  images.set(key, task);
  return task;
}
