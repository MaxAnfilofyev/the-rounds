import fs from 'node:fs';

const catalog = JSON.parse(fs.readFileSync(new URL('./exam-areas.json', import.meta.url), 'utf8'));
const pending = new Map();
const limits = new Map();

export function examPrompt(caseId, area) {
  if (typeof caseId !== 'string' || typeof area !== 'string' ||
      !Object.hasOwn(catalog.patients, caseId) || !Object.hasOwn(catalog.areas, area)) return null;
  const finding = catalog.overrides[caseId]?.[area] ?? catalog.areas[area][1];
  const part = { skin: 'forearm skin', abdomen: 'abdomen covered by a plain shirt' }[area] ?? area;
  return `Create one nonphotographic, neutral medical textbook illustration of the ${part} of a fictional ${catalog.patients[caseId]}. Crop to this area only. No nudity, no undressing, no identifying features, no captions or labels. Plain background. Depict only this finding: ${finding}`;
}

export async function renderExam({ provider, apiKey }, prompt) {
  const google = provider === 'gemini';
  const model = google ? process.env.GEMINI_EXAM_MODEL || 'gemini-3.1-flash-image-preview'
    : process.env.OPENAI_EXAM_MODEL || 'gpt-image-2.6-sunburst';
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
    const caller = await verify(req);
    if (!caller) return res.sendStatus(401);
    const key = JSON.stringify([caller.uid, caseId, area]);
    try {
      const settings = await config(caller.uid);
      if (!settings?.apiKey || (settings.isShared && process.env.ALLOW_SHARED_EXAM_IMAGES !== 'true'))
        return res.sendStatus(403);
      let task = pending.get(key);
      if (!task) {
        const now = Date.now();
        for (const [id, expiry] of limits) if (expiry <= now) limits.delete(id);
        if (limits.has(caller.uid) || pending.size >= 4) return res.sendStatus(429);
        limits.set(caller.uid, now + 10000);
        task = renderExam(settings, prompt).finally(() => pending.delete(key));
        pending.set(key, task);
      }
      const { bytes, type } = await task;
      res.set('Cache-Control', 'private, no-store').type('image/' + type).send(bytes);
    } catch {
      res.sendStatus(502);
    }
  });
}
