import React, { useState, useEffect } from 'react';
import { Key, Cpu, Shield } from 'lucide-react';
import Modal from './Modal';
import { writeStored } from '../services/storage';

export default function SettingsModal({ isOpen, onClose, settings, setSettings, onTriggerToast }) {
  const [localSettings, setLocalSettings] = useState(settings);

  // Discard unsaved edits from a previous open
  useEffect(() => {
    if (isOpen) setLocalSettings(settings);
  }, [isOpen, settings]);

  if (!isOpen) return null;

  const handleSave = () => {
    setSettings(localSettings);
    writeStored('bidforge_settings', localSettings);
    if (onTriggerToast) {
      onTriggerToast('Settings updated', 'success');
    }
    onClose();
  };

  return (
    <Modal title="AI Engine & Reasoning Model" subtitle="Select your preferred intelligence backend" icon={Cpu} onClose={onClose}>
        <div className="space-y-4 text-xs">
          {/* Provider Selection */}
          <div>
            <label htmlFor="settings-provider" className="block text-[11px] font-medium text-[#86868b] mb-1.5">
              Reasoning Engine
            </label>
            <select
              id="settings-provider"
              value={localSettings.provider}
              onChange={(e) => setLocalSettings(s => ({ ...s, provider: e.target.value }))}
              className="w-full bg-black/50 border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-[#f5f5f7] focus:outline-none focus:border-white/25 transition-all"
            >
              <option value="builtin">BidForge Demo Engine (Free, Offline, canned output)</option>
              <option value="anthropic">Anthropic Claude Opus 5.5 (Recommended)</option>
              <option value="openai">OpenAI GPT-5</option>
              <option value="gemini">Google Gemini 3.6 Flash (free tier)</option>
            </select>
          </div>

          {/* API Key Input */}
          {localSettings.provider !== 'builtin' && (
            <div>
              <label htmlFor="settings-key" className="block text-[11px] font-medium text-[#86868b] mb-1.5 flex items-center justify-between">
                <span>API Key</span>
                <span className="text-[10px] text-[#86868b]">Stored locally in browser</span>
              </label>
              <div className="relative">
                <Key className="w-3.5 h-3.5 text-[#86868b] absolute left-3 top-2.5" />
                <input
                  id="settings-key"
                  autoComplete="off"
                  type="password"
                  value={localSettings.apiKey || ''}
                  onChange={(e) => setLocalSettings(s => ({ ...s, apiKey: e.target.value }))}
                  placeholder={`Enter your ${localSettings.provider.toUpperCase()} API key`}
                  className="w-full bg-black/50 border border-white/[0.08] rounded-xl pl-8 pr-3 py-2 text-xs text-[#f5f5f7] focus:outline-none focus:border-white/25 transition-all"
                />
              </div>
            </div>
          )}

          {/* Tone Stance */}
          <div>
            <label htmlFor="settings-tone" className="block text-[11px] font-medium text-[#86868b] mb-1.5">
              Pitch Tone & Architecture Stance
            </label>
            <select
              id="settings-tone"
              value={localSettings.tone || 'authoritative'}
              onChange={(e) => setLocalSettings(s => ({ ...s, tone: e.target.value }))}
              className="w-full bg-black/50 border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-[#f5f5f7] focus:outline-none focus:border-white/25 transition-all"
            >
              <option value="authoritative">Authoritative Systems Architect (Leads with the biggest risk)</option>
              <option value="pragmatic">Pragmatic Consultant (Focus on ROI, milestones, quick MVP)</option>
              <option value="concise">Concise Specialist (Bullet-driven technical answers)</option>
            </select>
          </div>

          <div className="p-3 rounded-xl bg-black/40 border border-white/[0.06] text-[11px] text-[#86868b] flex items-start space-x-2">
            <Shield className="w-3.5 h-3.5 text-apple-emerald shrink-0 mt-0.5" />
            <span className="leading-relaxed">
              Your API key is stored in this browser. When you analyze or generate, the key, job post and portfolio are sent to your BidForge backend, which forwards them to the provider you picked. Leave the key blank to use the server's own key from .env.
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end space-x-2 mt-6 pt-2 border-t border-white/[0.08]">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-full text-xs font-medium text-[#86868b] hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-1.5 rounded-full bg-white hover:bg-[#e5e5e7] text-black text-xs font-semibold tracking-tight transition-all shadow-[0_2px_8px_rgba(255,255,255,0.15)] active:scale-[0.98]"
          >
            Save Preferences
          </button>
        </div>
    </Modal>
  );
}
