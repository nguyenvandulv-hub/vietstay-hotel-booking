import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export function toast(message, type = 'success') {
  window.dispatchEvent(
    new CustomEvent('app:toast', { detail: { message, type, id: Date.now() + Math.random() } })
  );
}

const STYLES = {
  success: { icon: CheckCircle2, cls: 'text-emerald-600' },
  error: { icon: AlertTriangle, cls: 'text-red-600' },
  info: { icon: Info, cls: 'text-brand' },
};

export function Toaster() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const handler = (e) => {
      const t = e.detail;
      setItems((prev) => [...prev, t]);
      setTimeout(() => setItems((prev) => prev.filter((x) => x.id !== t.id)), 3800);
    };
    window.addEventListener('app:toast', handler);
    return () => window.removeEventListener('app:toast', handler);
  }, []);

  return (
    <div
      aria-live="polite"
      className="fixed z-[70] bottom-4 right-4 left-4 sm:left-auto flex flex-col gap-2 pointer-events-none"
    >
      {items.map((t) => {
        const s = STYLES[t.type] || STYLES.info;
        const Icon = s.icon;
        return (
          <div
            key={t.id}
            role="status"
            className="anim-pop pointer-events-auto flex items-start gap-3 sm:w-96 px-4 py-3.5 rounded-xl bg-white shadow-lift ring-1 ring-slate-200"
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${s.cls}`} aria-hidden="true" />
            <p className="flex-1 text-sm font-medium text-ink">{t.message}</p>
            <button
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== t.id))}
              className="text-slate-400 hover:text-slate-700 cursor-pointer transition-colors"
              aria-label="Đóng thông báo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
