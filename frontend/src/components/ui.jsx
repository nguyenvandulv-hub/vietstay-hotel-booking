import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Loader2,
  X,
  Hotel,
  Inbox,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  AlertTriangle,
  Eye,
  EyeOff,
} from 'lucide-react';

export const cx = (...c) => c.filter(Boolean).join(' ');

/* ---------------- Button ---------------- */
const BTN_VARIANTS = {
  primary: 'bg-brand text-white hover:bg-brand-800 active:bg-brand-900 shadow-sm',
  accent: 'bg-gold text-white hover:bg-gold-700 shadow-sm',
  outline: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-ink',
  subtle: 'bg-brand-50 text-brand hover:bg-brand-100',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
  light: 'bg-white text-ink hover:bg-slate-100 shadow-sm',
};
const BTN_SIZES = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-6 text-[15px]',
};

export const Button = React.forwardRef(function Button(
  { variant = 'primary', size = 'md', loading = false, className, children, disabled, type = 'button', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      {...props}
      disabled={disabled || loading}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap select-none cursor-pointer',
        'transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2',
        BTN_VARIANTS[variant],
        BTN_SIZES[size],
        className
      )}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
});

export function IconButton({ icon: Icon, label, tone = 'default', className, ...props }) {
  const tones = {
    default: 'text-slate-500 hover:text-brand hover:bg-brand-50',
    danger: 'text-slate-500 hover:text-red-600 hover:bg-red-50',
  };
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={cx(
        'inline-flex items-center justify-center w-10 h-10 rounded-lg cursor-pointer transition-colors duration-150',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
        tones[tone],
        className
      )}
    >
      <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
    </button>
  );
}

/* ---------------- Form controls ---------------- */
const control =
  'w-full h-11 rounded-xl border bg-white text-[15px] text-ink placeholder:text-slate-400 transition-colors duration-150 focus:outline-none focus:ring-4 disabled:bg-slate-50 disabled:text-slate-500';
const controlState = (error) =>
  error
    ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
    : 'border-slate-300 hover:border-slate-400 focus:border-brand focus:ring-brand-100';

function FieldShell({ id, label, hint, error, required, className, children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1.5">
          {label}
          {required && (
            <span className="text-red-500 ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-err`} role="alert" className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (id, error, hint) => (error ? `${id}-err` : hint ? `${id}-hint` : undefined);

export function TextField({ label, hint, error, icon: Icon, className, inputClassName, trailing, required, type, ...props }) {
  const id = useId();
  const [showPwd, setShowPwd] = useState(false);
  const isPwd = type === 'password';
  const effectiveType = isPwd && showPwd ? 'text' : type;
  const pwdToggle = isPwd ? (
    <button
      type="button"
      onClick={() => setShowPwd((s) => !s)}
      aria-label={showPwd ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
      className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-ink cursor-pointer"
    >
      {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
    </button>
  ) : null;
  const finalTrailing = trailing || pwdToggle;

  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <div className="relative">
        {Icon && (
          <Icon
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-slate-400 pointer-events-none"
            aria-hidden="true"
          />
        )}
        <input
          id={id}
          type={effectiveType}
          required={required}
          aria-invalid={!!error}
          aria-describedby={describedBy(id, error, hint)}
          {...props}
          className={cx(control, controlState(error), Icon ? 'pl-10' : 'pl-3.5', finalTrailing ? 'pr-12' : 'pr-3.5', inputClassName)}
        />
        {finalTrailing && <div className="absolute right-1 top-1/2 -translate-y-1/2">{finalTrailing}</div>}
      </div>
    </FieldShell>
  );
}

export function SelectField({ label, hint, error, icon: Icon, className, children, required, selectClassName, ...props }) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <div className="relative">
        {Icon && (
          <Icon
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-slate-400 pointer-events-none"
            aria-hidden="true"
          />
        )}
        <select
          id={id}
          required={required}
          aria-invalid={!!error}
          aria-describedby={describedBy(id, error, hint)}
          {...props}
          className={cx(control, controlState(error), 'appearance-none cursor-pointer pr-10', Icon ? 'pl-10' : 'pl-3.5', selectClassName)}
        >
          {children}
        </select>
        <ChevronDown
          className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
          aria-hidden="true"
        />
      </div>
    </FieldShell>
  );
}

export function TextArea({ label, hint, error, className, required, ...props }) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} className={className}>
      <textarea
        id={id}
        aria-invalid={!!error}
        aria-describedby={describedBy(id, error, hint)}
        {...props}
        className={cx(control, controlState(error), 'h-auto min-h-[96px] px-3.5 py-2.5 resize-y')}
      />
    </FieldShell>
  );
}

export function Checkbox({ label, description, checked, onChange, className }) {
  return (
    <label className={cx('flex items-start gap-3 cursor-pointer select-none', className)}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 w-5 h-5 rounded border-slate-300 cursor-pointer"
        style={{ accentColor: '#1E3A8A' }}
      />
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="block text-xs text-slate-500 mt-0.5">{description}</span>}
      </span>
    </label>
  );
}

/* ---------------- Segmented control ---------------- */
export function Segmented({ options, value, onChange, label, className }) {
  return (
    <div role="radiogroup" aria-label={label} className={cx('inline-flex p-1 bg-slate-100 rounded-xl gap-1 overflow-x-auto', className)}>
      {options.map((o) => {
        const active = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cx(
              'inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg text-sm font-semibold whitespace-nowrap cursor-pointer transition-all duration-200',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
              active ? 'bg-white text-brand shadow-sm' : 'text-slate-600 hover:text-ink'
            )}
          >
            {Icon && <Icon className="w-4 h-4" aria-hidden="true" />}
            {o.label}
            {o.count != null && (
              <span className={cx('ml-0.5 text-xs', active ? 'text-brand/70' : 'text-slate-400')}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- Badges ---------------- */
const TONES = {
  slate: 'bg-slate-100 text-slate-700 ring-slate-200',
  blue: 'bg-blue-50 text-blue-800 ring-blue-200',
  green: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  purple: 'bg-violet-50 text-violet-800 ring-violet-200',
  gold: 'bg-gold-50 text-gold-700 ring-gold-200',
  navy: 'bg-brand-50 text-brand ring-brand-200',
};

export function Badge({ tone = 'slate', dot, children, className }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ring-inset whitespace-nowrap',
        TONES[tone],
        className
      )}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  );
}

export const STATUS_MAP = {
  pending: ['Chờ xác nhận', 'amber'],
  confirmed: ['Đã xác nhận', 'blue'],
  checked_in: ['Đã nhận phòng', 'green'],
  cancelled: ['Đã hủy', 'red'],
  paid: ['Đã thanh toán', 'green'],
  unpaid: ['Chưa thanh toán', 'slate'],
  refunded: ['Đã hoàn tiền', 'purple'],
  active: ['Hoạt động', 'green'],
  locked: ['Đã khóa', 'red'],
  inactive: ['Tạm ngưng', 'slate'],
  admin: ['Quản trị viên', 'navy'],
  hotel: ['Chủ khách sạn', 'gold'],
  guest: ['Khách du lịch', 'slate'],
};

export function StatusBadge({ value }) {
  const [label, tone] = STATUS_MAP[value] || [value, 'slate'];
  return (
    <Badge tone={tone} dot>
      {label}
    </Badge>
  );
}

/* ---------------- Layout primitives ---------------- */
export function Panel({ className, children, ...props }) {
  return (
    <div {...props} className={cx('bg-white rounded-2xl border border-slate-200/80 shadow-card', className)}>
      {children}
    </div>
  );
}

export function KpiCard({ icon: Icon, label, value, hint, tone = 'navy', index = 0 }) {
  const tones = {
    navy: 'bg-brand-50 text-brand',
    gold: 'bg-gold-50 text-gold-700',
    green: 'bg-emerald-50 text-emerald-700',
    red: 'bg-red-50 text-red-600',
    amber: 'bg-amber-50 text-amber-700',
  };
  return (
    <Panel className="p-5 anim-rise" style={{ animationDelay: `${index * 60}ms` }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-bold text-ink tabular-nums tracking-tight">{value}</p>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        <span className={cx('w-11 h-11 rounded-xl flex items-center justify-center shrink-0', tones[tone])}>
          <Icon className="w-5 h-5" aria-hidden="true" />
        </span>
      </div>
    </Panel>
  );
}

export function Skeleton({ className }) {
  return <div className={cx('skeleton rounded-lg', className)} aria-hidden="true" />;
}

export function EmptyState({ icon: Icon = Inbox, title, description, action, className }) {
  return (
    <div className={cx('flex flex-col items-center text-center px-6 py-14', className)}>
      <span className="w-14 h-14 rounded-2xl bg-muted text-slate-500 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6" aria-hidden="true" />
      </span>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1 text-sm text-slate-500 max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function SmartImage({ src, alt, className, ...props }) {
  const [failed, setFailed] = useState(!src);
  useEffect(() => setFailed(!src), [src]);
  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cx('flex items-center justify-center bg-gradient-to-br from-brand-700 to-brand-900 text-white/60', className)}
      >
        <Hotel className="w-8 h-8" aria-hidden="true" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      {...props}
      className={className}
    />
  );
}

/* ---------------- Table helpers ---------------- */
export const th = 'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 whitespace-nowrap';
export const td = 'px-4 py-3.5 align-middle';

export function SortHeader({ label, field, sortBy, order, onSort, className }) {
  const active = sortBy === field;
  const Icon = !active ? ArrowUpDown : order === 'asc' ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      aria-label={`Sắp xếp theo ${label}`}
      className={cx(
        'inline-flex items-center gap-1.5 uppercase tracking-wide cursor-pointer transition-colors',
        active ? 'text-brand' : 'hover:text-ink',
        className
      )}
    >
      {label}
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
    </button>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return Array.from({ length: rows }).map((_, r) => (
    <tr key={r} className="border-t border-slate-100">
      {Array.from({ length: cols }).map((__, c) => (
        <td key={c} className={td}>
          <Skeleton className={cx('h-4', c === 0 ? 'w-40' : 'w-20')} />
        </td>
      ))}
    </tr>
  ));
}

/* ---------------- Pagination ---------------- */
export function Pagination({ page = 1, totalPages = 1, total, onChange, label = 'kết quả' }) {
  const tp = Math.max(1, totalPages || 1);
  const start = Math.max(1, Math.min(page - 2, tp - 4));
  const end = Math.min(tp, start + 4);
  const pages = [];
  for (let i = start; i <= end; i += 1) pages.push(i);

  const navBtn =
    'inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <nav aria-label="Phân trang" className="flex flex-col sm:flex-row items-center justify-between gap-3">
      <p className="text-sm text-slate-500">
        {total != null && (
          <>
            Tổng <span className="font-semibold text-ink tabular-nums">{total}</span> {label} ·{' '}
          </>
        )}
        Trang {page}/{tp}
      </p>
      <div className="flex items-center gap-1">
        <button type="button" className={navBtn} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Trang trước">
          <ChevronLeft className="w-4 h-4" />
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={cx(
              'h-10 min-w-10 px-3 rounded-lg text-sm font-semibold tabular-nums cursor-pointer transition-colors',
              p === page ? 'bg-brand text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            )}
          >
            {p}
          </button>
        ))}
        <button type="button" className={navBtn} disabled={page >= tp} onClick={() => onChange(page + 1)} aria-label="Trang sau">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </nav>
  );
}

/* ---------------- Modal ---------------- */
export function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const lastFocused = document.activeElement;
    const onKey = (e) => {
      if (e.key === 'Escape') closeRef.current?.();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = setTimeout(() => {
      ref.current?.querySelector('input:not([readonly]), select, textarea, [data-autofocus]')?.focus();
    }, 40);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      clearTimeout(t);
      lastFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  const sizes = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm anim-fade" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cx(
          'relative w-full bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl anim-pop max-h-[92vh] flex flex-col',
          sizes[size]
        )}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-slate-100">
          <div>
            <h2 id={titleId} className="text-lg font-semibold text-ink">
              {title}
            </h2>
            {description && <p className="text-sm text-slate-500 mt-0.5">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="w-10 h-10 -mr-2 -mt-1 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-ink hover:bg-slate-100 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
        {footer && (
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 rounded-b-2xl flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Xác nhận', onConfirm, onClose, loading }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Hủy bỏ
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={loading} data-autofocus>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-4">
        <span className="w-11 h-11 rounded-full bg-red-50 text-red-600 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5" aria-hidden="true" />
        </span>
        <p className="text-sm text-slate-600 leading-relaxed pt-1">{message}</p>
      </div>
    </Modal>
  );
}

/* ---------------- Hooks ---------------- */
export function useDebounce(value, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}
