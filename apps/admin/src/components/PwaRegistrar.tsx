'use client';

import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaRegistrar() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  if (!deferredPrompt || dismissed) return null;

  async function install() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-2xl border border-[#D6A326]/50 bg-[#003B1B] px-4 py-3 text-white shadow-xl">
      <img
        src="/brand/tnm-logo-64.png"
        alt="TNM"
        className="h-9 w-9 rounded-full bg-white p-0.5 object-contain"
      />
      <div className="text-xs">
        <div className="font-semibold text-[#FFFDF5]">Install TNM App</div>
        <div className="text-[#F4D77A]/90">Add to home screen for instant access</div>
      </div>
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1 rounded-xl bg-[#D6A326] px-3 py-1.5 text-xs font-bold text-[#18251D] hover:bg-[#c2911d]"
      >
        <Download className="h-3.5 w-3.5" /> Install
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss install banner"
        className="text-white/60 hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
