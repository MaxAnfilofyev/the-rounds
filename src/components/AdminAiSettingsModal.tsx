import React, { useEffect, useState } from 'react';
import { ExternalLink, KeyRound, LogIn, ShieldCheck, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AiConfigStatus, AiProviderId } from '../lib/aiChatClient';
import { getStandaloneSignInUrl, isEmbeddedFrame } from '../lib/firebase';
import { ModalDialog } from './ModalDialog';

interface AdminAiSettingsModalProps {
  open: boolean;
  user: User | null;
  aiConfig: AiConfigStatus;
  saving: boolean;
  authError: string | null;
  needsStandaloneBrowser: boolean;
  onClose: () => void;
  onSignIn: () => void;
  onSaveConfig: (payload: {
    provider: AiProviderId;
    model: string;
    apiKey?: string;
    clearKey?: boolean;
  }) => Promise<string | null>;
}

const PROVIDER_MODEL_PRESETS: Record<AiProviderId, string[]> = {
  offline: ['deterministic'],
  gemini: ['gemini-3.5-flash-lite', 'gemini-helium', 'gemini-3.1-flash-lite'],
  openai: ['gpt-4o-mini', 'gpt-4.1-mini', 'gpt-4o'],
};

export const AdminAiSettingsModal: React.FC<AdminAiSettingsModalProps> = ({
  open,
  user,
  aiConfig,
  saving,
  authError,
  needsStandaloneBrowser,
  onClose,
  onSignIn,
  onSaveConfig,
}) => {
  const [provider, setProvider] = useState<AiProviderId>(aiConfig.provider);
  const [model, setModel] = useState<string>(aiConfig.model || 'gemini-3.5-flash-lite');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setProvider(aiConfig.provider);
      setModel(
        aiConfig.model ||
          PROVIDER_MODEL_PRESETS[aiConfig.provider][0] ||
          'gemini-3.5-flash-lite',
      );
      setApiKeyInput('');
      setStatusMessage(null);
      setErrorMessage(null);
    }
  }, [open, aiConfig]);

  const handleProviderChange = (next: AiProviderId) => {
    setProvider(next);
    setModel(PROVIDER_MODEL_PRESETS[next][0]);
    setStatusMessage(null);
    setErrorMessage(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    const err = await onSaveConfig({
      provider,
      model: model.trim() || PROVIDER_MODEL_PRESETS[provider][0],
      apiKey: apiKeyInput.trim() || undefined,
    });
    if (err) {
      setErrorMessage(err);
    } else {
      setApiKeyInput('');
      setStatusMessage('AI conversation settings saved.');
    }
  };

  const handleClearKey = async () => {
    setStatusMessage(null);
    setErrorMessage(null);
    const err = await onSaveConfig({
      provider: 'offline',
      model: PROVIDER_MODEL_PRESETS.gemini[0],
      clearKey: true,
    });
    if (err) {
      setErrorMessage(err);
    } else {
      setProvider('offline');
      setApiKeyInput('');
      setStatusMessage('Saved API key removed. Using built-in offline conversations.');
    }
  };

  const showOpenBrowserLink = needsStandaloneBrowser || isEmbeddedFrame();

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Conversation AI Settings"
      subtitle="Bring your own Gemini or OpenAI API key for free-flowing bedside and team conversations. Your key stays private on the server."
      footer={
        <button type="button" className="btn btn--primary" onClick={onClose}>
          Done
        </button>
      }
    >
      {!user ? (
        <div className="ai-admin-signin-card">
          <p className="ai-admin-signin-title">
            <KeyRound size={16} aria-hidden="true" />
            <span>Sign in with Google to save your private AI key</span>
          </p>
          <p className="ai-admin-signin-copy">
            Without an account or key, The Rounds automatically runs with the built-in offline
            conversation guide—ideal for road trips and spotty connections.
          </p>
          {authError && (
            <p className="ai-admin-error" role="alert">
              {authError}
            </p>
          )}
          <div className="ai-admin-actions">
            <button type="button" className="btn btn--primary" onClick={onSignIn}>
              <LogIn size={14} aria-hidden="true" />
              <span>Sign in with Google</span>
            </button>
            {showOpenBrowserLink && (
              <a
                href={getStandaloneSignInUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="btn"
              >
                <ExternalLink size={14} aria-hidden="true" />
                <span>Open in Browser to Sign In</span>
              </a>
            )}
          </div>
        </div>
      ) : (
        <form className="ai-admin-form" onSubmit={handleSubmit}>
          <div className="ai-admin-account-strip">
            <ShieldCheck size={15} color="#056854" aria-hidden="true" />
            <span>
              Signed in as <strong>{user.displayName || user.email}</strong>
            </span>
          </div>

          <div className="ai-admin-field">
            <label htmlFor="ai-provider-select" className="ai-admin-label">
              Conversation Engine
            </label>
            <select
              id="ai-provider-select"
              className="select-input"
              value={provider}
              onChange={(e) => handleProviderChange(e.target.value as AiProviderId)}
            >
              <option value="offline">Built-in Offline Guide (No API key needed)</option>
              <option value="gemini">Google Gemini (Bring Your Own Key)</option>
              <option value="openai">OpenAI (Bring Your Own Key)</option>
            </select>
          </div>

          {provider !== 'offline' && (
            <>
              <div className="ai-admin-field">
                <label htmlFor="ai-model-input" className="ai-admin-label">
                  Model
                </label>
                <input
                  id="ai-model-input"
                  list="ai-model-presets"
                  type="text"
                  className="text-input"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder={PROVIDER_MODEL_PRESETS[provider][0]}
                  maxLength={80}
                />
                <datalist id="ai-model-presets">
                  {PROVIDER_MODEL_PRESETS[provider].map((preset) => (
                    <option key={preset} value={preset} />
                  ))}
                </datalist>
              </div>

              <div className="ai-admin-field">
                <label htmlFor="ai-key-input" className="ai-admin-label">
                  {provider === 'gemini' ? 'Gemini API Key' : 'OpenAI API Key'}
                </label>
                <input
                  id="ai-key-input"
                  type="password"
                  className="text-input"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder={
                    aiConfig.hasApiKey
                      ? `Saved key (${aiConfig.keyPreview}) — leave blank to keep`
                      : provider === 'gemini'
                        ? 'AIza...'
                        : 'sk-...'
                  }
                  autoComplete="off"
                  spellCheck={false}
                />
                <span className="ai-admin-hint">
                  Stored securely for your account only. Never sent back to the browser after saving.
                  If the provider is unreachable, conversations gracefully fall back to the built-in guide.
                </span>
              </div>
            </>
          )}

          {errorMessage && (
            <p className="ai-admin-error" role="alert">
              {errorMessage}
            </p>
          )}
          {statusMessage && (
            <p className="ai-admin-success" role="status">
              {statusMessage}
            </p>
          )}

          <div className="ai-admin-actions">
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save Settings'}
            </button>
            {aiConfig.hasApiKey && (
              <button
                type="button"
                className="btn"
                disabled={saving}
                onClick={handleClearKey}
              >
                <Trash2 size={13} aria-hidden="true" />
                <span>Remove Saved Key</span>
              </button>
            )}
          </div>
        </form>
      )}
    </ModalDialog>
  );
};
