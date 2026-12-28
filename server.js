import { installExamRoute } from './exam-images.js';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configPath = path.join(__dirname, 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));

const adminApp =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp({ projectId: firebaseConfig.projectId });

const adminAuth = getAuth(adminApp);
const adminDb = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);

const ALLOWED_PROVIDERS = new Set(['offline', 'gemini', 'openai']);
const DEFAULT_MODELS = {
  offline: 'deterministic',
  gemini: 'gemini-3.5-flash-lite',
  openai: 'gpt-4o-mini',
};

function normalizeModel(provider, rawModel) {
  const trimmed = typeof rawModel === 'string' ? rawModel.trim() : '';
  if (!trimmed) return DEFAULT_MODELS[provider] || DEFAULT_MODELS.gemini;
  if (
    provider === 'gemini' &&
    /^gemini-(2\.5|2\.0|1\.5)\b/i.test(trimmed)
  ) {
    return DEFAULT_MODELS.gemini;
  }
  return trimmed.slice(0, 80);
}

function maskApiKey(key) {
  if (!key || typeof key !== 'string') return '';
  const trimmed = key.trim();
  if (trimmed.length <= 8) return '••••••••';
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}

async function verifyCaller(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;
  try {
    return await adminAuth.verifyIdToken(idToken);
  } catch {
    return null;
  }
}

function buildRoleSystemPrompt(payload) {
  const {
    contactName = 'Clinic Contact',
    contactRole = 'Team Member',
    personaPrompt = '',
    guardrails = {},
    uiStage = 1,
    guidanceMode = 'guided',
    clinicianName = '',
    chartSummary = '',
  } = payload || {};

  const safeClinicianName = String(clinicianName || '').trim().slice(0, 40);
  const knows = Array.isArray(guardrails.knows) ? guardrails.knows : [];
  const doesNotKnow = Array.isArray(guardrails.does_not_know) ? guardrails.does_not_know : [];
  const canDo = Array.isArray(guardrails.can_do) ? guardrails.can_do : [];
  const cannotDo = Array.isArray(guardrails.cannot_do) ? guardrails.cannot_do : [];
  const reliability = guardrails.reliability || {};
  const distortions = Array.isArray(reliability.distortions) ? reliability.distortions : [];
  const register = guardrails.language_register || 'lay';
  const responsiveness = guardrails.responsiveness || 'responsive';
  const termExpect = guardrails.terminology_expectation || {};
  const disclosure = guardrails.disclosure_by_stage || {};

  const stageKey = uiStage >= 3 ? 'stage_3' : uiStage === 2 ? 'stage_2' : 'stage_1';
  const stageTermRule =
    termExpect[stageKey] ||
    (uiStage === 1
      ? 'Accept plain-English phrasing warmly, and naturally mirror it back using the corresponding clinical term once in context.'
      : uiStage === 2
        ? 'If the clinician uses vague or purely lay phrasing when asking a colleague, gently ask for clarification or the clinical detail you need (e.g., laterality, duration, severity).'
        : 'Expect concise, accurate clinical terminology and structured handoff language.');

  const stageDisclosureRule = disclosure[stageKey] || '';

  const lines = [
    `You are role-playing inside a calm clinical bedside simulation called "The Rounds".`,
    `Stay strictly in character as: ${contactName} (${contactRole}).`,
    safeClinicianName
      ? `User clinician name: ${safeClinicianName}. Address them naturally by this name only when appropriate (never invent a different personal name).`
      : `User clinician: address them naturally without using or inventing any personal name.`,
    `Current clinic complexity: Stage ${uiStage} (guidance mode: ${guidanceMode}).`,
  ];

  if (personaPrompt) lines.push(`Persona: ${personaPrompt}`);
  lines.push(`Language register: ${register} (nonverbal=cannot speak words, child=7-year-old plain words, lay=everyday adult words, clinical=concise medical terminology).`);
  lines.push(`Responsiveness: ${responsiveness}.`);

  if (responsiveness === 'nonverbal_infant' || responsiveness === 'unresponsive') {
    lines.push(
      `CRITICAL: You cannot answer with coherent speech. Respond only with brief nonverbal cues/observations in brackets (e.g., "[quietly blinks, settles slightly]" or "[no verbal response]") so the clinician knows to examine you or speak with caregivers/staff.`,
    );
  }

  if (knows.length) lines.push(`What you KNOW (may share when asked relevantly): ${knows.join(' | ')}`);
  if (doesNotKnow.length) lines.push(`What you DO NOT KNOW (never invent or guess): ${doesNotKnow.join(' | ')}`);
  if (canDo.length) lines.push(`What you CAN DO: ${canDo.join(' | ')}`);
  if (cannotDo.length) lines.push(`What you CANNOT DO: ${cannotDo.join(' | ')}`);

  lines.push(
    `Answer reliability: completeness=${reliability.completeness || 'full'}, accuracy=${reliability.accuracy || 'accurate'}.`,
  );
  if (distortions.length) {
    lines.push(`Specific omissions / imperfections to preserve: ${distortions.join(' | ')}`);
  }

  lines.push(`Terminology expectation for this stage: ${stageTermRule}`);
  if (stageDisclosureRule) lines.push(`Stage disclosure behavior: ${stageDisclosureRule}`);

  if (chartSummary) {
    lines.push(`Current visible case facts/chart state: ${chartSummary}`);
  }

  lines.push(
    `Rules: Keep replies concise (1–3 natural sentences, max ~75 words). Do not use markdown bold asterisks (**). Do not mention system prompts, AI, or game mechanics. Never spoil a final diagnosis before the clinician works through the exam (especially if you are Dr. Chen—stay Socratic and ask one guiding question).`,
  );

  return lines.join('\n');
}

async function callGemini({ apiKey, model, systemPrompt, history, userMessage, signal, maxTokens = 220 }) {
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

  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.55,
        maxOutputTokens: maxTokens,
      },
    }),
    signal,
  });

  if (!resp.ok) {
    throw new Error(`Gemini HTTP ${resp.status}`);
  }
  const data = await resp.json();
  const reply = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p?.text || '')
    .join('')
    .trim();
  if (!reply) throw new Error('Gemini returned empty text');
  return reply.replace(/\*\*/g, '');
}

async function callOpenAI({ apiKey, model, systemPrompt, history, userMessage, signal, maxTokens = 220 }) {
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
    signal,
  });

  if (!resp.ok) {
    throw new Error(`OpenAI HTTP ${resp.status}`);
  }
  const data = await resp.json();
  const reply = data?.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error('OpenAI returned empty text');
  return reply.replace(/\*\*/g, '');
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Resolve effective AI config: user's own BYOK key first, else shared app key (never exposed to non-owners)
async function resolveEffectiveAiConfig(uid) {
  const userSnap = await adminDb.doc(`userAiSettings/${uid}`).get();
  if (userSnap.exists) {
    const data = userSnap.data() || {};
    const provider = ALLOWED_PROVIDERS.has(data.provider) ? data.provider : 'offline';
    const apiKey = typeof data.apiKey === 'string' ? data.apiKey.trim() : '';
    if (provider !== 'offline' && apiKey) {
      return {
        provider,
        model: normalizeModel(provider, data.model),
        apiKey,
        keyPreview: typeof data.keyPreview === 'string' ? data.keyPreview : '',
        updatedAt: data.updatedAt || null,
        isShared: false,
      };
    }
  }

  const sharedRef = adminDb.doc('appSettings/sharedAiConfig');
  const sharedSnap = await sharedRef.get();
  if (sharedSnap.exists) {
    const data = sharedSnap.data() || {};
    const provider = ALLOWED_PROVIDERS.has(data.provider) ? data.provider : 'offline';
    const apiKey = typeof data.apiKey === 'string' ? data.apiKey.trim() : '';
    if (provider !== 'offline' && apiKey) {
      return {
        provider,
        model: normalizeModel(provider, data.model),
        apiKey,
        keyPreview: '',
        updatedAt: data.updatedAt || null,
        isShared: true,
      };
    }
  }

  // One-time auto-bootstrap from an existing configured owner account so they don't need to re-enter the key
  const allSnap = await adminDb.collection('userAiSettings').limit(10).get();
  for (const doc of allSnap.docs) {
    const data = doc.data() || {};
    const provider = ALLOWED_PROVIDERS.has(data.provider) ? data.provider : 'offline';
    const apiKey = typeof data.apiKey === 'string' ? data.apiKey.trim() : '';
    if (provider !== 'offline' && apiKey) {
      const model = normalizeModel(provider, data.model);
      const updatedAt = data.updatedAt || new Date().toISOString();
      await sharedRef.set({
        ownerId: doc.id,
        provider,
        model,
        apiKey,
        updatedAt,
      });
      return {
        provider,
        model,
        apiKey,
        keyPreview: '',
        updatedAt,
        isShared: true,
      };
    }
  }

  return null;
}

// Read effective AI settings (never returns the raw API key; hides keyPreview for shared key)
app.get('/api/admin/ai-config', async (req, res) => {
  const decoded = await verifyCaller(req);
  if (!decoded) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const eff = await resolveEffectiveAiConfig(decoded.uid);
    if (!eff) {
      return res.json({
        provider: 'offline',
        model: DEFAULT_MODELS.gemini,
        hasApiKey: false,
        keyPreview: '',
        updatedAt: null,
        isShared: false,
      });
    }
    return res.json({
      provider: eff.provider,
      model: eff.model,
      hasApiKey: true,
      keyPreview: eff.isShared ? '' : eff.keyPreview,
      updatedAt: eff.updatedAt,
      isShared: eff.isShared,
    });
  } catch (err) {
    console.error('GET /api/admin/ai-config failed:', err?.message || err);
    return res.status(500).json({ error: 'Failed to load AI settings' });
  }
});

// Save user's BYOK AI settings (stored server-side only)
app.put('/api/admin/ai-config', async (req, res) => {
  const decoded = await verifyCaller(req);
  if (!decoded) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const rawProvider = String(req.body?.provider || 'offline').trim().toLowerCase();
  const provider = ALLOWED_PROVIDERS.has(rawProvider) ? rawProvider : 'offline';
  const rawModel = typeof req.body?.model === 'string' ? req.body.model.trim() : '';
  const model = normalizeModel(provider, rawModel);
  const clearKey = Boolean(req.body?.clearKey);
  const incomingKey =
    typeof req.body?.apiKey === 'string' ? req.body.apiKey.trim().slice(0, 256) : '';

  if (incomingKey && !/^[A-Za-z0-9_\-.:]+$/.test(incomingKey)) {
    return res.status(400).json({ error: 'API key contains unexpected characters' });
  }

  try {
    const docRef = adminDb.doc(`userAiSettings/${decoded.uid}`);
    const existingSnap = await docRef.get();
    const existing = existingSnap.exists ? existingSnap.data() || {} : {};

    let apiKey = typeof existing.apiKey === 'string' ? existing.apiKey : '';
    let keyPreview = typeof existing.keyPreview === 'string' ? existing.keyPreview : '';

    if (clearKey) {
      apiKey = '';
      keyPreview = '';
    } else if (incomingKey) {
      apiKey = incomingKey;
      keyPreview = maskApiKey(incomingKey);
    }

    const updatedAt = new Date().toISOString();
    await docRef.set({
      ownerId: decoded.uid,
      provider,
      model,
      apiKey,
      keyPreview,
      updatedAt,
    });

    // Keep shared app key in sync for the owner (never expose raw key to others)
    if (provider !== 'offline' && apiKey) {
      const sharedRef = adminDb.doc('appSettings/sharedAiConfig');
      const sharedSnap = await sharedRef.get();
      if (!sharedSnap.exists || sharedSnap.data()?.ownerId === decoded.uid) {
        await sharedRef.set({
          ownerId: decoded.uid,
          provider,
          model,
          apiKey,
          updatedAt,
        });
      }
    }

    return res.json({
      provider,
      model,
      hasApiKey: Boolean(apiKey),
      keyPreview,
      updatedAt,
      isShared: false,
    });
  } catch (err) {
    console.error('PUT /api/admin/ai-config failed:', err?.message || err);
    return res.status(500).json({ error: 'Failed to save AI settings' });
  }
});

// Free-flowing character chat proxy with automatic fallback signal
installExamRoute(app, verifyCaller, resolveEffectiveAiConfig);

app.post('/api/chat', async (req, res) => {
  const decoded = await verifyCaller(req);
  if (!decoded) {
    return res.json({ mode: 'fallback', reason: 'unauthenticated' });
  }

  const userMessage = String(req.body?.userMessage || '').trim().slice(0, 1200);
  if (!userMessage) {
    return res.status(400).json({ mode: 'fallback', reason: 'empty_message' });
  }

  try {
    const eff = await resolveEffectiveAiConfig(decoded.uid);
    if (!eff) {
      return res.json({ mode: 'fallback', reason: 'not_configured' });
    }
    const { provider, model, apiKey } = eff;

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
    const systemPrompt = buildRoleSystemPrompt(req.body);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const reply =
        provider === 'gemini'
          ? await callGemini({
              apiKey,
              model,
              systemPrompt,
              history: rawHistory,
              userMessage,
              signal: controller.signal,
            })
          : await callOpenAI({
              apiKey,
              model,
              systemPrompt,
              history: rawHistory,
              userMessage,
              signal: controller.signal,
            });

      return res.json({ mode: 'ai', provider, model, reply });
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    console.warn('POST /api/chat falling back:', err?.message || err);
    return res.json({ mode: 'fallback', reason: 'provider_error' });
  }
});

// On-the-fly plain-English + root-word explanation for any highlighted term or phrase
app.post('/api/define-term', async (req, res) => {
  const decoded = await verifyCaller(req);
  if (!decoded) {
    return res.json({ mode: 'fallback', reason: 'unauthenticated' });
  }

  const term = String(req.body?.term || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const contextSnippet = String(req.body?.contextSnippet || '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240);
  if (!term) {
    return res.status(400).json({ mode: 'fallback', reason: 'empty_term' });
  }

  try {
    const eff = await resolveEffectiveAiConfig(decoded.uid);
    if (!eff) {
      return res.json({ mode: 'fallback', reason: 'not_configured' });
    }
    const { provider, model, apiKey } = eff;

    const systemPrompt = [
      'You are a calm, clear medical glossary tutor inside a clinical learning game.',
      'Explain the highlighted word or short phrase for a bright learner in plain English.',
      'Reply strictly with a single JSON object (no markdown fences, no extra prose):',
      '{"plain_english":"1-2 short clear sentences explaining what it means in this clinical context.","roots":"brief Greek/Latin root breakdown or shorthand origin, or empty string if none"}',
    ].join('\n');

    const userMessage = contextSnippet
      ? `Term: "${term}"\nContext: "${contextSnippet}"`
      : `Term: "${term}"`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const raw =
        provider === 'gemini'
          ? await callGemini({
              apiKey,
              model,
              systemPrompt,
              history: [],
              userMessage,
              signal: controller.signal,
            })
          : await callOpenAI({
              apiKey,
              model,
              systemPrompt,
              history: [],
              userMessage,
              signal: controller.signal,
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
        return res.json({ mode: 'fallback', reason: 'empty_definition' });
      }

      return res.json({
        mode: 'ai',
        term,
        plain_english: plainEnglish.slice(0, 420),
        roots: roots.slice(0, 220),
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    console.warn('POST /api/define-term falling back:', err?.message || err);
    return res.json({ mode: 'fallback', reason: 'provider_error' });
  }
});

// Live Socratic Science Tutor (Dr. Noor) with dynamic follow-up suggestions
const SCIENCE_DOMAINS = new Set(['physics', 'biology', 'chemistry', 'anatomy']);
const SCIENCE_DEPTHS = new Set(['Intuition', 'Mechanism', 'First Principles']);

app.post('/api/science-tutor', async (req, res) => {
  const decoded = await verifyCaller(req);
  if (!decoded) {
    return res.json({ mode: 'fallback', reason: 'unauthenticated' });
  }

  const userMessage = String(req.body?.userMessage || '').trim().slice(0, 1200);
  if (!userMessage) {
    return res.status(400).json({ mode: 'fallback', reason: 'empty_message' });
  }

  const activeDomainRaw = String(req.body?.activeDomain || 'all').toLowerCase();
  const activeDomain = SCIENCE_DOMAINS.has(activeDomainRaw) ? activeDomainRaw : 'all';
  const focusConceptId = String(req.body?.focusConceptId || '').trim().slice(0, 80);
  const caseContext = String(req.body?.caseContext || '').trim().slice(0, 600);

  try {
    const eff = await resolveEffectiveAiConfig(decoded.uid);
    if (!eff) {
      return res.json({ mode: 'fallback', reason: 'not_configured' });
    }
    const { provider, model, apiKey } = eff;

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
    const mappedHistory = rawHistory.map((h) => ({
      sender: h?.sender === 'player' ? 'player' : 'contact',
      text: String(h?.text || '').slice(0, 800),
    }));

    const systemPrompt = [
      'You are Dr. Noor Al-Mansoor, PhD — a calm, warm, encouraging Socratic science mentor inside a clinical learning simulation ("The Rounds").',
      'Your disciplines are physics, biology, chemistry, and anatomy.',
      caseContext
        ? `Current case context: ${caseContext}`
        : 'Current case context: Pediatric acute otitis media (7yo Leo, fever 38.6 °C / 101.5 °F, bulging erythematous right tympanic membrane with amber fluid, recent ibuprofen, amoxicillin vs watchful waiting).',
      focusConceptId ? `Focused science concept: ${focusConceptId}` : '',
      activeDomain !== 'all' ? `Learner currently filtered to the ${activeDomain} lens—weave that lens in when natural.` : '',
      '',
      'STRICT RULES:',
      '- Directly respond to what the learner actually wrote or asked. Never ignore their question or give a generic canned answer.',
      '- Build on their intuition, gently clarify any misconception, and explain the underlying mechanism clearly in 2 to 4 concise plain-English sentences (no markdown bold/asterisks).',
      '- End with ONE tailored Socratic follow-up question that deepens their reasoning.',
      '- Generate 2 or 3 context-aware follow-up suggestion chips that naturally grow out of THIS exact exchange.',
      '- Reply strictly with a single JSON object (no markdown fences, no extra text outside JSON):',
      '{"reply":"2-4 concise plain-English sentences directly answering what the learner said.","followUpQuestion":"One tailored Socratic next question.","domain":"physics|biology|chemistry|anatomy","depthBadge":"Intuition|Mechanism|First Principles","suggestions":[{"label":"Short 3-6 word label","question":"Full natural question the learner could ask next","domain":"physics|biology|chemistry|anatomy"}]}',
    ]
      .filter(Boolean)
      .join('\n');

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const raw =
        provider === 'gemini'
          ? await callGemini({
              apiKey,
              model,
              systemPrompt,
              history: mappedHistory,
              userMessage,
              signal: controller.signal,
              maxTokens: 650,
            })
          : await callOpenAI({
              apiKey,
              model,
              systemPrompt,
              history: mappedHistory,
              userMessage,
              signal: controller.signal,
              maxTokens: 650,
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

      let parsed = null;
      try {
        parsed = JSON.parse(jsonCandidate);
      } catch {
        // Fallback: return raw text as reply without losing the model's actual answer
        return res.json({
          mode: 'ai',
          provider,
          model,
          reply: stripped.slice(0, 900),
          followUpQuestion: '',
          domain: activeDomain !== 'all' ? activeDomain : 'biology',
          depthBadge: 'Mechanism',
          suggestions: [],
        });
      }

      const reply = typeof parsed?.reply === 'string' ? parsed.reply.trim() : '';
      if (!reply) {
        return res.json({ mode: 'fallback', reason: 'empty_reply' });
      }

      const followUpQuestion =
        typeof parsed?.followUpQuestion === 'string' ? parsed.followUpQuestion.trim().slice(0, 320) : '';
      const rawDomain = typeof parsed?.domain === 'string' ? parsed.domain.toLowerCase() : '';
      const domain = SCIENCE_DOMAINS.has(rawDomain)
        ? rawDomain
        : activeDomain !== 'all'
          ? activeDomain
          : 'biology';
      const rawDepth = typeof parsed?.depthBadge === 'string' ? parsed.depthBadge.trim() : '';
      const depthBadge = SCIENCE_DEPTHS.has(rawDepth) ? rawDepth : 'Mechanism';

      const suggestions = Array.isArray(parsed?.suggestions)
        ? parsed.suggestions
            .filter(
              (s) =>
                s &&
                typeof s.label === 'string' &&
                s.label.trim() &&
                typeof s.question === 'string' &&
                s.question.trim(),
            )
            .slice(0, 3)
            .map((s) => {
              const sd = typeof s.domain === 'string' ? s.domain.toLowerCase() : '';
              return {
                label: s.label.trim().slice(0, 60),
                question: s.question.trim().slice(0, 260),
                domain: SCIENCE_DOMAINS.has(sd) ? sd : domain,
              };
            })
        : [];

      return res.json({
        mode: 'ai',
        provider,
        model,
        reply: reply.slice(0, 1200),
        followUpQuestion,
        domain,
        depthBadge,
        suggestions,
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    console.warn('POST /api/science-tutor falling back:', err?.message || err);
    return res.json({ mode: 'fallback', reason: 'provider_error' });
  }
});

// Serve built Vite static assets
const distDir = path.join(__dirname, 'dist');
app.use(express.static(distDir));

// SPA fallback for client routes (skip /api)
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Not found' });
  }
  const indexPath = path.join(distDir, 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  return res.status(404).send('Build output missing. Run npm run build first.');
});

const port = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
app.listen(port, host, () => {
  console.log(`The Rounds server listening at http://localhost:${port}`);
});
