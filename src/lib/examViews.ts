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
  const { asset, description } = examInfo(caseId, area);
  if (asset) return Promise.resolve(asset.src);
  const key = '/exam-cache/v1/' + [caseId, area, description].map(encodeURIComponent).join('/');
  const existing = images.get(key);
  if (existing) return existing;
  const task = (async () => {
    const cache = await window.caches?.open('rounds-exams-v1').catch(() => undefined);
    const saved = await cache?.match(key).catch(() => undefined);
    if (saved) return URL.createObjectURL(await saved.blob());
    await auth.authStateReady();
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw Error('Sign in to request an illustration.');
    const response = await fetch('/api/exam-image', {
      method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ caseId, area }),
    });
    if (response.status === 403) throw Error('Image generation requires an enabled AI key.');
    if (response.status === 429) throw Error('Please wait a few seconds and retry.');
    if (!response.ok || !response.headers.get('content-type')?.startsWith('image/'))
      throw Error('Illustration unavailable. You can still review the case description.');
    const image = await response.blob();
    const bitmap = await createImageBitmap(image);
    bitmap.close();
    await cache?.put(key, new Response(image)).catch(() => undefined);
    return URL.createObjectURL(image);
  })().catch(error => { images.delete(key); throw error; });
  images.set(key, task);
  return task;
}
