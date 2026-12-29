import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const catalog = JSON.parse(fs.readFileSync(new URL('./exam-areas.json', import.meta.url), 'utf8'));
const CACHE_DIR = path.resolve(process.env.EXAM_IMAGE_CACHE_DIR || '.exam-image-cache');
const pending = new Map();
const limits = new Map();

function cacheFileBase(caseId, area) {
  const safe = (s) => String(s).replace(/[^a-z0-9_-]/gi, '_');
  return path.join(CACHE_DIR,'exam-v3-'+safe(caseId)+'-'+safe(area)+'-'+createHash('sha256').update(JSON.stringify([catalog.patients[caseId],catalog.overrides[caseId]?.[area]??catalog.areas[area]])).digest('hex'));
}

function readCachedImage(caseId, area) {
  const base = cacheFileBase(caseId, area);
  for (const type of ['png', 'jpeg', 'webp']) {
    const file = `${base}.${type}`;
    if (fs.existsSync(file)) {
      return { bytes: fs.readFileSync(file), type };
    }
  }
  return null;
}

function writeCachedImage(caseId, area, bytes, type) {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(`${cacheFileBase(caseId, area)}.${type}`, bytes);
  } catch {
    // Ignore disk cache write errors in read-only environments
  }
}

export function examPrompt(caseId, area) {
  if (typeof caseId !== 'string' || typeof area !== 'string' ||
      !Object.hasOwn(catalog.patients, caseId) || !Object.hasOwn(catalog.areas, area)) return null;
  const finding = catalog.overrides[caseId]?.[area] ?? catalog.areas[area][1];
  const part = {
    skin: 'forearm skin',
    abdomen: 'abdomen covered by a plain t-shirt',
    throat: 'open mouth showing the tonsils and uvula during an adult throat exam with a tongue depressor and penlight',
    neck: 'front and side of the neck below the jawline during an adult exam',
  }[area] ?? area;
  return `Create a realistic clinical photograph of the ${part} of a fictional ${catalog.patients[caseId]} in a softly lit adult exam room. Close-up medical photography focused on this anatomical area only. Natural skin texture, realistic lighting, shallow depth of field, no captions, no text, no labels, no arrows, no graphic overlays. Depict only this clinical finding: ${finding}`;
}

export async function renderExam({ provider, apiKey }, prompt) {
  const google = provider === 'gemini';
  const model = google ? process.env.GEMINI_EXAM_MODEL || 'gemini-3.1-flash-image'
    : process.env.OPENAI_EXAM_MODEL || 'gpt-image-1';
  const response = await fetch(google
    ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`
    : 'https://api.openai.com/v1/images/generations', {
    method: 'POST',
    signal: AbortSignal.timeout(90000),
    headers: { 'Content-Type': 'application/json', ...(google
      ? { 'x-goog-api-key': apiKey } : { Authorization: 'Bearer ' + apiKey }) },
    body: JSON.stringify(google ? {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseModalities: ['IMAGE'] },
    } : { model, prompt, n: 1 }),
  });
  if (!response.ok) throw new Error('Image provider unavailable');
  const data = await response.json();
  const image = google ? data.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data
    : data.data?.[0]?.b64_json;
  if (!image || image.length > 14000000) throw new Error('Invalid image');
  const bytes = Buffer.from(image, 'base64');
  const type = bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ? 'png'
    : bytes[0] === 255 && bytes[1] === 216 ? 'jpeg'
    : bytes.toString('ascii', 8, 12) === 'WEBP' ? 'webp' : null;
  if (!type) throw new Error('Invalid image type');
  return { bytes, type };
}

export function installExamRoute(app, verify, config) {
  app.post('/api/exam-image', async (req, res) => {
    const { caseId, area } = req.body ?? {};
    const prompt = examPrompt(caseId, area);
    if (!prompt) return res.sendStatus(400);
    const cached = readCachedImage(caseId, area);
    if (cached) {
      return res.set('Cache-Control', 'public, max-age=31536000, immutable').type('image/' + cached.type).send(cached.bytes);
    }
    const caller = await verify(req);
    if (!caller) return res.sendStatus(401);
    const key = JSON.stringify([caseId, area]);
    try {
      const settings = await config(caller.uid);
      if (!settings?.apiKey) return res.sendStatus(403);
      let task = pending.get(key);
      if (!task) {
        const now = Date.now();
        for (const [id, expiry] of limits) if (expiry <= now) limits.delete(id);
        if (limits.has(caller.uid) || pending.size >= 4) return res.sendStatus(429);
        limits.set(caller.uid, now + 10000);
        task = renderExam(settings, prompt)
          .then((result) => {
            writeCachedImage(caseId, area, result.bytes, result.type);
            return result;
          })
          .finally(() => pending.delete(key));
        pending.set(key, task);
      }
      const { bytes, type } = await task;
      res.set('Cache-Control', 'public, max-age=31536000, immutable').type('image/' + type).send(bytes);
    } catch {
      res.sendStatus(502);
    }
  });
}
