import React from 'react';
import { cx } from './ui';

// App Shell: sidebar điều hướng + vùng nội dung (theo pattern dashboard của skill)
export default function DashboardShell({ section, items, active, onChange, subtitle, actions, children }) {
  const current = items.find((i) => i.id === active);
  return (
    <div className="max-w-7xl mx-auto px-4 py-6 lg:py-10">
      <div className="lg:grid lg:grid-cols-[248px_1fr] lg:gap-8">
        <aside className="mb-6 lg:mb-0">
          <nav
            aria-label={section}
            className="lg:sticky lg:top-24 bg-ink rounded-2xl p-2 lg:p-3 flex lg:flex-col gap-1 overflow-x-auto shadow-lift"
          >
            <p className="hidden lg:block px-3 pt-2 pb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              {section}
            </p>
            {items.map((it) => {
              const Icon = it.icon;
              const isActive = it.id === active;
              return (
                <button
                  key={it.id}
                  type="button"
                  onClick={() => onChange(it.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={cx(
                    'relative flex items-center gap-3 h-11 px-3 rounded-xl text-sm font-medium whitespace-nowrap cursor-pointer transition-colors duration-200',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200',
                    isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  )}
                >
                  {isActive && (
                    <span className="hidden lg:block absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-gold-500" aria-hidden="true" />
                  )}
                  <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                  {it.label}
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="min-w-0">
          <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gold-700">{section}</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-ink">{current?.label}</h1>
              {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
            </div>
            {actions}
          </header>
          <div key={active} className="anim-fade">
            {children}
          </div>
        </section>
      </div>
    </div>
  );
}
