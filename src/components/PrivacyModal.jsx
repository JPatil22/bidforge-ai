import React from 'react';
import { Shield } from 'lucide-react';
import Modal from './Modal';

// Keep this in step with what the app really does with people's data
const SECTIONS = [
  ['Saved in your browser', 'Your portfolio, job post, proposals, settings and any API key you enter are saved on this device only. Clearing your browser data for this site deletes them.'],
  ['Sent to an AI provider', 'When you analyze a job, write a proposal or import a portfolio, the text goes through our server to the provider chosen in Settings: Google Gemini, Anthropic Claude or OpenAI. In demo mode nothing goes to an AI provider.'],
  ['What the provider may do with it', 'The provider handles your text under its own terms. Google may use text sent through its free Gemini tier to improve its products, so leave out confidential client details.'],
  ['What we keep', 'BidForge has no accounts or database, and our server does not save your text. It counts requests by IP address for a few minutes to prevent abuse. Our host, Vercel, may keep standard technical logs, and fonts load from Google Fonts.']
];

export default function PrivacyModal({ onClose }) {
  return (
    <Modal title="Privacy" subtitle="What happens to what you enter" icon={Shield} onClose={onClose}>
      <div className="space-y-4">
        {SECTIONS.map(([heading, text]) => (
          <div key={heading} className="space-y-1">
            <h3 className="text-xs font-semibold">{heading}</h3>
            <p className="text-xs text-[#a1a1a6] leading-relaxed">{text}</p>
          </div>
        ))}
      </div>
    </Modal>
  );
}
