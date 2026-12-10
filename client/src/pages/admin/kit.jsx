import { useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { Modal, Spinner } from '../../components/ui.jsx';

export const emptyI18n = () => ({ en: '', fr: '', dr: '' });

/** Three-language text input. English is required, the others fall back to it. */
export function I18nInput({ label, value, onChange, error, textarea = false, required = true }) {
  const v = value || emptyI18n();
  const El = textarea ? 'textarea' : 'input';
  return (
    <fieldset>
      <legend className="label">{label}{required && <span className="text-blood"> *</span>}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {[['en', 'EN'], ['fr', 'FR'], ['dr', 'دارجة']].map(([k, l]) => (
          <div key={k} className="relative">
            <span className="pointer-events-none absolute end-2 top-2 text-[10px] font-extrabold text-mute">{l}</span>
            <El dir={k === 'dr' ? 'rtl' : 'ltr'} rows={textarea ? 3 : undefined} className="input !pe-10 text-sm" value={v[k] || ''} onChange={(e) => onChange({ ...v, [k]: e.target.value })} aria-label={`${label} ${l}`} aria-invalid={k === 'en' && !!error} />
          </div>
        ))}
      </div>
      {error && <p className="mt-1 text-xs font-semibold text-red-400">{error}</p>}
    </fieldset>
  );
}

export function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-end gap-2 text-sm">
      <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={14} /></button>
      <span className="font-bold tabular-nums">{page} / {pages}</span>
      <button className="btn btn-ghost btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight size={14} /></button>
    </div>
  );
}

/** Delete button with a confirmation dialog. */
export function ConfirmDelete({ what, onConfirm, label = 'Delete' }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button className="rounded-lg p-2 text-mute hover:bg-red-500/10 hover:text-red-300" onClick={() => setOpen(true)} aria-label={`${label} ${what}`}><Trash2 size={15} /></button>
      <Modal open={open} onClose={() => setOpen(false)} title={`${label}?`}>
        <p className="text-mute">“{what}” will be permanently deleted. This cannot be undone.</p>
        <div className="mt-6 flex justify-end gap-2">
          <button className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
          <button className="btn bg-red-600 text-white hover:bg-red-500" disabled={busy} onClick={async () => { setBusy(true); try { await onConfirm(); setOpen(false); } finally { setBusy(false); } }}>{busy && <Spinner className="size-4" />}{label}</button>
        </div>
      </Modal>
    </>
  );
}

export const Table = ({ head, children }) => (
  <div className="card overflow-x-auto">
    <table className="w-full min-w-[640px] text-sm">
      <thead><tr className="border-b border-white/5 text-start text-[11px] font-extrabold uppercase tracking-widest text-mute">{head.map((h) => <th key={h} className="px-4 py-3 text-start">{h}</th>)}</tr></thead>
      <tbody className="divide-y divide-white/5">{children}</tbody>
    </table>
  </div>
);

export const Toggle = ({ checked, onChange, label }) => (
  <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold">
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-blood' : 'bg-white/15'}`}>
      <span className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${checked ? 'start-[1.4rem]' : 'start-0.5'}`} />
    </button>{label}
  </label>
);

export const PageTitle = ({ title, sub, right }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div><h1 className="display text-5xl">{title}</h1>{sub && <p className="text-sm text-mute">{sub}</p>}</div>{right}
  </div>
);

/** Turns API field errors like "options.1.en" into a flat lookup. */
export const fieldErr = (errors, key) => errors?.[key] || errors?.[`${key}.en`];
