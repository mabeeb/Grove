import React, { useState } from 'react';

export function ReauthModal({
  open,
  title = 'Confirm your password',
  description = 'Your last sign-in was more than 15 minutes ago. Enter your password again to continue.',
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title?: string;
  description?: string;
  onCancel: () => void;
  onConfirm: (password: string) => Promise<void>;
}) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await onConfirm(password);
      setPassword('');
    } catch (err: any) {
      setError(err?.message || 'Password confirmation failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <h3 style={{ fontSize: 22, marginBottom: 8 }}>{title}</h3>
        <p style={{ color: 'var(--ink2)', margin: '0 0 18px' }}>{description}</p>
        {error && <div className="banner-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="field-group">
            <label className="field-label">Admin password</label>
            <input
              type="password"
              className="field-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
              required
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-glass" onClick={onCancel} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy || !password}>
              {busy ? 'Checking...' : 'Confirm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
