import type { CaseContact } from '../types/rounds';

export type AiProviderId = 'offline' | 'gemini' | 'openai';

export interface AiConfigStatus {
  provider: AiProviderId;
  model: string;
  hasApiKey: boolean;
  keyPreview: string;
  updatedAt: string | null;
}

export const DEFAULT_AI_CONFIG: AiConfigStatus = {
  provider: 'offline',
  model: 'gemini-3.5-flash-lite',
  hasApiKey: false,
  keyPreview: '',
  updatedAt: null,
};

export async function fetchAiConfig(idToken: string): Promise<AiConfigStatus> {
  const resp = await fetch('/api/admin/ai-config', {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });
  if (!resp.ok) {
    throw new Error('Unable to load AI settings.');
  }
  return (await resp.json()) as AiConfigStatus;
}

export async function saveAiConfig(
  idToken: string,
  payload: {
    provider: AiProviderId;
    model: string;
    apiKey?: string;
    clearKey?: boolean;
  },
): Promise<AiConfigStatus> {
  const resp = await fetch('/api/admin/ai-config', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) {
    const errBody = await resp.json().catch(() => ({}));
    throw new Error(
      (errBody as { error?: string })?.error || 'Unable to save AI settings.',
    );
  }
  return (await resp.json()) as AiConfigStatus;
}

export interface AiChatRequestParams {
  localPatient?: boolean;
  idToken: string;
  contactName: string;
  contactRole: string;
  personaPrompt: string;
  guardrails?: Pick<
    CaseContact,
    | 'knows'
    | 'does_not_know'
    | 'can_do'
    | 'cannot_do'
    | 'reliability'
    | 'language_register'
    | 'responsiveness'
    | 'terminology_expectation'
    | 'disclosure_by_stage'
  >;
  uiStage: 1 | 2 | 3;
  guidanceMode: string;
  clinicianName?: string;
  chartSummary: string;
  history: { sender: 'player' | 'contact' | 'system'; text: string }[];
  userMessage: string;
}

export interface AiChatResponse {
  mode: 'ai' | 'fallback';
  reply?: string;
  provider?: string;
  model?: string;
  reason?: string;
}

export async function requestAiContactReply(
  params: AiChatRequestParams,
): Promise<AiChatResponse> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 16000);
  try {
    const local = import.meta.env.MODE === 'adult' && params.localPatient;
    const resp = await fetch(local ? '/api/adult-chat' : '/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(!local && { Authorization: `Bearer ${params.idToken}` }),
      },
      body: JSON.stringify({
        contactName: params.contactName,
        contactRole: params.contactRole,
        personaPrompt: params.personaPrompt,
        guardrails: params.guardrails ?? {},
        uiStage: params.uiStage,
        guidanceMode: params.guidanceMode,
        clinicianName: params.clinicianName,
        chartSummary: params.chartSummary,
        history: params.history,
        userMessage: params.userMessage,
      }),
      signal: controller.signal,
    });
    if (!resp.ok) {
      return { mode: 'fallback', reason: `http_${resp.status}` };
    }
    return (await resp.json()) as AiChatResponse;
  } catch {
    return { mode: 'fallback', reason: 'network_error' };
  } finally {
    window.clearTimeout(timer);
  }
}

export interface AiTermDefinitionResponse {
  mode: 'ai' | 'fallback';
  term?: string;
  plain_english?: string;
  roots?: string;
  reason?: string;
}

export async function requestAiTermDefinition(params: {
  idToken: string;
  term: string;
  contextSnippet?: string;
}): Promise<AiTermDefinitionResponse> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 13000);
  try {
    const resp = await fetch('/api/define-term', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.idToken}`,
      },
      body: JSON.stringify({
        term: params.term,
        contextSnippet: params.contextSnippet ?? '',
      }),
      signal: controller.signal,
    });
    if (!resp.ok) {
      return { mode: 'fallback', reason: `http_${resp.status}` };
    }
    return (await resp.json()) as AiTermDefinitionResponse;
  } catch {
    return { mode: 'fallback', reason: 'network_error' };
  } finally {
    window.clearTimeout(timer);
  }
}

export type ScienceTutorDomain = 'physics' | 'biology' | 'chemistry' | 'anatomy';
export type ScienceTutorDepthBadge = 'Intuition' | 'Mechanism' | 'First Principles';

export interface AiScienceTutorSuggestion {
  label: string;
  question: string;
  domain: ScienceTutorDomain;
}

export interface AiScienceTutorRequestParams {
  idToken: string;
  userMessage: string;
  history: { sender: 'player' | 'tutor'; text: string }[];
  activeDomain: 'all' | ScienceTutorDomain;
  focusConceptId?: string | null;
  caseContext?: string;
}

export interface AiScienceTutorResponse {
  mode: 'ai' | 'fallback';
  reply?: string;
  followUpQuestion?: string;
  domain?: ScienceTutorDomain;
  depthBadge?: ScienceTutorDepthBadge;
  suggestions?: AiScienceTutorSuggestion[];
  provider?: string;
  model?: string;
  reason?: string;
}

export async function requestAiScienceTutorReply(
  params: AiScienceTutorRequestParams,
): Promise<AiScienceTutorResponse> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 16000);
  try {
    const resp = await fetch('/api/science-tutor', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.idToken}`,
      },
      body: JSON.stringify({
        userMessage: params.userMessage,
        history: params.history,
        activeDomain: params.activeDomain,
        focusConceptId: params.focusConceptId ?? '',
        caseContext: params.caseContext ?? '',
      }),
      signal: controller.signal,
    });
    if (!resp.ok) {
      return { mode: 'fallback', reason: `http_${resp.status}` };
    }
    return (await resp.json()) as AiScienceTutorResponse;
  } catch {
    return { mode: 'fallback', reason: 'network_error' };
  } finally {
    window.clearTimeout(timer);
  }
}

