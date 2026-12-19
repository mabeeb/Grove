import React, { useEffect, useRef, useState } from 'react';
import { AdminApiError } from '../api';
import { PasswordField } from './PasswordField';

interface Props {
  open: boolean;
  title?: string;
  description?: string;
  onCancel: () => void;
  onConfirm: (password: string) => Promise<void>;
}

/** Made new each time it opens, so nothing typed before is ever still there. */
export function ReauthModal({ open, ...rest }: Props) {
  return open ? <Ask {...rest} /> : null;
}

function Ask({
  title = 'Confirm your password',
  description = 'Your last sign-in was more than 15 minutes ago. Enter your password again to continue.',
  onCancel,
  onConfirm,
}: Omit<Props, 'open'>) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const box = useRef<HTMLInputElement>(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onCancel(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [busy, onCancel]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    const typed = password;
    setPassword('');
    try {
      await onConfirm(typed);
    } catch (err: any) {
      if (!alive.current) return;
      setError(err instanceof AdminApiError && err.code === 'reauth_required' ? 'That password is incorrect.' : err?.message || 'Password confirmation failed.');
      box.current?.focus();
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card" role="dialog" aria-modal="true" aria-label={title}>
        <h3 style={{ fontSize: 22, marginBottom: 8 }}>{title}</h3>
        <p style={{ color: 'var(--ink2)', margin: '0 0 18px' }}>{description}</p>
        {error && <div className="banner-error" role="alert">{error}</div>}
        <form onSubmit={submit} autoComplete="off">
          <PasswordField ref={box} label="Admin password" value={password} onChange={setPassword} autoFocus />
          <div className="form-end">
            <button type="button" className="btn btn-glass" onClick={onCancel} disabled={busy}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={busy || !password}>{busy ? 'Checking...' : 'Confirm'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
