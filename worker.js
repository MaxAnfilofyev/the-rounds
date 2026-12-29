import catalog from './exam-areas.json';
import firebaseConfig from './firebase-applet-config.json';

const ALLOWED_PROVIDERS = new Set(['offline', 'gemini', 'openai']);
const DEFAULT_MODELS = {
  offline: 'deterministic',
  gemini: 'gemini-3.5-flash-lite',
  openai: 'gpt-4o-mini',
};

function maskApiKey(key) {
  if (!key || typeof key !== 'string') return '';
  const trimmed = key.trim();
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

const PATIENT_REFERENCE_PHOTOS = {
  pcp_008_knee: '/media/older-adult.jpg',
  pcp_009_wrist: '/media/older-adult.jpg',
  pcp_001_otitis: '/media/pcp-005-bedside-patient.jpg',
  pcp_002_strep: '/media/pcp-005-bedside-patient.jpg',
  pcp_003_asthma: '/media/pcp-005-bedside-patient.jpg',
  pcp_004_cellulitis: '/media/pcp-005-bedside-patient.jpg',
  pcp_005_uti: '/media/pcp-005-bedside-patient.jpg',
  pcp_006_conjunctivitis: '/media/pcp-005-bedside-patient.jpg',
  pcp_007_pneumonia: '/media/pcp-005-bedside-patient.jpg',
};

function bytesToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function loadReferencePhoto(env, requestUrl, caseId) {
  const refPath = PATIENT_REFERENCE_PHOTOS[caseId];
  if (!refPath || !env.ASSETS) return null;
  try {
    const resp = await env.ASSETS.fetch(new Request(new URL(refPath, requestUrl)));
    if (!resp.ok) return null;
    const buf = new Uint8Array(await resp.arrayBuffer());
    return { mimeType: 'image/jpeg', data: bytesToBase64(buf) };
  } catch {
    return null;
  }
}

function examPrompt(caseId, area, hasReference) {
  if (
    typeof caseId !== 'string' ||
    typeof area !== 'string' ||
    !Object.hasOwn(catalog.patients, caseId) ||
    !Object.hasOwn(catalog.areas, area)
  ) {
    return null;
  }
  const finding = catalog.overrides[caseId]?.[area] ?? catalog.areas[area][1];
  const part =
    {
      skin: 'forearm skin',
      abdomen: 'abdomen covered by a plain t-shirt',
      throat:
        'open mouth showing the tonsils and uvula during an adult throat exam with a tongue depressor and penlight',
      neck: 'front and side of the neck below the jawline during an adult exam',
    }[area] ?? area;
  const grounding = hasReference
    ? 'Use the attached reference photograph of this exact patient to maintain strict visual consistency: match the same person’s skin tone, facial features, hair, age, and clothing/exam room lighting so it clearly looks like the same patient. '
    : '';
  return `${grounding}Create a realistic clinical photograph of the ${part} of this fictional ${catalog.patients[caseId]} in a softly lit adult exam room. Close-up medical photography focused on this anatomical area only. Natural skin texture, realistic lighting, shallow depth of field, no captions, no text, no labels, no arrows, no graphic overlays. Depict only this clinical finding: ${finding}`;
}

async function verifyFirebaseUser(request) {
  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!resp.ok) return null;
    const data = await resp.json();
    const user = data?.users?.[0];
    if (!user?.localId) return null;
    return { uid: user.localId, email: user.email || '' };
  } catch {
    return null;
  }
}

async function resolveAiConfig(env, uid) {
  if (uid && env.EXAM_IMAGES) {
    const userRaw = await env.EXAM_IMAGES.get(`ai-config:user:${uid}`, 'json');
    if (userRaw?.provider && userRaw.provider !== 'offline' && userRaw.apiKey) {
      return { ...userRaw, isShared: false };
    }
  }
  if (env.EXAM_IMAGES) {
    const sharedRaw = await env.EXAM_IMAGES.get('ai-config:shared', 'json');
    if (sharedRaw?.provider && sharedRaw.provider !== 'offline' && sharedRaw.apiKey) {
      return { ...sharedRaw, isShared: true };
    }
  }
  if (env.GEMINI_API_KEY) {
    return {
      provider: 'gemini',
      model: DEFAULT_MODELS.gemini,
      apiKey: env.GEMINI_API_KEY,
      isShared: true,
    };
  }
  if (env.OPENAI_API_KEY) {
    return {
      provider: 'openai',
      model: DEFAULT_MODELS.openai,
      apiKey: env.OPENAI_API_KEY,
      isShared: true,
    };
  }
  return null;
}

function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function detectImageType(bytes) {
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'png';
  }
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return 'jpeg';
  }
  if (
    bytes.length >= 12 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'webp';
  }
  return null;
}

async function generateExamPhoto({ provider, apiKey }, prompt, env, referencePhoto = null) {
  const google = provider === 'gemini';
  const models = google
    ? [
        env.GEMINI_EXAM_MODEL,
        'gemini-3.1-flash-image',
        'gemini-3.1-flash-lite-image',
        'gemini-2.5-flash-image',
      ].filter(Boolean)
    : [env.OPENAI_EXAM_MODEL || 'gpt-image-1'];

  const geminiParts = referencePhoto
    ? [{ inlineData: referencePhoto }, { text: prompt }]
    : [{ text: prompt }];

  let lastError = 'Image provider unavailable';
  for (const model of models) {
    const response = await fetch(
      google
        ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`
        : 'https://api.openai.com/v1/images/generations',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(google ? { 'x-goog-api-key': apiKey } : { Authorization: `Bearer ${apiKey}` }),
        },
        body: JSON.stringify(
          google
            ? {
                contents: [{ parts: geminiParts }],
                generationConfig: { responseModalities: ['IMAGE'] },
              }
            : { model, prompt, n: 1 },
        ),
      },
    );

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      lastError = `${model} returned HTTP ${response.status}: ${errText.slice(0, 200)}`;
      if (response.status === 404 || response.status === 400) continue;
      throw new Error(lastError);
    }

    const data = await response.json();
    const b64 = google
      ? data?.candidates?.[0]?.content?.parts?.find((p) => p?.inlineData?.data)?.inlineData?.data
      : data?.data?.[0]?.b64_json;

    if (!b64 || b64.length > 14_000_000) {
      const reason =
        data?.promptFeedback?.blockReason ||
        data?.candidates?.[0]?.finishReason ||
        'no image data';
      lastError = `${model} returned ${reason}`;
      continue;
    }
    const bytes = base64ToBytes(b64);
    const type = detectImageType(bytes);
    if (!type) {
      lastError = `${model} returned unsupported image format`;
      continue;
    }
    return { bytes, contentType: `image/${type}` };
  }
  throw new Error(lastError);
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function callGeminiText({ apiKey, model, systemPrompt, history = [], userMessage, maxTokens = 512, jsonMode = false }) {
  const safeModel = encodeURIComponent(model || DEFAULT_MODELS.gemini);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${safeModel}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const contents = [];
  for (const h of history) {
    const role = h.sender === 'player' ? 'user' : 'model';
    const text = String(h.text || '').trim();
    if (!text) continue;
    contents.push({ role, parts: [{ text }] });
  }
  contents.push({ role: 'user', parts: [{ text: userMessage }] });

  const generationConfig = { temperature: 0.55, maxOutputTokens: maxTokens };
  if (jsonMode) generationConfig.responseMimeType = 'application/json';

  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig,
    }),
  });
  if (!resp.ok) throw new Error(`Gemini HTTP ${resp.status}`);
  const data = await resp.json();
  const reply = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p?.text || '')
    .join('')
    .trim();
  if (!reply) throw new Error('Gemini returned empty text');
  return reply.replace(/\*\*/g, '');
}

async function callOpenAIText({ apiKey, model, systemPrompt, history = [], userMessage, maxTokens = 220 }) {
  const messages = [{ role: 'system', content: systemPrompt }];
  for (const h of history) {
    const role = h.sender === 'player' ? 'user' : 'assistant';
    const content = String(h.text || '').trim();
    if (!content) continue;
    messages.push({ role, content });
  }
  messages.push({ role: 'user', content: userMessage });

  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model || DEFAULT_MODELS.openai,
      messages,
      temperature: 0.55,
      max_tokens: maxTokens,
    }),
  });
  if (!resp.ok) throw new Error(`OpenAI HTTP ${resp.status}`);
  const data = await resp.json();
  const reply = data?.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error('OpenAI returned empty text');
  return reply.replace(/\*\*/g, '');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse({ ok: true });
    }

    if (url.pathname === '/api/chat' && request.method === 'POST') {
      const caller = await verifyFirebaseUser(request);
      if (!caller) return jsonResponse({ mode: 'fallback', reason: 'unauthenticated' });

      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ mode: 'fallback', reason: 'invalid_json' }, 400);
      }
      const userMessage = String(body?.userMessage || '').trim().slice(0, 1200);
      if (!userMessage) return jsonResponse({ mode: 'fallback', reason: 'empty_message' }, 400);

      try {
        const eff = await resolveAiConfig(env, caller.uid);
        if (!eff?.apiKey) return jsonResponse({ mode: 'fallback', reason: 'not_configured' });

        const rawHistory = Array.isArray(body?.history) ? body.history.slice(-10) : [];
        const contactName = String(body?.contactName || 'Clinic Contact');
        const contactRole = String(body?.contactRole || 'Team Member');
        const personaPrompt = String(body?.personaPrompt || '');
        const chartSummary = String(body?.chartSummary || '');
        const guardrails = body?.guardrails || {};
        const knows = Array.isArray(guardrails.knows) ? guardrails.knows : [];
        const doesNotKnow = Array.isArray(guardrails.does_not_know) ? guardrails.does_not_know : [];

        const systemPrompt = [
          'You are role-playing inside a calm clinical bedside simulation called "The Rounds".',
          `Stay strictly in character as: ${contactName} (${contactRole}).`,
          personaPrompt ? `Persona: ${personaPrompt}` : '',
          knows.length ? `What you KNOW: ${knows.join(' | ')}` : '',
          doesNotKnow.length ? `What you DO NOT KNOW (never invent): ${doesNotKnow.join(' | ')}` : '',
          chartSummary ? `Current visible case facts: ${chartSummary}` : '',
          'Rules: Keep replies concise (1-3 natural sentences, max ~75 words). No markdown bold asterisks (**). Never spoil the final diagnosis (especially if you are Dr. Chen—stay Socratic and ask one guiding question).',
        ]
          .filter(Boolean)
          .join('\n');

        const reply =
          eff.provider === 'gemini'
            ? await callGeminiText({
                apiKey: eff.apiKey,
                model: eff.model,
                systemPrompt,
                history: rawHistory,
                userMessage,
              })
            : await callOpenAIText({
                apiKey: eff.apiKey,
                model: eff.model,
                systemPrompt,
                history: rawHistory,
                userMessage,
              });

        return jsonResponse({ mode: 'ai', provider: eff.provider, model: eff.model, reply });
      } catch {
        return jsonResponse({ mode: 'fallback', reason: 'provider_error' });
      }
    }

    if (url.pathname === '/api/science-tutor' && request.method === 'POST') {
      const caller = await verifyFirebaseUser(request);
      if (!caller) return jsonResponse({ mode: 'fallback', reason: 'unauthenticated' });

      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ mode: 'fallback', reason: 'invalid_json' }, 400);
      }
      const userMessage = String(body?.userMessage || '').trim().slice(0, 1200);
      if (!userMessage) return jsonResponse({ mode: 'fallback', reason: 'empty_message' }, 400);

      const SCIENCE_DOMAINS = new Set(['physics', 'biology', 'chemistry', 'anatomy']);
      const SCIENCE_DEPTHS = new Set(['Intuition', 'Mechanism', 'First Principles']);
      const activeDomainRaw = String(body?.activeDomain || 'all').toLowerCase();
      const activeDomain = SCIENCE_DOMAINS.has(activeDomainRaw) ? activeDomainRaw : 'all';
      const focusConceptId = String(body?.focusConceptId || '').trim().slice(0, 80);
      const caseContext = String(body?.caseContext || '').trim().slice(0, 600);

      try {
        const eff = await resolveAiConfig(env, caller.uid);
        if (!eff?.apiKey) return jsonResponse({ mode: 'fallback', reason: 'not_configured' });

        const rawHistory = Array.isArray(body?.history) ? body.history.slice(-10) : [];
        const mappedHistory = rawHistory.map((h) => ({
          sender: h?.sender === 'player' ? 'player' : 'contact',
          text: String(h?.text || '').slice(0, 800),
        }));

        const systemPrompt = [
          'You are Dr. Noor Al-Mansoor, PhD — a calm, warm, encouraging Socratic science mentor inside a clinical learning simulation ("The Rounds").',
          'Your disciplines are physics, biology, chemistry, and anatomy.',
          caseContext ? `Current case context: ${caseContext}` : '',
          focusConceptId ? `Focused science concept: ${focusConceptId}` : '',
          activeDomain !== 'all' ? `Learner currently filtered to the ${activeDomain} lens—weave that lens in when natural.` : '',
          '',
          'STRICT RULES:',
          '- Directly respond to what the learner actually wrote or asked, grounded strictly in the CURRENT case context above (never mention ear infections or other cases unless this case is an ear infection).',
          '- Build on their intuition, gently clarify any misconception, and explain the underlying mechanism clearly in 2 to 4 concise plain-English sentences (no markdown bold/asterisks).',
          '- End with ONE tailored Socratic follow-up question that deepens their reasoning.',
          '- Generate 2 or 3 context-aware follow-up suggestion chips that naturally grow out of THIS exact exchange.',
          '- Reply strictly with a single JSON object (no markdown fences, no extra text outside JSON):',
          '{"reply":"2-4 concise plain-English sentences directly answering what the learner said.","followUpQuestion":"One tailored Socratic next question.","domain":"physics|biology|chemistry|anatomy","depthBadge":"Intuition|Mechanism|First Principles","suggestions":[{"label":"Short 3-6 word label","question":"Full natural question the learner could ask next","domain":"physics|biology|chemistry|anatomy"}]}',
        ]
          .filter(Boolean)
          .join('\n');

        const raw =
          eff.provider === 'gemini'
            ? await callGeminiText({
                apiKey: eff.apiKey,
                model: eff.model,
                systemPrompt,
                history: mappedHistory,
                userMessage,
                maxTokens: 2048,
                jsonMode: true,
              })
            : await callOpenAIText({
                apiKey: eff.apiKey,
                model: eff.model,
                systemPrompt,
                history: mappedHistory,
                userMessage,
                maxTokens: 1200,
              });

        const stripped = raw
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/, '')
          .trim();
        const firstBrace = stripped.indexOf('{');
        const lastBrace = stripped.lastIndexOf('}');
        const jsonCandidate =
          firstBrace !== -1 && lastBrace > firstBrace
            ? stripped.slice(firstBrace, lastBrace + 1)
            : stripped;

        let parsed;
        try {
          parsed = JSON.parse(jsonCandidate);
        } catch {
          return jsonResponse({
            mode: 'ai',
            reply: stripped.slice(0, 1400),
            followUpQuestion: 'What part of this mechanism would you like to explore next?',
            domain: activeDomain !== 'all' ? activeDomain : 'biology',
            depthBadge: 'Mechanism',
            suggestions: [],
          });
        }

        const reply = String(parsed?.reply || '').trim();
        if (!reply) return jsonResponse({ mode: 'fallback', reason: 'empty_reply' });
        const domain = SCIENCE_DOMAINS.has(String(parsed?.domain || '').toLowerCase())
          ? String(parsed.domain).toLowerCase()
          : activeDomain !== 'all'
            ? activeDomain
            : 'biology';
        const depthBadge = SCIENCE_DEPTHS.has(parsed?.depthBadge) ? parsed.depthBadge : 'Mechanism';
        const suggestions = Array.isArray(parsed?.suggestions)
          ? parsed.suggestions
              .slice(0, 3)
              .filter((s) => s && typeof s.label === 'string' && typeof s.question === 'string')
              .map((s) => ({
                label: s.label.slice(0, 48),
                question: s.question.slice(0, 180),
                domain: SCIENCE_DOMAINS.has(String(s.domain || '').toLowerCase())
                  ? String(s.domain).toLowerCase()
                  : domain,
              }))
          : [];

        return jsonResponse({
          mode: 'ai',
          reply: reply.slice(0, 1600),
          followUpQuestion: String(parsed?.followUpQuestion || '').trim().slice(0, 320),
          domain,
          depthBadge,
          suggestions,
        });
      } catch {
        return jsonResponse({ mode: 'fallback', reason: 'provider_error' });
      }
    }

    if (url.pathname === '/api/define-term' && request.method === 'POST') {
      const caller = await verifyFirebaseUser(request);
      if (!caller) {
        return jsonResponse({ mode: 'fallback', reason: 'unauthenticated' });
      }
      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ mode: 'fallback', reason: 'invalid_json' }, 400);
      }
      const term = String(body?.term || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      const contextSnippet = String(body?.contextSnippet || '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 240);
      if (!term) {
        return jsonResponse({ mode: 'fallback', reason: 'empty_term' }, 400);
      }

      try {
        const eff = await resolveAiConfig(env, caller.uid);
        if (!eff?.apiKey) {
          return jsonResponse({ mode: 'fallback', reason: 'not_configured' });
        }
        const systemPrompt = [
          'You are a calm, clear medical glossary tutor inside a clinical learning game.',
          'Explain the highlighted word or short phrase for a bright learner in plain English.',
          'Reply strictly with a single JSON object (no markdown fences, no extra prose):',
          '{"plain_english":"1-2 short clear sentences explaining what it means in this clinical context.","roots":"brief Greek/Latin root breakdown or shorthand origin, or empty string if none"}',
        ].join('\n');
        const userMessage = contextSnippet
          ? `Term: "${term}"\nContext: "${contextSnippet}"`
          : `Term: "${term}"`;

        const raw =
          eff.provider === 'gemini'
            ? await callGeminiText({
                apiKey: eff.apiKey,
                model: eff.model,
                systemPrompt,
                userMessage,
              })
            : await callOpenAIText({
                apiKey: eff.apiKey,
                model: eff.model,
                systemPrompt,
                userMessage,
              });

        const cleaned = raw
          .trim()
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/, '')
          .trim();

        let plainEnglish = '';
        let roots = '';
        try {
          const parsed = JSON.parse(cleaned);
          plainEnglish = typeof parsed?.plain_english === 'string' ? parsed.plain_english.trim() : '';
          roots = typeof parsed?.roots === 'string' ? parsed.roots.trim() : '';
        } catch {
          plainEnglish = cleaned.slice(0, 320);
        }

        if (!plainEnglish) {
          return jsonResponse({ mode: 'fallback', reason: 'empty_definition' });
        }
        return jsonResponse({
          mode: 'ai',
          term,
          plain_english: plainEnglish.slice(0, 420),
          roots: roots.slice(0, 220),
        });
      } catch {
        return jsonResponse({ mode: 'fallback', reason: 'provider_error' });
      }
    }

    if (url.pathname === '/api/exam-image' && request.method === 'POST') {
      let body;
      try {
        body = await request.json();
      } catch {
        return new Response('Bad Request', { status: 400 });
      }
      const { caseId, area } = body ?? {};
      if (!examPrompt(caseId, area, false)) return new Response('Invalid case or area', { status: 400 });

      const fingerprint=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(examPrompt(caseId,area,false)));
      const kvKey = 'exam-v5:'+caseId+':'+area+':'+Array.from(new Uint8Array(fingerprint),n=>n.toString(16).padStart(2,'0')).join('');

      // 1. Always check persistent KV storage first — never regenerate if already saved
      if (env.EXAM_IMAGES) {
        const cached = await env.EXAM_IMAGES.getWithMetadata(kvKey, 'arrayBuffer');
        if (cached?.value) {
          return new Response(cached.value, {
            status: 200,
            headers: {
              'Content-Type': cached.metadata?.contentType || 'image/png',
              'Cache-Control': 'public, max-age=31536000, immutable',
              'X-Exam-Image-Cache': 'HIT',
            },
          });
        }
      }

      // 2. Not cached yet: authenticate caller and resolve AI API key
      const caller = await verifyFirebaseUser(request);
      if (!caller) return new Response('Unauthorized', { status: 401 });

      const config = await resolveAiConfig(env, caller.uid);
      if (!config?.apiKey) return new Response('AI key required', { status: 403 });

      try {
        const referencePhoto = await loadReferencePhoto(env, request.url, caseId);
        const prompt = examPrompt(caseId, area, Boolean(referencePhoto));
        const { bytes, contentType } = await generateExamPhoto(config, prompt, env, referencePhoto);

        // 3. Persist in Cloudflare KV so future requests serve it directly without regenerating
        if (env.EXAM_IMAGES) {
          await env.EXAM_IMAGES.put(kvKey, bytes, {
            metadata: { contentType, caseId, area, createdAt: new Date().toISOString() },
          });
        }

        return new Response(bytes, {
          status: 200,
          headers: {
            'Content-Type': contentType,
            'Cache-Control': 'public, max-age=31536000, immutable',
            'X-Exam-Image-Cache': 'MISS',
          },
        });
      } catch (err) {
        return jsonResponse({ error: err?.message || 'Image generation failed' }, 502);
      }
    }

    if (url.pathname === '/api/admin/ai-config' && request.method === 'GET') {
      const caller = await verifyFirebaseUser(request);
      if (!caller) return jsonResponse({ error: 'Authentication required' }, 401);

      const eff = await resolveAiConfig(env, caller.uid);
      if (!eff) {
        return jsonResponse({
          provider: 'offline',
          model: DEFAULT_MODELS.gemini,
          hasApiKey: false,
          keyPreview: '',
          updatedAt: null,
          isShared: false,
        });
      }
      return jsonResponse({
        provider: eff.provider,
        model: eff.model || DEFAULT_MODELS[eff.provider] || DEFAULT_MODELS.gemini,
        hasApiKey: true,
        keyPreview: eff.isShared ? '' : maskApiKey(eff.apiKey),
        updatedAt: eff.updatedAt || null,
        isShared: Boolean(eff.isShared),
      });
    }

    if (url.pathname === '/api/admin/ai-config' && request.method === 'PUT') {
      const caller = await verifyFirebaseUser(request);
      if (!caller) return jsonResponse({ error: 'Authentication required' }, 401);

      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: 'Invalid JSON' }, 400);
      }
      const rawProvider = String(body?.provider || 'offline').trim().toLowerCase();
      const provider = ALLOWED_PROVIDERS.has(rawProvider) ? rawProvider : 'offline';
      const model =
        String(body?.model || '').trim().slice(0, 80) ||
        DEFAULT_MODELS[provider] ||
        DEFAULT_MODELS.gemini;
      const existing = env.EXAM_IMAGES
        ? await env.EXAM_IMAGES.get(`ai-config:user:${caller.uid}`, 'json')
        : null;
      const apiKey =
        typeof body?.apiKey === 'string' && body.apiKey.trim()
          ? body.apiKey.trim()
          : existing?.apiKey || '';
      const updatedAt = new Date().toISOString();

      if (env.EXAM_IMAGES) {
        const record = { provider, model, apiKey, updatedAt, ownerId: caller.uid };
        await env.EXAM_IMAGES.put(`ai-config:user:${caller.uid}`, JSON.stringify(record));
        if (provider !== 'offline' && apiKey) {
          await env.EXAM_IMAGES.put('ai-config:shared', JSON.stringify(record));
        }
      }

      return jsonResponse({
        provider,
        model,
        hasApiKey: Boolean(apiKey),
        keyPreview: maskApiKey(apiKey),
        updatedAt,
        isShared: false,
      });
    }

    // Serve static SPA assets
    return env.ASSETS.fetch(request);
  },
};
