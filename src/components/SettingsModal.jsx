import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import { writeStored } from '../services/storage';

export default function SettingsModal({ isOpen, onClose, settings, setSettings, onTriggerToast }) {
  const [localSettings, setLocalSettings] = useState(settings);

  // Discard unsaved edits from a previous open
  useEffect(() => {
    if (isOpen) setLocalSettings(settings);
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSave = (close) => {
    setSettings(localSettings);
    writeStored('bidforge_settings', localSettings);
    onTriggerToast('Settings updated', 'success');
    close();
  };

  return (
    <Modal title="Settings" subtitle="Choose which AI writes for you, and how it sounds" onClose={onClose}>
      {(close) => (
        <>
          <div className="space-y-5">
            <div>
              <label htmlFor="settings-provider" className="field-label">AI provider</label>
              <select
                id="settings-provider"
                value={localSettings.provider}
                onChange={(e) => setLocalSettings(s => ({ ...s, provider: e.target.value }))}
                className="field"
              >
                <option value="builtin">Demo (free, canned output)</option>
                <option value="anthropic">Anthropic Claude Opus 5.5 (recommended)</option>
                <option value="openai">OpenAI GPT-5</option>
                <option value="gemini">Google Gemini 3.6 Flash</option>
              </select>
            </div>

            {localSettings.provider !== 'builtin' && (
              <div className="animate-rise">
                <label htmlFor="settings-key" className="field-label">API key (optional)</label>
                <input
                  id="settings-key"
                  autoComplete="off"
                  type="password"
                  value={localSettings.apiKey || ''}
                  onChange={(e) => setLocalSettings(s => ({ ...s, apiKey: e.target.value }))}
                  placeholder="Leave blank to use the server's key"
                  className="field"
                />
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  Saved in this browser. When you analyze or write, the key, job post and portfolio go to the BidForge server, which passes them to the provider you picked.
                </p>
              </div>
            )}

            <div>
              <label htmlFor="settings-tone" className="field-label">Tone</label>
              <select
                id="settings-tone"
                value={localSettings.tone || 'authoritative'}
                onChange={(e) => setLocalSettings(s => ({ ...s, tone: e.target.value }))}
                className="field"
              >
                <option value="authoritative">Expert: leads with the biggest risk</option>
                <option value="pragmatic">Practical: value, milestones, quick start</option>
                <option value="concise">Concise: short, technical answers</option>
              </select>
            </div>
          </div>

          <div className="mt-7 flex justify-end gap-2">
            <button onClick={close} className="btn btn-quiet">Cancel</button>
            <button onClick={() => handleSave(close)} className="btn btn-primary">Save</button>
          </div>
        </>
      )}
    </Modal>
  );
}
