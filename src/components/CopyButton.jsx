import { useState } from 'react';

/* Small inline "copy to clipboard" button — used next to phone numbers. */
export default function CopyButton({ value, title = 'Copy phone number' }) {
  const [copied, setCopied] = useState(false);

  const copy = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const text = String(value ?? '');
    if (!text) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch (_) {
      alert('Copy failed — please copy manually: ' + text);
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      title={copied ? 'Copied!' : title}
      aria-label={copied ? 'Copied' : title}
      className={`shrink-0 rounded px-1 py-0.5 text-sm leading-none transition-colors ${
        copied ? 'bg-green-100 text-green-700' : 'text-slate-400 hover:text-slate-600'
      }`}
    >
      {copied ? '✓' : '⧉'}
    </button>
  );
}
